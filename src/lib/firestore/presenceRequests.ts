import { useEffect, useMemo, useState } from "react";
import { collection, doc, increment, orderBy, query, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { subscribeCollection } from "./subscribe";
import type { PresenceRequest, PresenceRequestDoc } from "./types";

const presenceCol = collection(db, "presenceRequests");

export function usePresenceRequests() {
  const [requests, setRequests] = useState<PresenceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useMemo(() => query(presenceCol, orderBy("requestedAt", "desc")), []);

  useEffect(() => {
    setLoading(true);
    return subscribeCollection<PresenceRequestDoc>(
      q,
      items => { setRequests(items); setLoading(false); },
      err => { setError(err.message); setLoading(false); }
    );
  }, [q]);

  return { requests, loading, error };
}

export async function claimPresenceRequest(id: string): Promise<void> {
  await updateDoc(doc(db, "presenceRequests", id), { claimedCount: increment(1), status: "claimed" });
}
