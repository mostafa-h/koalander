import { File, Paths } from 'expo-file-system';
import { shareAsync } from 'expo-sharing';

/** Hands the file to the system share sheet, where it can be saved or sent. */
export async function saveTextFile(name: string, text: string, dialogTitle: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(text);
  await shareAsync(file.uri, { mimeType: 'application/json', dialogTitle });
}

/** Returns null when the person cancels. */
export async function pickTextFile(): Promise<string | null> {
  const picked = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', 'application/octet-stream'] });
  return picked.canceled ? null : picked.result.text();
}
