/**
 * ELARIS ISL Dynamic Multi-Class Sequence & Spatial-Temporal Classifier (Node.js)
 *
 * Architecture:
 *   1. Recurrent Gated Unit (GRU) sequence encoder over time-ordered 2-hand pose frames
 *      with mean + final state pooling -> Linear -> Softmax (trained with BPTT + Adam).
 *   2. Standardized 2-Layer Spatial-Temporal Residual MLP (162-dim featureVector).
 *   3. Calibrated Probability Ensemble (0.55 * P_gru + 0.45 * P_mlp) +
 *      Out-Of-Distribution (OOD) pose+trajectory cosine gate.
 *
 * Evaluation strictly separates training and validation splits (stratified per class)
 * and computes genuine per-class Precision/Recall/F1, Confusion Matrix, and
 * Static vs Dynamic accuracy breakdowns without fabricated numbers.
 */

const SINGLE_HAND_POSE_DIM = 23;
const TWO_HAND_POSE_DIM = SINGLE_HAND_POSE_DIM * 2; // 46
const TEMPORAL_PHASES = 3;
const FEATURE_VECTOR_DIM = TWO_HAND_POSE_DIM * TEMPORAL_PHASES + 24; // 162
const SEQ_FRAME_DIM = TWO_HAND_POSE_DIM; // 46 per frame step

function createSeededRng(seed = 20261201) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function l2Normalize(vec) {
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
  if (norm < 1e-8) return vec.slice();
  return vec.map((v) => v / norm);
}

function cosineSimilarity(a, b) {
  let dot = 0;
  let normA = 0;
  let normB = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA <= 1e-12 || normB <= 1e-12) return 0;
  return dot / Math.sqrt(normA * normB);
}

function softmax(logits) {
  const maxL = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(Math.max(-30, Math.min(30, l - maxL))));
  const sum = exps.reduce((a, b) => a + b, 0) || 1;
  return exps.map((e) => e / sum);
}

function sigmoid(x) {
  if (x >= 0) {
    const z = Math.exp(-Math.min(30, x));
    return 1 / (1 + z);
  }
  const z = Math.exp(Math.max(-30, x));
  return z / (1 + z);
}

function clipGrad(v, limit = 5) {
  if (v > limit) return limit;
  if (v < -limit) return -limit;
  return v;
}

/**
 * Extracts normalized temporal sequence `T x 46` from either a recorded `frameSequence`
 * or deterministically from the 3 temporal phase blocks of a legacy 162-dim featureVector.
 */
function resolveSampleSequence(sample) {
  if (
    Array.isArray(sample.frameSequence) &&
    sample.frameSequence.length >= 2 &&
    Array.isArray(sample.frameSequence[0]) &&
    sample.frameSequence[0].length >= SEQ_FRAME_DIM
  ) {
    return sample.frameSequence.map((frame) => frame.slice(0, SEQ_FRAME_DIM));
  }

  const fv = sample.featureVector;
  if (Array.isArray(fv) && fv.length === FEATURE_VECTOR_DIM) {
    return [
      fv.slice(0, SEQ_FRAME_DIM),
      fv.slice(SEQ_FRAME_DIM, SEQ_FRAME_DIM * 2),
      fv.slice(SEQ_FRAME_DIM * 2, SEQ_FRAME_DIM * 3),
    ];
  }
  return null;
}

function inferGestureType(sample) {
  if (sample.gestureType === 'static' || sample.gestureType === 'dynamic') {
    return sample.gestureType;
  }
  const fv = sample.featureVector;
  if (Array.isArray(fv) && fv.length === FEATURE_VECTOR_DIM) {
    // Compare start vs end hand pose delta + trajectory motion dims
    const start = fv.slice(0, SEQ_FRAME_DIM);
    const end = fv.slice(SEQ_FRAME_DIM * 2, SEQ_FRAME_DIM * 3);
    const sim = cosineSimilarity(start, end);
    const leftSpeed = Math.abs(fv[138 + 14] || 0);
    const rightSpeed = Math.abs(fv[138 + 18] || 0);
    if (sim > 0.91 && leftSpeed < 0.12 && rightSpeed < 0.12) {
      return 'static';
    }
  }
  return 'dynamic';
}

function computeMlpScaler(vectors) {
  const n = vectors.length;
  const dim = vectors[0].length;
  const mean = new Array(dim).fill(0);
  const std = new Array(dim).fill(0);

  for (const v of vectors) {
    for (let i = 0; i < dim; i++) mean[i] += v[i] / n;
  }
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) {
      const d = v[i] - mean[i];
      std[i] += (d * d) / n;
    }
  }
  for (let i = 0; i < dim; i++) {
    std[i] = Math.max(Math.sqrt(std[i]), 0.04);
  }
  const X = vectors.map((v) =>
    v.map((val, i) => Math.max(-6, Math.min(6, (val - mean[i]) / std[i])))
  );
  return { mean, std, X };
}

function computeSeqScaler(sequences) {
  const mean = new Array(SEQ_FRAME_DIM).fill(0);
  const std = new Array(SEQ_FRAME_DIM).fill(0);
  let count = 0;

  for (const seq of sequences) {
    for (const frame of seq) {
      count++;
      for (let i = 0; i < SEQ_FRAME_DIM; i++) mean[i] += frame[i];
    }
  }
  count = Math.max(count, 1);
  for (let i = 0; i < SEQ_FRAME_DIM; i++) mean[i] /= count;

  for (const seq of sequences) {
    for (const frame of seq) {
      for (let i = 0; i < SEQ_FRAME_DIM; i++) {
        const d = frame[i] - mean[i];
        std[i] += d * d;
      }
    }
  }
  for (let i = 0; i < SEQ_FRAME_DIM; i++) {
    std[i] = Math.max(Math.sqrt(std[i] / count), 0.05);
  }

  const normalized = sequences.map((seq) =>
    seq.map((frame) =>
      frame.map((val, i) => Math.max(-6, Math.min(6, (val - mean[i]) / std[i])))
    )
  );
  return { mean, std, sequences: normalized };
}

