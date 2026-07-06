import { useState, useMemo } from "react";
import {
  Bell, Search, Filter, ChevronRight, MapPin, Calendar,
  Home, Users, FileText, User, CheckCircle, Phone,
  LogOut, Navigation, List, Map as MapIcon, Plus,
  Star, Edit3, AlertCircle, X, ClipboardList,
  Archive, ChevronDown, Hash, School, Building2,
  AlertTriangle, UserCheck, ArrowLeft, Clock,
} from "lucide-react";

// ── Brand tokens ───────────────────────────────────────────────────────────────
const C = {
  green:      "#00AE58",
  forest:     "#0D3C1D",
  softGray:   "#F5F7F5",
  border:     "#E4E9E4",
  red:        "#DC2626",
  redLight:   "#FEF2F2",
  amber:      "#F59E0B",
  amberLight: "#FFFBEB",
  blue:       "#3B82F6",
  blueLight:  "#EFF6FF",
  text:       "#1C1C1E",
  sub:        "#6B7280",
  white:      "#FFFFFF",
  greenLight: "#E6F7EE",
};

// ── Types ──────────────────────────────────────────────────────────────────────
type Role     = "admin" | "volunteer";
type Priority = "urgent" | "high" | "medium";

// ── Data ──────────────────────────────────────────────────────────────────────
const SCHOOLS = [
  {
    id: 1, name: "Pine Ridge Elementary", county: "Erie", zip: "14201",
    inPerson: true, flyers: true,
    activeSessions: [
      { name: "Brownie Intro",  date: "Jul 12", staffed: false },
      { name: "STEM Badge",     date: "Jul 28", staffed: true  },
    ],
    pastSessions: [
      { date: "Jun 14", volunteer: "Jamie Okafor", leads: 8  },
      { date: "May 30", volunteer: "Alex Rivera",  leads: 12 },
      { date: "Apr 18", volunteer: "Sam Torres",   leads: 6  },
    ],
  },
  {
    id: 2, name: "Lakeside Middle School", county: "Niagara", zip: "14301",
    inPerson: true, flyers: false,
    activeSessions: [{ name: "STEM Badge", date: "Jul 15", staffed: false }],
    pastSessions: [
      { date: "Jun 5",  volunteer: "Priya Nair",  leads: 15 },
      { date: "May 22", volunteer: "Marcus Webb", leads: 9  },
    ],
  },
  {
    id: 3, name: "Clearwater Academy", county: "Erie", zip: "14215",
    inPerson: false, flyers: true,
    activeSessions: [
      { name: "Outdoor Adventure", date: "Aug 3",  staffed: true },
      { name: "Art & Craft",       date: "Aug 17", staffed: true },
    ],
    pastSessions: [{ date: "Jun 20", volunteer: "Jamie Okafor", leads: 11 }],
  },
  {
    id: 4, name: "Valley View K-8", county: "Chautauqua", zip: "14701",
    inPerson: true, flyers: true,
    activeSessions: [{ name: "Cookie Season Kickoff", date: "Jul 19", staffed: false }],
    pastSessions: [
      { date: "Jun 1",  volunteer: "Dana Cho",   leads: 7  },
      { date: "Apr 28", volunteer: "Alex Rivera", leads: 10 },
    ],
  },
  {
    id: 5, name: "Maple Grove Elem.", county: "Erie", zip: "14220",
    inPerson: true, flyers: true,
    activeSessions: [{ name: "Brownie Kickoff", date: "Jul 22", staffed: false }],
    pastSessions: [{ date: "May 14", volunteer: "Sam Torres", leads: 5 }],
  },
];

// Volunteer-submitted school requests (for Admin > Requests > School Requests)
const VOL_SUBMITTED_SCHOOLS = [
  { id: 1, submittedBy: "Jamie Okafor",  school: "Riverside Charter",   district: "Buffalo Public Schools",       zip: "14201", county: "Erie",    submitted: "Jul 8",  notes: "Spoke with the principal — very interested." },
  { id: 2, submittedBy: "Alex Rivera",   school: "North Star Academy",   district: "Niagara Falls City SD",        zip: "14301", county: "Niagara", submitted: "Jul 5",  notes: "PTA coordinator requested a presentation." },
  { id: 3, submittedBy: "Priya Nair",    school: "Meadowbrook K-8",      district: "Cheektowaga Central SD",       zip: "14225", county: "Erie",    submitted: "Jul 3",  notes: "Front office asked for flyers first." },
];

const PRESENCE_REQUESTS = [
  { id: 1, school: "Maple Grove Elem.",   session: "Brownie Kickoff", date: "Jul 22", time: "1:00 PM",  address: "332 Elm Street",       city: "Buffalo",      zip: "14220", county: "Erie",  claimed: 0 },
  { id: 2, school: "Summit Hills Middle", session: "STEM Showcase",   date: "Jul 29", time: "4:00 PM",  address: "891 Summit Avenue",    city: "Amherst",      zip: "14226", county: "Erie",  claimed: 1 },
  { id: 3, school: "Forest Park Elem.",   session: "Art Badge",       date: "Aug 5",  time: "10:00 AM", address: "215 Forest Drive",     city: "Williamsville", zip: "14221", county: "Erie", claimed: 0 },
];

const URGENT_EVENTS = [
  { id: 1, school: "Pine Ridge Elementary",  county: "Erie",       date: "Jul 12", session: "Brownie Intro",          priority: "urgent" as Priority },
  { id: 2, school: "Lakeside Middle School", county: "Niagara",    date: "Jul 15", session: "STEM Badge",              priority: "urgent" as Priority },
  { id: 3, school: "Valley View K-8",        county: "Chautauqua", date: "Jul 19", session: "Cookie Season Kickoff",   priority: "high"   as Priority },
];

const V_CLAIMED = [
  {
    id: 1, school: "Pine Ridge Elementary", session: "STEM Badge",
    date: "Jul 28", dayOfWeek: "Tuesday", time: "3:30 PM", county: "Erie",
    district: "Erie 1 BOCES", address: "1425 Maple Ridge Drive", city: "Buffalo", zip: "14201",
    notes: [
      "Enter through the main front entrance on Maple Ridge Drive.",
      "Check in at the front office and present a valid photo ID.",
      "You will receive a visitor badge — wear it at all times during your visit.",
      "Proceed to Room 214 on the second floor via the left stairwell.",
      "Session setup begins at 3:15 PM; arrive at least 15 minutes early.",
      "All activity materials will be provided. Do not bring outside food or promotional items.",
    ],
  },
  {
    id: 2, school: "Clearwater Academy", session: "Art & Craft",
    date: "Aug 17", dayOfWeek: "Monday", time: "2:00 PM", county: "Erie",
    district: "Buffalo City SD", address: "873 Clearwater Boulevard", city: "Cheektowaga", zip: "14215",
    notes: [
      "Park in the visitor lot on the south side of the building — follow Visitor Parking signs.",
      "Enter through Door C, located adjacent to the visitor parking area.",
      "Sign in at the security desk on your right and collect a visitor sticker.",
      "The art room is on the ground floor — Room 108.",
      "A school aide will meet all volunteers at the entrance at 1:45 PM for escort.",
      "Cell phones must be silenced and kept away during the session.",
    ],
  },
];

// Find sessions — includes volunteer slot counts for badge display
const FIND_SESSIONS = [
  { id: 1, school: "Lakeside Middle School", session: "STEM Badge",            date: "Jul 15", distance: "2.3 mi", county: "Niagara",    volunteersNeeded: 2, volunteersClaimed: 0 },
  { id: 2, school: "Valley View K-8",        session: "Cookie Season Kickoff", date: "Jul 19", distance: "4.1 mi", county: "Chautauqua", volunteersNeeded: 2, volunteersClaimed: 0 },
  { id: 3, school: "Pine Ridge Elementary",  session: "Brownie Intro",         date: "Jul 12", distance: "3.8 mi", county: "Erie",       volunteersNeeded: 1, volunteersClaimed: 0 },
  { id: 4, school: "Maple Grove Elem.",       session: "Brownie Kickoff",       date: "Jul 22", distance: "5.7 mi", county: "Erie",       volunteersNeeded: 3, volunteersClaimed: 1 },
  { id: 5, school: "Summit Hills Middle",     session: "STEM Showcase",         date: "Jul 29", distance: "6.2 mi", county: "Erie",       volunteersNeeded: 2, volunteersClaimed: 1 },
  { id: 6, school: "Forest Park Elem.",       session: "Art Badge",             date: "Aug 5",  distance: "7.1 mi", county: "Erie",       volunteersNeeded: 2, volunteersClaimed: 2 },
  { id: 7, school: "Harbor View Academy",     session: "Outdoor Adventure",     date: "Aug 12", distance: "8.4 mi", county: "Niagara",    volunteersNeeded: 1, volunteersClaimed: 1 },
];

const V_PAST = [
  { id: 1, school: "Valley View K-8",        session: "Intro to Scouting",  date: "Jul 5",  leads: 7  },
  { id: 2, school: "East Aurora Elementary", session: "Cookie Kickoff",     date: "Jun 14", leads: 8  },
  { id: 3, school: "Springville Middle",      session: "STEM Badge",         date: "May 30", leads: 12 },
  { id: 4, school: "Hamburg K-8",             session: "Outdoor Adventure",  date: "May 12", leads: 5  },
];

const PENDING_REPORT = { school: "Valley View K-8", session: "Intro to Scouting", date: "Jul 5" };

