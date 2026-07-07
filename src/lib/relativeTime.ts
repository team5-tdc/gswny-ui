import type { Timestamp } from "firebase/firestore";

export function formatRelativeTime(ts: Timestamp | null): string {
  if (!ts) return "";
  const diffMs = Date.now() - ts.toMillis();
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return minutes <= 1 ? "Just now" : `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days}d ago`;
}
