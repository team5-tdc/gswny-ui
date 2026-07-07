import { useEffect, useMemo, useState } from "react";
import { addDoc, collection, deleteDoc, doc, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import { subscribeCollection } from "./subscribe";
import type { School, SchoolDoc } from "./types";

const schoolsCol = collection(db, "schools");

export function useSchools() {
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useMemo(() => query(schoolsCol, orderBy("name")), []);

  useEffect(() => {
    setLoading(true);
    return subscribeCollection<SchoolDoc>(
      q,
      items => { setSchools(items); setLoading(false); },
      err => { setError(err.message); setLoading(false); }
    );
  }, [q]);

  return { schools, loading, error };
}

export type NewSchool = Omit<SchoolDoc, "createdAt" | "updatedAt">;

export async function addSchool(data: NewSchool): Promise<string> {
  const ref = await addDoc(schoolsCol, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  return ref.id;
}

export async function updateSchool(id: string, data: Partial<NewSchool>): Promise<void> {
  await updateDoc(doc(db, "schools", id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteSchool(id: string): Promise<void> {
  await deleteDoc(doc(db, "schools", id));
}
