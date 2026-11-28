// Optional Origin Private File System helpers for large temporary files. Always feature-detected.

interface OPFSManager {
  getDirectory?: () => Promise<FileSystemDirectoryHandle>;
}

const manager = (): OPFSManager | undefined =>
  typeof navigator === 'undefined'
    ? undefined
    : (navigator.storage as unknown as OPFSManager | undefined);

export const opfsSupported = (): boolean => typeof manager()?.getDirectory === 'function';

const rootDir = async (): Promise<FileSystemDirectoryHandle> => {
  const getDirectory = manager()?.getDirectory;
  if (!getDirectory) throw new Error('OPFS is not available.');
  return getDirectory.call(manager());
};

const tmpDir = async (): Promise<FileSystemDirectoryHandle> =>
  (await rootDir()).getDirectoryHandle('tmp', { create: true });

export async function writeTemp(name: string, blob: Blob): Promise<boolean> {
  if (!opfsSupported()) return false;
  try {
    const file = await (await tmpDir()).getFileHandle(name, { create: true });
    if (!file.createWritable) return false; // not available on every browser
    const writable = await file.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export async function readTemp(name: string): Promise<File | null> {
  try {
    return await (await (await tmpDir()).getFileHandle(name)).getFile();
  } catch {
    return null;
  }
}

export async function removeTemp(name: string): Promise<void> {
  try {
    await (await tmpDir()).removeEntry(name);
  } catch {
    // gone already
  }
}

export async function clearTemp(): Promise<void> {
  if (!opfsSupported()) return;
  try {
    await (await rootDir()).removeEntry('tmp', { recursive: true });
  } catch {
    // none
  }
}
