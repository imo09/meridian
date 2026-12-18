/* meridian - archivio dei dati in IndexedDB: database, immagini e avvisi tra le schede aperte */
(function (M) {
  'use strict';
  const U = M.U;
  const NAME = 'meridian', VER = 1;
  let opening = null;
  const urls = {};

  /* richiesta IndexedDB come Promise */
  const req = (q) => new Promise((res, rej) => { q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });

  const Storage = {
    channel: typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('meridian') : null,

    available() { try { return typeof indexedDB !== 'undefined' && !!indexedDB; } catch (e) { return false; } },

    open() {
      if (!opening) {
        opening = new Promise((res, rej) => {
          if (!Storage.available()) { rej(new Error('IndexedDB non disponibile')); return; }
          const q = indexedDB.open(NAME, VER);
          q.onupgradeneeded = () => {
            const d = q.result;
            if (!d.objectStoreNames.contains('db')) d.createObjectStore('db');
            if (!d.objectStoreNames.contains('assets')) d.createObjectStore('assets');
          };
          q.onsuccess = () => { const d = q.result; d.onversionchange = () => { d.close(); opening = null; }; res(d); };
          q.onerror = () => rej(q.error);
          q.onblocked = () => rej(new Error('IndexedDB bloccato'));
        });
        opening.catch(() => { opening = null; });
      }
      return opening;
    },

    async loadDb() {
      const d = await Storage.open();
      const v = await req(d.transaction('db', 'readonly').objectStore('db').get('main'));
      return v || null;
    },

    /* salva una copia del database e avvisa le altre schede */
    async saveDb(db) {
      const copy = structuredClone(db);
      const d = await Storage.open();
      await new Promise((res, rej) => {
        const tx = d.transaction('db', 'readwrite');
        tx.objectStore('db').put(copy, 'main');
        tx.oncomplete = () => res();
        tx.onerror = tx.onabort = () => rej(tx.error);
      });
      if (Storage.channel) {
        const versions = {};
        (copy.projects || []).forEach((p) => { const last = (p.versions || [])[(p.versions || []).length - 1] || {}; versions[p.id] = { version: p.version || 0, by: last.by, at: last.at }; });
        try { Storage.channel.postMessage({ type: 'db-saved', at: U.nowStamp(), versions }); } catch (e) { /* */ }
      }
      return true;
    },

    /* immagini e altri file: restituisce l'id */
    async putAsset(blob, meta) {
      const id = U.uid('as');
      const d = await Storage.open();
      await req(d.transaction('assets', 'readwrite').objectStore('assets').put({ id, blob, meta: meta || {}, at: U.nowStamp() }, id));
      return id;
    },
    async getAsset(id) {
      const d = await Storage.open();
      const v = await req(d.transaction('assets', 'readonly').objectStore('assets').get(id));
      return v ? v.blob : null;
    },
    async delAsset(id) {
      const d = await Storage.open();
      await req(d.transaction('assets', 'readwrite').objectStore('assets').delete(id));
      if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
      return true;
    },

    /* riempie le immagini con data-asset dentro root */
    fillImages(root) {
      (root || document).querySelectorAll('img[data-asset]:not([src])').forEach((img) => {
        const id = img.getAttribute('data-asset');
        if (urls[id]) { img.src = urls[id]; return; }
        Storage.getAsset(id).then((b) => { if (b) { urls[id] = urls[id] || URL.createObjectURL(b); img.src = urls[id]; } }).catch(() => {});
      });
    }
  };

  M.Storage = Storage;
})(window.M = window.M || {});
