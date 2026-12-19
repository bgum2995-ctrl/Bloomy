// Файлы анализов храним в IndexedDB: localStorage для них слишком мал.
const DB = 'bloomy-files';
const STORE = 'tests';
const PICS = 'pics'; // картинки карты желаний: { id: сфера, blob }

let dbPromise = null;

function open() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 2);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' });
        if (!db.objectStoreNames.contains(PICS)) db.createObjectStore(PICS, { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }
  return dbPromise;
}

async function run(mode, fn, store = STORE) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const req = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = () => reject(tx.error);
  });
}

export const listTests = () => run('readonly', (s) => s.getAll());
export const getTest = (id) => run('readonly', (s) => s.get(id));
export const saveTest = (item) => run('readwrite', (s) => s.put(item));
export const deleteTest = (id) => run('readwrite', (s) => s.delete(id));

export const listPics = () => run('readonly', (s) => s.getAll(), PICS);
export const savePic = (item) => run('readwrite', (s) => s.put(item), PICS);
export const deletePic = (id) => run('readwrite', (s) => s.delete(id), PICS);
