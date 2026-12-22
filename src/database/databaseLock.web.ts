const LOCK_NAME = 'koalander-database';

/**
 * SQLite's browser storage allows a single open connection, so a second tab would fail.
 * The lock is held until this tab closes; a waiting tab then takes over by itself.
 */
export function acquireDatabaseLock(onWaiting: () => void): Promise<void> {
  const hold = () => new Promise<never>(() => undefined);
  return new Promise((resolve, reject) => {
    navigator.locks
      .request(LOCK_NAME, { ifAvailable: true }, (lock) => {
        if (lock) {
          resolve();
          return hold();
        }
        onWaiting();
        navigator.locks
          .request(LOCK_NAME, () => {
            resolve();
            return hold();
          })
          .catch(reject);
        return undefined;
      })
      .catch(reject);
  });
}
