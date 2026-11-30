import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";


const STORAGE_DIRECTORY = path.resolve(process.env.FILE_STORAGE_DIR || path.join(process.cwd(), "storage", "uploads"));

function resolveStoragePath(storageKey: string): string {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(storageKey)) {
    throw new Error("Invalid storage key.");
  }

  return path.join(STORAGE_DIRECTORY, storageKey);
}

export async function saveFile(buffer: Buffer): Promise<string> {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new Error("A non-empty file buffer is required.");
  }

  await mkdir(STORAGE_DIRECTORY, { recursive: true });

  const storageKey = randomUUID();
  const filePath = resolveStoragePath(storageKey);

  await writeFile(filePath, buffer, { flag: "wx" });

  return storageKey;
}

export async function getFile(storageKey: string): Promise<Buffer> {
  return readFile(resolveStoragePath(storageKey));
}

export async function deleteFile(storageKey: string): Promise<void> {
  try {
    await unlink(resolveStoragePath(storageKey));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}