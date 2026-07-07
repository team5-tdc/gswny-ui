import { onSnapshot, type DocumentData, type Query } from "firebase/firestore";
import type { WithId } from "./types";

export function subscribeCollection<T>(
  q: Query<DocumentData>,
  onData: (items: WithId<T>[]) => void,
  onError?: (err: Error) => void
) {
  return onSnapshot(
    q,
    snapshot => onData(snapshot.docs.map(d => ({ id: d.id, ...(d.data() as T) }))),
    err => onError?.(err)
  );
}
