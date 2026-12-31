// Also called by the shared sign-out paths. Only the Studio database is removed.
export const studioDB = "landwolf-studio";

export function wipeStudio(): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(studioDB);
      request.onsuccess = () => resolve(true);
      request.onerror = () => resolve(false);
      request.onblocked = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}
