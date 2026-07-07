import { useEffect, useMemo, useState } from "react";
import {
  addDoc, collection, deleteDoc, doc, orderBy, query, runTransaction, serverTimestamp, updateDoc,
} from "firebase/firestore";
import { db } from "../firebase";
import { subscribeCollection } from "./subscribe";
import type { Session, SessionDoc, SessionVolunteer } from "./types";

const sessionsCol = collection(db, "sessions");

export function useSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useMemo(() => query(sessionsCol, orderBy("date")), []);

  useEffect(() => {
    setLoading(true);
    return subscribeCollection<SessionDoc>(
      q,
      items => { setSessions(items); setLoading(false); },
      err => { setError(err.message); setLoading(false); }
    );
  }, [q]);

  return { sessions, loading, error };
}

// ── Pure derivations over a live session list — kept out of Firestore so the
// app subscribes once and filters client-side, same shape as the old mock lists. ──
export const sessionsForSchool = (sessions: Session[], schoolId: string) =>
  sessions.filter(s => s.schoolId === schoolId);

export const upcomingSessions = (sessions: Session[]) =>
  sessions.filter(s => s.status === "upcoming");

export const completedSessions = (sessions: Session[]) =>
  sessions.filter(s => s.status === "completed");

export const unstaffedSessions = (sessions: Session[]) =>
  upcomingSessions(sessions).filter(s => s.volunteers.length < s.volunteersNeeded);

export const sessionsClaimedBy = (sessions: Session[], userId: string) =>
  upcomingSessions(sessions).filter(s => s.volunteers.some(v => v.userId === userId));

export const pastSessionsFor = (sessions: Session[], userId: string) =>
  completedSessions(sessions).filter(s => s.volunteers.some(v => v.userId === userId));

export const pendingReportFor = (sessions: Session[], userId: string) =>
  pastSessionsFor(sessions, userId).find(s => s.leads == null) ?? null;

export type NewSession = Omit<SessionDoc, "createdAt" | "updatedAt" | "leads" | "volunteers"> & {
  volunteers?: SessionVolunteer[];
};

export async function addSession(data: NewSession): Promise<string> {
  const ref = await addDoc(sessionsCol, {
    ...data,
    volunteers: data.volunteers ?? [],
    leads: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateSession(id: string, data: Partial<SessionDoc>): Promise<void> {
  await updateDoc(doc(db, "sessions", id), { ...data, updatedAt: serverTimestamp() });
}

export async function deleteSession(id: string): Promise<void> {
  await deleteDoc(doc(db, "sessions", id));
}

export async function claimSession(sessionId: string, volunteer: SessionVolunteer): Promise<void> {
  const ref = doc(db, "sessions", sessionId);
  await runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const current = snap.data() as SessionDoc;
    if (current.volunteers.some(v => v.userId === volunteer.userId)) return;
    if (current.volunteers.length >= current.volunteersNeeded) return;
    tx.update(ref, { volunteers: [...current.volunteers, volunteer], updatedAt: serverTimestamp() });
  });
}

export async function unclaimSession(sessionId: string, userId: string): Promise<void> {
  const ref = doc(db, "sessions", sessionId);
  await runTransaction(db, async tx => {
    const snap = await tx.get(ref);
    if (!snap.exists()) return;
    const current = snap.data() as SessionDoc;
    tx.update(ref, {
      volunteers: current.volunteers.filter(v => v.userId !== userId),
      updatedAt: serverTimestamp(),
    });
  });
}

export async function submitPostSessionReport(sessionId: string, leads: number): Promise<void> {
  await updateDoc(doc(db, "sessions", sessionId), { leads, status: "completed", updatedAt: serverTimestamp() });
}
