export type SqlValue = string | number | null;

/** The small part of SQLite the app relies on, so repositories can run on any engine. */
export interface SqlDriver {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  all<T>(sql: string, params?: SqlValue[]): Promise<T[]>;
  first<T>(sql: string, params?: SqlValue[]): Promise<T | null>;
  /** Commits when `work` resolves and rolls back when it throws. Use only the driver passed in. */
  transaction<T>(work: (tx: SqlDriver) => Promise<T>): Promise<T>;
}

export type RawDriver = Omit<SqlDriver, 'transaction'>;

/**
 * Runs statements one at a time. All callers share one connection, so without this a
 * query issued during a transaction would silently become part of it.
 */
export function createDriver(raw: RawDriver): SqlDriver {
  let tail: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(job: () => Promise<T>): Promise<T> => {
    const result = tail.then(job);
    tail = result.catch(() => undefined);
    return result;
  };

  const inTransaction: SqlDriver = {
    exec: (sql) => raw.exec(sql),
    run: (sql, params) => raw.run(sql, params),
    all: (sql, params) => raw.all(sql, params),
    first: (sql, params) => raw.first(sql, params),
    transaction: (work) => work(inTransaction),
  };

  return {
    exec: (sql) => enqueue(() => raw.exec(sql)),
    run: (sql, params) => enqueue(() => raw.run(sql, params)),
    all: (sql, params) => enqueue(() => raw.all(sql, params)),
    first: (sql, params) => enqueue(() => raw.first(sql, params)),
    transaction: (work) =>
      enqueue(async () => {
        await raw.exec('BEGIN IMMEDIATE');
        try {
          const result = await work(inTransaction);
          await raw.exec('COMMIT');
          return result;
        } catch (error) {
          await raw.exec('ROLLBACK');
          throw error;
        }
      }),
  };
}