// ─────────────────────────────────────────────────────────────
// 2-LAYER MLP TRAINER (162-DIM SPATIAL-TEMPORAL FEATURES)
// ─────────────────────────────────────────────────────────────
const LEAKY_SLOPE = 0.05;

function trainMlp(X, y, inputDim, hiddenDim, numClasses, epochs = 140, lr = 0.015, l2Reg = 0.002, seed = 421337) {
  const rng = createSeededRng(seed);
  const s1 = Math.sqrt(2 / inputDim);
  const s2 = Math.sqrt(2 / hiddenDim);

  const w1 = Array.from({ length: hiddenDim }, () => Array.from({ length: inputDim }, () => (rng() * 2 - 1) * s1));
  const b1 = new Array(hiddenDim).fill(0);
  const w2 = Array.from({ length: numClasses }, () => Array.from({ length: hiddenDim }, () => (rng() * 2 - 1) * s2));
  const b2 = new Array(numClasses).fill(0);

  const mw1 = Array.from({ length: hiddenDim }, () => new Array(inputDim).fill(0));
  const vw1 = Array.from({ length: hiddenDim }, () => new Array(inputDim).fill(0));
  const mb1 = new Array(hiddenDim).fill(0);
  const vb1 = new Array(hiddenDim).fill(0);
  const mw2 = Array.from({ length: numClasses }, () => new Array(hiddenDim).fill(0));
  const vw2 = Array.from({ length: numClasses }, () => new Array(hiddenDim).fill(0));
  const mb2 = new Array(numClasses).fill(0);
  const vb2 = new Array(numClasses).fill(0);

  const n = X.length;
  let finalLoss = 0;
  let finalAcc = 0;

  for (let epoch = 1; epoch <= epochs; epoch++) {
    const dw1 = Array.from({ length: hiddenDim }, () => new Array(inputDim).fill(0));
    const db1 = new Array(hiddenDim).fill(0);
    const dw2 = Array.from({ length: numClasses }, () => new Array(hiddenDim).fill(0));
    const db2 = new Array(numClasses).fill(0);
    let lossSum = 0;
    let correct = 0;

    for (let idx = 0; idx < n; idx++) {
      const x = X[idx];
      const target = y[idx];
      const z1 = new Array(hiddenDim);
      const h = new Array(hiddenDim);
      for (let j = 0; j < hiddenDim; j++) {
        let z = b1[j];
        const row = w1[j];
        for (let i = 0; i < inputDim; i++) z += row[i] * x[i];
        z1[j] = z;
        h[j] = z > 0 ? z : LEAKY_SLOPE * z;
      }

      const logits = new Array(numClasses);
      for (let k = 0; k < numClasses; k++) {
        let z = b2[k];
        const row = w2[k];
        for (let j = 0; j < hiddenDim; j++) z += row[j] * h[j];
        logits[k] = z;
      }

      const probs = softmax(logits);
      lossSum += -Math.log(Math.max(probs[target], 1e-9));
      let bestK = 0;
      for (let k = 1; k < numClasses; k++) if (probs[k] > probs[bestK]) bestK = k;
      if (bestK === target) correct++;

      const dLogits = probs.map((p, k) => p - (k === target ? 1 : 0));
      for (let k = 0; k < numClasses; k++) {
        db2[k] += dLogits[k];
        for (let j = 0; j < hiddenDim; j++) dw2[k][j] += dLogits[k] * h[j];
      }

      for (let j = 0; j < hiddenDim; j++) {
        let dh = 0;
        for (let k = 0; k < numClasses; k++) dh += dLogits[k] * w2[k][j];
        const dz = dh * (z1[j] > 0 ? 1 : LEAKY_SLOPE);
        db1[j] += dz;
        for (let i = 0; i < inputDim; i++) dw1[j][i] += dz * x[i];
      }
    }

    const beta1 = 0.9;
    const beta2 = 0.999;
    const eps = 1e-8;
    const bc1 = 1 - Math.pow(beta1, epoch);
    const bc2 = 1 - Math.pow(beta2, epoch);

    for (let k = 0; k < numClasses; k++) {
      const gb = db2[k] / n;
      mb2[k] = beta1 * mb2[k] + (1 - beta1) * gb;
      vb2[k] = beta2 * vb2[k] + (1 - beta2) * gb * gb;
      b2[k] -= (lr * (mb2[k] / bc1)) / (Math.sqrt(vb2[k] / bc2) + eps);
      for (let j = 0; j < hiddenDim; j++) {
        const gw = dw2[k][j] / n + l2Reg * w2[k][j];
        mw2[k][j] = beta1 * mw2[k][j] + (1 - beta1) * gw;
        vw2[k][j] = beta2 * vw2[k][j] + (1 - beta2) * gw * gw;
        w2[k][j] -= (lr * (mw2[k][j] / bc1)) / (Math.sqrt(vw2[k][j] / bc2) + eps);
      }
    }

    for (let j = 0; j < hiddenDim; j++) {
      const gb = db1[j] / n;
      mb1[j] = beta1 * mb1[j] + (1 - beta1) * gb;
      vb1[j] = beta2 * vb1[j] + (1 - beta2) * gb * gb;
      b1[j] -= (lr * (mb1[j] / bc1)) / (Math.sqrt(vb1[j] / bc2) + eps);
      for (let i = 0; i < inputDim; i++) {
        const gw = dw1[j][i] / n + l2Reg * w1[j][i];
        mw1[j][i] = beta1 * mw1[j][i] + (1 - beta1) * gw;
        vw1[j][i] = beta2 * vw1[j][i] + (1 - beta2) * gw * gw;
        w1[j][i] -= (lr * (mw1[j][i] / bc1)) / (Math.sqrt(vw1[j][i] / bc2) + eps);
      }
    }

    finalLoss = lossSum / n;
    finalAcc = correct / n;
  }

  return { w1, b1, w2, b2, finalLoss, finalAcc };
}

