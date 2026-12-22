import { languages, type Language } from '@/i18n/language';
import type { Category } from '@/types/event';

type Starter = keyof Language['t']['starters'];

/** Shows a starter category in the current language, unless it has been given another name. */
export function translateStarter(category: Category, language: Language): Category {
  const key = category.id.replace('starter-', '') as Starter;
  if (!category.id.startsWith('starter-') || !(key in language.t.starters)) return category;
  const isUnchanged = Object.values(languages).some((other) => other.t.starters[key] === category.name);
  return isUnchanged ? { ...category, name: language.t.starters[key] } : category;
}
