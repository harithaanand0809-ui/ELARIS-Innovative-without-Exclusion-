const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

function findBrowserExecutable() {
  for (const p of CHROME_CANDIDATES) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

class CdpTabWorker {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.cmdId = 1;
    this.pending = new Map();
    this.busy = false;
    this.ready = false;
  }

  async connect() {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      const timer = setTimeout(() => reject(new Error('CDP WebSocket connect timeout')), 8000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (err) => {
        clearTimeout(timer);
        reject(new Error(err?.message || 'CDP WebSocket error'));
      });
      ws.addEventListener('message', (evt) => {
        try {
          const msg = JSON.parse(String(evt.data));
          if (msg.id && this.pending.has(msg.id)) {
            const { resolve: res, reject: rej, timer: t } = this.pending.get(msg.id);
            this.pending.delete(msg.id);
            clearTimeout(t);
            if (msg.error) rej(new Error(msg.error.message || 'CDP error'));
            else res(msg.result);
          }
        } catch {
          // ignore
        }
      });
      ws.addEventListener('close', () => {
        this.ready = false;
        for (const [, p] of this.pending.entries()) {
          clearTimeout(p.timer);
          p.reject(new Error('CDP tab connection closed'));
        }
        this.pending.clear();
      });
    });
    await this.send('Runtime.enable');
    this.ready = true;
  }

  send(method, params = {}, timeoutMs = 25000) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error('CDP socket not open'));
    }
    const id = this.cmdId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout on ${method}`));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evaluate(expression, timeoutMs = 25000) {
    const res = await this.send(
      'Runtime.evaluate',
      { expression, awaitPromise: true, returnByValue: true },
      timeoutMs
    );
    if (res?.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || 'Worker evaluation exception');
    }
    return res?.result?.value;
  }

  close() {
    try {
      this.ws?.close();
    } catch {
      // ignore
    }
    this.ready = false;
  }
}

/**
 * Manages a reusable pool of Headless Chrome tabs running real MediaPipe HandLandmarker
 * over loopback HTTP so reference dataset videos are processed concurrently without leaks.
 */
class HeadlessChromePool {
  constructor({ port = 8787, concurrency = 3, debugPort = 9229 } = {}) {
    this.serverPort = port;
    this.concurrency = Math.max(1, Math.min(5, concurrency));
    this.debugPort = debugPort;
    this.proc = null;
    this.userDataDir = null;
    this.tabs = [];
    this.initPromise = null;
  }

  async ensureStarted() {
    if (this.tabs.some((t) => t.ready)) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this._startInternal().finally(() => {
      this.initPromise = null;
    });
    return this.initPromise;
  }

  async _startInternal() {
    const exe = findBrowserExecutable();
    if (!exe) {
      throw new Error('Chrome/Edge executable not found for headless MediaPipe video decoding.');
    }

    this.userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'elaris-mp-worker-'));
    const args = [
      '--headless=new',
      `--remote-debugging-port=${this.debugPort}`,
      `--user-data-dir=${this.userDataDir}`,
      '--autoplay-policy=no-user-gesture-required',
      '--no-first-run',
      '--no-default-browser-check',
      '--mute-audio',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      'about:blank',
    ];

    this.proc = spawn(exe, args, { stdio: 'ignore', windowsHide: true });
    this.proc.on('exit', () => {
      this.proc = null;
      this.tabs.forEach((t) => t.close());
      this.tabs = [];
    });

    // Wait for DevTools JSON endpoint
    const baseUrl = `http://127.0.0.1:${this.debugPort}`;
    let versionOk = false;
    for (let i = 0; i < 40; i++) {
      try {
        const res = await fetch(`${baseUrl}/json/version`);
        if (res.ok) {
          versionOk = true;
          break;
        }
      } catch {
        // retry
      }
      await new Promise((r) => setTimeout(r, 250));
    }
    if (!versionOk) {
      await this.shutdown();
      throw new Error('Failed to start headless browser CDP interface.');
    }

    const workerUrl = `http://127.0.0.1:${this.serverPort}/api/isl-assist/internal/extractor-worker`;
    for (let i = 0; i < this.concurrency; i++) {
      const targetRes = await fetch(`${baseUrl}/json/new?${encodeURIComponent(workerUrl)}`, {
        method: 'PUT',
      });
      const targetInfo = await targetRes.json();
      const tab = new CdpTabWorker(targetInfo.webSocketDebuggerUrl);
      await tab.connect();

      // Wait for MediaPipe HandLandmarker WASM readiness in this tab
      let ready = false;
      for (let w = 0; w < 60; w++) {
        const state = await tab.evaluate(
          '({ ready: !!window.__elarisLandmarkerReady, err: window.__elarisLandmarkerError })',
          5000
        );
        if (state?.err) {
          throw new Error(`MediaPipe worker init error: ${state.err}`);
        }
        if (state?.ready) {
          ready = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 250));
      }
      if (!ready) {
        throw new Error('Timed out waiting for MediaPipe HandLandmarker initialization in worker tab.');
      }
      this.tabs.push(tab);
    }
  }

  async extractDriveVideoFeatures(driveFileId, options = {}) {
    await this.ensureStarted();
    let tab = this.tabs.find((t) => t.ready && !t.busy);
    while (!tab) {
      await new Promise((r) => setTimeout(r, 80));
      if (!this.tabs.some((t) => t.ready)) {
        await this.ensureStarted();
      }
      tab = this.tabs.find((t) => t.ready && !t.busy);
    }

    tab.busy = true;
    try {
      const expr = `window.__extractDriveVideo(${JSON.stringify(driveFileId)}, ${JSON.stringify(options)})`;
      const res = await tab.evaluate(expr, 38000);
      return res || { ok: false, status: 'failed', failureReason: 'empty_worker_response' };
    } catch (err) {
      return { ok: false, status: 'failed', failureReason: err?.message || 'worker_eval_failed' };
    } finally {
      tab.busy = false;
    }
  }

  async shutdown() {
    for (const tab of this.tabs) {
      tab.close();
    }
    this.tabs = [];
    if (this.proc) {
      try {
        this.proc.kill('SIGTERM');
      } catch {
        // ignore
      }
      this.proc = null;
    }
    if (this.userDataDir && fs.existsSync(this.userDataDir)) {
      try {
        fs.rmSync(this.userDataDir, { recursive: true, force: true });
      } catch {
        // ignore
      }
    }
  }
}

module.exports = { HeadlessChromePool, findBrowserExecutable };