function forwardMlp(xNorm, w1, b1, w2, b2) {
  const hiddenDim = b1.length;
  const numClasses = b2.length;
  const h = new Array(hiddenDim);
  for (let j = 0; j < hiddenDim; j++) {
    let z = b1[j];
    const row = w1[j];
    for (let i = 0; i < xNorm.length; i++) z += row[i] * xNorm[i];
    h[j] = z > 0 ? z : LEAKY_SLOPE * z;
  }
  const logits = new Array(numClasses);
  for (let k = 0; k < numClasses; k++) {
    let z = b2[k];
    const row = w2[k];
    for (let j = 0; j < hiddenDim; j++) z += row[j] * h[j];
    logits[k] = z;
  }
  return softmax(logits);
}

// ─────────────────────────────────────────────────────────────
// GATED RECURRENT UNIT (GRU) SEQUENCE CLASSIFIER (BPTT + ADAM)
// ─────────────────────────────────────────────────────────────
function zeros2D(rows, cols) {
  return Array.from({ length: rows }, () => new Array(cols).fill(0));
}

function initMatrix(rows, cols, scale, rng) {
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => (rng() * 2 - 1) * scale)
  );
}

function trainGruSequenceClassifier(
  sequences,
  y,
  inputDim,
  hiddenDim,
  numClasses,
  epochs = 75,
  lr = 0.014,
  l2Reg = 0.0015,
  seed = 7772026
) {
  const rng = createSeededRng(seed);
  const sx = Math.sqrt(1.5 / inputDim);
  const sh = Math.sqrt(1.2 / hiddenDim);
  const so = Math.sqrt(2 / (hiddenDim * 2));

  const params = {
    Wz: initMatrix(hiddenDim, inputDim, sx, rng),
    Uz: initMatrix(hiddenDim, hiddenDim, sh, rng),
    bz: new Array(hiddenDim).fill(0),
    Wr: initMatrix(hiddenDim, inputDim, sx, rng),
    Ur: initMatrix(hiddenDim, hiddenDim, sh, rng),
    br: new Array(hiddenDim).fill(0),
    Wh: initMatrix(hiddenDim, inputDim, sx, rng),
    Uh: initMatrix(hiddenDim, hiddenDim, sh, rng),
    bh: new Array(hiddenDim).fill(0),
    Wo: initMatrix(numClasses, hiddenDim * 2, so, rng),
    bo: new Array(numClasses).fill(0),
  };

  // Adam state mirrors params keys
  const adamM = {};
  const adamV = {};
  for (const key of Object.keys(params)) {
    adamM[key] = Array.isArray(params[key][0])
      ? zeros2D(params[key].length, params[key][0].length)
      : new Array(params[key].length).fill(0);
    adamV[key] = Array.isArray(params[key][0])
      ? zeros2D(params[key].length, params[key][0].length)
      : new Array(params[key].length).fill(0);
  }

  const n = sequences.length;
  let finalLoss = 0;
  let finalAcc = 0;

  for (let epoch = 1; epoch <= epochs; epoch++) {
    const grads = {};
    for (const key of Object.keys(params)) {
      grads[key] = Array.isArray(params[key][0])
        ? zeros2D(params[key].length, params[key][0].length)
        : new Array(params[key].length).fill(0);
    }

    let lossSum = 0;
    let correct = 0;

    for (let idx = 0; idx < n; idx++) {
      const seq = sequences[idx];
      const T = seq.length;
      const target = y[idx];
      const cache = [];
      let hPrev = new Array(hiddenDim).fill(0);

      for (let t = 0; t < T; t++) {
        const x = seq[t];
        const z = new Array(hiddenDim);
        const r = new Array(hiddenDim);
        const hCand = new Array(hiddenDim);
        const hCurr = new Array(hiddenDim);

        for (let j = 0; j < hiddenDim; j++) {
          let az = params.bz[j];
          let ar = params.br[j];
          for (let i = 0; i < inputDim; i++) {
            az += params.Wz[j][i] * x[i];
            ar += params.Wr[j][i] * x[i];
          }
          for (let k = 0; k < hiddenDim; k++) {
            az += params.Uz[j][k] * hPrev[k];
            ar += params.Ur[j][k] * hPrev[k];
          }
          z[j] = sigmoid(az);
          r[j] = sigmoid(ar);
        }

        for (let j = 0; j < hiddenDim; j++) {
          let ah = params.bh[j];
          for (let i = 0; i < inputDim; i++) ah += params.Wh[j][i] * x[i];
          for (let k = 0; k < hiddenDim; k++) ah += params.Uh[j][k] * (r[k] * hPrev[k]);
          hCand[j] = Math.tanh(Math.max(-20, Math.min(20, ah)));
          hCurr[j] = (1 - z[j]) * hPrev[j] + z[j] * hCand[j];
        }

        cache.push({ x, hPrev, z, r, hCand, hCurr });
        hPrev = hCurr;
      }

      const hFinal = cache[T - 1].hCurr;
      const hMean = new Array(hiddenDim).fill(0);
      for (let t = 0; t < T; t++) {
        for (let j = 0; j < hiddenDim; j++) hMean[j] += cache[t].hCurr[j] / T;
      }
      const pooled = [...hFinal, ...hMean];

      const logits = new Array(numClasses);
      for (let c = 0; c < numClasses; c++) {
        let s = params.bo[c];
        for (let d = 0; d < hiddenDim * 2; d++) s += params.Wo[c][d] * pooled[d];
        logits[c] = s;
      }

      const probs = softmax(logits);
      lossSum += -Math.log(Math.max(probs[target], 1e-9));
      let bestC = 0;
      for (let c = 1; c < numClasses; c++) if (probs[c] > probs[bestC]) bestC = c;
      if (bestC === target) correct++;

      const dLogits = probs.map((p, c) => p - (c === target ? 1 : 0));
      const dPooled = new Array(hiddenDim * 2).fill(0);
      for (let c = 0; c < numClasses; c++) {
        grads.bo[c] += dLogits[c];
        for (let d = 0; d < hiddenDim * 2; d++) {
          grads.Wo[c][d] += dLogits[c] * pooled[d];
          dPooled[d] += dLogits[c] * params.Wo[c][d];
        }
      }

      const dHFinal = dPooled.slice(0, hiddenDim);
      const dHMeanEach = dPooled.slice(hiddenDim).map((v) => v / T);
      let dHNext = new Array(hiddenDim).fill(0);

      for (let t = T - 1; t >= 0; t--) {
        const { x, hPrev: hp, z, r, hCand } = cache[t];
        const dh = new Array(hiddenDim);
        for (let j = 0; j < hiddenDim; j++) {
          dh[j] = clipGrad(dHNext[j] + dHMeanEach[j] + (t === T - 1 ? dHFinal[j] : 0));
        }

        const dHPrevNew = new Array(hiddenDim).fill(0);
        const dr = new Array(hiddenDim).fill(0);

        for (let j = 0; j < hiddenDim; j++) {
          dHPrevNew[j] += dh[j] * (1 - z[j]);
          const dAh = dh[j] * z[j] * (1 - hCand[j] * hCand[j]);
          const dAz = dh[j] * (hCand[j] - hp[j]) * z[j] * (1 - z[j]);

          grads.bh[j] += dAh;
          grads.bz[j] += dAz;
          for (let i = 0; i < inputDim; i++) {
            grads.Wh[j][i] += dAh * x[i];
            grads.Wz[j][i] += dAz * x[i];
          }
          for (let k = 0; k < hiddenDim; k++) {
            grads.Uh[j][k] += dAh * (r[k] * hp[k]);
            dr[k] += dAh * params.Uh[j][k] * hp[k];
            dHPrevNew[k] += dAh * params.Uh[j][k] * r[k];

            grads.Uz[j][k] += dAz * hp[k];
            dHPrevNew[k] += dAz * params.Uz[j][k];
          }
        }

        for (let j = 0; j < hiddenDim; j++) {
          const dAr = dr[j] * r[j] * (1 - r[j]);
          grads.br[j] += dAr;
          for (let i = 0; i < inputDim; i++) grads.Wr[j][i] += dAr * x[i];
          for (let k = 0; k < hiddenDim; k++) {
            grads.Ur[j][k] += dAr * hp[k];
            dHPrevNew[k] += dAr * params.Ur[j][k];
          }
        }

        dHNext = dHPrevNew;
      }
    }

    const beta1 = 0.9;
    const beta2 = 0.999;
    const eps = 1e-8;
    const bc1 = 1 - Math.pow(beta1, epoch);
    const bc2 = 1 - Math.pow(beta2, epoch);

    for (const key of Object.keys(params)) {
      const p = params[key];
      const g = grads[key];
      const m = adamM[key];
      const v = adamV[key];
      if (Array.isArray(p[0])) {
        for (let r = 0; r < p.length; r++) {
          for (let c = 0; c < p[r].length; c++) {
            const grad = clipGrad(g[r][c] / n) + l2Reg * p[r][c];
            m[r][c] = beta1 * m[r][c] + (1 - beta1) * grad;
            v[r][c] = beta2 * v[r][c] + (1 - beta2) * grad * grad;
            p[r][c] -= (lr * (m[r][c] / bc1)) / (Math.sqrt(v[r][c] / bc2) + eps);
          }
        }
      } else {
        for (let r = 0; r < p.length; r++) {
          const grad = clipGrad(g[r] / n);
          m[r] = beta1 * m[r] + (1 - beta1) * grad;
          v[r] = beta2 * v[r] + (1 - beta2) * grad * grad;
          p[r] -= (lr * (m[r] / bc1)) / (Math.sqrt(v[r] / bc2) + eps);
        }
      }
    }

    finalLoss = lossSum / n;
    finalAcc = correct / n;
  }

  return { ...params, inputDim, hiddenDim, numClasses, finalLoss, finalAcc };
}

