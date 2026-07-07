#!/usr/bin/env node
// One-time / idempotent seed script — pushes the GSWNY Hub prototype's former
// hardcoded mock data (SCHOOLS, FIND_SESSIONS, V_CLAIMED, V_PAST, etc. from
// App.tsx) into Firestore under the new normalized schema. Safe to re-run:
// every document uses a deterministic id derived from its natural key, so
// re-seeding upserts instead of duplicating.
//
// Usage:
//   npm run seed          -> seeds the local Firestore emulator (default)
//   npm run seed:prod     -> seeds a real Firebase project. Needs credentials:
//                            either `gcloud auth application-default login`
//                            or a GOOGLE_APPLICATION_CREDENTIALS service account key.

import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { homedir } from "node:os";
import path from "node:path";

function loadEnvFile(path) {
  if (!existsSync(path)) return {};
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    out[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
  }
  return out;
}

const useEmulator = !process.argv.includes("--prod");
const envFile = loadEnvFile(fileURLToPath(new URL(useEmulator ? "../.env.local" : "../.env", import.meta.url)));
const projectId = process.env.FIREBASE_PROJECT_ID || envFile.VITE_FIREBASE_PROJECT_ID || "demo-gswny-hub";

if (useEmulator) {
  if (!process.env.FIRESTORE_EMULATOR_HOST) process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
  console.log(`Seeding Firestore EMULATOR (project "${projectId}") at ${process.env.FIRESTORE_EMULATOR_HOST}`);
} else {
  const adcPath = process.platform === "win32"
    ? path.join(process.env.APPDATA ?? "", "gcloud", "application_default_credentials.json")
    : path.join(homedir(), ".config", "gcloud", "application_default_credentials.json");
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS && !existsSync(adcPath)) {
    console.error("No credentials found. Run `gcloud auth application-default login`, or set GOOGLE_APPLICATION_CREDENTIALS to a service account key JSON.");
    process.exit(1);
  }
  console.log(`Seeding PRODUCTION Firestore project "${projectId}" — this writes real data.`);
}

initializeApp({ projectId });
const db = getFirestore();

const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hoursAgo = h => Timestamp.fromDate(new Date(Date.now() - h * 3600_000));
const atNoon = iso => Timestamp.fromDate(new Date(`${iso}T12:00:00`));

