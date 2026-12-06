// Each page's audio on disk (IndexedDB), so it outlives a restart. A clip's key is
// [page URL without #hash, voice|speed|text].

const DB_NAME = 'read-aloud';
const STORE = 'clips';

let opening = null;
const db = () => {
  opening ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: ['page', 'key'] });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return opening;
};

const done = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const objects = async (mode = 'readonly') => (await db()).transaction(STORE, mode).objectStore(STORE);

// Every key of one page: [page] sorts before [page, any string], and an array
// sorts after every string.
const pageRange = (page) => IDBKeyRange.bound([page], [page, []]);

export const get = async (page, key) => (await done((await objects()).get([page, key])))?.mp3 ?? null;

export const put = async (page, key, mp3) => done((await objects('readwrite')).put({ page, key, mp3 }));

export const count = async (page) => done((await objects()).count(pageRange(page)));

export const forget = async (page) => done((await objects('readwrite')).delete(pageRange(page)));

// The pages that have audio, skipping over each page's clips.
export const pages = async () => {
  const cursor = (await objects()).openKeyCursor();
  const found = [];
  return new Promise((resolve, reject) => {
    cursor.onsuccess = () => {
      const at = cursor.result;
      if (!at) return resolve(found);
      const [page] = at.key;
      found.push(page);
      at.continue([page, []]);
    };
    cursor.onerror = () => reject(cursor.error);
  });
};