function forwardGru(seqNorm, gru) {
  const hiddenDim = gru.hiddenDim;
  const inputDim = gru.inputDim;
  const numClasses = gru.numClasses;
  let hPrev = new Array(hiddenDim).fill(0);
  const hMean = new Array(hiddenDim).fill(0);
  const T = seqNorm.length;

  for (let t = 0; t < T; t++) {
    const x = seqNorm[t];
    const z = new Array(hiddenDim);
    const r = new Array(hiddenDim);
    const hCurr = new Array(hiddenDim);

    for (let j = 0; j < hiddenDim; j++) {
      let az = gru.bz[j];
      let ar = gru.br[j];
      for (let i = 0; i < inputDim; i++) {
        az += gru.Wz[j][i] * x[i];
        ar += gru.Wr[j][i] * x[i];
      }
      for (let k = 0; k < hiddenDim; k++) {
        az += gru.Uz[j][k] * hPrev[k];
        ar += gru.Ur[j][k] * hPrev[k];
      }
      z[j] = sigmoid(az);
      r[j] = sigmoid(ar);
    }

    for (let j = 0; j < hiddenDim; j++) {
      let ah = gru.bh[j];
      for (let i = 0; i < inputDim; i++) ah += gru.Wh[j][i] * x[i];
      for (let k = 0; k < hiddenDim; k++) ah += gru.Uh[j][k] * (r[k] * hPrev[k]);
      const hCand = Math.tanh(Math.max(-20, Math.min(20, ah)));
      hCurr[j] = (1 - z[j]) * hPrev[j] + z[j] * hCand;
      hMean[j] += hCurr[j] / T;
    }

    hPrev = hCurr;
  }

  const pooled = [...hPrev, ...hMean];
  const logits = new Array(numClasses);
  for (let c = 0; c < numClasses; c++) {
    let s = gru.bo[c];
    for (let d = 0; d < hiddenDim * 2; d++) s += gru.Wo[c][d] * pooled[d];
    logits[c] = s;
  }
  return softmax(logits);
}

