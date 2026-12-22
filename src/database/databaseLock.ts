/** Only browsers can open the app twice on the same data; phones never can. */
export async function acquireDatabaseLock(_onWaiting: () => void): Promise<void> {}
