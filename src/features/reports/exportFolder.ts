import * as SecureStore from "expo-secure-store";
import { Directory, File } from "expo-file-system";

const KEY = "kiwi_export_dir"; // not a secret, just remembered here

export async function getExportDir(): Promise<Directory | null> {
  const uri = await SecureStore.getItemAsync(KEY);
  return uri ? new Directory(uri) : null;
}

export function dirLabel(dir: Directory): string {
  try {
    return dir.name || "chosen folder";
  } catch {
    return "chosen folder";
  }
}

// Opens Android's folder picker and remembers the choice.
// If the user closes the picker, this throws (callers ignore "cancel").
export async function chooseExportDir(): Promise<Directory> {
  const dir = await Directory.pickDirectoryAsync();
  await SecureStore.setItemAsync(KEY, dir.uri);
  return dir;
}

// Copies a PDF into the folder. A same-named older copy is replaced,
// so the folder doesn't fill up with "name (1).pdf" files.
export async function exportToFolder(source: File, dir: Directory, fileName: string) {
  try {
    for (const entry of dir.list()) {
      if (entry instanceof File && entry.name === fileName) entry.delete();
    }
  } catch {
    // if the folder can't be listed we still try to create the file below
  }
  const target = dir.createFile(fileName, "application/pdf");
  target.write(await source.bytes());
}