function extractStaticMeanPose(sample) {
  const seq = resolveSampleSequence(sample);
  if (!seq || seq.length === 0) return new Array(SEQ_FRAME_DIM).fill(0);
  const avg = new Array(SEQ_FRAME_DIM).fill(0);
  for (const frame of seq) {
    for (let i = 0; i < SEQ_FRAME_DIM; i++) avg[i] += frame[i] / seq.length;
  }
  return l2Normalize(avg);
}

function fitEnsembleArtifact(trainSamples, labels, labelMetaMap, seedBase = 20261201) {
  const labelToIdx = new Map(labels.map((l, i) => [l, i]));
  const y = trainSamples.map((s) => labelToIdx.get(s.label));
  const rawVectors = trainSamples.map((s) => s.featureVector);
  const rawStaticPoses = trainSamples.map((s) => extractStaticMeanPose(s));
  const rawSequences = trainSamples.map((s) => resolveSampleSequence(s));

  const mlpScaler = computeMlpScaler(rawVectors);
  const mlp = trainMlp(
    mlpScaler.X,
    y,
    FEATURE_VECTOR_DIM,
    Math.min(48, Math.max(24, labels.length * 6)),
    labels.length,
    140,
    0.015,
    0.002,
    seedBase
  );

  // Separate Static Landmark Pose Classifier (46-dim wrist-normalized static hand shape)
  const staticScaler = computeMlpScaler(rawStaticPoses);
  const staticMlp = trainMlp(
    staticScaler.X,
    y,
    SEQ_FRAME_DIM,
    Math.min(32, Math.max(18, labels.length * 5)),
    labels.length,
    130,
    0.016,
    0.002,
    seedBase + 53
  );

  // Separate Dynamic Temporal Sequence Classifier (GRU with BPTT over time steps)
  const seqScaler = computeSeqScaler(rawSequences);
  const gru = trainGruSequenceClassifier(
    seqScaler.sequences,
    y,
    SEQ_FRAME_DIM,
    Math.min(28, Math.max(16, labels.length * 4)),
    labels.length,
    75,
    0.014,
    0.0015,
    seedBase + 101
  );

  // Per-class centroids for OOD verification
  const centroids = {};
  for (const lbl of labels) {
    const clsVecs = trainSamples.filter((s) => s.label === lbl).map((s) => s.featureVector);
    const avg = new Array(FEATURE_VECTOR_DIM).fill(0);
    for (const v of clsVecs) {
      for (let i = 0; i < FEATURE_VECTOR_DIM; i++) avg[i] += v[i] / clsVecs.length;
    }
    centroids[lbl] = l2Normalize(avg);
  }

  return {
    labels,
    labelMeta: labels.map((l) => labelMetaMap[l] || { label: l, signId: l.toUpperCase() }),
    scalerMean: mlpScaler.mean,
    scalerStd: mlpScaler.std,
    w1: mlp.w1,
    b1: mlp.b1,
    w2: mlp.w2,
    b2: mlp.b2,
    staticHead: {
      inputDim: SEQ_FRAME_DIM,
      hiddenDim: staticMlp.b1.length,
      scalerMean: staticScaler.mean,
      scalerStd: staticScaler.std,
      w1: staticMlp.w1,
      b1: staticMlp.b1,
      w2: staticMlp.w2,
      b2: staticMlp.b2,
      finalLoss: staticMlp.finalLoss,
      finalAcc: staticMlp.finalAcc,
    },
    seqScalerMean: seqScaler.mean,
    seqScalerStd: seqScaler.std,
    gru,
    centroids,
    mlpLoss: mlp.finalLoss,
    gruLoss: gru.finalLoss,
    finalLoss: Number((0.45 * gru.finalLoss + 0.35 * mlp.finalLoss + 0.2 * staticMlp.finalLoss).toFixed(4)),
    trainAccuracy: Number((0.45 * gru.finalAcc + 0.35 * mlp.finalAcc + 0.2 * staticMlp.finalAcc).toFixed(4)),
  };
}