// ── Notification data ──────────────────────────────────────────────────────────
const ADMIN_NOTIFS = [
  { id: 1, type: "reminder",  title: "Session Tomorrow",         body: "STEM Badge · Pine Ridge Elementary · Jul 28 at 3:30 PM",           time: "1h ago"   },
  { id: 2, type: "reminder",  title: "Upcoming Session",          body: "Art & Craft · Clearwater Academy · Aug 17 at 2:00 PM",            time: "3h ago"   },
  { id: 3, type: "unclaimed", title: "0 Volunteers — Help Needed", body: "Brownie Intro · Pine Ridge Elementary · Jul 12",                 time: "4h ago"   },
  { id: 4, type: "unclaimed", title: "0 Volunteers — Help Needed", body: "STEM Badge · Lakeside Middle School · Jul 15",                   time: "5h ago"   },
  { id: 5, type: "unclaimed", title: "0 Volunteers — Help Needed", body: "Cookie Season Kickoff · Valley View K-8 · Jul 19",              time: "Yesterday" },
];

const VOL_NOTIFS = [
  { id: 1, type: "reminder",  title: "Session Tomorrow",         body: "STEM Badge · Pine Ridge Elementary · Jul 28 at 3:30 PM",           time: "1h ago"   },
  { id: 2, type: "reminder",  title: "Upcoming Session",          body: "Art & Craft · Clearwater Academy · Aug 17 at 2:00 PM",            time: "3h ago"   },
  { id: 3, type: "unclaimed", title: "Unclaimed Session Near You", body: "Brownie Intro · Pine Ridge Elementary · Jul 12 · 3.8 mi away",   time: "4h ago"   },
  { id: 4, type: "unclaimed", title: "Unclaimed Session Near You", body: "Cookie Season Kickoff · Valley View K-8 · Jul 19 · 4.1 mi away", time: "5h ago"   },
  { id: 5, type: "unclaimed", title: "Unclaimed Session Near You", body: "STEM Badge · Lakeside Middle School · Jul 15 · 2.3 mi away",     time: "Yesterday" },
];

const CAL_EVENTS: Record<number, { claimed: any[]; unstaffed: any[]; staffed: any[] }> = {
  15: { claimed: [], unstaffed: [{ session: "STEM Badge",            school: "Lakeside Middle School", time: "2:00 PM" }], staffed: [] },
  19: { claimed: [], unstaffed: [{ session: "Cookie Season Kickoff", school: "Valley View K-8",        time: "3:00 PM" }], staffed: [] },
  22: { claimed: [], unstaffed: [{ session: "Brownie Kickoff",        school: "Maple Grove Elem.",      time: "1:00 PM" }], staffed: [] },
  28: { claimed: [{ session: "STEM Badge",  school: "Pine Ridge Elementary", time: "3:30 PM" }], unstaffed: [], staffed: [{ session: "Outdoor Adventure", school: "Clearwater Academy", time: "10:00 AM" }] },
  29: { claimed: [], unstaffed: [{ session: "STEM Showcase", school: "Summit Hills Middle", time: "4:00 PM" }], staffed: [] },
};

// ── Shared primitives ──────────────────────────────────────────────────────────
function PriorityBadge({ p }: { p: Priority }) {
  const map = {
    urgent: { bg: C.redLight,   color: C.red,    label: "Urgent"        },
    high:   { bg: C.amberLight, color: "#D97706", label: "High Priority" },
    medium: { bg: C.greenLight, color: "#16A34A", label: "Open"          },
  };
  const s = map[p];
  return <span style={{ background: s.bg, color: s.color, fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 99 }}>{s.label}</span>;
}

function Tag({ label, active }: { label: string; active: boolean }) {
  return (
    <span style={{ background: active ? C.greenLight : "#F3F4F6", color: active ? C.green : C.sub,
      border: `1px solid ${active ? "#A7F3D0" : C.border}`, fontSize: 10, fontWeight: 600,
      padding: "2px 8px", borderRadius: 99 }}>{label}</span>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} style={{ width: 46, height: 26, borderRadius: 99, border: "none", cursor: "pointer",
      background: on ? C.green : "#D1D5DB", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 20, height: 20,
        borderRadius: 99, background: C.white, boxShadow: "0 1px 4px rgba(0,0,0,0.25)", transition: "left 0.2s" }}/>
    </button>
  );
}

// Volunteer slot badge used in Find screen
function SlotBadge({ claimed, needed }: { claimed: number; needed: number }) {
  const full = claimed >= needed;
  const none = claimed === 0;
  if (none) return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, background: C.redLight,
      border: `1px solid ${C.red}20`, borderRadius: 8, padding: "4px 9px" }}>
      <AlertTriangle size={11} color={C.red}/>
      <p style={{ fontSize: 11, fontWeight: 700, color: C.red }}>0 Volunteers — Unclaimed</p>
    </div>
  );
  if (full) return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, background: "#F3F4F6",
      borderRadius: 8, padding: "4px 9px" }}>
      <UserCheck size={11} color={C.sub}/>
      <p style={{ fontSize: 11, fontWeight: 700, color: C.sub }}>Fully Staffed</p>
    </div>
  );
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, background: C.amberLight,
      border: `1px solid ${C.amber}40`, borderRadius: 8, padding: "4px 9px" }}>
      <UserCheck size={11} color="#D97706"/>
      <p style={{ fontSize: 11, fontWeight: 700, color: "#D97706" }}>{claimed}/{needed} Volunteers Committed</p>
    </div>
  );
}

// ── Status bar ─────────────────────────────────────────────────────────────────
function StatusBar() {
  return (
    <div style={{ background: C.forest, height: 50, flexShrink: 0, position: "relative", display: "flex", alignItems: "center" }}>
      <span style={{ color: C.white, fontSize: 15, fontWeight: 600, position: "absolute", left: 20 }}>9:41</span>
      <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)",
        width: 118, height: 32, background: "#0A0A0A", borderRadius: 99 }}/>
      <div style={{ position: "absolute", right: 16, display: "flex", alignItems: "center", gap: 5 }}>
        <svg width="17" height="12" viewBox="0 0 17 12" fill={C.white}>
          <rect x="0" y="7" width="3" height="5" rx="0.5"/>
          <rect x="4.5" y="4.5" width="3" height="7.5" rx="0.5"/>
          <rect x="9" y="2" width="3" height="10" rx="0.5"/>
          <rect x="13.5" y="0" width="3" height="12" rx="0.5"/>
        </svg>
        <svg width="25" height="12" viewBox="0 0 25 12" fill="none">
          <rect x="0.5" y="0.5" width="21" height="11" rx="3" stroke={C.white} strokeOpacity="0.35"/>
          <rect x="2" y="2" width="16" height="8" rx="1.5" fill={C.white}/>
          <path d="M23 4v4a2 2 0 0 0 0-4z" fill={C.white} fillOpacity="0.4"/>
        </svg>
      </div>
    </div>
  );
}

// ── Gauge ──────────────────────────────────────────────────────────────────────
function Gauge({ pct }: { pct: number }) {
  const arcLen = 220, offset = arcLen * (1 - pct / 100);
  return (
    <svg viewBox="0 0 160 92" width="148" height="84">
      <path d="M 12,82 A 68,68 0 0,1 148,82" stroke={C.border} strokeWidth="13" fill="none" strokeLinecap="round"/>
      <path d="M 12,82 A 68,68 0 0,1 148,82" stroke={C.green} strokeWidth="13" fill="none" strokeLinecap="round"
        strokeDasharray={`${arcLen} ${arcLen}`} strokeDashoffset={offset}/>
      <text x="80" y="68" textAnchor="middle" fill={C.text} fontSize="26" fontWeight="700" fontFamily="Inter,sans-serif">{pct}%</text>
      <text x="80" y="85" textAnchor="middle" fill={C.sub} fontSize="9" fontFamily="Inter,sans-serif">Events Staffed</text>
    </svg>
  );
}

