import type { Timestamp } from "firebase/firestore";

// ── Firestore document shapes ───────────────────────────────────────────────
// Mirrors the hardcoded mock data that used to live at the top of App.tsx.
// One normalized `sessions` collection replaces the old SCHOOLS.activeSessions /
// SCHOOLS.pastSessions arrays plus the separate FIND_SESSIONS / V_CLAIMED /
// URGENT_EVENTS / V_PAST mock lists, which were all different views of the
// same underlying "a volunteer session at a school" concept.

export type Role = "admin" | "volunteer";

export interface SchoolDoc {
  name: string;
  district: string;
  county: string;
  zip: string;
  streetAddress: string;
  city: string;
  contactPerson: string;
  phone: string;
  notes: string;
  inPerson: boolean;
  flyers: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SessionVolunteer {
  userId: string;
  name: string;
  phone: string;
}

export interface SessionDoc {
  schoolId: string;
  // Denormalized snapshot of the school at scheduling time, so session cards
  // and the volunteer detail view don't need a join for every render.
  schoolName: string;
  district: string;
  county: string;
  zip: string;
  streetAddress: string;
  city: string;

  name: string; // session title, e.g. "STEM Badge"
  date: string; // ISO date, "2026-07-12"
  startTime: string; // "15:00"
  endTime: string; // "16:00"
  volunteersNeeded: number;
  volunteers: SessionVolunteer[];
  status: "upcoming" | "completed";

  notes: string; // admin setup / logistics instructions
  arrivalSteps: string[]; // volunteer-facing step-by-step arrival instructions
  distanceMi: number | null; // mock distance until real geolocation exists

  leads: number | null; // set once a post-session report is submitted
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SchoolRequestDoc {
  submittedByUserId: string;
  submittedByName: string;
  schoolName: string;
  district: string;
  county: string;
  zip: string;
  notes: string;
  status: "pending" | "reviewed";
  submittedAt: Timestamp | null;
}

export interface PresenceRequestDoc {
  school: string;
  session: string;
  date: string;
  time: string;
  address: string;
  city: string;
  zip: string;
  county: string;
  claimedCount: number;
  status: "open" | "claimed";
  requestedAt: Timestamp | null;
}

export interface NotificationDoc {
  audience: Role;
  type: "reminder" | "unclaimed";
  title: string;
  body: string;
  createdAt: Timestamp | null;
}

export interface UserProfileDoc {
  name: string;
  role: Role;
  initials: string;
  subtitle: string;
  phone: string;
  appNotifications: boolean;
  smsAlerts: boolean;
  radiusMiles: number;
}

// ── App-side shapes (document data + id) ────────────────────────────────────
export type WithId<T> = T & { id: string };
export type School = WithId<SchoolDoc>;
export type Session = WithId<SessionDoc>;
export type SchoolRequest = WithId<SchoolRequestDoc>;
export type PresenceRequest = WithId<PresenceRequestDoc>;
export type Notification = WithId<NotificationDoc>;
export type UserProfile = WithId<UserProfileDoc>;

// The prototype has no real auth yet — these mirror the two mock signed-in
// identities the UI already hardcodes (admin toggle vs volunteer toggle).
export const CURRENT_ADMIN_ID = "sarah-mitchell";
export const CURRENT_VOLUNTEER_ID = "jamie-okafor";
