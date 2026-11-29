// ELARIS Offline Learning IndexedDB Service
// Stores downloaded learning materials locally for genuine offline access (BPL-Free)

export interface OfflineResourceItem {
  id: string;
  title: string;
  subject: string;
  category: string;
  format: string;
  fileSize: string;
  faculty: string;
  durationOrPages: string;
  description: string;
  downloadUrl: string;
  contentPayload: string;
  bplEligibleOnly?: boolean;
  downloadedAt?: string;
  readProgressPercent?: number;
  lastReadAt?: string;
  syncStatus?: 'synced' | 'pending';
  fileDataBlob?: string; // base64 representation of offline cached payload
}

const DB_NAME = 'elaris_offline_learning_db';
const DB_VERSION = 1;
const STORE_NAME = 'downloaded_resources';

class OfflineStorageService {
  private dbPromise: Promise<IDBDatabase> | null = null;

  private getDB(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (typeof window === 'undefined' || !window.indexedDB) {
        return reject(new Error('IndexedDB is not supported on this browser'));
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('category', 'category', { unique: false });
          store.createIndex('subject', 'subject', { unique: false });
          store.createIndex('downloadedAt', 'downloadedAt', { unique: false });
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(request.error);
      };
    });

    return this.dbPromise;
  }

  // 1. Get all downloaded resources (strictly deduplicated by unique ID)
  async getAllDownloaded(): Promise<OfflineResourceItem[]> {
    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.getAll();

        request.onsuccess = () => {
          const raw = request.result || [];
          // Deduplicate by id
          const map = new Map<string, OfflineResourceItem>();
          raw.forEach((item: OfflineResourceItem) => {
            if (item && item.id && !map.has(item.id)) {
              map.set(item.id, item);
            }
          });
          resolve(Array.from(map.values()));
        };

        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn('[OfflineStorage] Failed to read IndexedDB:', err);
      return [];
    }
  }

  // 2. Check if a resource is downloaded
  async isDownloaded(id: string): Promise<boolean> {
    try {
      const item = await this.getById(id);
      return !!item;
    } catch {
      return false;
    }
  }

  // 3. Get single resource by ID
  async getById(id: string): Promise<OfflineResourceItem | null> {
    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const request = store.get(id);

        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.warn(`[OfflineStorage] Failed to fetch item ${id}:`, err);
      return null;
    }
  }

  // 4. Save resource to IndexedDB
  async saveResource(resource: OfflineResourceItem): Promise<boolean> {
    try {
      const db = await this.getDB();
      const payload: OfflineResourceItem = {
        ...resource,
        downloadedAt: resource.downloadedAt || new Date().toISOString(),
        readProgressPercent: resource.readProgressPercent ?? 0,
        syncStatus: resource.syncStatus || 'synced',
        lastReadAt: new Date().toISOString(),
      };

      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(payload);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.error('[OfflineStorage] Error saving resource to IndexedDB:', err);
      return false;
    }
  }

  // 5. Update learning & reading progress for an offline resource
  async updateProgress(id: string, progressPercent: number): Promise<boolean> {
    try {
      const db = await this.getDB();
      const existing = await this.getById(id);
      if (!existing) return false;

      existing.readProgressPercent = Math.min(100, Math.max(0, progressPercent));
      existing.lastReadAt = new Date().toISOString();
      existing.syncStatus = 'pending'; // Needs cloud sync

      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(existing);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.error('[OfflineStorage] Error updating progress in IndexedDB:', err);
      return false;
    }
  }

  // 6. Mark item as synced with cloud server
  async markSynced(id: string): Promise<boolean> {
    try {
      const db = await this.getDB();
      const existing = await this.getById(id);
      if (!existing) return false;

      existing.syncStatus = 'synced';

      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.put(existing);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      return false;
    }
  }

  // 7. Delete downloaded resource from IndexedDB
  async deleteResource(id: string): Promise<boolean> {
    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.delete(id);

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      console.error('[OfflineStorage] Error deleting resource:', err);
      return false;
    }
  }

  // 8. Delete all local downloaded resources
  async clearAll(): Promise<boolean> {
    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const request = store.clear();

        request.onsuccess = () => resolve(true);
        request.onerror = () => reject(request.error);
      });
    } catch (err) {
      return false;
    }
  }

  // 9. Storage statistics
  async getStorageStats(): Promise<{ count: number; totalSizeMB: string }> {
    const items = await this.getAllDownloaded();
    let totalMB = 0;
    items.forEach((item) => {
      const match = item.fileSize?.match(/([\d.]+)\s*MB/i);
      if (match) {
        totalMB += parseFloat(match[1]);
      } else {
        totalMB += 8.0;
      }
    });

    return {
      count: items.length,
      totalSizeMB: totalMB.toFixed(1) + ' MB',
    };
  }
}

export const offlineStorageService = new OfflineStorageService();
