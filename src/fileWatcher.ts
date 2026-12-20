// Handed over on globalThis for the same reason as the markdown renderer (see markdown.ts).
const NOTIFIER_KEY = Symbol.for('seamas.fileChangeNotifier');

type FileChange = 'add' | 'unlink';
type FileChangeNotifier = (change: FileChange, path: string) => void;
type GlobalWithNotifier = typeof globalThis & { [NOTIFIER_KEY]?: FileChangeNotifier };

export const storeFileChangeNotifier = (notifier: FileChangeNotifier) => {
  (globalThis as GlobalWithNotifier)[NOTIFIER_KEY] = notifier;
};

// Vite only serves a new file in public/ once its watcher reports it, which can lag behind
// the write, so Seamas reports its own uploads and deletes right away.
export const notifyFileChange = (change: FileChange, path: string) => {
  (globalThis as GlobalWithNotifier)[NOTIFIER_KEY]?.(change, path);
};