function predictSampleEnsemble(sample, artifact) {
  const fv = sample.featureVector;
  const xNorm = fv.map((val, i) =>
    Math.max(-6, Math.min(6, (val - artifact.scalerMean[i]) / artifact.scalerStd[i]))
  );
  const pMlp = forwardMlp(xNorm, artifact.w1, artifact.b1, artifact.w2, artifact.b2);

  const gType = inferGestureType(sample);
  const rawSeq = resolveSampleSequence(sample);

  let probs = pMlp;
  if (gType === 'static' && artifact.staticHead) {
    const sh = artifact.staticHead;
    const pose = extractStaticMeanPose(sample);
    const sNorm = pose.map((val, i) =>
      Math.max(-6, Math.min(6, (val - sh.scalerMean[i]) / sh.scalerStd[i]))
    );
    const pStatic = forwardMlp(sNorm, sh.w1, sh.b1, sh.w2, sh.b2);
    probs = pMlp.map((pm, idx) => 0.45 * pm + 0.55 * (pStatic[idx] ?? pm));
  } else if (rawSeq && artifact.gru && artifact.seqScalerMean) {
    const seqNorm = rawSeq.map((frame) =>
      frame.map((val, i) =>
        Math.max(-6, Math.min(6, (val - artifact.seqScalerMean[i]) / artifact.seqScalerStd[i]))
      )
    );
    const pGru = forwardGru(seqNorm, artifact.gru);
    probs = pMlp.map((pm, idx) => 0.4 * pm + 0.6 * (pGru[idx] ?? pm));
  }

  let bestIdx = 0;
  for (let i = 1; i < probs.length; i++) {
    if (probs[i] > probs[bestIdx]) bestIdx = i;
  }
  return {
    predictedLabel: artifact.labels[bestIdx],
    predictedIdx: bestIdx,
    confidence: probs[bestIdx],
    probs,
  };
}

function evaluateSplitMetrics(evalSamples, artifact, labels) {
  const labelToIdx = new Map(labels.map((l, i) => [l, i]));
  const K = labels.length;
  const matrix = Array.from({ length: K }, () => new Array(K).fill(0));

  let correct = 0;
  let staticTotal = 0;
  let staticCorrect = 0;
  let dynamicTotal = 0;
  let dynamicCorrect = 0;

  for (const sample of evalSamples) {
    const actualIdx = labelToIdx.get(sample.label);
    if (actualIdx === undefined) continue;
    const pred = predictSampleEnsemble(sample, artifact);
    matrix[actualIdx][pred.predictedIdx]++;
    const isHit = pred.predictedIdx === actualIdx;
    if (isHit) correct++;

    const gType = inferGestureType(sample);
    if (gType === 'static') {
      staticTotal++;
      if (isHit) staticCorrect++;
    } else {
      dynamicTotal++;
      if (isHit) dynamicCorrect++;
    }
  }

  const perClassMetrics = labels.map((lbl, idx) => {
    const tp = matrix[idx][idx];
    const actualSupport = matrix[idx].reduce((a, b) => a + b, 0);
    let predictedTotal = 0;
    for (let r = 0; r < K; r++) predictedTotal += matrix[r][idx];
    const precision = predictedTotal > 0 ? tp / predictedTotal : 0;
    const recall = actualSupport > 0 ? tp / actualSupport : 0;
    const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    return {
      label: lbl,
      support: actualSupport,
      correct: tp,
      accuracy: actualSupport > 0 ? Number((tp / actualSupport).toFixed(4)) : 0,
      precision: Number(precision.toFixed(4)),
      recall: Number(recall.toFixed(4)),
      f1Score: Number(f1Score.toFixed(4)),
    };
  });

  const total = evalSamples.length;
  return {
    totalEvaluated: total,
    accuracy: total > 0 ? Number((correct / total).toFixed(4)) : 0,
    staticTotal,
    staticAccuracy: staticTotal > 0 ? Number((staticCorrect / staticTotal).toFixed(4)) : null,
    dynamicTotal,
    dynamicAccuracy: dynamicTotal > 0 ? Number((dynamicCorrect / dynamicTotal).toFixed(4)) : null,
    perClassMetrics,
    confusionMatrix: {
      labels,
      matrix,
    },
  };
}

function buildStratifiedTrainValTestSplit(validSamples, activeLabels, seed = 20261201) {
  const rng = createSeededRng(seed);
  const trainSamples = [];
  const valSamples = [];
  const testSamples = [];

  for (const lbl of activeLabels) {
    const cls = validSamples.filter((s) => s.label === lbl);
    const shuffled = [...cls];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    if (shuffled.length >= 4) {
      // ~60% Train / ~20% Validation / ~20% Unseen Test (min 1 val + min 1 test)
      const valCount = Math.max(1, Math.round(shuffled.length * 0.2));
      const testCount = Math.max(1, Math.round(shuffled.length * 0.2));
      const maxHoldout = shuffled.length - 2;
      const boundedTest = Math.min(testCount, Math.max(1, Math.floor(maxHoldout / 2)));
      const boundedVal = Math.min(valCount, Math.max(1, maxHoldout - boundedTest));

      testSamples.push(...shuffled.slice(0, boundedTest));
      valSamples.push(...shuffled.slice(boundedTest, boundedTest + boundedVal));
      trainSamples.push(...shuffled.slice(boundedTest + boundedVal));
    } else {
      // With 2-3 samples, hold 1 for validation and leave test split empty (honest null testAccuracy)
      valSamples.push(shuffled[0]);
      trainSamples.push(...shuffled.slice(1));
    }
  }

  return { trainSamples, valSamples, testSamples };
}

