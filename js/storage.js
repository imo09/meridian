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
      if (!Storage._protectAsked) Storage.protect();
      return true;
    },

    /* ---------- protezione dei dati ---------- */
    persisted: null, estimate: null, _protectAsked: false,
    /* chiede al browser di non cancellare i dati per fare spazio; una volta per avvio, e mai se già concesso */
    async protect(force) {
      Storage._protectAsked = true;
      const st = typeof navigator !== 'undefined' && navigator.storage;
      try {
        if (st && st.persisted) Storage.persisted = await st.persisted();
        if (st && st.persist && (!Storage.persisted || force)) Storage.persisted = await st.persist();
      } catch (e) { /* il browser non lo permette */ }
      await Storage.info();
      return Storage.persisted;
    },
    /* spazio usato e disponibile: { persisted, usage, quota } (valori null se il browser non li dà) */
    async info() {
      const st = typeof navigator !== 'undefined' && navigator.storage;
      try { if (st && st.estimate) { const e = await st.estimate(); Storage.estimate = { usage: e.usage || 0, quota: e.quota || 0 }; } } catch (e) { /* */ }
      try { if (st && st.persisted && Storage.persisted === null) Storage.persisted = await st.persisted(); } catch (e) { /* */ }
      return { persisted: Storage.persisted, usage: Storage.estimate ? Storage.estimate.usage : null, quota: Storage.estimate ? Storage.estimate.quota : null };
    },
    /* promemoria: backup più vecchio dell'intervallo scelto con immissioni nel frattempo; spazio oltre l'80% */
    reminders(db) {
      const out = [];
      const every = Number(M.Store.pref('backup.every') === undefined ? 14 : M.Store.pref('backup.every'));
      const last = db.meta && db.meta.lastBackupAt;
      if (every > 0) {
        const old = !last || (Date.now() - Date.parse(last)) > every * 86400000;
        const changed = (db.projects || []).some((p) => (p.log || []).some((l) => !last || l.at > last));
        if (old && changed) out.push({ kind: 'backup', title: 'Backup consigliato', text: last ? 'Ultimo backup ' + U.fts(last) + '; da allora ci sono modifiche.' : 'Non hai ancora esportato un backup e ci sono modifiche.' });
      }
      const e = Storage.estimate;
      if (e && e.quota && e.usage / e.quota > 0.8) out.push({ kind: 'space', title: 'Spazio del browser quasi pieno', text: 'Usato ' + U.num(e.usage / 1048576) + ' MB di ' + U.num(e.quota / 1048576) + ' MB.' });
      return out;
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

    /* immagini per il backup: { id: { type, meta, data (base64) } } degli id indicati che esistono nell'archivio */
    async packAssets(ids) {
      const out = {};
      const d = await Storage.open();
      for (const id of ids || []) {
        const v = await req(d.transaction('assets', 'readonly').objectStore('assets').get(id));
        if (!v || !v.blob) continue;
        const bytes = new Uint8Array(await v.blob.arrayBuffer());
        let bin = '';
        for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
        out[id] = { type: v.blob.type || '', meta: v.meta || {}, data: btoa(bin) };
      }
      return out;
    },
    /* rimette le immagini di un backup con il loro id; restituisce quante */
    async unpackAssets(map) {
      const ids = Object.keys(map || {});
      if (!ids.length) return 0;
      const d = await Storage.open();
      let n = 0;
      for (const id of ids) {
        const a = map[id];
        if (!a || typeof a.data !== 'string') continue;
        const bin = atob(a.data);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: a.type || '' });
        await req(d.transaction('assets', 'readwrite').objectStore('assets').put({ id, blob, meta: a.meta || {}, at: U.nowStamp() }, id));
        if (urls[id]) { URL.revokeObjectURL(urls[id]); delete urls[id]; }
        n++;
      }
      return n;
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
