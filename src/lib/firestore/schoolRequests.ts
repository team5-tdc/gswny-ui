import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, doc, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { subscribeCollection } from "./subscribe";
import type { SchoolRequest, SchoolRequestDoc } from "./types";

const requestsCol = collection(db, "schoolRequests");

export function useSchoolRequests() {
  const [requests, setRequests] = useState<SchoolRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useMemo(() => query(requestsCol, orderBy("submittedAt", "desc")), []);

  useEffect(() => {
    setLoading(true);
    return subscribeCollection<SchoolRequestDoc>(
      q,
      items => { setRequests(items); setLoading(false); },
      err => { setError(err.message); setLoading(false); }
    );
  }, [q]);

  return { requests, loading, error };
}

export type NewSchoolRequest = Omit<SchoolRequestDoc, "submittedAt" | "status">;

export async function addSchoolRequest(data: NewSchoolRequest): Promise<string> {
  const ref = await addDoc(requestsCol, { ...data, status: "pending", submittedAt: serverTimestamp() });
  return ref.id;
}

export async function markSchoolRequestReviewed(id: string): Promise<void> {
  await updateDoc(doc(db, "schoolRequests", id), { status: "reviewed" });
}
