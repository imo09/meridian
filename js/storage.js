/* meridian - archivio dei dati in IndexedDB: database principale, immagini a parte, avvisi tra schede */
(function (M) {
  'use strict';
  const U = M.U;
  const NAME = 'meridian', VERSION = 1;
  let dbp = null;

  function tx(store, mode, fn) {
    return Storage.open().then((idb) => new Promise((res, rej) => {
      const t = idb.transaction(store, mode);
      const out = fn(t.objectStore(store));
      t.oncomplete = () => res(out instanceof IDBRequest ? out.result : out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    }));
  }

  const Storage = {
    ok: false,
    channel: null,

    open() {
      if (dbp) return dbp;
      dbp = new Promise((res, rej) => {
        if (typeof indexedDB === 'undefined') { rej(new Error('IndexedDB non disponibile')); return; }
        const r = indexedDB.open(NAME, VERSION);
        r.onupgradeneeded = () => {
          const idb = r.result;
          if (!idb.objectStoreNames.contains('db')) idb.createObjectStore('db');
          if (!idb.objectStoreNames.contains('assets')) idb.createObjectStore('assets');
        };
        r.onsuccess = () => {
          const idb = r.result;
          /* un'altra scheda chiede di cancellare o aggiornare l'archivio: si chiude la connessione */
          idb.onversionchange = () => { idb.close(); dbp = null; };
          res(idb);
        };
        r.onerror = () => rej(r.error);
        r.onblocked = () => rej(new Error('archivio bloccato da un\'altra scheda'));
      });
      dbp.catch(() => { dbp = null; });
      return dbp;
    },
    available() { return Storage.open().then(() => { Storage.ok = true; return true; }, () => { Storage.ok = false; return false; }); },

    loadDb() { return tx('db', 'readonly', (st) => st.get('main')).then((v) => v || null); },
    saveDb(db) {
      const copy = structuredClone(db);
      return tx('db', 'readwrite', (st) => { st.put(copy, 'main'); }).then(() => {
        const versions = {};
        (copy.projects || []).forEach((p) => { const last = (p.versions || [])[(p.versions || []).length - 1] || {}; versions[p.id] = { version: p.version || 0, by: last.by || '', at: last.at || '' }; });
        if (Storage.channel) { try { Storage.channel.postMessage({ type: 'db-saved', at: copy.meta ? copy.meta.savedAt : U.nowStamp(), versions }); } catch (e) { /* canale chiuso */ } }
        return true;
      });
    },

    putAsset(blob, meta) {
      const id = U.uid('as');
      return tx('assets', 'readwrite', (st) => { st.put({ id, blob, meta: meta || {}, at: U.nowStamp() }, id); }).then(() => id);
    },
    getAsset(id) { return tx('assets', 'readonly', (st) => st.get(id)).then((v) => (v ? v.blob : null)); },
    delAsset(id) { return tx('assets', 'readwrite', (st) => { st.delete(id); }).then(() => true); },

    /* immagini dell'archivio: gli elementi <img data-asset="id"> ricevono il loro indirizzo dopo il disegno */
    urls: {},
    fillImages(root) {
      (root || document).querySelectorAll('img[data-asset]').forEach((img) => {
        const id = img.getAttribute('data-asset');
        if (Storage.urls[id]) { img.src = Storage.urls[id]; return; }
        Storage.getAsset(id).then((b) => { if (b) { Storage.urls[id] = URL.createObjectURL(b); img.src = Storage.urls[id]; } }).catch(() => {});
      });
    }
  };

  if (typeof BroadcastChannel !== 'undefined') Storage.channel = new BroadcastChannel('meridian');
  M.Storage = Storage;
})(window.M = window.M || {});