// ── Schools ──────────────────────────────────────────────────────────────
// The first five are the original directory (SCHOOLS). The rest were only
// ever referenced by name in the old FIND_SESSIONS / PRESENCE_REQUESTS /
// V_PAST mock lists — added here as real directory rows so every session
// below can carry a proper schoolId foreign key.
const SCHOOLS = [
  { name: "Pine Ridge Elementary", district: "Buffalo Public Schools", county: "Erie", zip: "14201",
    streetAddress: "1425 Maple Ridge Drive", city: "Buffalo", contactPerson: "Marisol Vega", phone: "(716) 555-0184",
    notes: "Use the main entrance on Maple Ridge Drive and check in at the front office before setup.",
    inPerson: true, flyers: true },
  { name: "Lakeside Middle School", district: "Niagara Falls City SD", county: "Niagara", zip: "14301",
    streetAddress: "218 Lakeview Avenue", city: "Niagara Falls", contactPerson: "Denise Hart", phone: "(716) 555-0142",
    notes: "Visitor parking is near Door B. The office prefers arrival 20 minutes before dismissal.",
    inPerson: true, flyers: false },
  { name: "Clearwater Academy", district: "Buffalo City SD", county: "Erie", zip: "14215",
    streetAddress: "873 Clearwater Boulevard", city: "Cheektowaga", contactPerson: "Tanya Brooks", phone: "(716) 555-0177",
    notes: "Enter through Door C by the visitor lot. Sessions usually meet in the art room or cafeteria.",
    inPerson: false, flyers: true },
  { name: "Valley View K-8", district: "Jamestown Public Schools", county: "Chautauqua", zip: "14701",
    streetAddress: "64 Valley View Road", city: "Jamestown", contactPerson: "Kelli Morris", phone: "(716) 555-0129",
    notes: "Check in at reception, then wait for the after-school coordinator to escort volunteers.",
    inPerson: true, flyers: true },
  { name: "Maple Grove Elem.", district: "Buffalo Public Schools", county: "Erie", zip: "14220",
    streetAddress: "332 Elm Street", city: "Buffalo", contactPerson: "Renee Ellis", phone: "(716) 555-0198",
    notes: "Flyers should be delivered to the front office. In-person sessions use the cafeteria.",
    inPerson: true, flyers: true },
  { name: "Summit Hills Middle", district: "Amherst Central SD", county: "Erie", zip: "14226",
    streetAddress: "891 Summit Avenue", city: "Amherst", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
  { name: "Forest Park Elem.", district: "Williamsville Central SD", county: "Erie", zip: "14221",
    streetAddress: "215 Forest Drive", city: "Williamsville", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
  { name: "Harbor View Academy", district: "Niagara Falls City SD", county: "Niagara", zip: "14304",
    streetAddress: "Address pending", city: "Niagara Falls", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
  { name: "East Aurora Elementary", district: "East Aurora UFSD", county: "Erie", zip: "14052",
    streetAddress: "Address pending", city: "East Aurora", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
  { name: "Springville Middle", district: "Springville-Griffith Institute CSD", county: "Erie", zip: "14141",
    streetAddress: "Address pending", city: "Springville", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
  { name: "Hamburg K-8", district: "Hamburg CSD", county: "Erie", zip: "14075",
    streetAddress: "Address pending", city: "Hamburg", contactPerson: "Contact pending", phone: "Phone pending",
    notes: "Notes and arrival instructions pending.", inPerson: false, flyers: false },
];

const schoolId = name => slug(name);
const bySchool = name => SCHOOLS.find(s => s.name === name);

function volunteer(name, phone) {
  return { userId: slug(name), name, phone };
}

// ── Sessions ─────────────────────────────────────────────────────────────
// One normalized list replaces the old activeSessions/pastSessions arrays
// plus the separate FIND_SESSIONS / V_CLAIMED / URGENT_EVENTS / V_PAST mocks,
// which were duplicate views of the same sessions. `arrivalSteps` carries the
// richer step-by-step directions that used to live only in V_CLAIMED.
const SESSIONS = [
  // Pine Ridge Elementary
  { school: "Pine Ridge Elementary", name: "Brownie Intro", date: "2026-07-12", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [], status: "upcoming", distanceMi: 3.8,
    notes: "First-time recruitment session for incoming Brownies.", arrivalSteps: [] },
  { school: "Pine Ridge Elementary", name: "STEM Badge", date: "2026-07-28", startTime: "15:30", endTime: "16:30",
    volunteersNeeded: 1, volunteers: [volunteer("Sarah Mitchell", "(716) 555-0118")], status: "upcoming", distanceMi: null,
    notes: "STEM badge workshop in Room 214.",
    arrivalSteps: [
      "Enter through the main front entrance on Maple Ridge Drive.",
      "Check in at the front office and present a valid photo ID.",
      "You will receive a visitor badge — wear it at all times during your visit.",
      "Proceed to Room 214 on the second floor via the left stairwell.",
      "Session setup begins at 3:15 PM; arrive at least 15 minutes early.",
      "All activity materials will be provided. Do not bring outside food or promotional items.",
    ] },
  { school: "Pine Ridge Elementary", name: "Daisy Meet & Greet", date: "2026-06-14", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 8 },
  { school: "Pine Ridge Elementary", name: "Badge Workshop", date: "2026-05-30", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Alex Rivera", "(716) 555-0151")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 12 },
  { school: "Pine Ridge Elementary", name: "Troop Info Session", date: "2026-04-18", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Sam Torres", "(716) 555-0146")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 6 },

  // Lakeside Middle School
  { school: "Lakeside Middle School", name: "STEM Badge", date: "2026-07-15", startTime: "14:00", endTime: "15:00",
    volunteersNeeded: 2, volunteers: [], status: "upcoming", distanceMi: 2.3,
    notes: "", arrivalSteps: [] },
  { school: "Lakeside Middle School", name: "Cookie Kickoff", date: "2026-06-05", startTime: "14:00", endTime: "15:00",
    volunteersNeeded: 1, volunteers: [volunteer("Priya Nair", "(716) 555-0163")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 15 },
  { school: "Lakeside Middle School", name: "Outdoor Adventure", date: "2026-05-22", startTime: "14:00", endTime: "15:00",
    volunteersNeeded: 1, volunteers: [volunteer("Marcus Webb", "(716) 555-0172")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 9 },

  // Clearwater Academy
  { school: "Clearwater Academy", name: "Outdoor Adventure", date: "2026-08-03", startTime: "10:00", endTime: "11:00",
    volunteersNeeded: 1, volunteers: [volunteer("Alex Rivera", "(716) 555-0151")], status: "upcoming", distanceMi: null,
    notes: "", arrivalSteps: [] },
  { school: "Clearwater Academy", name: "Art & Craft", date: "2026-08-17", startTime: "14:00", endTime: "15:00",
    volunteersNeeded: 1, volunteers: [volunteer("Sarah Mitchell", "(716) 555-0118")], status: "upcoming", distanceMi: null,
    notes: "",
    arrivalSteps: [
      "Park in the visitor lot on the south side of the building — follow Visitor Parking signs.",
      "Enter through Door C, located adjacent to the visitor parking area.",
      "Sign in at the security desk on your right and collect a visitor sticker.",
      "The art room is on the ground floor — Room 108.",
      "A school aide will meet all volunteers at the entrance at 1:45 PM for escort.",
      "Cell phones must be silenced and kept away during the session.",
    ] },
  { school: "Clearwater Academy", name: "Recruitment Session", date: "2026-06-20", startTime: "14:00", endTime: "15:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 11 },

  // Valley View K-8
  { school: "Valley View K-8", name: "Cookie Season Kickoff", date: "2026-07-19", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 2, volunteers: [], status: "upcoming", distanceMi: 4.1,
    notes: "", arrivalSteps: [] },
  // Awaiting-report demo: leads intentionally left null so the volunteer
  // home banner + ReportModal flow has a real pending report to submit.
  { school: "Valley View K-8", name: "Intro to Scouting", date: "2026-07-05", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: null },
  { school: "Valley View K-8", name: "Family Info Night", date: "2026-06-01", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Dana Cho", "(716) 555-0189")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 7 },
  { school: "Valley View K-8", name: "Spring Recruitment", date: "2026-04-28", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Alex Rivera", "(716) 555-0151")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 10 },

  // Maple Grove Elem.
  { school: "Maple Grove Elem.", name: "Brownie Kickoff", date: "2026-07-22", startTime: "13:00", endTime: "14:00",
    volunteersNeeded: 3, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "upcoming", distanceMi: 5.7,
    notes: "", arrivalSteps: [] },
  { school: "Maple Grove Elem.", name: "Spring Badge Day", date: "2026-05-14", startTime: "13:00", endTime: "14:00",
    volunteersNeeded: 1, volunteers: [volunteer("Sam Torres", "(716) 555-0146")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 5 },

  // Schools only referenced by the old FIND_SESSIONS / PRESENCE_REQUESTS mocks
  { school: "Summit Hills Middle", name: "STEM Showcase", date: "2026-07-29", startTime: "16:00", endTime: "17:00",
    volunteersNeeded: 2, volunteers: [volunteer("Priya Nair", "(716) 555-0163")], status: "upcoming", distanceMi: 6.2,
    notes: "", arrivalSteps: [] },
  { school: "Forest Park Elem.", name: "Art Badge", date: "2026-08-05", startTime: "10:00", endTime: "11:00",
    volunteersNeeded: 2, volunteers: [volunteer("Marcus Webb", "(716) 555-0172"), volunteer("Dana Cho", "(716) 555-0189")],
    status: "upcoming", distanceMi: 7.1, notes: "", arrivalSteps: [] },
  { school: "Harbor View Academy", name: "Outdoor Adventure", date: "2026-08-12", startTime: "14:30", endTime: "15:30",
    volunteersNeeded: 1, volunteers: [volunteer("Sam Torres", "(716) 555-0146")], status: "upcoming", distanceMi: 8.4,
    notes: "", arrivalSteps: [] },

  // Schools only referenced by the old V_PAST mock (Jamie Okafor's history)
  { school: "East Aurora Elementary", name: "Cookie Kickoff", date: "2026-06-14", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 8 },
  { school: "Springville Middle", name: "STEM Badge", date: "2026-05-30", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 12 },
  { school: "Hamburg K-8", name: "Outdoor Adventure", date: "2026-05-12", startTime: "15:00", endTime: "16:00",
    volunteersNeeded: 1, volunteers: [volunteer("Jamie Okafor", "(716) 555-0134")], status: "completed", distanceMi: null,
    notes: "", arrivalSteps: [], leads: 5 },
];

// ── School requests (volunteer-submitted new-school leads) ────────────────
const SCHOOL_REQUESTS = [
  { submittedByName: "Jamie Okafor", schoolName: "Riverside Charter", district: "Buffalo Public Schools",
    zip: "14201", county: "Erie", submitted: "2026-07-08",
    notes: "Spoke with the principal — very interested." },
  { submittedByName: "Alex Rivera", schoolName: "North Star Academy", district: "Niagara Falls City SD",
    zip: "14301", county: "Niagara", submitted: "2026-07-05",
    notes: "PTA coordinator requested a presentation." },
  { submittedByName: "Priya Nair", schoolName: "Meadowbrook K-8", district: "Cheektowaga Central SD",
    zip: "14225", county: "Erie", submitted: "2026-07-03",
    notes: "Front office asked for flyers first." },
];

// ── Staff-presence requests ────────────────────────────────────────────────
const PRESENCE_REQUESTS = [
  { school: "Maple Grove Elem.", session: "Brownie Kickoff", date: "2026-07-22", time: "1:00 PM",
    address: "332 Elm Street", city: "Buffalo", zip: "14220", county: "Erie", claimedCount: 0 },
  { school: "Summit Hills Middle", session: "STEM Showcase", date: "2026-07-29", time: "4:00 PM",
    address: "891 Summit Avenue", city: "Amherst", zip: "14226", county: "Erie", claimedCount: 1 },
  { school: "Forest Park Elem.", session: "Art Badge", date: "2026-08-05", time: "10:00 AM",
    address: "215 Forest Drive", city: "Williamsville", zip: "14221", county: "Erie", claimedCount: 0 },
];

// ── Notifications ───────────────────────────────────────────────────────────
const ADMIN_NOTIFS = [
  { type: "reminder", title: "Session Tomorrow", body: "STEM Badge · Pine Ridge Elementary · Jul 28 at 3:30 PM", hoursAgo: 1 },
  { type: "reminder", title: "Upcoming Session", body: "Art & Craft · Clearwater Academy · Aug 17 at 2:00 PM", hoursAgo: 3 },
  { type: "unclaimed", title: "0 Volunteers — Help Needed", body: "Brownie Intro · Pine Ridge Elementary · Jul 12", hoursAgo: 4 },
  { type: "unclaimed", title: "0 Volunteers — Help Needed", body: "STEM Badge · Lakeside Middle School · Jul 15", hoursAgo: 5 },
  { type: "unclaimed", title: "0 Volunteers — Help Needed", body: "Cookie Season Kickoff · Valley View K-8 · Jul 19", hoursAgo: 26 },
];
const VOL_NOTIFS = [
  { type: "reminder", title: "Session Tomorrow", body: "STEM Badge · Pine Ridge Elementary · Jul 28 at 3:30 PM", hoursAgo: 1 },
  { type: "reminder", title: "Upcoming Session", body: "Art & Craft · Clearwater Academy · Aug 17 at 2:00 PM", hoursAgo: 3 },
  { type: "unclaimed", title: "Unclaimed Session Near You", body: "Brownie Intro · Pine Ridge Elementary · Jul 12 · 3.8 mi away", hoursAgo: 4 },
  { type: "unclaimed", title: "Unclaimed Session Near You", body: "Cookie Season Kickoff · Valley View K-8 · Jul 19 · 4.1 mi away", hoursAgo: 5 },
  { type: "unclaimed", title: "Unclaimed Session Near You", body: "STEM Badge · Lakeside Middle School · Jul 15 · 2.3 mi away", hoursAgo: 26 },
];

// ── User profiles (the two mock signed-in identities the UI role toggle uses) ─
const USER_PROFILES = [
  { id: "sarah-mitchell", name: "Sarah Mitchell", role: "admin", initials: "SM", phone: "(716) 555-0118",
    subtitle: "Council Admin · GSWNY", appNotifications: true, smsAlerts: false, radiusMiles: 25 },
  { id: "jamie-okafor", name: "Jamie Okafor", role: "volunteer", initials: "JO", phone: "(716) 555-0134",
    subtitle: "SU #1042 — Western Erie", appNotifications: true, smsAlerts: true, radiusMiles: 15 },
];

async function seed() {
  const batch = db.batch();

  for (const school of SCHOOLS) {
    const ref = db.collection("schools").doc(schoolId(school.name));
    batch.set(ref, { ...school, createdAt: Timestamp.now(), updatedAt: Timestamp.now() }, { merge: true });
  }

  for (const session of SESSIONS) {
    const school = bySchool(session.school);
    if (!school) throw new Error(`Session references unknown school "${session.school}"`);
    const { school: schoolName, leads = null, ...rest } = session;
    const id = slug(`${schoolName}-${session.name}-${session.date}`);
    const ref = db.collection("sessions").doc(id);
    batch.set(ref, {
      ...rest,
      schoolId: schoolId(schoolName),
      schoolName,
      district: school.district,
      county: school.county,
      zip: school.zip,
      streetAddress: school.streetAddress,
      city: school.city,
      leads,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    }, { merge: true });
  }

  for (const req of SCHOOL_REQUESTS) {
    const { submitted, submittedByName, ...rest } = req;
    const ref = db.collection("schoolRequests").doc(slug(`${req.schoolName}-${submittedByName}`));
    batch.set(ref, {
      ...rest,
      submittedByName,
      submittedByUserId: slug(submittedByName),
      status: "pending",
      submittedAt: atNoon(submitted),
    }, { merge: true });
  }

  for (const req of PRESENCE_REQUESTS) {
    const ref = db.collection("presenceRequests").doc(slug(`${req.school}-${req.session}`));
    batch.set(ref, {
      ...req,
      status: req.claimedCount > 0 ? "claimed" : "open",
      requestedAt: atNoon(req.date),
    }, { merge: true });
  }

  ADMIN_NOTIFS.forEach((n, i) => {
    const { hoursAgo: h, ...rest } = n;
    const ref = db.collection("notifications").doc(`admin-${i + 1}`);
    batch.set(ref, { ...rest, audience: "admin", createdAt: hoursAgo(h) }, { merge: true });
  });
  VOL_NOTIFS.forEach((n, i) => {
    const { hoursAgo: h, ...rest } = n;
    const ref = db.collection("notifications").doc(`volunteer-${i + 1}`);
    batch.set(ref, { ...rest, audience: "volunteer", createdAt: hoursAgo(h) }, { merge: true });
  });

  for (const { id, ...profile } of USER_PROFILES) {
    batch.set(db.collection("userProfiles").doc(id), profile, { merge: true });
  }

  await batch.commit();
  console.log(`Seeded ${SCHOOLS.length} schools, ${SESSIONS.length} sessions, ${SCHOOL_REQUESTS.length} school requests, ` +
    `${PRESENCE_REQUESTS.length} presence requests, ${ADMIN_NOTIFS.length + VOL_NOTIFS.length} notifications, ${USER_PROFILES.length} user profiles.`);
}

seed().then(() => process.exit(0)).catch(err => { console.error(err); process.exit(1); });
