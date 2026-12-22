import { acquireDatabaseLock } from '@/database/databaseLock';
import { openExpoDriver } from '@/database/expoDriver';
import { migrate } from '@/database/migrations';
import { createBackupRepository, type BackupRepository } from '@/database/repositories/backupRepository';
import { createCategoryRepository, type CategoryRepository } from '@/database/repositories/categoryRepository';
import { createEventRepository, type EventRepository } from '@/database/repositories/eventRepository';
import { createOccasionSourceRepository, type OccasionSourceRepository } from '@/database/repositories/occasionSourceRepository';
import { createOccasionRepository, type OccasionRepository } from '@/database/repositories/occasionRepository';
import { createSettingsRepository, type SettingsRepository } from '@/database/repositories/settingsRepository';
import { prepareBrowser } from '@/services/browserSetup';
import { newId } from '@/services/ids';
import type { Settings } from '@/types/settings';

export interface Repositories {
  events: EventRepository;
  categories: CategoryRepository;
  occasions: OccasionRepository;
  occasionSources: OccasionSourceRepository;
  settings: SettingsRepository;
  backup: BackupRepository;
}

const KEEP_REMOVED_MS = 30 * 24 * 60 * 60 * 1000;

export async function openRepositories(onWaiting: () => void): Promise<{ repositories: Repositories; settings: Settings }> {
  await acquireDatabaseLock(onWaiting);
  const driver = await openExpoDriver();
  await driver.exec('PRAGMA foreign_keys = ON');
  await migrate(driver);
  const repositories: Repositories = {
    events: createEventRepository(driver, newId),
    categories: createCategoryRepository(driver, newId),
    occasions: createOccasionRepository(driver, newId),
    occasionSources: createOccasionSourceRepository(driver, newId),
    settings: createSettingsRepository(driver),
    backup: createBackupRepository(driver),
  };
  await repositories.events.purgeRemoved(Date.now() - KEEP_REMOVED_MS);
  void prepareBrowser();
  return { repositories, settings: await repositories.settings.load() };
}
