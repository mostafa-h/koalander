import type { OccasionSource } from '@/database/repositories/occasionSourceRepository';

import { parseOccasionFile, type OccasionFile } from './occasionFile';

const TIMEOUT_MS = 15_000;
const HOUR = 60 * 60 * 1000;

/** Accepts secure addresses, and plain ones only on this device, for people building a service. Returns null otherwise. */
export function readAddress(typed: string): string | null {
  const text = typed.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.username || url.password || !(isLocal || url.hostname.includes('.'))) return null;
  return url.protocol === 'https:' || (url.protocol === 'http:' && isLocal) ? url.href : null;
}

/** Sends nothing about the person or their calendar: only a plain request for the address. */
export async function fetchOccasions(url: string): Promise<OccasionFile> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { credentials: 'omit', cache: 'no-cache', signal: stop.signal });
    if (!response.ok) throw new Error(`The service answered ${response.status}`);
    return parseOccasionFile(await response.text());
  } finally {
    clearTimeout(timer);
  }
}

/** Services set their own pace. After a failure, waits an hour before trying again. */
export const isDue = ({ url, content, syncedAt, failedAt }: OccasionSource, now: number): boolean =>
  url !== null && now - syncedAt >= content.updateEveryHours * HOUR && (failedAt === null || now - failedAt >= HOUR);
