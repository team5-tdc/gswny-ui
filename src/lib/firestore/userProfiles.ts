import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "../firebase";
import type { UserProfile, UserProfileDoc } from "./types";

export function useUserProfile(id: string) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    return onSnapshot(
      doc(db, "userProfiles", id),
      snap => {
        setProfile(snap.exists() ? { id: snap.id, ...(snap.data() as UserProfileDoc) } : null);
        setLoading(false);
      },
      err => { setError(err.message); setLoading(false); }
    );
  }, [id]);

  return { profile, loading, error };
}

export async function updateUserProfile(id: string, data: Partial<UserProfileDoc>): Promise<void> {
  await updateDoc(doc(db, "userProfiles", id), data);
}
