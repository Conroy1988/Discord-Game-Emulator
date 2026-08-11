export const MAX_ACTIVITY_FIELD_LENGTH = 128;

export function formatElapsed(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;

  return [hours, minutes, seconds].map((value) => String(value).padStart(2, "0")).join(":");
}

export function gameInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .filter((word) => !["the", "of", "and"].includes(word.toLowerCase()));

  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function validateActivityField(value: string): string | null {
  const length = value.trim().length;
  if (length === 0) return null;
  if (length < 2) return "Use at least 2 characters or leave this field blank.";
  if (length > MAX_ACTIVITY_FIELD_LENGTH) {
    return `Keep this field under ${MAX_ACTIVITY_FIELD_LENGTH} characters.`;
  }
  return null;
}

export function formatCatalogAge(updatedAt: number): string {
  if (!updatedAt) return "not yet synced";
  const elapsed = Math.max(0, Date.now() / 1000 - updatedAt);
  if (elapsed < 60) return "just now";
  if (elapsed < 3600) return `${Math.floor(elapsed / 60)}m ago`;
  if (elapsed < 86400) return `${Math.floor(elapsed / 3600)}h ago`;
  return `${Math.floor(elapsed / 86400)}d ago`;
}