// ── Post-Session Report Modal ──────────────────────────────────────────────────
function ReportModal({ school, session, date, onClose }: { school: string; session: string; date: string; onClose: () => void }) {
  const [leads,     setLeads]     = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    if (!leads) return;
    setSubmitted(true);
    setTimeout(onClose, 1400);
  };

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)",
      display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ background: C.white, borderRadius: "22px 22px 0 0", paddingBottom: 36,
        boxShadow: "0 -8px 40px rgba(0,0,0,0.18)", animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)" }}>
        {/* Handle */}
        <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 0" }}>
          <div style={{ width: 36, height: 4, borderRadius: 99, background: C.border }}/>
        </div>
        {/* Header */}
        <div style={{ padding: "14px 20px 12px", display: "flex", alignItems: "flex-start", justifyContent: "space-between", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <ClipboardList size={20} color={C.green}/>
            </div>
            <div>
              <p style={{ fontSize: 15, fontWeight: 800, color: C.text }}>Post-Session Report</p>
              <p style={{ fontSize: 12, color: C.sub, marginTop: 1 }}>{school} · {session} · {date}</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: C.softGray, border: "none", borderRadius: 99, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={15} color={C.sub}/>
          </button>
        </div>

        {submitted ? (
          <div style={{ padding: "36px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: 99, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CheckCircle size={28} color={C.green}/>
            </div>
            <p style={{ fontSize: 16, fontWeight: 800, color: C.text }}>Report Submitted!</p>
            <p style={{ fontSize: 13, color: C.sub, textAlign: "center" }}>{leads} lead cards logged for {school}.</p>
          </div>
        ) : (
          <div style={{ padding: "24px 20px 0" }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: C.text, textTransform: "uppercase",
              letterSpacing: "0.07em", display: "flex", alignItems: "center", gap: 5, marginBottom: 10 }}>
              <Hash size={13} color={C.green}/>
              # of Lead Cards Gathered
            </label>
            <input type="number" inputMode="numeric" min="0" value={leads} onChange={e => setLeads(e.target.value)}
              placeholder="0"
              style={{ width: "100%", padding: "18px 16px", borderRadius: 14,
                border: `2px solid ${leads ? C.green : C.border}`,
                fontSize: 36, fontWeight: 800, color: C.text,
                background: C.softGray, textAlign: "center", outline: "none",
                fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.2s" }}/>
            <p style={{ fontSize: 12, color: C.sub, textAlign: "center", marginTop: 8, marginBottom: 20 }}>
              Enter the total inquiry cards you collected at this session
            </p>
            <button onClick={handleSubmit} disabled={!leads} style={{
              width: "100%", padding: "15px", borderRadius: 14, border: "none",
              background: leads ? C.green : C.border, color: leads ? C.white : C.sub,
              fontSize: 15, fontWeight: 700, cursor: leads ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: leads ? "0 4px 16px rgba(0,174,88,0.3)" : "none",
              transition: "all 0.2s",
            }}>
              <ClipboardList size={16}/>Submit Report
            </button>
          </div>
        )}
      </div>
      <style>{`@keyframes slideUp { from { transform:translateY(100%) } to { transform:translateY(0) } }`}</style>
    </div>
  );
}

// ── Add New School Modal ───────────────────────────────────────────────────────
function AddSchoolModal({ onClose }: { onClose: () => void }) {
  const [name,      setName]      = useState("");
  const [district,  setDistrict]  = useState("");
  const [zip,       setZip]       = useState("");
  const [submitted, setSubmitted] = useState(false);

  const ready = name.trim() && district.trim() && zip.trim().length >= 5;

  const handleSubmit = () => {
    if (!ready) return;
    setSubmitted(true);
    setTimeout(onClose, 1500);
  };

  const Field = ({ label, icon: Icon, value, onChange, placeholder, type = "text", maxLen }: any) => (
    <div style={{ marginBottom: 16 }}>
      <label style={{ fontSize: 12, fontWeight: 700, color: C.text, textTransform: "uppercase",
        letterSpacing: "0.07em", display: "flex", alignItems: "center", gap: 5, marginBottom: 8 }}>
        <Icon size={13} color={C.green}/>{label}
      </label>
      <input type={type} value={value} onChange={(e: any) => onChange(e.target.value)}
        placeholder={placeholder} maxLength={maxLen}
        style={{ width: "100%", padding: "13px 14px", borderRadius: 12,
          border: `1.5px solid ${value ? C.green : C.border}`,
          fontSize: 14, color: C.text, background: C.softGray, outline: "none",
          fontFamily: "inherit", boxSizing: "border-box", transition: "border-color 0.2s" }}/>
    </div>
  );

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.55)", backdropFilter: "blur(2px)",
      display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ background: C.white, borderRadius: "22px 22px 0 0", paddingBottom: 36,
        boxShadow: "0 -8px 40px rgba(0,0,0,0.18)", animation: "slideUp 0.28s cubic-bezier(0.32,0.72,0,1)" }}>
        <div style={{ display: "flex", justifyContent: "center", padding: "12px 0 0" }}>
          <div style={{ width: 36, height: 4, borderRadius: 99, background: C.border }}/>
        </div>
        <div style={{ padding: "14px 20px 12px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.border}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <School size={20} color={C.green}/>
            </div>
            <div>
              <p style={{ fontSize: 15, fontWeight: 800, color: C.text }}>Request a New School</p>
              <p style={{ fontSize: 12, color: C.sub, marginTop: 1 }}>Submit for admin review</p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: C.softGray, border: "none", borderRadius: 99, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={15} color={C.sub}/>
          </button>
        </div>

        {submitted ? (
          <div style={{ padding: "36px 24px", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <div style={{ width: 56, height: 56, borderRadius: 99, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <CheckCircle size={28} color={C.green}/>
            </div>
            <p style={{ fontSize: 16, fontWeight: 800, color: C.text }}>School Submitted!</p>
            <p style={{ fontSize: 13, color: C.sub, textAlign: "center" }}>
              <strong>{name}</strong> has been sent to your council admin for review.
            </p>
          </div>
        ) : (
          <div style={{ padding: "20px 20px 0" }}>
            <Field label="School Name"   icon={School}    value={name}     onChange={setName}     placeholder="e.g. Riverside Charter School"/>
            <Field label="School District" icon={Building2} value={district} onChange={setDistrict} placeholder="e.g. Buffalo Public Schools"/>
            <Field label="Zip Code"       icon={MapPin}    value={zip}      onChange={setZip}      placeholder="e.g. 14201" type="number" maxLen={5}/>
            <button onClick={handleSubmit} disabled={!ready} style={{
              width: "100%", padding: "15px", borderRadius: 14, border: "none",
              background: ready ? C.green : C.border, color: ready ? C.white : C.sub,
              fontSize: 15, fontWeight: 700, cursor: ready ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: ready ? "0 4px 16px rgba(0,174,88,0.3)" : "none",
              transition: "all 0.2s",
            }}>
              <Plus size={16}/>Submit for Review
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Session Detail Modal ───────────────────────────────────────────────────────
type ClaimedSession = typeof V_CLAIMED[0];

function SessionDetailModal({ session, onClose }: { session: ClaimedSession; onClose: () => void }) {
  const InfoCard = ({ icon: Icon, iconColor, iconBg, title, children }: any) => (
    <div style={{ background: "#FAF9F5", border: `2px solid ${C.forest}`, borderRadius: 16,
      padding: "14px 16px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)", marginBottom: 12 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12,
        paddingBottom: 10, borderBottom: `1px solid ${C.border}` }}>
        <div style={{ width: 34, height: 34, borderRadius: 10, background: iconBg,
          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <Icon size={17} color={iconColor}/>
        </div>
        <p style={{ fontSize: 11, fontWeight: 800, color: C.sub, textTransform: "uppercase", letterSpacing: "0.09em" }}>
          {title}
        </p>
      </div>
      {children}
    </div>
  );

  const DetailRow = ({ label, value }: { label: string; value: string }) => (
    <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 6 }}>
      <p style={{ fontSize: 12, color: C.sub, fontWeight: 500, flexShrink: 0, marginRight: 12 }}>{label}</p>
      <p style={{ fontSize: 13, fontWeight: 700, color: C.text, textAlign: "right" }}>{value}</p>
    </div>
  );

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 50, background: "#FAF9F5",
      display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: C.forest, padding: "18px 16px 22px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.15)", border: "2px solid rgba(255,255,255,0.25)",
            borderRadius: 12, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <ArrowLeft size={17} color={C.white}/>
          </button>
          <div>
            <h1 style={{ color: C.white, fontSize: 20, fontWeight: 900, lineHeight: 1.1 }}>Session Details</h1>
            <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 2 }}>
              {session.session} · {session.date}
            </p>
          </div>
        </div>
        {/* Status pill */}
        <span style={{ background: C.greenLight, color: C.green, fontSize: 11, fontWeight: 700,
          padding: "4px 12px", borderRadius: 99, display: "inline-block" }}>
          Claimed by You
        </span>
      </div>

      {/* Content */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 24px" }}>

        {/* School Identity */}
        <InfoCard icon={School} iconColor={C.green} iconBg={C.greenLight} title="School Identity">
          <p style={{ fontSize: 18, fontWeight: 900, color: C.text, marginBottom: 4 }}>{session.school}</p>
          <p style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>{session.district}</p>
          <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{session.county} County</p>
        </InfoCard>

        {/* Location */}
        <InfoCard icon={MapPin} iconColor={C.blue} iconBg={C.blueLight} title="Location">
          <p style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 3 }}>{session.address}</p>
          <p style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>{session.city}, NY {session.zip}</p>
        </InfoCard>

        {/* Schedule */}
        <InfoCard icon={Clock} iconColor="#D97706" iconBg={C.amberLight} title="Schedule">
          <DetailRow label="Date"      value={`${session.dayOfWeek}, ${session.date} 2026`}/>
          <DetailRow label="Time"      value={session.time}/>
          <DetailRow label="Session"   value={session.session}/>
          <DetailRow label="County"    value={`${session.county} County`}/>
        </InfoCard>

        {/* Notes & Arrival Instructions */}
        <InfoCard icon={ClipboardList} iconColor={C.forest} iconBg="#E8F5EE" title="Notes & Arrival Instructions">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {session.notes.map((step, i) => (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                <span style={{ width: 22, height: 22, borderRadius: 99, background: C.forest, color: C.white,
                  fontSize: 11, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center",
                  flexShrink: 0, marginTop: 1 }}>{i + 1}</span>
                <p style={{ fontSize: 13, color: C.text, lineHeight: 1.55, fontWeight: 500 }}>{step}</p>
              </div>
            ))}
          </div>
        </InfoCard>

      </div>
    </div>
  );
}

// ── Notifications Hub ─────────────────────────────────────────────────────────
function NotificationsHub({ onClose, role }: { onClose: () => void; role: Role }) {
  const notifs    = role === "admin" ? ADMIN_NOTIFS : VOL_NOTIFS;
  const reminders = notifs.filter(n => n.type === "reminder");
  const unclaimed = notifs.filter(n => n.type === "unclaimed");

  const Row = ({ n }: { n: typeof notifs[0] }) => {
    const isReminder = n.type === "reminder";
    return (
      <div style={{
        background: "#FAF9F5",
        border: `2px solid ${C.forest}`,
        borderRadius: 16, padding: "14px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
      }}>
        {/* Header row — mirrors school request card header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
            <div style={{
              width: 36, height: 36, borderRadius: 10, flexShrink: 0,
              background: isReminder ? C.greenLight : C.redLight,
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              {isReminder
                ? <Calendar size={16} color={C.green}/>
                : <AlertTriangle size={16} color={C.red}/>
              }
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{n.title}</p>
              <p style={{ fontSize: 12, color: C.sub, marginTop: 2, lineHeight: 1.5, fontWeight: 500 }}>{n.body}</p>
            </div>
          </div>
          {/* Time pill — matches "New Lead" tag style */}
          <span style={{
            background: isReminder ? C.greenLight : C.redLight,
            color: isReminder ? C.green : C.red,
            fontSize: 10, fontWeight: 700, padding: "2px 9px",
            borderRadius: 99, flexShrink: 0, marginLeft: 8,
          }}>{n.time}</span>
        </div>
      </div>
    );
  };

  const SectionLabel = ({ label, count, color }: { label: string; count: number; color: string }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
      <p style={{ fontSize: 12, fontWeight: 800, color, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</p>
      <span style={{ background: color + "18", color, fontSize: 11, fontWeight: 800,
        padding: "2px 8px", borderRadius: 99, border: `1px solid ${color}30` }}>{count}</span>
      <div style={{ flex: 1, height: 1, background: color + "22" }}/>
    </div>
  );

  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 40, background: "#FAF9F5",
      display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: C.forest, padding: "18px 16px 22px", flexShrink: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
          <button onClick={onClose} style={{ background: "rgba(255,255,255,0.15)", border: "2px solid rgba(255,255,255,0.25)",
            borderRadius: 12, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <ArrowLeft size={17} color={C.white}/>
          </button>
          <div>
            <h1 style={{ color: C.white, fontSize: 20, fontWeight: 900, lineHeight: 1.1 }}>Notifications</h1>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 12, marginTop: 2 }}>
              {notifs.length} alerts · {role === "admin" ? "Council Admin" : "Volunteer"} view
            </p>
          </div>
        </div>
        {/* Stats pills */}
        <div style={{ display: "flex", gap: 8 }}>
          <div style={{ background: "rgba(255,255,255,0.12)", borderRadius: 99, padding: "5px 13px",
            display: "flex", alignItems: "center", gap: 5, border: "1px solid rgba(255,255,255,0.2)" }}>
            <Calendar size={12} color={C.white}/>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.white }}>{reminders.length} Session Reminders</p>
          </div>
          <div style={{ background: "rgba(255,255,255,0.12)", borderRadius: 99, padding: "5px 13px",
            display: "flex", alignItems: "center", gap: 5, border: "1px solid rgba(255,255,255,0.2)" }}>
            <AlertTriangle size={12} color={C.white}/>
            <p style={{ fontSize: 11, fontWeight: 700, color: C.white }}>{unclaimed.length} Unclaimed</p>
          </div>
        </div>
      </div>

      {/* Notification list */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 16px 24px" }}>
        {/* Description card — matches School / Staff Presence info strip */}
        <div style={{ background: C.blueLight, borderRadius: 10, padding: "10px 12px",
          display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 16 }}>
          <Bell size={15} color={C.blue} style={{ flexShrink: 0, marginTop: 1 }}/>
          <p style={{ fontSize: 12, color: "#1E40AF", fontWeight: 500, lineHeight: 1.5 }}>
            Stay updated on your schedule and local recruitment needs.
          </p>
        </div>

        {reminders.length > 0 && (
          <div style={{ marginBottom: 22 }}>
            <SectionLabel label="Upcoming Session Reminders" count={reminders.length} color={C.green}/>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {reminders.map(n => <Row key={n.id} n={n}/>)}
            </div>
          </div>
        )}
        {unclaimed.length > 0 && (
          <div>
            <SectionLabel label="Unclaimed Local Events" count={unclaimed.length} color={C.red}/>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {unclaimed.map(n => <Row key={n.id} n={n}/>)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ADMIN SCREENS
// ═══════════════════════════════════════════════════════════════════════════════

function AdminHome({ onBellClick }: { onBellClick: () => void }) {
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 24px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>Good morning,</p>
            <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, lineHeight: 1.2, marginTop: 2 }}>Sarah Mitchell</h1>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 3 }}>Council Admin · July 2026</p>
          </div>
          <button onClick={onBellClick} style={{ background: "rgba(255,255,255,0.12)", borderRadius: 22, width: 42, height: 42,
            display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", position: "relative" }}>
            <Bell size={20} color={C.white}/>
            <span style={{ position: "absolute", top: 9, right: 9, width: 9, height: 9,
              background: C.red, borderRadius: 99, border: `2px solid ${C.forest}` }}/>
          </button>
        </div>
      </div>

      <div style={{ padding: "14px 16px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <div style={{ gridColumn: "1/-1", background: C.white, borderRadius: 16, padding: "14px",
          display: "flex", alignItems: "center", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: C.sub, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.07em" }}>Staff Coverage</p>
            <Gauge pct={73}/>
          </div>
          <div style={{ flex: 1, paddingLeft: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ background: C.greenLight, borderRadius: 12, padding: "10px 12px" }}>
              <p style={{ fontSize: 11, color: "#16A34A", fontWeight: 500 }}>Staffed</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: C.green, lineHeight: 1.2 }}>18</p>
            </div>
            <div style={{ background: C.redLight, borderRadius: 12, padding: "10px 12px" }}>
              <p style={{ fontSize: 11, color: "#B91C1C", fontWeight: 500 }}>Unstaffed</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: C.red, lineHeight: 1.2 }}>7</p>
            </div>
          </div>
        </div>
        <div style={{ background: C.white, borderRadius: 16, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
            <Users size={17} color={C.green}/>
          </div>
          <p style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>Monthly Leads</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: C.text, lineHeight: 1.2, marginTop: 2 }}>142</p>
        </div>
        <div style={{ background: C.white, borderRadius: 16, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: C.blueLight, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
            <Star size={17} color={C.blue}/>
          </div>
          <p style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>Active Volunteers</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: C.text, lineHeight: 1.2, marginTop: 2 }}>89</p>
        </div>
      </div>

      <div style={{ padding: "16px 16px 20px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <AlertCircle size={16} color={C.red}/>
            <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>Urgent: Unstaffed Events</p>
          </div>
          <span style={{ fontSize: 12, color: C.green, fontWeight: 700 }}>See All</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {URGENT_EVENTS.map(ev => (
            <div key={ev.id} style={{ background: C.white, borderRadius: 12, padding: "12px 14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)", borderLeft: `3px solid ${ev.priority==="urgent"?C.red:C.amber}` }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div>
                  <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{ev.school}</p>
                  <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{ev.session} · {ev.date}</p>
                  <p style={{ fontSize: 11, color: C.sub }}>{ev.county} County</p>
                </div>
                <PriorityBadge p={ev.priority}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Admin Directory ────────────────────────────────────────────────────────────
function AdminDirectory() {
  const [query,    setQuery]    = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);
  const [subTab,   setSubTab]   = useState<Record<number, "active"|"past">>({});

  const filtered = SCHOOLS.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) ||
    s.county.toLowerCase().includes(query.toLowerCase()) ||
    s.zip.includes(query)
  );

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 16px" }}>
        <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, marginBottom: 12 }}>School Directory</h1>
        <div style={{ background: "rgba(255,255,255,0.14)", borderRadius: 11, display: "flex", alignItems: "center", padding: "9px 12px", gap: 8 }}>
          <Search size={16} color="rgba(255,255,255,0.65)"/>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="School, county, or zip…"
            style={{ background: "transparent", border: "none", outline: "none", color: C.white, fontSize: 14, flex: 1, fontFamily: "inherit" }}
            className="placeholder:text-white/40"/>
          <Filter size={16} color="rgba(255,255,255,0.65)"/>
        </div>
      </div>

      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {filtered.map(school => {
          const isOpen = expanded === school.id;
          const tab    = subTab[school.id] ?? "active";
          return (
            <div key={school.id} style={{ background: C.white, borderRadius: 14, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
              <button onClick={() => setExpanded(isOpen ? null : school.id)}
                style={{ width: "100%", padding: "14px", display: "flex", alignItems: "flex-start", justifyContent: "space-between", background: "none", border: "none", cursor: "pointer" }}>
                <div style={{ textAlign: "left" }}>
                  <p style={{ fontSize: 14, fontWeight: 700, color: C.text }}>{school.name}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <MapPin size={11} color={C.sub}/>
                    <p style={{ fontSize: 12, color: C.sub }}>{school.county} County · {school.zip}</p>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 7 }}>
                    <Tag label="Allows In-Person" active={school.inPerson}/>
                    <Tag label="Accepts Flyers"   active={school.flyers}/>
                  </div>
                </div>
                <ChevronDown size={16} color={C.sub} style={{ marginTop: 2, flexShrink: 0,
                  transform: isOpen ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.22s" }}/>
              </button>

              {isOpen && (
                <div style={{ borderTop: `1px solid ${C.border}` }}>
                  {/* Sub-tab */}
                  <div style={{ display: "flex", background: C.softGray, padding: "8px 12px", gap: 6 }}>
                    {(["active","past"] as const).map(t => (
                      <button key={t}
                        onClick={() => setSubTab(prev => ({ ...prev, [school.id]: t }))}
                        style={{ padding: "5px 12px", borderRadius: 8, border: "none", cursor: "pointer",
                          fontSize: 12, fontWeight: 700,
                          background: tab===t ? C.white : "transparent",
                          color:      tab===t ? C.text   : C.sub,
                          display: "flex", alignItems: "center", gap: 5,
                          boxShadow: tab===t ? "0 1px 3px rgba(0,0,0,0.08)" : "none" }}>
                        {t==="active" ? <Users size={12}/> : <Archive size={12}/>}
                        {t==="active" ? "Active Sessions" : "Past Sessions"}
                      </button>
                    ))}
                  </div>

                  {tab==="active" && (
                    <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 7 }}>
                      {school.activeSessions.map((s, i) => (
                        <div key={i} style={{ background: C.softGray, borderRadius: 9, padding: "9px 10px",
                          display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                            <span style={{ width: 8, height: 8, borderRadius: 99, flexShrink: 0,
                              background: s.staffed ? C.green : C.red, display: "block" }}/>
                            <div>
                              <p style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{s.name}</p>
                              <p style={{ fontSize: 11, color: C.sub }}>{s.date} · {s.staffed ? "Staffed" : "Needs volunteer"}</p>
                            </div>
                          </div>
                          <button style={{ background: C.greenLight, color: C.green, fontSize: 11, fontWeight: 700,
                            padding: "4px 10px", borderRadius: 7, border: "none", cursor: "pointer",
                            display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
                            <Edit3 size={11}/>Edit
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {tab==="past" && (
                    <div style={{ padding: "10px 12px 12px", display: "flex", flexDirection: "column", gap: 7 }}>
                      {school.pastSessions.map((s, i) => (
                        <div key={i} style={{ background: C.softGray, borderRadius: 9, padding: "9px 10px",
                          display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 9, background: "#F3F4F6",
                              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                              <Archive size={15} color={C.sub}/>
                            </div>
                            <div>
                              <p style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{s.date}</p>
                              <p style={{ fontSize: 11, color: C.sub }}>{s.volunteer}</p>
                            </div>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: 5, background: C.greenLight,
                            borderRadius: 8, padding: "4px 9px", flexShrink: 0 }}>
                            <Hash size={11} color={C.green}/>
                            <p style={{ fontSize: 12, fontWeight: 800, color: C.green }}>{s.leads} leads</p>
                          </div>
                        </div>
                      ))}
                      <div style={{ background: C.forest, borderRadius: 9, padding: "8px 12px",
                        display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 2 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, color: "rgba(255,255,255,0.65)" }}>Total leads collected</p>
                        <p style={{ fontSize: 14, fontWeight: 800, color: C.white }}>
                          {school.pastSessions.reduce((a, s) => a + s.leads, 0)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Admin Requests ─────────────────────────────────────────────────────────────
function AdminRequests() {
  const [tab, setTab] = useState(0);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 16px" }}>
        <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, marginBottom: 12 }}>Requests</h1>
        <div style={{ background: "rgba(255,255,255,0.14)", borderRadius: 11, padding: 3, display: "flex", gap: 3 }}>
          {["School Requests","Staff Presence"].map((t,i) => (
            <button key={i} onClick={() => setTab(i)} style={{ flex: 1, padding: "7px 8px", borderRadius: 9, border: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 700,
              background: tab===i ? C.white : "transparent",
              color:      tab===i ? C.forest : "rgba(255,255,255,0.75)",
              transition: "all 0.18s" }}>{t}</button>
          ))}
        </div>
      </div>

      <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
        {tab === 0 ? (
          <>
            {/* Description bar */}
            <div style={{ background: C.blueLight, borderRadius: 10, padding: "10px 12px", display: "flex", alignItems: "flex-start", gap: 8 }}>
              <School size={15} color={C.blue} style={{ flexShrink: 0, marginTop: 1 }}/>
              <p style={{ fontSize: 12, color: "#1E40AF", fontWeight: 500, lineHeight: 1.5 }}>
                These schools were submitted by volunteers who identified them as potential partnership opportunities.
              </p>
            </div>

            {VOL_SUBMITTED_SCHOOLS.map(req => (
              <div key={req.id} style={{ background: C.white, borderRadius: 16, padding: "14px", border: `2px solid ${C.forest}`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                {/* School info */}
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
                  <div>
                    <p style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{req.school}</p>
                    <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{req.district}</p>
                  </div>
                  <span style={{ background: C.greenLight, color: C.green, fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 99, flexShrink: 0 }}>New Lead</span>
                </div>
                {/* Meta row */}
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <MapPin size={11} color={C.sub}/>
                    <p style={{ fontSize: 11, color: C.sub }}>{req.county} County · {req.zip}</p>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                    <User size={11} color={C.sub}/>
                    <p style={{ fontSize: 11, color: C.sub }}>Submitted by <strong style={{ color: C.text }}>{req.submittedBy}</strong> · {req.submitted}</p>
                  </div>
                </div>
                {/* Volunteer note */}
                {req.notes && (
                  <div style={{ background: C.softGray, borderRadius: 9, padding: "8px 10px", marginBottom: 12, borderLeft: `3px solid ${C.green}` }}>
                    <p style={{ fontSize: 12, color: C.text, fontStyle: "italic", lineHeight: 1.5 }}>"{req.notes}"</p>
                  </div>
                )}
                <button style={{ width: "100%", background: C.green, color: C.white, border: "none", borderRadius: 11,
                  padding: "11px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                  <Phone size={14}/>Review & Call School
                </button>
              </div>
            ))}
          </>
        ) : (
          <>
            {/* Description card — mirrors School Requests info card */}
            <div style={{ background: C.blueLight, borderRadius: 10, padding: "10px 12px",
              display: "flex", alignItems: "flex-start", gap: 8 }}>
              <Users size={15} color={C.blue} style={{ flexShrink: 0, marginTop: 1 }}/>
              <p style={{ fontSize: 12, color: "#1E40AF", fontWeight: 500, lineHeight: 1.5 }}>
                Volunteers requested staff presence for these sessions.
              </p>
            </div>

            {PRESENCE_REQUESTS.map(req => {
              const isClaimed = req.claimed > 0;
              return (
                <div key={req.id} style={{ background: C.white, borderRadius: 16, padding: "14px",
                  border: `2px solid ${C.forest}`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
                  {/* Header — mirrors school request card exactly */}
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 6 }}>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{req.school}</p>
                      <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{req.session}</p>
                    </div>
                    <span style={{
                      background: isClaimed ? C.greenLight : C.redLight,
                      color:      isClaimed ? C.green      : C.red,
                      fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 99, flexShrink: 0,
                    }}>
                      {isClaimed ? "Claimed by Staff" : "Unclaimed / Help Needed"}
                    </span>
                  </div>
                  {/* Location + schedule meta row */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={11} color={C.sub}/>
                      <p style={{ fontSize: 11, color: C.sub }}>{req.address}, {req.city} · {req.zip}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <Clock size={11} color={C.sub}/>
                      <p style={{ fontSize: 11, color: C.sub }}>{req.date} at {req.time}</p>
                    </div>
                  </div>
                  {/* Volunteer note callout */}
                  <div style={{ background: C.softGray, borderRadius: 9, padding: "7px 10px", marginBottom: 10,
                    borderLeft: `3px solid ${C.green}` }}>
                    <p style={{ fontSize: 11, color: C.sub, fontStyle: "italic" }}>
                      Volunteer requested staff presence at this session.
                    </p>
                  </div>
                  {/* Action button — identical to school requests */}
                  <button style={{ width: "100%", background: C.green, color: C.white, border: "none",
                    borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                    <UserCheck size={14}/>Claim Session
                  </button>
                </div>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}

// ── Admin Profile ──────────────────────────────────────────────────────────────
function AdminProfile({ onLogOut, onSessionClick }: { onLogOut: () => void; onSessionClick: (s: ClaimedSession) => void }) {
  const [appN, setAppN] = useState(true);
  const [smsN, setSmsN] = useState(false);
  const [rad,  setRad]  = useState(25);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 28px" }}>
        <div style={{ width: 66, height: 66, borderRadius: 33, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12, border: "3px solid rgba(255,255,255,0.25)" }}>
          <span style={{ color: C.white, fontSize: 24, fontWeight: 800 }}>SM</span>
        </div>
        <h1 style={{ color: C.white, fontSize: 20, fontWeight: 800 }}>Sarah Mitchell</h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 }}>Council Admin · GSWNY</p>
      </div>
      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 10 }}>My Claimed Sessions</p>
          {V_CLAIMED.map((s,i) => (
            <button key={s.id} onClick={() => onSessionClick(s)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 0",
                borderBottom: i<V_CLAIMED.length-1?`1px solid ${C.border}`:"none",
                background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Calendar size={17} color={C.green}/>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{s.session}</p>
                <p style={{ fontSize: 11, color: C.sub }}>{s.school} · {s.date}</p>
              </div>
              <ChevronRight size={14} color={C.sub}/>
            </button>
          ))}
        </div>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Notifications</p>
          {([["App Alerts",appN,()=>setAppN(!appN)],["SMS Alerts",smsN,()=>setSmsN(!smsN)]] as [string,boolean,()=>void][]).map(([l,v,fn]) => (
            <div key={l} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10 }}>
              <p style={{ fontSize:13,color:C.text }}>{l}</p><Toggle on={v} onChange={fn}/>
            </div>
          ))}
        </div>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Location Radius</p>
            <span style={{ fontSize: 14, fontWeight: 800, color: C.green }}>{rad} mi</span>
          </div>
          <input type="range" min={5} max={100} value={rad} onChange={e=>setRad(+e.target.value)} style={{ width:"100%",accentColor:C.green }}/>
        </div>
        <button onClick={onLogOut} style={{ background:C.redLight,color:C.red,border:"none",borderRadius:14,padding:"14px",fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8 }}>
          <LogOut size={16}/>Log Out
        </button>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// VOLUNTEER SCREENS
// ═══════════════════════════════════════════════════════════════════════════════

function VolunteerHome({ onBellClick, onSessionClick }: { onBellClick: () => void; onSessionClick: (s: ClaimedSession) => void }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray, position: "relative" }}>
      <div style={{ background: C.forest, padding: "18px 16px 20px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div>
            <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>Welcome back,</p>
            <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, lineHeight: 1.2, marginTop: 2 }}>Jamie Okafor</h1>
            <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 3 }}>SU #1042 — Western Erie</p>
          </div>
          <button onClick={onBellClick} style={{ background: "rgba(255,255,255,0.12)", borderRadius: 22, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", position: "relative" }}>
            <Bell size={20} color={C.white}/>
            <span style={{ position: "absolute", top: 9, right: 9, width: 9, height: 9, background: C.amber, borderRadius: 99, border: `2px solid ${C.forest}` }}/>
          </button>
        </div>
      </div>

      {/* Report banner */}
      {!dismissed && (
        <button onClick={() => setModalOpen(true)} style={{
          width: "100%", border: "none", cursor: "pointer", textAlign: "left",
          background: "linear-gradient(90deg, #78350F 0%, #92400E 100%)",
          padding: "12px 16px", display: "flex", alignItems: "center", gap: 12,
          position: "relative", overflow: "hidden",
        }}>
          <div style={{ position: "absolute", inset: 0, opacity: 0.07,
            background: "linear-gradient(105deg,transparent 40%,rgba(255,255,255,0.7) 50%,transparent 60%)",
            animation: "shimmer 2.6s ease-in-out infinite" }}/>
          <div style={{ width: 38, height: 38, borderRadius: 11, background: "rgba(251,191,36,0.2)",
            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <ClipboardList size={20} color={C.amber}/>
          </div>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 10, fontWeight: 700, color: C.amber, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 2 }}>Action Required</p>
            <p style={{ fontSize: 13, fontWeight: 700, color: C.white, lineHeight: 1.3 }}>
              Complete your Post-Session Report for <span style={{ color: C.amber }}>{PENDING_REPORT.school}</span>!
            </p>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginTop: 2 }}>{PENDING_REPORT.session} · {PENDING_REPORT.date} · Tap to submit</p>
          </div>
          <ChevronRight size={18} color={C.amber}/>
          <div onClick={e => { e.stopPropagation(); setDismissed(true); }}
            style={{ position: "absolute", top: 8, right: 8, width: 22, height: 22, borderRadius: 99,
              background: "rgba(255,255,255,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X size={12} color="rgba(255,255,255,0.6)"/>
          </div>
        </button>
      )}

      {/* Claimed carousel */}
      <div style={{ paddingTop: 14 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingInline: 16, marginBottom: 10 }}>
          <p style={{ fontSize: 15, fontWeight: 700, color: C.text }}>My Claimed Sessions</p>
          <span style={{ fontSize: 12, color: C.green, fontWeight: 700 }}>See All</span>
        </div>
        <div style={{ display: "flex", gap: 12, paddingInline: 16, overflowX: "auto", paddingBottom: 6 }}>
          {V_CLAIMED.map(s => (
            <button key={s.id} onClick={() => onSessionClick(s)} style={{
              minWidth: 200, background: `linear-gradient(135deg,${C.green} 0%,#008E48 100%)`,
              borderRadius: 16, padding: 16, flexShrink: 0, boxShadow: "0 4px 14px rgba(0,174,88,0.3)",
              border: "none", cursor: "pointer", textAlign: "left",
            }}>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginBottom: 5 }}>{s.date} · {s.time}</p>
              <p style={{ color: C.white, fontSize: 14, fontWeight: 800, marginBottom: 3 }}>{s.session}</p>
              <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 12 }}>{s.school}</p>
              <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 12 }}>
                <MapPin size={11} color="rgba(255,255,255,0.65)"/>
                <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 11 }}>{s.county} County</p>
              </div>
            </button>
          ))}
          <div style={{ minWidth: 110, background: C.white, borderRadius: 16, padding: 16, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", border: `2px dashed ${C.border}`, cursor: "pointer" }}>
            <Plus size={20} color={C.sub}/>
            <p style={{ color: C.sub, fontSize: 12, fontWeight: 600, marginTop: 6 }}>Find More</p>
          </div>
        </div>
      </div>

      {/* Unstaffed near me */}
      <div style={{ padding: "14px 16px 20px" }}>
        <p style={{ fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 10 }}>Unstaffed Sessions Near Me</p>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {FIND_SESSIONS.filter(s => s.volunteersClaimed < s.volunteersNeeded).slice(0, 4).map(ev => (
            <div key={ev.id} style={{ background: C.white, borderRadius: 12, padding: "12px 14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              borderLeft: `3px solid ${ev.volunteersClaimed===0 ? C.red : C.amber}` }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{ev.school}</p>
                  <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{ev.session} · {ev.date}</p>
                  <div style={{ marginTop: 6 }}>
                    <SlotBadge claimed={ev.volunteersClaimed} needed={ev.volunteersNeeded}/>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, marginLeft: 8 }}>
                  <Navigation size={11} color={C.sub}/>
                  <p style={{ fontSize: 11, color: C.sub }}>{ev.distance}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {modalOpen && (
        <ReportModal school={PENDING_REPORT.school} session={PENDING_REPORT.session} date={PENDING_REPORT.date}
          onClose={() => { setModalOpen(false); setDismissed(true); }}/>
      )}
      <style>{`@keyframes shimmer{0%,100%{transform:translateX(-200%)}50%{transform:translateX(200%)}}`}</style>
    </div>
  );
}

// ── Volunteer Find ─────────────────────────────────────────────────────────────
function VolunteerFind() {
  const [query,    setQuery]    = useState("");
  const [viewMode, setViewMode] = useState<"list"|"map">("list");

  // Sort: unclaimed first, then partial, then fully staffed
  const sorted = useMemo(() => {
    const filtered = FIND_SESSIONS.filter(s =>
      s.school.toLowerCase().includes(query.toLowerCase()) ||
      s.session.toLowerCase().includes(query.toLowerCase()) ||
      s.county.toLowerCase().includes(query.toLowerCase())
    );
    return [...filtered].sort((a, b) => {
      const rank = (s: typeof a) =>
        s.volunteersClaimed === 0 ? 0 :
        s.volunteersClaimed < s.volunteersNeeded ? 1 : 2;
      return rank(a) - rank(b);
    });
  }, [query]);

  // Group for section labels
  const unclaimed = sorted.filter(s => s.volunteersClaimed === 0);
  const partial   = sorted.filter(s => s.volunteersClaimed > 0 && s.volunteersClaimed < s.volunteersNeeded);
  const full      = sorted.filter(s => s.volunteersClaimed >= s.volunteersNeeded);

  const SessionCard = ({ ev }: { ev: typeof FIND_SESSIONS[0] }) => {
    const isUnclaimed = ev.volunteersClaimed === 0;
    const isFull      = ev.volunteersClaimed >= ev.volunteersNeeded;
    return (
      <div style={{
        background: isUnclaimed ? "#FFF5F5" : C.white, borderRadius: 14, padding: "14px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
        border: isUnclaimed ? `1.5px solid ${C.red}20` : `1px solid ${C.border}`,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{ev.school}</p>
            <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{ev.session} · {ev.date}</p>
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
              <MapPin size={11} color={C.sub}/>
              <p style={{ fontSize: 11, color: C.sub }}>{ev.county} County</p>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4, marginLeft: 8, flexShrink: 0 }}>
            <Navigation size={12} color={C.sub}/>
            <p style={{ fontSize: 12, color: C.sub }}>{ev.distance}</p>
          </div>
        </div>
        <div style={{ marginBottom: isFull ? 0 : 10 }}>
          <SlotBadge claimed={ev.volunteersClaimed} needed={ev.volunteersNeeded}/>
        </div>
        {!isFull && (
          <button style={{ width: "100%", background: isUnclaimed ? C.red : C.green, color: C.white, border: "none",
            borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 700, cursor: "pointer",
            marginTop: 10 }}>
            Claim Session
          </button>
        )}
      </div>
    );
  };

  const SectionLabel = ({ label, count, color }: { label: string; count: number; color: string }) => (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, marginTop: 4 }}>
      <p style={{ fontSize: 12, fontWeight: 800, color, textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</p>
      <span style={{ background: color + "20", color, fontSize: 11, fontWeight: 700, padding: "1px 7px", borderRadius: 99 }}>{count}</span>
      <div style={{ flex: 1, height: 1, background: color + "25" }}/>
    </div>
  );

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 16px" }}>
        <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, marginBottom: 12 }}>Find Sessions</h1>
        <div style={{ background: "rgba(255,255,255,0.14)", borderRadius: 11, display: "flex", alignItems: "center", padding: "9px 12px", gap: 8, marginBottom: 10 }}>
          <Search size={16} color="rgba(255,255,255,0.65)"/>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="School, county, or zip…"
            style={{ background: "transparent", border: "none", outline: "none", color: C.white, fontSize: 14, flex: 1, fontFamily: "inherit" }}
            className="placeholder:text-white/40"/>
        </div>
        <div style={{ background: "rgba(255,255,255,0.14)", borderRadius: 11, padding: 3, display: "flex", gap: 3 }}>
          {(["list","map"] as const).map(m => (
            <button key={m} onClick={() => setViewMode(m)} style={{ flex: 1, padding: "7px", borderRadius: 9, border: "none", cursor: "pointer",
              fontSize: 13, fontWeight: 700, background: viewMode===m ? C.white : "transparent",
              color: viewMode===m ? C.forest : "rgba(255,255,255,0.75)",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
              {m==="list" ? <List size={14}/> : <MapIcon size={14}/>}
              {m==="list" ? "List" : "Map"}
            </button>
          ))}
        </div>
      </div>

      {viewMode === "list" ? (
        <div style={{ padding: "12px 16px 20px" }}>
          {unclaimed.length > 0 && (
            <>
              <SectionLabel label="Unclaimed — Needs Volunteers" count={unclaimed.length} color={C.red}/>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                {unclaimed.map(ev => <SessionCard key={ev.id} ev={ev}/>)}
              </div>
            </>
          )}
          {partial.length > 0 && (
            <>
              <SectionLabel label="Partially Staffed" count={partial.length} color="#D97706"/>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                {partial.map(ev => <SessionCard key={ev.id} ev={ev}/>)}
              </div>
            </>
          )}
          {full.length > 0 && (
            <>
              <SectionLabel label="Fully Staffed" count={full.length} color={C.sub}/>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {full.map(ev => <SessionCard key={ev.id} ev={ev}/>)}
              </div>
            </>
          )}
          {sorted.length === 0 && (
            <p style={{ textAlign: "center", color: C.sub, fontSize: 13, marginTop: 40 }}>No sessions match your search.</p>
          )}
        </div>
      ) : (
        <div style={{ padding: 16 }}>
          <div style={{ background: "#DCFCE7", borderRadius: 16, height: 290, position: "relative", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg,#DCFCE7 0%,#BBF7D0 60%,#A7F3D0 100%)" }}/>
            {[{x:"28%",y:"32%",c:C.red},{x:"55%",y:"50%",c:C.red},{x:"40%",y:"20%",c:C.red},{x:"68%",y:"27%",c:C.amber},{x:"75%",y:"60%",c:C.amber},{x:"40%",y:"68%",c:C.sub},{x:"20%",y:"60%",c:C.sub}].map((pin,i) => (
              <div key={i} style={{ position:"absolute",left:pin.x,top:pin.y,transform:"translate(-50%,-50%)",zIndex:2 }}>
                <div style={{ width:28,height:28,borderRadius:99,display:"flex",alignItems:"center",justifyContent:"center",background:pin.c,boxShadow:"0 2px 8px rgba(0,0,0,0.25)" }}>
                  <MapPin size={13} color={C.white}/>
                </div>
              </div>
            ))}
            <div style={{ position:"relative",textAlign:"center",background:"rgba(255,255,255,0.9)",padding:"10px 18px",borderRadius:12 }}>
              <p style={{ color:C.forest,fontWeight:700,fontSize:13 }}>7 sessions near you</p>
              <p style={{ color:C.sub,fontSize:11,marginTop:2 }}>3 unclaimed · 2 partial · 2 staffed</p>
            </div>
          </div>
          {/* Map legend */}
          <div style={{ background: C.white, borderRadius: 12, padding: 12, marginTop: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
            {[[C.red,"Unclaimed"],[C.amber,"Partial"],[C.sub,"Staffed"]].map(([c,l]) => (
              <div key={l} style={{ display:"flex",alignItems:"center",gap:5 }}>
                <div style={{ width:10,height:10,borderRadius:99,background:c as string }}/>
                <p style={{ fontSize:11,color:C.sub,fontWeight:500 }}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Volunteer Calendar ─────────────────────────────────────────────────────────
function VolunteerCalendar() {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const startDay = 3, totalDays = 31;
  const days   = Array.from({ length: totalDays }, (_, i) => i + 1);
  const blanks = Array.from({ length: startDay });
  const dotColor = (d: number) => {
    const ev = CAL_EVENTS[d];
    if (!ev) return null;
    if (ev.claimed.length > 0)   return C.green;
    if (ev.unstaffed.length > 0) return C.red;
    if (ev.staffed.length > 0)   return C.sub;
    return null;
  };
  const data = selectedDay ? CAL_EVENTS[selectedDay] : null;
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800 }}>Calendar</h1>
          <span style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, fontWeight: 500 }}>July 2026</span>
        </div>
      </div>
      <div style={{ background: C.white, margin: 16, borderRadius: 16, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", marginBottom: 6 }}>
          {["S","M","T","W","T","F","S"].map((d,i) => <div key={i} style={{ textAlign:"center",fontSize:11,fontWeight:700,color:C.sub,padding:"3px 0" }}>{d}</div>)}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: "3px 1px" }}>
          {blanks.map((_,i) => <div key={`b${i}`}/>)}
          {days.map(d => {
            const dot=dotColor(d), isSel=selectedDay===d, isToday=d===6;
            return (
              <button key={d} onClick={() => setSelectedDay(isSel?null:d)} style={{ background:isSel?C.green:isToday?C.greenLight:"transparent",borderRadius:9,padding:"5px 2px",border:"none",cursor:"pointer" }}>
                <p style={{ textAlign:"center",fontSize:13,fontWeight:isToday||isSel?800:400,color:isSel?C.white:isToday?C.green:C.text }}>{d}</p>
                {dot && <div style={{ display:"flex",justifyContent:"center",marginTop:2 }}><span style={{ width:5,height:5,borderRadius:99,background:isSel?"rgba(255,255,255,0.7)":dot,display:"block" }}/></div>}
              </button>
            );
          })}
        </div>
        <div style={{ display:"flex",alignItems:"center",gap:16,marginTop:10,borderTop:`1px solid ${C.border}`,paddingTop:10 }}>
          {([["Claimed",C.green],["Unstaffed",C.red],["Staffed",C.sub]] as [string,string][]).map(([l,c]) => (
            <div key={l} style={{ display:"flex",alignItems:"center",gap:4 }}><span style={{ width:7,height:7,borderRadius:99,background:c,display:"block" }}/><p style={{ fontSize:10,color:C.sub }}>{l}</p></div>
          ))}
        </div>
      </div>
      {selectedDay && (
        <div style={{ padding:"0 16px 20px",display:"flex",flexDirection:"column",gap:10 }}>
          <p style={{ fontSize:15,fontWeight:700,color:C.text }}>July {selectedDay}</p>
          {data ? (
            <>
              {data.claimed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.green}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.green,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Your Claimed Sessions</p>{data.claimed.map((s:any,i:number)=><div key={i}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.session}</p><p style={{ fontSize:12,color:C.sub }}>{s.school} · {s.time}</p></div>)}</div>}
              {data.unstaffed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.red}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.red,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Unstaffed Opportunities</p>{data.unstaffed.map((s:any,i:number)=><div key={i}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.session}</p><p style={{ fontSize:12,color:C.sub }}>{s.school} · {s.time}</p><button style={{ marginTop:8,background:C.green,color:C.white,border:"none",borderRadius:9,padding:"8px 16px",fontSize:12,fontWeight:700,cursor:"pointer" }}>Claim Session</button></div>)}</div>}
              {data.staffed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.sub}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.sub,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Fully Staffed Sessions</p>{data.staffed.map((s:any,i:number)=><div key={i}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.session}</p><p style={{ fontSize:12,color:C.sub }}>{s.school} · {s.time}</p></div>)}</div>}
            </>
          ) : (
            <div style={{ background:C.white,borderRadius:12,padding:20,textAlign:"center",boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ color:C.sub,fontSize:13 }}>No sessions on July {selectedDay}</p></div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Volunteer Profile ──────────────────────────────────────────────────────────
function VolunteerProfile({ onLogOut, onSessionClick }: { onLogOut: () => void; onSessionClick: (s: ClaimedSession) => void }) {
  const [tab,      setTab]      = useState(0);
  const [appN,     setAppN]     = useState(true);
  const [smsN,     setSmsN]     = useState(true);
  const [radius,   setRadius]   = useState(15);
  const [addOpen,  setAddOpen]  = useState(false);
  const totalLeads = V_PAST.reduce((a, s) => a + s.leads, 0);

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray, position: "relative" }}>
      <div style={{ background: C.forest, padding: "18px 16px 28px" }}>
        <div style={{ width: 66, height: 66, borderRadius: 33, background: C.green,
          display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12,
          border: "3px solid rgba(255,255,255,0.25)" }}>
          <span style={{ color: C.white, fontSize: 24, fontWeight: 800 }}>JO</span>
        </div>
        <h1 style={{ color: C.white, fontSize: 20, fontWeight: 800 }}>Jamie Okafor</h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 }}>SU #1042 — Western Erie</p>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 12 }}>
          <span style={{ background: C.greenLight, color: C.green, fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 99 }}>Active Volunteer</span>
          <span style={{ background: "rgba(255,255,255,0.12)", color: "rgba(255,255,255,0.8)", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 99 }}>{totalLeads} Total Leads</span>
        </div>
      </div>

      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        {/* Add New School CTA */}
        <button onClick={() => setAddOpen(true)} style={{
          width: "100%", background: C.green, color: C.white, border: "none", borderRadius: 14,
          padding: "14px 16px", fontSize: 14, fontWeight: 700, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 4px 16px rgba(0,174,88,0.3)",
        }}>
          Request to Add a New School
        </button>

        {/* Session tabs */}
        <div style={{ background: C.border, borderRadius: 11, padding: 3, display: "flex", gap: 3 }}>
          {["Upcoming Sessions","Past Sessions History"].map((t,i) => (
            <button key={i} onClick={() => setTab(i)} style={{ flex: 1, padding: "8px 4px", borderRadius: 9, border: "none", cursor: "pointer",
              fontSize: 11, fontWeight: 700, lineHeight: 1.2,
              background: tab===i ? C.white : "transparent",
              color:      tab===i ? C.text  : C.sub, transition: "all 0.18s" }}>{t}</button>
          ))}
        </div>

        <div style={{ background: C.white, borderRadius: 14, overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          {tab === 0 ? (
            V_CLAIMED.map((s,i) => (
              <button key={s.id} onClick={() => onSessionClick(s)}
                style={{ width:"100%",padding:"12px 14px",display:"flex",alignItems:"center",gap:10,
                  borderBottom:i<V_CLAIMED.length-1?`1px solid ${C.border}`:"none",
                  background:"none",border:"none",cursor:"pointer",textAlign:"left" }}>
                <div style={{ width:40,height:40,borderRadius:12,background:C.greenLight,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                  <Calendar size={18} color={C.green}/>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.session}</p>
                  <p style={{ fontSize:11,color:C.sub }}>{s.school} · {s.date} at {s.time}</p>
                </div>
                <ChevronRight size={14} color={C.sub}/>
              </button>
            ))
          ) : (
            <>
              {V_PAST.map((s,i) => (
                <div key={s.id} style={{ padding:"12px 14px",display:"flex",alignItems:"center",gap:10,borderBottom:i<V_PAST.length-1?`1px solid ${C.border}`:"none" }}>
                  <div style={{ width:40,height:40,borderRadius:12,background:"#F3F4F6",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                    <CheckCircle size={18} color={C.sub}/>
                  </div>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.session}</p>
                    <p style={{ fontSize:11,color:C.sub }}>{s.school} · {s.date}</p>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",gap:4,background:C.greenLight,borderRadius:8,padding:"4px 9px",flexShrink:0 }}>
                    <Hash size={11} color={C.green}/>
                    <p style={{ fontSize:12,fontWeight:800,color:C.green }}>{s.leads}</p>
                  </div>
                </div>
              ))}
              <div style={{ padding:"10px 14px",background:C.softGray,borderTop:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"space-between" }}>
                <p style={{ fontSize:12,fontWeight:700,color:C.sub }}>Total leads submitted</p>
                <div style={{ display:"flex",alignItems:"center",gap:5,background:C.forest,borderRadius:99,padding:"4px 12px" }}>
                  <Hash size={12} color={C.white}/>
                  <p style={{ fontSize:13,fontWeight:800,color:C.white }}>{totalLeads}</p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Settings */}
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Settings</p>
          {([["App Notifications",appN,()=>setAppN(!appN)],["SMS Alerts",smsN,()=>setSmsN(!smsN)]] as [string,boolean,()=>void][]).map(([l,v,fn]) => (
            <div key={l} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12 }}>
              <p style={{ fontSize:13,color:C.text }}>{l}</p><Toggle on={v} onChange={fn}/>
            </div>
          ))}
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6 }}>
            <p style={{ fontSize:13,color:C.text }}>Location Radius</p>
            <span style={{ fontSize:14,fontWeight:800,color:C.green }}>{radius} mi</span>
          </div>
          <input type="range" min={5} max={75} value={radius} onChange={e=>setRadius(+e.target.value)} style={{ width:"100%",accentColor:C.green }}/>
        </div>

        <button onClick={onLogOut} style={{ background:C.redLight,color:C.red,border:"none",borderRadius:14,padding:"14px",fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8 }}>
          <LogOut size={16}/>Log Out
        </button>
      </div>

      {addOpen && <AddSchoolModal onClose={() => setAddOpen(false)}/>}
    </div>
  );
}

// ── Nav / Frame ────────────────────────────────────────────────────────────────
const ADMIN_TABS = [{Icon:Home,label:"Home"},{Icon:Users,label:"Directory"},{Icon:FileText,label:"Requests"},{Icon:User,label:"Profile"}];
const VOL_TABS   = [{Icon:Home,label:"Home"},{Icon:Search,label:"Find"},{Icon:Calendar,label:"Calendar"},{Icon:User,label:"Profile"}];

function BottomNav({ tabs, active, setActive }: { tabs:{Icon:any;label:string}[]; active:number; setActive:(i:number)=>void }) {
  return (
    <div style={{ background:C.white,borderTop:`1px solid ${C.border}`,height:82,display:"flex",alignItems:"flex-start",paddingTop:8,flexShrink:0 }}>
      {tabs.map(({Icon,label},i) => {
        const on=active===i;
        return (
          <button key={i} onClick={()=>setActive(i)} style={{ flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:3,background:"none",border:"none",cursor:"pointer",padding:"6px 0" }}>
            <Icon size={23} color={on?C.green:"#C2C8C2"} strokeWidth={on?2.3:1.7}/>
            <p style={{ fontSize:10,fontWeight:on?700:500,color:on?C.green:C.sub }}>{label}</p>
          </button>
        );
      })}
    </div>
  );
}

function PhoneFrame({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ width:393,height:852,background:C.white,borderRadius:52,overflow:"hidden",
      boxShadow:"0 0 0 11px #1A1A1A,0 0 0 13px #2E2E2E,0 40px 90px rgba(0,0,0,0.65)",
      display:"flex",flexDirection:"column",flexShrink:0,position:"relative" }}>
      {children}
    </div>
  );
}

// ── Root ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [role,            setRole]            = useState<Role>("admin");
  const [adminTab,        setAdminTab]        = useState(0);
  const [volTab,          setVolTab]          = useState(0);
  const [showNotifs,      setShowNotifs]      = useState(false);
  const [selectedSession, setSelectedSession] = useState<ClaimedSession | null>(null);

  const openNotifs    = () => setShowNotifs(true);
  const closeNotifs   = () => setShowNotifs(false);
  const openSession   = (s: ClaimedSession) => setSelectedSession(s);
  const closeSession  = () => setSelectedSession(null);

  const adminScreens = [
    <AdminHome onBellClick={openNotifs}/>,
    <AdminDirectory/>,
    <AdminRequests/>,
    <AdminProfile onLogOut={()=>{}} onSessionClick={openSession}/>,
  ];
  const volScreens = [
    <VolunteerHome onBellClick={openNotifs} onSessionClick={openSession}/>,
    <VolunteerFind/>,
    <VolunteerCalendar/>,
    <VolunteerProfile onLogOut={()=>{}} onSessionClick={openSession}/>,
  ];

  return (
    <div style={{ minHeight:"100vh", background:`linear-gradient(150deg,${C.forest} 0%,#1B5E35 50%,#0A2A14 100%)`,
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",
      padding:32,gap:24,fontFamily:"Inter,-apple-system,sans-serif" }}>

      {/* Role switcher */}
      <div style={{ display:"flex",flexDirection:"column",alignItems:"center",gap:6 }}>
        <p style={{ color:"rgba(255,255,255,0.4)",fontSize:11,fontWeight:600,textTransform:"uppercase",letterSpacing:"0.1em" }}>View Mode</p>
        <div style={{ background:"rgba(255,255,255,0.1)",borderRadius:99,padding:4,display:"flex",gap:4 }}>
          {(["admin","volunteer"] as Role[]).map(r => (
            <button key={r} onClick={() => { setRole(r); setAdminTab(0); setVolTab(0); }} style={{
              padding:"9px 26px",borderRadius:99,border:"none",cursor:"pointer",fontSize:13,fontWeight:700,
              background:role===r?C.white:"transparent",
              color:role===r?C.forest:"rgba(255,255,255,0.7)",
              boxShadow:role===r?"0 2px 8px rgba(0,0,0,0.2)":"none",
              transition:"all 0.2s",
            }}>
              {r==="admin" ? "Admin View" : "Volunteer View"}
            </button>
          ))}
        </div>
      </div>

      <PhoneFrame>
        <StatusBar/>
        {role==="admin" ? (
          <>{adminScreens[adminTab]}<BottomNav tabs={ADMIN_TABS} active={adminTab} setActive={setAdminTab}/></>
        ) : (
          <>{volScreens[volTab]}<BottomNav tabs={VOL_TABS} active={volTab} setActive={setVolTab}/></>
        )}
        {showNotifs && (
          <NotificationsHub onClose={closeNotifs} role={role}/>
        )}
        {selectedSession && (
          <SessionDetailModal session={selectedSession} onClose={closeSession}/>
        )}
      </PhoneFrame>

      <p style={{ color:"rgba(255,255,255,0.25)",fontSize:11,fontWeight:500 }}>GSWNY Hub · iOS Prototype · July 2026</p>
    </div>
  );
}