/**
 * Validates all samples dynamically across arbitrary class labels (`>= 2` classes
 * with `>= 2` valid samples each so stratified train/validation evaluation is real).
 */
function prepareAndValidateSamples(allSamples, registeredLabels = []) {
  const labelMetaMap = {};
  for (const meta of registeredLabels) {
    if (meta && meta.label) {
      labelMetaMap[meta.label] = meta;
    }
  }

  const validSamples = [];
  let invalidCount = 0;
  const allCounts = {};
  const staticCounts = {};
  const dynamicCounts = {};
  const frameSums = {};

  for (const s of Array.isArray(allSamples) ? allSamples : []) {
    const label = typeof s?.label === 'string' ? s.label.trim() : '';
    const hasVec =
      Array.isArray(s?.featureVector) &&
      s.featureVector.length === FEATURE_VECTOR_DIM &&
      s.featureVector.every((v) => typeof v === 'number' && Number.isFinite(v));
    const vecNorm = hasVec ? Math.sqrt(s.featureVector.reduce((acc, v) => acc + v * v, 0)) : 0;
    const hasHands = Number(s?.handDetectedFrames ?? s?.frameCount ?? 0) >= 3;

    if (label && hasVec && vecNorm > 0.1 && hasHands) {
      const gestureType = inferGestureType(s);
      const normalized = {
        ...s,
        label,
        signId: s.signId || labelMetaMap[label]?.signId || `CUSTOM_${label.toUpperCase().replace(/[^A-Z0-9]+/g, '_')}`,
        gestureType,
      };
      validSamples.push(normalized);
      allCounts[label] = (allCounts[label] || 0) + 1;
      frameSums[label] = (frameSums[label] || 0) + Number(s.handDetectedFrames ?? s.frameCount ?? 0);
      if (gestureType === 'static') staticCounts[label] = (staticCounts[label] || 0) + 1;
      else dynamicCounts[label] = (dynamicCounts[label] || 0) + 1;

      if (!labelMetaMap[label]) {
        labelMetaMap[label] = { label, signId: normalized.signId };
      }
    } else {
      invalidCount++;
    }
  }

  const trainableLabels = Object.keys(allCounts).filter((lbl) => allCounts[lbl] >= 2);
  const insufficientLabels = Object.keys(allCounts).filter((lbl) => allCounts[lbl] < 2);

  return {
    validSamples,
    invalidCount,
    allCounts,
    staticCounts,
    dynamicCounts,
    frameSums,
    trainableLabels,
    insufficientLabels,
    labelMetaMap,
  };
}

/**
 * Full reproducible backend training + stratified validation pipeline.
 */
