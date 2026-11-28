// Tracks every Blob URL so none leak. Group by owner (e.g. a page) and revoke when it unmounts.
const owners = new Map<string, Set<string>>();

export function createUrl(blob: Blob, owner = 'global'): string {
  const url = URL.createObjectURL(blob);
  const group = owners.get(owner) ?? new Set<string>();
  group.add(url);
  owners.set(owner, group);
  return url;
}

export function revokeUrl(url: string): void {
  URL.revokeObjectURL(url);
  owners.forEach((urls) => urls.delete(url));
}

export function revokeOwner(owner: string): void {
  owners.get(owner)?.forEach((url) => URL.revokeObjectURL(url));
  owners.delete(owner);
}

export function revokeAll(): void {
  owners.forEach((urls) => urls.forEach((url) => URL.revokeObjectURL(url)));
  owners.clear();
}