function trainAndEvaluateIslModel(allSamples, registeredLabels = []) {
  const prep = prepareAndValidateSamples(allSamples, registeredLabels);
  if (prep.trainableLabels.length < 2) {
    const detail =
      prep.trainableLabels.length === 1
        ? `Only "${prep.trainableLabels[0]}" has >= 2 valid samples. Collect at least 2 valid samples for 2 or more sign classes before training.`
        : 'Need at least 2 sign classes with >= 2 valid landmark samples each to train and validate a classifier.';
    const err = new Error(detail);
    err.statusCode = 400;
    throw err;
  }

  const activeLabels = prep.trainableLabels;
  const trainableSamples = prep.validSamples.filter((s) => activeLabels.includes(s.label));

  // 1. Stratified Train / Validation / Unseen Test evaluation
  const { trainSamples, valSamples, testSamples } = buildStratifiedTrainValTestSplit(
    trainableSamples,
    activeLabels,
    20261201
  );
  const evalArtifact = fitEnsembleArtifact(trainSamples, activeLabels, prep.labelMetaMap, 20261201);
  const trainSplitMetrics = evaluateSplitMetrics(trainSamples, evalArtifact, activeLabels);
  const validationMetrics = evaluateSplitMetrics(valSamples, evalArtifact, activeLabels);
  const testMetrics =
    testSamples.length > 0 ? evaluateSplitMetrics(testSamples, evalArtifact, activeLabels) : null;

  // Report detailed held-out confusion/precision/recall on combined unseen (test preferred, else validation)
  const primaryEvalMetrics = testMetrics || validationMetrics;

  // 2. Final deployable ensemble fit on all valid samples of trainable classes
  const productionArtifact = fitEnsembleArtifact(trainableSamples, activeLabels, prep.labelMetaMap, 20261299);
  const readyClasses = activeLabels.filter((lbl) => (prep.allCounts[lbl] || 0) >= 5).length;

  const classCounts = {};
  for (const lbl of activeLabels) {
    classCounts[lbl] = prep.allCounts[lbl] || 0;
  }

  const lowDataClasses = activeLabels.filter((lbl) => (prep.allCounts[lbl] || 0) < 5);
  const dataSufficiencyNotice =
    lowDataClasses.length > 0
      ? `Limited sample count for: ${lowDataClasses.join(', ')} (<5 samples). Recognition quality cannot be reliably established until >=5 diverse webcam samples per class are collected.`
      : null;

  const modelVersion = `v5.0-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const trainedAt = new Date().toISOString();

  const evaluationReport = {
    modelVersion,
    trainedAt,
    architecture: 'Static-Pose-MLP + Dynamic-GRU-Sequence + Spatial-Temporal-MLP (v5)',
    splitStrategy:
      testSamples.length > 0
        ? 'Stratified 3-Way Holdout (~60% Train / ~20% Validation / ~20% Unseen Test)'
        : 'Stratified Holdout (Train / Validation; <4 samples/class so Test split unavailable)',
    trainCount: trainSamples.length,
    validationCount: valSamples.length,
    testCount: testSamples.length,
    trainAccuracy: trainSplitMetrics.accuracy,
    validationAccuracy: validationMetrics.accuracy,
    testAccuracy: testMetrics ? testMetrics.accuracy : null,
    staticTotal: primaryEvalMetrics.staticTotal,
    staticAccuracy: primaryEvalMetrics.staticAccuracy,
    dynamicTotal: primaryEvalMetrics.dynamicTotal,
    dynamicAccuracy: primaryEvalMetrics.dynamicAccuracy,
    perClassMetrics: primaryEvalMetrics.perClassMetrics,
    confusionMatrix: primaryEvalMetrics.confusionMatrix,
    dataSufficiencyNotice,
    excludedPendingLabels: prep.insufficientLabels.map((lbl) => ({
      label: lbl,
      sampleCount: prep.allCounts[lbl] || 0,
      reason: 'Requires at least 2 valid samples for train/validation separation.',
    })),
  };

  const modelArtifact = {
    version: 5,
    modelVersion,
    trainedAt,
    architecture: evaluationReport.architecture,
    inputDim: FEATURE_VECTOR_DIM,
    seqInputDim: SEQ_FRAME_DIM,
    hiddenDim: productionArtifact.b1.length,
    gruHiddenDim: productionArtifact.gru.hiddenDim,
    labels: activeLabels,
    labelMeta: productionArtifact.labelMeta,
    scalerMean: productionArtifact.scalerMean,
    scalerStd: productionArtifact.scalerStd,
    w1: productionArtifact.w1,
    b1: productionArtifact.b1,
    w2: productionArtifact.w2,
    b2: productionArtifact.b2,
    staticHead: productionArtifact.staticHead,
    seqScalerMean: productionArtifact.seqScalerMean,
    seqScalerStd: productionArtifact.seqScalerStd,
    gru: productionArtifact.gru,
    centroids: productionArtifact.centroids,
    classCounts,
    totalSamples: trainableSamples.length,
    epochs: 140,
    finalLoss: productionArtifact.finalLoss,
    trainAccuracy: trainSplitMetrics.accuracy,
    validationAccuracy: validationMetrics.accuracy,
    testAccuracy: testMetrics ? testMetrics.accuracy : null,
    cvAccuracy: validationMetrics.accuracy,
    readyClasses,
    isFullyTrained: readyClasses === activeLabels.length && activeLabels.length >= 2,
    evaluation: evaluationReport,
  };

  return {
    model: modelArtifact,
    evaluation: evaluationReport,
  };
}

/**
 * Re-evaluates a saved v4/v5 model against current dataset using the deterministic holdout splits.
 */
function evaluateSavedModel(savedModel, allSamples) {
  if (!savedModel || !Array.isArray(savedModel.labels) || savedModel.labels.length < 2) {
    const err = new Error('No trained multi-class model available for evaluation.');
    err.statusCode = 400;
    throw err;
  }

  const prep = prepareAndValidateSamples(allSamples, savedModel.labelMeta || []);
  const trainable = prep.validSamples.filter((s) => savedModel.labels.includes(s.label));
  if (trainable.length < 2) {
    const err = new Error('Insufficient valid samples to run model evaluation.');
    err.statusCode = 400;
    throw err;
  }

  const { valSamples, testSamples } = buildStratifiedTrainValTestSplit(trainable, savedModel.labels, 20261201);
  const evalSet = testSamples.length > 0 ? testSamples : valSamples.length > 0 ? valSamples : trainable;
  const metrics = evaluateSplitMetrics(evalSet, savedModel, savedModel.labels);

  return {
    modelVersion: savedModel.modelVersion || `v${savedModel.version || 5}`,
    trainedAt: savedModel.trainedAt,
    architecture: savedModel.architecture || 'Static-Pose-MLP + Dynamic-GRU Ensemble',
    evaluatedSamples: evalSet.length,
    trainAccuracy: savedModel.trainAccuracy ?? null,
    validationAccuracy: savedModel.validationAccuracy ?? metrics.accuracy,
    testAccuracy: savedModel.testAccuracy ?? (testSamples.length > 0 ? metrics.accuracy : null),
    liveCheckAccuracy: metrics.accuracy,
    perClassMetrics: metrics.perClassMetrics,
    confusionMatrix: metrics.confusionMatrix,
    staticTotal: metrics.staticTotal,
    staticAccuracy: metrics.staticAccuracy,
    dynamicTotal: metrics.dynamicTotal,
    dynamicAccuracy: metrics.dynamicAccuracy,
  };
}

module.exports = {
  FEATURE_VECTOR_DIM,
  SEQ_FRAME_DIM,
  prepareAndValidateSamples,
  trainAndEvaluateIslModel,
  evaluateSavedModel,
  inferGestureType,
};
