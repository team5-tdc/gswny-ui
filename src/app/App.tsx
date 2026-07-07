import React, { useState, useMemo } from "react";
import {
  Bell, Search, Filter, ChevronRight, MapPin, Calendar,
  Home, Users, FileText, User, CheckCircle, Phone,
  LogOut, Navigation, List, Map as MapIcon, Plus,
  Star, Edit3, AlertCircle, X, ClipboardList,
  Hash, School,
  AlertTriangle, UserCheck, ArrowLeft, Clock,
} from "lucide-react";
import {
  type Role,
  type School as SchoolRecord,
  type Session,
  type SessionVolunteer,
  type SchoolRequest,
  type PresenceRequest,
  type Notification as NotificationItem,
  type UserProfile,
  useSchools, addSchool, updateSchool, deleteSchool,
  useSessions, addSession, updateSession, deleteSession, claimSession, unclaimSession, submitPostSessionReport,
  sessionsForSchool, unstaffedSessions, sessionsClaimedBy, pastSessionsFor, pendingReportFor,
  useSchoolRequests, addSchoolRequest, markSchoolRequestReviewed,
  usePresenceRequests, claimPresenceRequest,
  useNotifications,
  useUserProfile, updateUserProfile,
  CURRENT_ADMIN_ID, CURRENT_VOLUNTEER_ID,
} from "../lib/firestore";
import { formatRelativeTime } from "../lib/relativeTime";
import { isOnboarded, markOnboarded } from "../lib/onboarding";

// ── Brand tokens ───────────────────────────────────────────────────────────────
const C = {
  green:      "#00AE58",
  forest:     "#0D3C1D",
  cream:      "#FAF9F5",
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
const CARD_SHADOW = "0px 4px 12px rgba(0, 0, 0, 0.05)";

// ── Types ──────────────────────────────────────────────────────────────────────
type Priority = "urgent" | "high" | "medium";

// Simple full-phone-frame loading placeholder, shown while the initial
// Firestore snapshots for schools/sessions are still loading.
function LoadingState() {
  return (
    <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", background: C.cream }}>
      <p style={{ color: C.sub, fontSize: 13, fontWeight: 600 }}>Loading GSWNY Hub…</p>
    </div>
  );
}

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

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button onClick={onChange} style={{ width: 46, height: 26, borderRadius: 99, border: "none", cursor: "pointer",
      background: on ? C.green : "#D1D5DB", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 20, height: 20,
        borderRadius: 99, background: C.white, boxShadow: "0 1px 4px rgba(0,0,0,0.25)", transition: "left 0.2s" }}/>
    </button>
  );
}

function TrefoilMark({ size = 28, color = C.green }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="22" cy="24" r="16" fill={color}/>
      <circle cx="42" cy="24" r="16" fill={color}/>
      <circle cx="32" cy="42" r="16" fill={color}/>
      <circle cx="32" cy="31" r="9" fill={C.forest} fillOpacity="0.18"/>
    </svg>
  );
}

function HomeTrefoilLogo() {
  return (
    <div style={{ width: 54, height: 54, borderRadius: 18, background: C.white,
      display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      boxShadow: CARD_SHADOW }}>
      <TrefoilMark size={38}/>
    </div>
  );
}

function toDisplayDate(value: string) {
  if (!value) return "";
  if (!value.includes("-")) return value;
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function toDisplayTime(value: string) {
  if (!value) return "";
  if (!value.includes(":")) return value;
  const [hour, minute] = value.split(":").map(Number);
  const suffix = hour >= 12 ? "PM" : "AM";
  const hour12 = hour % 12 || 12;
  return `${hour12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function toDayOfWeek(isoDate: string) {
  if (!isoDate) return "";
  return new Date(`${isoDate}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" });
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
function ReportModal({ sessionId, school, session, date, onClose }: {
  sessionId: string; school: string; session: string; date: string; onClose: () => void;
}) {
  const [leads,      setLeads]      = useState("");
  const [submitted,  setSubmitted]  = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!leads) return;
    setSubmitting(true);
    try {
      await submitPostSessionReport(sessionId, Number(leads));
      setSubmitted(true);
      setTimeout(onClose, 1400);
    } finally {
      setSubmitting(false);
    }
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
            <button onClick={handleSubmit} disabled={!leads || submitting} style={{
              width: "100%", padding: "15px", borderRadius: 14, border: "none",
              background: leads ? C.green : C.border, color: leads ? C.white : C.sub,
              fontSize: 15, fontWeight: 700, cursor: leads && !submitting ? "pointer" : "default",
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              boxShadow: leads ? "0 4px 16px rgba(0,174,88,0.3)" : "none",
              transition: "all 0.2s",
            }}>
              <ClipboardList size={16}/>{submitting ? "Submitting…" : "Submit Report"}
            </button>
          </div>
        )}
      </div>
      <style>{`@keyframes slideUp { from { transform:translateY(100%) } to { transform:translateY(0) } }`}</style>
    </div>
  );
}

// ── Request New School Page (volunteer, full-screen — per spec Part 3) ────────────
function RequestSchoolPage({ submittedBy, onClose }: {
  submittedBy: { id: string; name: string };
  onClose: () => void;
}) {
  const [name,       setName]       = useState("");
  const [district,   setDistrict]   = useState("");
  const [zip,        setZip]        = useState("");
  const [notes,      setNotes]      = useState("");
  const [submitted,  setSubmitted]  = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const ready = name.trim() && district.trim() && zip.trim().length >= 5;

  const handleSubmit = async () => {
    if (!ready) return;
    setSubmitting(true);
    try {
      await addSchoolRequest({
        submittedByUserId: submittedBy.id,
        submittedByName: submittedBy.name,
        schoolName: name.trim(),
        district: district.trim(),
        zip: zip.trim(),
        county: "",
        notes: notes.trim(),
      });
      setSubmitted(true);
      setTimeout(onClose, 1500);
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle: React.CSSProperties = {
    width: "100%", padding: "12px 13px", borderRadius: 12, border: `1.5px solid ${C.border}`,
    fontSize: 14, color: C.text, background: C.white, outline: "none", fontFamily: "inherit", boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: C.forest, marginBottom: 7, display: "block" };

  if (submitted) {
    return (
      <div style={{ flex: 1, background: C.cream, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center", gap: 14, padding: 32 }}>
        <div style={{ width: 64, height: 64, borderRadius: 99, background: C.greenLight,
          display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckCircle size={32} color={C.green}/>
        </div>
        <p style={{ fontSize: 18, fontWeight: 900, color: C.forest }}>School Request Submitted!</p>
        <p style={{ fontSize: 13, color: C.sub, textAlign: "center", lineHeight: 1.5 }}>
          <strong>{name}</strong> has been sent to your council admin queue for review.
        </p>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative", paddingBottom: 86 }}>
      <div style={{ background: C.forest, padding: "16px 16px 18px" }}>
        <button onClick={onClose} style={{ background: "rgba(255,255,255,0.14)", color: C.white, border: "none",
          borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 7,
          fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
          <ArrowLeft size={16}/>Cancel
        </button>
        <h1 style={{ color: C.white, fontSize: 21, fontWeight: 900, marginTop: 14 }}>Request a New School</h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 3 }}>Submit for admin review</p>
      </div>

      <div style={{ padding: "14px 16px" }}>
        <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 14,
          display: "flex", flexDirection: "column", gap: 13 }}>
          <div>
            <label style={labelStyle}>School Name</label>
            <input value={name} onChange={e => setName(e.target.value)}
              placeholder="e.g. Riverside Charter School" style={fieldStyle}/>
          </div>
          <div>
            <label style={labelStyle}>School District / Area</label>
            <input value={district} onChange={e => setDistrict(e.target.value)}
              placeholder="e.g. Buffalo Public Schools" style={fieldStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Zip Code</label>
            <input value={zip} inputMode="numeric" maxLength={5}
              onChange={e => setZip(e.target.value.replace(/\D/g, "").slice(0, 5))}
              placeholder="e.g. 14201" style={fieldStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Additional Notes or Context</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4}
              placeholder="Add any context here about who to call, building rules, or local scout interest..."
              style={{ ...fieldStyle, resize: "none", lineHeight: 1.5 }}/>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px 18px",
        background: "rgba(250,249,245,0.94)", boxShadow: "0 -4px 18px rgba(0,0,0,0.06)" }}>
        <button onClick={handleSubmit} disabled={!ready || submitting} style={{ width: "100%",
          background: ready ? C.green : C.border, color: ready ? C.white : C.sub,
          border: "none", borderRadius: 16, padding: "14px", fontSize: 14, fontWeight: 900,
          cursor: ready && !submitting ? "pointer" : "default",
          display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          boxShadow: ready ? "0 4px 14px rgba(0,174,88,0.22)" : "none" }}>
          <Plus size={16}/>{submitting ? "Submitting…" : "Submit School Request"}
        </button>
      </div>
    </div>
  );
}

// ── Session Detail Modal ───────────────────────────────────────────────────────
function SessionDetailModal({ session, onClose }: { session: Session; onClose: () => void }) {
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
              {session.name} · {toDisplayDate(session.date)}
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
          <p style={{ fontSize: 18, fontWeight: 900, color: C.text, marginBottom: 4 }}>{session.schoolName}</p>
          <p style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>{session.district}</p>
          <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{session.county} County</p>
        </InfoCard>

        {/* Location */}
        <InfoCard icon={MapPin} iconColor={C.blue} iconBg={C.blueLight} title="Location">
          <p style={{ fontSize: 14, fontWeight: 700, color: C.text, marginBottom: 3 }}>{session.streetAddress}</p>
          <p style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>{session.city}, NY {session.zip}</p>
        </InfoCard>

        {/* Schedule */}
        <InfoCard icon={Clock} iconColor="#D97706" iconBg={C.amberLight} title="Schedule">
          <DetailRow label="Date"      value={`${toDayOfWeek(session.date)}, ${toDisplayDate(session.date)} 2026`}/>
          <DetailRow label="Time"      value={`${toDisplayTime(session.startTime)} - ${toDisplayTime(session.endTime)}`}/>
          <DetailRow label="Session"   value={session.name}/>
          <DetailRow label="County"    value={`${session.county} County`}/>
        </InfoCard>

        {/* Notes & Arrival Instructions */}
        <InfoCard icon={ClipboardList} iconColor={C.forest} iconBg="#E8F5EE" title="Notes & Arrival Instructions">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {session.arrivalSteps.length === 0 ? (
              <p style={{ fontSize: 13, color: C.sub, fontWeight: 500 }}>No special arrival instructions provided.</p>
            ) : session.arrivalSteps.map((step, i) => (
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
function NotificationsHub({ onClose, role, notifications }: { onClose: () => void; role: Role; notifications: NotificationItem[] }) {
  const reminders = notifications.filter(n => n.type === "reminder");
  const unclaimed = notifications.filter(n => n.type === "unclaimed");

  const Row = ({ n }: { n: NotificationItem }) => {
    const isReminder = n.type === "reminder";
    return (
      <div style={{
        background: C.white,
        borderRadius: 16, padding: "14px",
        boxShadow: CARD_SHADOW,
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
          }}>{formatRelativeTime(n.createdAt)}</span>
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
              {notifications.length} alerts · {role === "admin" ? "Council Admin" : "Volunteer"} view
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

function AdminHome({ onBellClick, sessions, adminProfile }: {
  onBellClick: () => void; sessions: Session[]; adminProfile: UserProfile | null;
}) {
  const upcoming   = sessions.filter(s => s.status === "upcoming");
  const staffed    = upcoming.filter(s => s.volunteers.length >= s.volunteersNeeded);
  const unstaffed  = unstaffedSessions(sessions).sort((a, b) => a.date.localeCompare(b.date));
  const pct        = upcoming.length ? Math.round((staffed.length / upcoming.length) * 100) : 0;
  const totalLeads = sessions.reduce((sum, s) => sum + (s.leads ?? 0), 0);
  const activeVolunteers = new Set(sessions.flatMap(s => s.volunteers.map(v => v.userId))).size;

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 24px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <HomeTrefoilLogo/>
            <div>
              <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>Good morning,</p>
              <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, lineHeight: 1.2, marginTop: 2 }}>{adminProfile?.name ?? "Admin"}</h1>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 3 }}>{adminProfile?.subtitle ?? "Council Admin"}</p>
            </div>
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
            <Gauge pct={pct}/>
          </div>
          <div style={{ flex: 1, paddingLeft: 14, display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ background: C.greenLight, borderRadius: 12, padding: "10px 12px" }}>
              <p style={{ fontSize: 11, color: "#16A34A", fontWeight: 500 }}>Staffed</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: C.green, lineHeight: 1.2 }}>{staffed.length}</p>
            </div>
            <div style={{ background: C.redLight, borderRadius: 12, padding: "10px 12px" }}>
              <p style={{ fontSize: 11, color: "#B91C1C", fontWeight: 500 }}>Unstaffed</p>
              <p style={{ fontSize: 22, fontWeight: 800, color: C.red, lineHeight: 1.2 }}>{unstaffed.length}</p>
            </div>
          </div>
        </div>
        <div style={{ background: C.white, borderRadius: 16, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
            <Users size={17} color={C.green}/>
          </div>
          <p style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>Total Leads</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: C.text, lineHeight: 1.2, marginTop: 2 }}>{totalLeads}</p>
        </div>
        <div style={{ background: C.white, borderRadius: 16, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: C.blueLight, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 10 }}>
            <Star size={17} color={C.blue}/>
          </div>
          <p style={{ fontSize: 11, color: C.sub, fontWeight: 500 }}>Active Volunteers</p>
          <p style={{ fontSize: 28, fontWeight: 800, color: C.text, lineHeight: 1.2, marginTop: 2 }}>{activeVolunteers}</p>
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
          {unstaffed.slice(0, 5).map(ev => {
            const priority: Priority = ev.volunteers.length === 0 ? "urgent" : "high";
            return (
              <div key={ev.id} style={{ background: C.white, borderRadius: 12, padding: "12px 14px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.06)", borderLeft: `3px solid ${priority==="urgent"?C.red:C.amber}` }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{ev.schoolName}</p>
                    <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{ev.name} · {toDisplayDate(ev.date)}</p>
                    <p style={{ fontSize: 11, color: C.sub }}>{ev.county} County</p>
                  </div>
                  <PriorityBadge p={priority}/>
                </div>
              </div>
            );
          })}
          {unstaffed.length === 0 && (
            <div style={{ background: C.white, borderRadius: 12, padding: 16, boxShadow: "0 1px 3px rgba(0,0,0,0.06)" }}>
              <p style={{ fontSize: 12, color: C.sub, fontWeight: 700, textAlign: "center" }}>All upcoming sessions are fully staffed.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Admin Directory ────────────────────────────────────────────────────────────
const COUNTIES = ["Erie", "Niagara", "Chautauqua", "Cattaraugus", "Genesee", "Orleans", "Wyoming"];

function ConfirmDialog({ title, body, confirmLabel, onCancel, onConfirm }: {
  title: string; body: string; confirmLabel: string; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <div style={{ position: "absolute", inset: 0, zIndex: 60, background: "rgba(13,60,29,0.35)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: 22 }}>
      <div style={{ width: "100%", background: C.white, borderRadius: 16, padding: 18, boxShadow: "0 18px 40px rgba(0,0,0,0.18)" }}>
        <p style={{ fontSize: 16, fontWeight: 900, color: C.text, marginBottom: 6 }}>{title}</p>
        <p style={{ fontSize: 13, color: C.sub, lineHeight: 1.45, marginBottom: 16 }}>{body}</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
          <button onClick={onCancel} style={{ background: C.softGray, color: C.text, border: "none", borderRadius: 12,
            padding: "12px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>Cancel</button>
          <button onClick={onConfirm} style={{ background: "#D93838", color: C.white, border: "none", borderRadius: 12,
            padding: "12px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

// ── Shared full-page form primitives ────────────────────────────────────────────
// Defined at module scope (NOT inside a render) so inputs keep focus while typing.
const surfaceFieldStyle: React.CSSProperties = {
  width: "100%", padding: "12px 13px", borderRadius: 12, border: `1.5px solid ${C.border}`,
  fontSize: 14, color: C.text, background: C.white, outline: "none", fontFamily: "inherit", boxSizing: "border-box",
};
const surfaceLabelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: C.forest, marginBottom: 7, display: "block" };

function TextField({ label, value, onChange, placeholder, type = "text", numeric }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; numeric?: boolean;
}) {
  return (
    <div>
      <label style={surfaceLabelStyle}>{label}</label>
      <input type={type} value={value} placeholder={placeholder}
        inputMode={numeric ? "numeric" : undefined}
        onChange={e => onChange(e.target.value)} style={surfaceFieldStyle}/>
    </div>
  );
}

function SelectField({ label, value, onChange, options }: {
  label: string; value: string; onChange: (v: string) => void; options: string[];
}) {
  return (
    <div>
      <label style={surfaceLabelStyle}>{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} style={surfaceFieldStyle}>
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}

function TextAreaField({ label, value, onChange, placeholder, rows = 4 }: {
  label: string; value: string; onChange: (v: string) => void; placeholder?: string; rows?: number;
}) {
  return (
    <div>
      <label style={surfaceLabelStyle}>{label}</label>
      <textarea value={value} placeholder={placeholder} rows={rows}
        onChange={e => onChange(e.target.value)} style={{ ...surfaceFieldStyle, resize: "none", lineHeight: 1.5 }}/>
    </div>
  );
}

function ToggleRow({ label, on, onToggle }: { label: string; on: boolean; onToggle: () => void }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
      background: C.softGray, borderRadius: 14, padding: "11px 13px" }}>
      <p style={{ fontSize: 13, fontWeight: 800, color: C.forest }}>{label}</p>
      <Toggle on={on} onChange={onToggle}/>
    </div>
  );
}

// ── Add New School Page (full-screen, per spec Part 2) ───────────────────────────
type SchoolFormData = {
  name: string; district: string; county: string; zip: string; streetAddress: string; city: string;
  contactPerson: string; phone: string; inPerson: boolean; flyers: boolean; notes: string;
};

function AddSchoolPage({ onCancel, onPublish }: { onCancel: () => void; onPublish: (school: SchoolFormData) => Promise<void> }) {
  const [form, setForm] = useState({
    name: "", district: "", county: "Erie", zip: "", streetAddress: "",
    contactPerson: "", phone: "", inPerson: false, flyers: false, notes: "",
  });
  const [publishing, setPublishing] = useState(false);
  const update = (key: keyof typeof form, value: string | boolean) => setForm(prev => ({ ...prev, [key]: value }));
  const ready = form.name.trim().length > 0;

  const handlePublish = async () => {
    if (!ready) return;
    setPublishing(true);
    try {
      await onPublish({
        name: form.name.trim(),
        district: form.district.trim() || "District pending",
        county: form.county,
        zip: form.zip,
        streetAddress: form.streetAddress.trim() || "Address pending",
        city: "NY",
        contactPerson: form.contactPerson.trim() || "Contact pending",
        phone: form.phone.trim() || "Phone pending",
        notes: form.notes.trim() || "Notes and arrival instructions pending.",
        inPerson: form.inPerson,
        flyers: form.flyers,
      });
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative", paddingBottom: 86 }}>
      <div style={{ background: C.forest, padding: "16px 16px 18px" }}>
        <button onClick={onCancel} style={{ background: "rgba(255,255,255,0.14)", color: C.white, border: "none",
          borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 7,
          fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
          <ArrowLeft size={16}/>Cancel and Return to Directory
        </button>
        <h1 style={{ color: C.white, fontSize: 21, fontWeight: 900, marginTop: 14 }}>Add New School</h1>
      </div>

      <div style={{ padding: "14px 16px" }}>
        <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 14,
          display: "flex", flexDirection: "column", gap: 13 }}>
          <TextField label="School Name" value={form.name} onChange={v => update("name", v)} placeholder="Riverside Charter School"/>
          <TextField label="District" value={form.district} onChange={v => update("district", v)} placeholder="Buffalo Public Schools"/>
          <SelectField label="County" value={form.county} onChange={v => update("county", v)} options={COUNTIES}/>
          <TextField label="Zip Code" value={form.zip} numeric placeholder="14201"
            onChange={v => update("zip", v.replace(/\D/g, "").slice(0, 5))}/>
          <TextField label="Street Address" value={form.streetAddress} onChange={v => update("streetAddress", v)} placeholder="123 Main Street"/>
          <TextField label="Contact Person" value={form.contactPerson} onChange={v => update("contactPerson", v)} placeholder="Front office contact"/>
          <TextField label="Phone Number" value={form.phone} type="tel" onChange={v => update("phone", v)} placeholder="(716) 555-0100"/>
          <ToggleRow label="Allows In-Person" on={form.inPerson} onToggle={() => update("inPerson", !form.inPerson)}/>
          <ToggleRow label="Accepts Flyers" on={form.flyers} onToggle={() => update("flyers", !form.flyers)}/>
          <TextAreaField label="Notes & Arrival Instructions" value={form.notes} onChange={v => update("notes", v)}
            placeholder="Arrival instructions, parking, check-in details…"/>
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px 18px",
        background: "rgba(250,249,245,0.94)", boxShadow: "0 -4px 18px rgba(0,0,0,0.06)" }}>
        <button onClick={handlePublish} disabled={!ready || publishing} style={{ width: "100%",
          background: ready ? C.green : C.border, color: ready ? C.white : C.sub,
          border: "none", borderRadius: 16, padding: "14px", fontSize: 14, fontWeight: 900,
          cursor: ready && !publishing ? "pointer" : "default",
          boxShadow: ready ? "0 4px 14px rgba(0,174,88,0.22)" : "none" }}>
          {publishing ? "Publishing…" : "Publish New School"}
        </button>
      </div>
    </div>
  );
}

function EditSchoolPage({ school, onCancel, onSave }: { school: SchoolRecord; onCancel: () => void; onSave: (school: SchoolFormData) => Promise<void> }) {
  const [form, setForm] = useState({
    name: school.name,
    district: school.district,
    county: school.county,
    zip: school.zip,
    streetAddress: school.streetAddress,
    contactPerson: school.contactPerson,
    phone: school.phone,
    inPerson: school.inPerson,
    flyers: school.flyers,
    notes: school.notes,
  });
  const [saving, setSaving] = useState(false);
  const update = (key: keyof typeof form, value: string | boolean) => setForm(prev => ({ ...prev, [key]: value }));
  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({ ...form, city: school.city });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative", paddingBottom: 86 }}>
      <div style={{ background: C.forest, padding: "16px 16px 18px" }}>
        <button onClick={onCancel} style={{ background: "rgba(255,255,255,0.14)", color: C.white, border: "none",
          borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 7,
          fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
          <ArrowLeft size={16}/>Cancel Changes
        </button>
        <h1 style={{ color: C.white, fontSize: 21, fontWeight: 900, marginTop: 14 }}>Edit School</h1>
      </div>

      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 13 }}>
        <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 14,
          display: "flex", flexDirection: "column", gap: 13 }}>
          <TextField label="School Name" value={form.name} onChange={v => update("name", v)}/>
          <TextField label="District" value={form.district} onChange={v => update("district", v)}/>
          <SelectField label="County" value={form.county} onChange={v => update("county", v)} options={COUNTIES}/>
          <TextField label="Zip Code" value={form.zip} numeric onChange={v => update("zip", v.replace(/\D/g, "").slice(0, 5))}/>
          <TextField label="Full Street Address" value={form.streetAddress} onChange={v => update("streetAddress", v)}/>
          <TextField label="Contact Person" value={form.contactPerson} onChange={v => update("contactPerson", v)}/>
          <TextField label="Phone Number" value={form.phone} type="tel" onChange={v => update("phone", v)}/>
          <ToggleRow label="Allows In-Person" on={form.inPerson} onToggle={() => update("inPerson", !form.inPerson)}/>
          <ToggleRow label="Accepts Flyers" on={form.flyers} onToggle={() => update("flyers", !form.flyers)}/>
          <TextAreaField label="Notes & Arrival Instructions" value={form.notes} onChange={v => update("notes", v)}
            placeholder="Arrival instructions, parking, check-in details…"/>
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px 18px",
        background: "rgba(250,249,245,0.94)", boxShadow: "0 -4px 18px rgba(0,0,0,0.06)" }}>
        <button onClick={handleSave} disabled={saving} style={{ width: "100%", background: C.green, color: C.white,
          border: "none", borderRadius: 16, padding: "14px", fontSize: 14, fontWeight: 900, cursor: saving ? "default" : "pointer",
          boxShadow: "0 4px 14px rgba(0,174,88,0.22)" }}>
          {saving ? "Saving…" : "Save System Updates"}
        </button>
      </div>
    </div>
  );
}

type SessionFormData = {
  name: string; date: string; startTime: string; endTime: string; volunteersNeeded: number; notes: string;
};

function SessionOperationPage({ mode, school, session, onCancel, onSave }: {
  mode: "create" | "edit";
  school: SchoolRecord;
  session?: Session;
  onCancel: () => void;
  onSave: (session: SessionFormData) => Promise<void>;
}) {
  const [form, setForm] = useState({
    name: session?.name ?? "",
    date: session?.date ?? "",
    startTime: session?.startTime ?? "",
    endTime: session?.endTime ?? "",
    volunteersNeeded: session?.volunteersNeeded ?? 1,
    notes: session?.notes ?? "",
  });
  const [saving, setSaving] = useState(false);
  const update = (key: keyof typeof form, value: string | number) => setForm(prev => ({ ...prev, [key]: value }));
  const ready = form.name.trim() && form.date && form.startTime && form.endTime;
  const fieldStyle: React.CSSProperties = {
    width: "100%", padding: "12px 13px", borderRadius: 12, border: `1.5px solid ${C.border}`,
    fontSize: 14, color: C.text, background: C.white, outline: "none", fontFamily: "inherit", boxSizing: "border-box",
  };
  const labelStyle: React.CSSProperties = { fontSize: 12, fontWeight: 800, color: C.forest, marginBottom: 7, display: "block" };

  const save = async () => {
    if (!ready) return;
    setSaving(true);
    try {
      await onSave({
        name: form.name.trim(),
        date: form.date,
        startTime: form.startTime,
        endTime: form.endTime,
        volunteersNeeded: form.volunteersNeeded,
        notes: form.notes.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative", paddingBottom: 88 }}>
      <div style={{ background: C.forest, padding: "16px 16px 18px" }}>
        <button onClick={onCancel} style={{ background: "rgba(255,255,255,0.14)", color: C.white, border: "none",
          borderRadius: 12, padding: "10px 12px", display: "flex", alignItems: "center", gap: 7,
          fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
          <ArrowLeft size={16}/>{mode === "create" ? "Cancel and Return to School Details" : "Cancel Edits"}
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
          <TrefoilMark size={28}/>
          <div>
            <h1 style={{ color: C.white, fontSize: 20, fontWeight: 900, lineHeight: 1.15 }}>
              {mode === "create" ? `Schedule Session for ${school.name}` : "Edit Session"}
            </h1>
            <p style={{ color: "rgba(255,255,255,0.58)", fontSize: 12, marginTop: 2 }}>{school.name}</p>
          </div>
        </div>
      </div>

      <div style={{ padding: "14px 16px" }}>
        <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 14,
          display: "flex", flexDirection: "column", gap: 13 }}>
          <div>
            <label style={labelStyle}>Session Title</label>
            <input value={form.name} onChange={e => update("name", e.target.value)}
              placeholder="Daisy Sampler Recruitment" style={fieldStyle}/>
          </div>
          <div>
            <label style={labelStyle}>Date</label>
            <input type="date" value={form.date} onChange={e => update("date", e.target.value)} style={fieldStyle}/>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={labelStyle}>Start Time</label>
              <input type="time" value={form.startTime} onChange={e => update("startTime", e.target.value)} style={fieldStyle}/>
            </div>
            <div>
              <label style={labelStyle}>End Time</label>
              <input type="time" value={form.endTime} onChange={e => update("endTime", e.target.value)} style={fieldStyle}/>
            </div>
          </div>
          <div style={{ background: C.softGray, borderRadius: 14, padding: "12px 13px" }}>
            <p style={{ fontSize: 12, fontWeight: 800, color: C.forest, marginBottom: 10 }}>Volunteers Needed for this Session</p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <button onClick={() => update("volunteersNeeded", Math.max(1, form.volunteersNeeded - 1))}
                style={{ width: 38, height: 38, borderRadius: 12, border: "none", background: C.white, color: C.forest,
                  fontSize: 20, fontWeight: 900, cursor: "pointer", boxShadow: CARD_SHADOW }}>-</button>
              <p style={{ fontSize: 26, fontWeight: 900, color: C.forest }}>{form.volunteersNeeded}</p>
              <button onClick={() => update("volunteersNeeded", form.volunteersNeeded + 1)}
                style={{ width: 38, height: 38, borderRadius: 12, border: "none", background: C.white, color: C.forest,
                  fontSize: 20, fontWeight: 900, cursor: "pointer", boxShadow: CARD_SHADOW }}>+</button>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Session Details / Setup Instructions</label>
            <textarea value={form.notes} onChange={e => update("notes", e.target.value)} rows={5}
              style={{ ...fieldStyle, resize: "none" }}/>
          </div>
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px 18px",
        background: "rgba(250,249,245,0.94)", boxShadow: "0 -4px 18px rgba(0,0,0,0.06)" }}>
        <button onClick={save} disabled={!ready || saving} style={{ width: "100%", background: ready ? C.green : C.border,
          color: ready ? C.white : C.sub, border: "none", borderRadius: 16, padding: "14px",
          fontSize: 14, fontWeight: 900, cursor: ready && !saving ? "pointer" : "default",
          boxShadow: ready ? "0 4px 14px rgba(0,174,88,0.22)" : "none" }}>
          {saving ? "Saving…" : mode === "create" ? "Create & Publish Session" : "Save Session Changes"}
        </button>
      </div>
    </div>
  );
}

function AdminDirectory({ schools, sessions }: { schools: SchoolRecord[]; sessions: Session[] }) {
  const [query,    setQuery]    = useState("");
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [schedulingSchoolId, setSchedulingSchoolId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"active"|"past">("active");
  const [openSessionKey, setOpenSessionKey] = useState<string | null>(null);
  const [addingSchool, setAddingSchool] = useState(false);
  const [schoolToDelete, setSchoolToDelete] = useState<SchoolRecord | null>(null);
  const [sessionToDelete, setSessionToDelete] = useState<Session | null>(null);

  const filtered = schools.filter(s =>
    s.name.toLowerCase().includes(query.toLowerCase()) ||
    s.county.toLowerCase().includes(query.toLowerCase()) ||
    s.zip.includes(query)
  );
  const selectedSchool = schools.find(s => s.id === selectedSchoolId) ?? null;
  const editingSchool = schools.find(s => s.id === editingSchoolId) ?? null;
  const schedulingSchool = schools.find(s => s.id === schedulingSchoolId) ?? null;
  const editingSessionRecord = sessions.find(s => s.id === editingSessionId) ?? null;
  const editingSessionSchool = editingSessionRecord ? schools.find(s => s.id === editingSessionRecord.schoolId) ?? null : null;

  // Publish New School → save, then return to the School Directory (per spec Part 2).
  const handlePublishSchool = async (form: SchoolFormData) => {
    const id = await addSchool(form);
    setAddingSchool(false);
    setSelectedSchoolId(id);
  };

  const handleCreateSession = async (schoolId: string, form: SessionFormData) => {
    const school = schools.find(s => s.id === schoolId);
    if (!school) return;
    await addSession({
      schoolId, schoolName: school.name, district: school.district, county: school.county,
      zip: school.zip, streetAddress: school.streetAddress, city: school.city,
      name: form.name, date: form.date, startTime: form.startTime, endTime: form.endTime,
      volunteersNeeded: form.volunteersNeeded, notes: form.notes, arrivalSteps: [],
      status: "upcoming", distanceMi: null,
    });
    setSchedulingSchoolId(null);
    setSelectedSchoolId(schoolId);
    setDetailTab("active");
  };

  const handleSaveSchoolEdits = async (id: string, form: SchoolFormData) => {
    await updateSchool(id, form);
    setSelectedSchoolId(id);
    setEditingSchoolId(null);
  };

  const handleDeleteSchool = async (school: SchoolRecord) => {
    await Promise.all(sessionsForSchool(sessions, school.id).map(s => deleteSession(s.id)));
    await deleteSchool(school.id);
    setSelectedSchoolId(null);
    setEditingSchoolId(null);
    setSchoolToDelete(null);
  };

  const handleSaveSessionEdits = async (sessionId: string, schoolId: string, form: SessionFormData) => {
    await updateSession(sessionId, form);
    setEditingSessionId(null);
    setSelectedSchoolId(schoolId);
    setDetailTab("active");
  };

  const handleDeleteSession = async (session: Session) => {
    await deleteSession(session.id);
    setSessionToDelete(null);
  };

  // Directory pill — pastel green fill, dark green text. Rendered ONLY when its
  // capability is true; false capabilities hide the pill entirely (no faded state).
  const DirectoryPill = ({ label }: { label: string }) => (
    <span style={{ background: C.greenLight, color: C.forest,
      fontSize: 10, fontWeight: 800, padding: "4px 9px", borderRadius: 99 }}>
      {label}
    </span>
  );

  if (addingSchool) {
    return <AddSchoolPage onCancel={() => setAddingSchool(false)} onPublish={handlePublishSchool}/>;
  }

  if (editingSchool) {
    return (
      <EditSchoolPage school={editingSchool}
        onCancel={() => { setEditingSchoolId(null); setSelectedSchoolId(editingSchool.id); }}
        onSave={form => handleSaveSchoolEdits(editingSchool.id, form)}/>
    );
  }

  if (schedulingSchool) {
    return (
      <SessionOperationPage mode="create" school={schedulingSchool}
        onCancel={() => { setSchedulingSchoolId(null); setSelectedSchoolId(schedulingSchool.id); }}
        onSave={form => handleCreateSession(schedulingSchool.id, form)}/>
    );
  }

  if (editingSessionSchool && editingSessionRecord) {
    return (
      <SessionOperationPage mode="edit" school={editingSessionSchool} session={editingSessionRecord}
        onCancel={() => { setEditingSessionId(null); setSelectedSchoolId(editingSessionSchool.id); }}
        onSave={form => handleSaveSessionEdits(editingSessionRecord.id, editingSessionSchool.id, form)}/>
    );
  }

  if (selectedSchool) {
    const schoolSessions = sessionsForSchool(sessions, selectedSchool.id);
    const activeList = schoolSessions.filter(s => s.status === "upcoming").sort((a, b) => a.date.localeCompare(b.date));
    const pastList   = schoolSessions.filter(s => s.status === "completed").sort((a, b) => b.date.localeCompare(a.date));
    return (
      <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative" }}>
        <div style={{ background: C.forest, padding: "16px 16px 18px" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
            <button onClick={() => setSelectedSchoolId(null)} aria-label="Back to Directory" style={{ background: "rgba(255,255,255,0.14)",
              border: "none", borderRadius: 12, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}>
              <ArrowLeft size={17} color={C.white}/>
            </button>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h1 style={{ color: C.white, fontSize: 19, fontWeight: 900, lineHeight: 1.15 }}>{selectedSchool.name}</h1>
              <p style={{ color: "rgba(255,255,255,0.58)", fontSize: 12, marginTop: 3 }}>{selectedSchool.county} County · {selectedSchool.zip}</p>
            </div>
            <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
              <button onClick={() => { setEditingSchoolId(selectedSchool.id); setSelectedSchoolId(null); }} style={{ background: "rgba(255,255,255,0.14)", color: C.white,
                border: "none", borderRadius: 12, padding: "10px 11px", fontSize: 11, fontWeight: 800, cursor: "pointer" }}>
                Edit School
              </button>
              <button onClick={() => setSchoolToDelete(selectedSchool)} style={{ background: "rgba(217,56,56,0.16)", color: "#FFD4D4",
                border: "none", borderRadius: 12, padding: "10px 11px", fontSize: 11, fontWeight: 800, cursor: "pointer" }}>
                Delete School
              </button>
            </div>
          </div>
        </div>

        <div style={{ padding: "14px 16px 22px", display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ background: C.white, borderRadius: 16, padding: "15px", boxShadow: CARD_SHADOW }}>
            <p style={{ fontSize: 14, fontWeight: 900, color: C.forest, marginBottom: 10 }}>School Contact & Location Info</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              <p style={{ fontSize: 12, color: C.text, lineHeight: 1.45 }}><strong>Address:</strong> {selectedSchool.streetAddress}, {selectedSchool.city}, {selectedSchool.county}, {selectedSchool.zip}</p>
              <p style={{ fontSize: 12, color: C.text, lineHeight: 1.45 }}><strong>Office Phone:</strong> {selectedSchool.phone}</p>
              <p style={{ fontSize: 12, color: C.text, lineHeight: 1.45 }}><strong>Notes & Arrival Instructions:</strong> {selectedSchool.notes}</p>
            </div>
          </div>

          <button onClick={() => { setSchedulingSchoolId(selectedSchool.id); setSelectedSchoolId(null); }} style={{ width: "100%", background: C.green, color: C.white,
            border: "none", borderRadius: 16, padding: "14px 16px", fontSize: 14, fontWeight: 900, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 8, boxShadow: "0 4px 14px rgba(0,174,88,0.22)" }}>
            <Plus size={16}/>Add New Session
          </button>

          <div style={{ background: C.white, borderRadius: 16, padding: 12, boxShadow: CARD_SHADOW }}>
            <div style={{ background: C.softGray, borderRadius: 12, padding: 3, display: "flex", gap: 3, marginBottom: 10 }}>
              {(["active","past"] as const).map(tab => (
                <button key={tab} onClick={() => setDetailTab(tab)} style={{ flex: 1, padding: "8px 6px", borderRadius: 10, border: "none",
                  background: detailTab === tab ? C.white : "transparent", color: detailTab === tab ? C.forest : C.sub,
                  fontSize: 12, fontWeight: 800, cursor: "pointer", boxShadow: detailTab === tab ? "0 1px 3px rgba(0,0,0,0.08)" : "none" }}>
                  {tab === "active" ? "Active Sessions" : "Past Sessions"}
                </button>
              ))}
            </div>

            {detailTab === "active" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {activeList.length === 0 && (
                  <div style={{ background: C.softGray, borderRadius: 12, padding: 14 }}>
                    <p style={{ fontSize: 12, color: C.sub, textAlign: "center", fontWeight: 700 }}>No active sessions yet.</p>
                  </div>
                )}
                {activeList.map(session => (
                  <div key={session.id} style={{ background: C.softGray, borderRadius: 12, overflow: "hidden" }}>
                    <button onClick={() => setOpenSessionKey(openSessionKey === session.id ? null : session.id)}
                      style={{ width: "100%", padding: "11px 12px", background: "transparent", border: "none", cursor: "pointer",
                        display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, textAlign: "left" }}>
                      <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 13, fontWeight: 900, color: C.text }}>{session.name}</p>
                        <p style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>
                          {toDisplayDate(session.date)} @ {toDisplayTime(session.startTime) || "Time TBD"} - {toDisplayTime(session.endTime) || "TBD"}
                        </p>
                      </div>
                      <div style={{ background: C.white, color: C.forest, borderRadius: 99, padding: "4px 9px",
                        fontSize: 11, fontWeight: 900, flexShrink: 0 }}>
                        {session.volunteers.length} / {session.volunteersNeeded} Committed
                      </div>
                    </button>
                    {openSessionKey === session.id && (
                      <div style={{ padding: "0 12px 12px" }}>
                        <div style={{ background: C.white, borderRadius: 12, padding: "10px 11px", marginBottom: 9 }}>
                          {session.volunteers.length === 0 ? (
                            <p style={{ fontSize: 12, color: C.sub, fontWeight: 700 }}>No volunteers have claimed this session yet.</p>
                          ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                              {session.volunteers.map(volunteer => (
                                <div key={volunteer.userId} style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                                  <p style={{ fontSize: 12, fontWeight: 800, color: C.text }}>{volunteer.name}</p>
                                  <p style={{ fontSize: 12, color: C.sub }}>Phone: {volunteer.phone}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => { setEditingSessionId(session.id); setSelectedSchoolId(null); }}
                            style={{ flex: 1, background: C.greenLight, color: C.green, border: "none", borderRadius: 9, padding: "9px",
                              fontSize: 11, fontWeight: 800, cursor: "pointer" }}>Edit Details</button>
                          <button onClick={() => setSessionToDelete(session)}
                            style={{ flex: 1, background: "#FDECEC", color: "#D93838", border: "none", borderRadius: 9, padding: "9px",
                              fontSize: 11, fontWeight: 800, cursor: "pointer" }}>Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {pastList.length === 0 && (
                  <div style={{ background: C.softGray, borderRadius: 12, padding: 14 }}>
                    <p style={{ fontSize: 12, color: C.sub, textAlign: "center", fontWeight: 700 }}>No past sessions yet.</p>
                  </div>
                )}
                {pastList.map(session => (
                  <div key={session.id} style={{ background: C.softGray, borderRadius: 12, padding: "11px 12px",
                    display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 900, color: C.text }}>Completed Session</p>
                      <p style={{ fontSize: 11, color: C.sub, marginTop: 2 }}>{toDisplayDate(session.date)} · {session.volunteers[0]?.name ?? "—"}</p>
                    </div>
                    <div style={{ background: C.greenLight, color: C.green, borderRadius: 8, padding: "4px 9px",
                      fontSize: 12, fontWeight: 900 }}>{session.leads ?? 0} leads</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {schoolToDelete && (
          <ConfirmDialog title="Delete School?" body={`This will remove ${schoolToDelete.name} from the directory.`}
            confirmLabel="Delete School" onCancel={() => setSchoolToDelete(null)} onConfirm={() => handleDeleteSchool(schoolToDelete)}/>
        )}
        {sessionToDelete && (
          <ConfirmDialog title="Delete Session?" body={`This will remove ${sessionToDelete.name} from active sessions.`}
            confirmLabel="Delete Session" onCancel={() => setSessionToDelete(null)}
            onConfirm={() => handleDeleteSession(sessionToDelete)}/>
        )}
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative" }}>
      <div style={{ background: C.forest, padding: "18px 16px 16px" }}>
        <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, marginBottom: 12 }}>School Directory</h1>
        <div style={{ background: "rgba(255,255,255,0.14)", borderRadius: 16, border: "2px solid rgba(255,255,255,0.2)",
          display: "flex", alignItems: "center", padding: "9px 12px", gap: 8 }}>
          <Search size={16} color="rgba(255,255,255,0.65)"/>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="School, county, or zip…"
            style={{ background: "transparent", border: "none", outline: "none", color: C.white, fontSize: 14, flex: 1, fontFamily: "inherit" }}
            className="placeholder:text-white/40"/>
          <Filter size={16} color="rgba(255,255,255,0.65)"/>
        </div>
      </div>

      <div style={{ position: "sticky", top: 0, zIndex: 8, background: C.cream, padding: "12px 16px 8px",
        boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
        <button onClick={() => setAddingSchool(true)} style={{ width: "100%", background: C.green, color: C.white,
          border: "none", borderRadius: 16, padding: "13px 16px", fontSize: 14, fontWeight: 900,
          cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
          boxShadow: "0 4px 14px rgba(0,174,88,0.22)" }}>
          <Plus size={16}/>Add New School
        </button>
      </div>

      <div style={{ padding: "4px 16px 18px", display: "flex", flexDirection: "column", gap: 10 }}>
        {filtered.map(school => (
          <button key={school.id} onClick={() => { setSelectedSchoolId(school.id); setDetailTab("active"); }}
            style={{ width: "100%", background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, border: "none",
              padding: "14px", cursor: "pointer", textAlign: "left" }}>
            <p style={{ fontSize: 15, fontWeight: 900, color: C.forest, marginBottom: 5 }}>{school.name}</p>
            <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <MapPin size={11} color={C.sub}/>
              <p style={{ fontSize: 12, color: C.sub }}>{school.county} County · {school.zip}</p>
            </div>
            {(school.inPerson || school.flyers) && (
              <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
                {school.inPerson && <DirectoryPill label="Allows In-Person"/>}
                {school.flyers && <DirectoryPill label="Accepts Flyers"/>}
              </div>
            )}
          </button>
        ))}
        {filtered.length === 0 && (
          <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 18 }}>
            <p style={{ fontSize: 13, color: C.sub, fontWeight: 700, textAlign: "center" }}>No schools match your search.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Admin Requests ─────────────────────────────────────────────────────────────
function AdminRequests({ schoolRequests, presenceRequests }: {
  schoolRequests: SchoolRequest[]; presenceRequests: PresenceRequest[];
}) {
  const [tab, setTab] = useState(0);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream }}>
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

            {schoolRequests.map(req => {
              const reviewed = req.status === "reviewed";
              return (
                <div key={req.id} style={{ background: C.white, borderRadius: 16, padding: "14px", boxShadow: CARD_SHADOW }}>
                  {/* School info */}
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 800, color: C.text }}>{req.schoolName}</p>
                      <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{req.district}</p>
                    </div>
                    <span style={{
                      background: reviewed ? C.softGray : C.greenLight, color: reviewed ? C.sub : C.green,
                      fontSize: 10, fontWeight: 700, padding: "2px 9px", borderRadius: 99, flexShrink: 0,
                    }}>{reviewed ? "Reviewed" : "New Lead"}</span>
                  </div>
                  {/* Meta row */}
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <MapPin size={11} color={C.sub}/>
                      <p style={{ fontSize: 11, color: C.sub }}>{req.county ? `${req.county} County · ` : ""}{req.zip}</p>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <User size={11} color={C.sub}/>
                      <p style={{ fontSize: 11, color: C.sub }}>Submitted by <strong style={{ color: C.text }}>{req.submittedByName}</strong> · {toDisplayDate(req.submittedAt ? req.submittedAt.toDate().toISOString().slice(0, 10) : "")}</p>
                    </div>
                  </div>
                  {/* Volunteer note */}
                  {req.notes && (
                    <div style={{ background: C.softGray, borderRadius: 9, padding: "8px 10px", marginBottom: 12, borderLeft: `3px solid ${C.green}` }}>
                      <p style={{ fontSize: 12, color: C.text, fontStyle: "italic", lineHeight: 1.5 }}>"{req.notes}"</p>
                    </div>
                  )}
                  <button onClick={() => markSchoolRequestReviewed(req.id)} disabled={reviewed} style={{
                    width: "100%", background: reviewed ? C.softGray : C.green, color: reviewed ? C.sub : C.white,
                    border: "none", borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 700,
                    cursor: reviewed ? "default" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                    {reviewed ? <CheckCircle size={14}/> : <Phone size={14}/>}
                    {reviewed ? "Reviewed" : "Review & Call School"}
                  </button>
                </div>
              );
            })}
            {schoolRequests.length === 0 && (
              <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 18 }}>
                <p style={{ fontSize: 13, color: C.sub, fontWeight: 700, textAlign: "center" }}>No school requests yet.</p>
              </div>
            )}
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

            {presenceRequests.map(req => {
              const isClaimed = req.claimedCount > 0;
              return (
                <div key={req.id} style={{ background: C.white, borderRadius: 16, padding: "14px",
                  boxShadow: CARD_SHADOW }}>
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
                      <p style={{ fontSize: 11, color: C.sub }}>{toDisplayDate(req.date)} at {req.time}</p>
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
                  <button onClick={() => claimPresenceRequest(req.id)} disabled={isClaimed} style={{
                    width: "100%", background: isClaimed ? C.softGray : C.green, color: isClaimed ? C.sub : C.white,
                    border: "none", borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 700,
                    cursor: isClaimed ? "default" : "pointer",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 7 }}>
                    <UserCheck size={14}/>{isClaimed ? "Claimed" : "Claim Session"}
                  </button>
                </div>
              );
            })}
            {presenceRequests.length === 0 && (
              <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 18 }}>
                <p style={{ fontSize: 13, color: C.sub, fontWeight: 700, textAlign: "center" }}>No staff presence requests yet.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// ── Admin Profile ──────────────────────────────────────────────────────────────
function AdminProfile({ onLogOut, onSessionClick, sessions, profile }: {
  onLogOut: () => void; onSessionClick: (s: Session) => void; sessions: Session[]; profile: UserProfile | null;
}) {
  const claimed = sessionsClaimedBy(sessions, CURRENT_ADMIN_ID);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray }}>
      <div style={{ background: C.forest, padding: "18px 16px 28px" }}>
        <div style={{ width: 66, height: 66, borderRadius: 33, background: C.green, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12, border: "3px solid rgba(255,255,255,0.25)" }}>
          <span style={{ color: C.white, fontSize: 24, fontWeight: 800 }}>{profile?.initials ?? "?"}</span>
        </div>
        <h1 style={{ color: C.white, fontSize: 20, fontWeight: 800 }}>{profile?.name ?? "Admin"}</h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 }}>{profile?.subtitle ?? "Council Admin · GSWNY"}</p>
      </div>
      <div style={{ padding: "14px 16px", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 10 }}>My Claimed Sessions</p>
          {claimed.length === 0 && <p style={{ fontSize: 12, color: C.sub, padding: "9px 0" }}>No claimed sessions yet.</p>}
          {claimed.map((s,i) => (
            <button key={s.id} onClick={() => onSessionClick(s)}
              style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 0",
                borderBottom: i<claimed.length-1?`1px solid ${C.border}`:"none",
                background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: C.greenLight, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Calendar size={17} color={C.green}/>
              </div>
              <div style={{ flex: 1 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{s.name}</p>
                <p style={{ fontSize: 11, color: C.sub }}>{s.schoolName} · {toDisplayDate(s.date)}</p>
              </div>
              <ChevronRight size={14} color={C.sub}/>
            </button>
          ))}
        </div>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: C.text, marginBottom: 12 }}>Notifications</p>
          {([
            ["App Alerts", profile?.appNotifications ?? true, () => updateUserProfile(CURRENT_ADMIN_ID, { appNotifications: !(profile?.appNotifications ?? true) })],
            ["SMS Alerts", profile?.smsAlerts ?? false, () => updateUserProfile(CURRENT_ADMIN_ID, { smsAlerts: !(profile?.smsAlerts ?? false) })],
          ] as [string,boolean,()=>void][]).map(([l,v,fn]) => (
            <div key={l} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:10 }}>
              <p style={{ fontSize:13,color:C.text }}>{l}</p><Toggle on={v} onChange={fn}/>
            </div>
          ))}
        </div>
        <div style={{ background: C.white, borderRadius: 14, padding: "14px", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>Location Radius</p>
            <span style={{ fontSize: 14, fontWeight: 800, color: C.green }}>{profile?.radiusMiles ?? 25} mi</span>
          </div>
          <input type="range" min={5} max={100} value={profile?.radiusMiles ?? 25}
            onChange={e => updateUserProfile(CURRENT_ADMIN_ID, { radiusMiles: +e.target.value })}
            style={{ width:"100%",accentColor:C.green }}/>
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

function VolunteerHome({ onBellClick, onSessionClick, sessions, volProfile }: {
  onBellClick: () => void; onSessionClick: (s: Session) => void; sessions: Session[]; volProfile: UserProfile | null;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const claimed = sessionsClaimedBy(sessions, CURRENT_VOLUNTEER_ID);
  const nearMe = unstaffedSessions(sessions).slice(0, 4);
  const pendingReport = pendingReportFor(sessions, CURRENT_VOLUNTEER_ID);
  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray, position: "relative" }}>
      <div style={{ background: C.forest, padding: "18px 16px 20px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <HomeTrefoilLogo/>
            <div>
              <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13 }}>Welcome back,</p>
              <h1 style={{ color: C.white, fontSize: 22, fontWeight: 800, lineHeight: 1.2, marginTop: 2 }}>{volProfile?.name ?? "Volunteer"}</h1>
              <p style={{ color: "rgba(255,255,255,0.45)", fontSize: 12, marginTop: 3 }}>GSWNY Volunteer</p>
            </div>
          </div>
          <button onClick={onBellClick} style={{ background: "rgba(255,255,255,0.12)", borderRadius: 22, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", border: "none", cursor: "pointer", position: "relative" }}>
            <Bell size={20} color={C.white}/>
            <span style={{ position: "absolute", top: 9, right: 9, width: 9, height: 9, background: C.amber, borderRadius: 99, border: `2px solid ${C.forest}` }}/>
          </button>
        </div>
      </div>

      {/* Report banner */}
      {!dismissed && pendingReport && (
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
              Complete your Post-Session Report for <span style={{ color: C.amber }}>{pendingReport.schoolName}</span>!
            </p>
            <p style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", marginTop: 2 }}>{pendingReport.name} · {toDisplayDate(pendingReport.date)} · Tap to submit</p>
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
          {claimed.map(s => (
            <button key={s.id} onClick={() => onSessionClick(s)} style={{
              minWidth: 200, background: `linear-gradient(135deg,${C.green} 0%,#008E48 100%)`,
              borderRadius: 16, padding: 16, flexShrink: 0, boxShadow: "0 4px 14px rgba(0,174,88,0.3)",
              border: "none", cursor: "pointer", textAlign: "left",
            }}>
              <p style={{ color: "rgba(255,255,255,0.7)", fontSize: 11, marginBottom: 5 }}>{toDisplayDate(s.date)} · {toDisplayTime(s.startTime)}</p>
              <p style={{ color: C.white, fontSize: 14, fontWeight: 800, marginBottom: 3 }}>{s.name}</p>
              <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 12 }}>{s.schoolName}</p>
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
          {nearMe.map(ev => (
            <div key={ev.id} style={{ background: C.white, borderRadius: 12, padding: "12px 14px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
              borderLeft: `3px solid ${ev.volunteers.length===0 ? C.red : C.amber}` }}>
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: 13, fontWeight: 700, color: C.text }}>{ev.schoolName}</p>
                  <p style={{ fontSize: 12, color: C.sub, marginTop: 2 }}>{ev.name} · {toDisplayDate(ev.date)}</p>
                  <div style={{ marginTop: 6 }}>
                    <SlotBadge claimed={ev.volunteers.length} needed={ev.volunteersNeeded}/>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, marginLeft: 8 }}>
                  <Navigation size={11} color={C.sub}/>
                  <p style={{ fontSize: 11, color: C.sub }}>{ev.distanceMi != null ? `${ev.distanceMi} mi` : "— mi"}</p>
                </div>
              </div>
            </div>
          ))}
          {nearMe.length === 0 && (
            <p style={{ fontSize: 12, color: C.sub, textAlign: "center" }}>No unstaffed sessions nearby right now.</p>
          )}
        </div>
      </div>

      {modalOpen && pendingReport && (
        <ReportModal sessionId={pendingReport.id} school={pendingReport.schoolName} session={pendingReport.name} date={toDisplayDate(pendingReport.date)}
          onClose={() => { setModalOpen(false); setDismissed(true); }}/>
      )}
      <style>{`@keyframes shimmer{0%,100%{transform:translateX(-200%)}50%{transform:translateX(200%)}}`}</style>
    </div>
  );
}

// ── Volunteer Find ─────────────────────────────────────────────────────────────
function VolunteerFind({ sessions: allSessions, volunteerProfile }: { sessions: Session[]; volunteerProfile: UserProfile | null }) {
  const [query,    setQuery]    = useState("");
  const [viewMode, setViewMode] = useState<"list"|"map">("list");

  // Sort: unclaimed first, then partial, then fully staffed
  const sorted = useMemo(() => {
    const filtered = allSessions.filter(s => s.status === "upcoming" && (
      s.schoolName.toLowerCase().includes(query.toLowerCase()) ||
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.county.toLowerCase().includes(query.toLowerCase())
    ));
    return [...filtered].sort((a, b) => {
      const rank = (s: Session) =>
        s.volunteers.length === 0 ? 0 :
        s.volunteers.length < s.volunteersNeeded ? 1 : 2;
      return rank(a) - rank(b);
    });
  }, [query, allSessions]);

  // Group for section labels
  const unclaimed = sorted.filter(s => s.volunteers.length === 0);
  const partial   = sorted.filter(s => s.volunteers.length > 0 && s.volunteers.length < s.volunteersNeeded);
  const full      = sorted.filter(s => s.volunteers.length >= s.volunteersNeeded);

  const handleClaim = (id: string) => {
    claimSession(id, {
      userId: CURRENT_VOLUNTEER_ID,
      name: volunteerProfile?.name ?? "Volunteer",
      phone: volunteerProfile?.phone ?? "",
    });
  };
  const handleUnclaim = (id: string) => unclaimSession(id, CURRENT_VOLUNTEER_ID);

  const SessionCard = ({ ev }: { ev: Session }) => {
    const isUnclaimed = ev.volunteers.length === 0;
    const isFull      = ev.volunteers.length >= ev.volunteersNeeded;
    const claimedByMe = ev.volunteers.some(v => v.userId === CURRENT_VOLUNTEER_ID);
    return (
      <div style={{
        background: C.white, borderRadius: 16, padding: "14px",
        boxShadow: CARD_SHADOW,
      }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ flex: 1 }}>
            <p style={{ fontSize: 15, fontWeight: 900, color: C.forest }}>{ev.schoolName}</p>
            <p style={{ fontSize: 12, color: C.sub, marginTop: 3 }}>{ev.county} County · {ev.zip}</p>
            <p style={{ fontSize: 12, color: C.text, marginTop: 5, fontWeight: 700 }}>
              {toDisplayDate(ev.date)} @ {toDisplayTime(ev.startTime)} - {toDisplayTime(ev.endTime)}
            </p>
            <div style={{ display: "flex", alignItems: "center", gap: 4, marginTop: 3 }}>
              <MapPin size={11} color={C.sub}/>
              <p style={{ fontSize: 11, color: C.sub }}>{ev.distanceMi != null ? `${ev.distanceMi} mi` : "— mi"}</p>
            </div>
          </div>
        </div>
        <div style={{ background: claimedByMe ? C.greenLight : isUnclaimed ? C.redLight : isFull ? C.softGray : C.amberLight,
          borderRadius: 10, padding: "8px 10px", marginBottom: 10 }}>
          <p style={{ fontSize: 12, fontWeight: 900, color: claimedByMe ? C.green : isUnclaimed ? C.red : isFull ? C.sub : "#D97706" }}>
            {ev.volunteers.length}/{ev.volunteersNeeded} Volunteers Committed
          </p>
          {claimedByMe && <p style={{ fontSize: 11, color: C.green, fontWeight: 700, marginTop: 2 }}>Claimed</p>}
        </div>
        {claimedByMe ? (
          <button onClick={() => handleUnclaim(ev.id)} style={{ width: "100%", background: C.greenLight, color: C.green,
            border: "none", borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
            Unclaim Session
          </button>
        ) : !isFull && (
          <button onClick={() => handleClaim(ev.id)} style={{ width: "100%", background: C.green, color: C.white, border: "none",
            borderRadius: 11, padding: "11px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>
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
    <div style={{ flex: 1, overflowY: "auto", background: C.cream }}>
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
              <SectionLabel label="Unclaimed Sessions" count={unclaimed.length} color={C.red}/>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                {unclaimed.map(ev => <SessionCard key={ev.id} ev={ev}/>)}
              </div>
            </>
          )}
          {partial.length > 0 && (
            <>
              <SectionLabel label="Partially Staffed Sessions" count={partial.length} color="#D97706"/>
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                {partial.map(ev => <SessionCard key={ev.id} ev={ev}/>)}
              </div>
            </>
          )}
          {full.length > 0 && (
            <>
              <SectionLabel label="Fully Staffed Sessions" count={full.length} color={C.sub}/>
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
              <p style={{ color:C.forest,fontWeight:700,fontSize:13 }}>{sorted.length} sessions near you</p>
              <p style={{ color:C.sub,fontSize:11,marginTop:2 }}>{unclaimed.length} unclaimed · {partial.length} partial · {full.length} staffed</p>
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
function VolunteerCalendar({ sessions, volProfile }: { sessions: Session[]; volProfile: UserProfile | null }) {
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const startDay = 3, totalDays = 31;
  const days   = Array.from({ length: totalDays }, (_, i) => i + 1);
  const blanks = Array.from({ length: startDay });

  // July 2026 only, grouped by day-of-month. "Unstaffed" here means anything
  // not fully staffed and not claimed by the current volunteer, matching the
  // spec's original three-bucket scheme.
  const calData = useMemo(() => {
    const map: Record<number, { claimed: Session[]; unstaffed: Session[]; staffed: Session[] }> = {};
    for (const s of sessions) {
      if (s.status !== "upcoming" || !s.date.startsWith("2026-07-")) continue;
      const day = Number(s.date.slice(8, 10));
      map[day] ??= { claimed: [], unstaffed: [], staffed: [] };
      const claimedByMe = s.volunteers.some(v => v.userId === CURRENT_VOLUNTEER_ID);
      if (claimedByMe) map[day].claimed.push(s);
      else if (s.volunteers.length < s.volunteersNeeded) map[day].unstaffed.push(s);
      else map[day].staffed.push(s);
    }
    return map;
  }, [sessions]);

  const dotColor = (d: number) => {
    const ev = calData[d];
    if (!ev) return null;
    if (ev.claimed.length > 0)   return C.green;
    if (ev.unstaffed.length > 0) return C.red;
    if (ev.staffed.length > 0)   return C.sub;
    return null;
  };
  const data = selectedDay ? calData[selectedDay] : null;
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
              {data.claimed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.green}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.green,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Your Claimed Sessions</p>{data.claimed.map(s=><div key={s.id}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.name}</p><p style={{ fontSize:12,color:C.sub }}>{s.schoolName} · {toDisplayTime(s.startTime)}</p></div>)}</div>}
              {data.unstaffed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.red}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.red,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Unstaffed Opportunities</p>{data.unstaffed.map(s=><div key={s.id}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.name}</p><p style={{ fontSize:12,color:C.sub }}>{s.schoolName} · {toDisplayTime(s.startTime)}</p><button onClick={() => claimSession(s.id, { userId: CURRENT_VOLUNTEER_ID, name: volProfile?.name ?? "Volunteer", phone: volProfile?.phone ?? "" })} style={{ marginTop:8,background:C.green,color:C.white,border:"none",borderRadius:9,padding:"8px 16px",fontSize:12,fontWeight:700,cursor:"pointer" }}>Claim Session</button></div>)}</div>}
              {data.staffed.length>0 && <div style={{ background:C.white,borderRadius:12,padding:14,borderLeft:`3px solid ${C.sub}`,boxShadow:"0 1px 4px rgba(0,0,0,0.06)" }}><p style={{ fontSize:10,fontWeight:700,color:C.sub,textTransform:"uppercase",letterSpacing:"0.09em",marginBottom:8 }}>Fully Staffed Sessions</p>{data.staffed.map(s=><div key={s.id}><p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.name}</p><p style={{ fontSize:12,color:C.sub }}>{s.schoolName} · {toDisplayTime(s.startTime)}</p></div>)}</div>}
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
function VolunteerProfile({ onLogOut, onSessionClick, sessions, volProfile }: {
  onLogOut: () => void; onSessionClick: (s: Session) => void; sessions: Session[]; volProfile: UserProfile | null;
}) {
  const [tab,      setTab]      = useState(0);
  const [addOpen,  setAddOpen]  = useState(false);
  const upcoming = sessionsClaimedBy(sessions, CURRENT_VOLUNTEER_ID);
  const past     = pastSessionsFor(sessions, CURRENT_VOLUNTEER_ID);
  const totalLeads = past.reduce((a, s) => a + (s.leads ?? 0), 0);

  if (addOpen) {
    return <RequestSchoolPage submittedBy={{ id: CURRENT_VOLUNTEER_ID, name: volProfile?.name ?? "Volunteer" }} onClose={() => setAddOpen(false)}/>;
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.softGray, position: "relative" }}>
      <div style={{ background: C.forest, padding: "18px 16px 28px" }}>
        <div style={{ width: 66, height: 66, borderRadius: 33, background: C.green,
          display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 12,
          border: "3px solid rgba(255,255,255,0.25)" }}>
          <span style={{ color: C.white, fontSize: 24, fontWeight: 800 }}>{volProfile?.initials ?? "?"}</span>
        </div>
        <h1 style={{ color: C.white, fontSize: 20, fontWeight: 800 }}>{volProfile?.name ?? "Volunteer"}</h1>
        <p style={{ color: "rgba(255,255,255,0.55)", fontSize: 13, marginTop: 2 }}>{volProfile?.subtitle ?? "GSWNY Volunteer"}</p>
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
            upcoming.length === 0 ? (
              <p style={{ fontSize: 12, color: C.sub, padding: "14px" }}>No upcoming claimed sessions.</p>
            ) : upcoming.map((s,i) => (
              <button key={s.id} onClick={() => onSessionClick(s)}
                style={{ width:"100%",padding:"12px 14px",display:"flex",alignItems:"center",gap:10,
                  borderBottom:i<upcoming.length-1?`1px solid ${C.border}`:"none",
                  background:"none",border:"none",cursor:"pointer",textAlign:"left" }}>
                <div style={{ width:40,height:40,borderRadius:12,background:C.greenLight,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                  <Calendar size={18} color={C.green}/>
                </div>
                <div style={{ flex:1 }}>
                  <p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.name}</p>
                  <p style={{ fontSize:11,color:C.sub }}>{s.schoolName} · {toDisplayDate(s.date)} at {toDisplayTime(s.startTime)}</p>
                </div>
                <ChevronRight size={14} color={C.sub}/>
              </button>
            ))
          ) : (
            <>
              {past.length === 0 && <p style={{ fontSize: 12, color: C.sub, padding: "14px" }}>No past sessions yet.</p>}
              {past.map((s,i) => (
                <div key={s.id} style={{ padding:"12px 14px",display:"flex",alignItems:"center",gap:10,borderBottom:i<past.length-1?`1px solid ${C.border}`:"none" }}>
                  <div style={{ width:40,height:40,borderRadius:12,background:"#F3F4F6",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0 }}>
                    <CheckCircle size={18} color={C.sub}/>
                  </div>
                  <div style={{ flex:1 }}>
                    <p style={{ fontSize:13,fontWeight:700,color:C.text }}>{s.name}</p>
                    <p style={{ fontSize:11,color:C.sub }}>{s.schoolName} · {toDisplayDate(s.date)}</p>
                  </div>
                  <div style={{ display:"flex",alignItems:"center",gap:4,background:C.greenLight,borderRadius:8,padding:"4px 9px",flexShrink:0 }}>
                    <Hash size={11} color={C.green}/>
                    <p style={{ fontSize:12,fontWeight:800,color:C.green }}>{s.leads ?? 0}</p>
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
          {([
            ["App Notifications", volProfile?.appNotifications ?? true, () => updateUserProfile(CURRENT_VOLUNTEER_ID, { appNotifications: !(volProfile?.appNotifications ?? true) })],
            ["SMS Alerts", volProfile?.smsAlerts ?? true, () => updateUserProfile(CURRENT_VOLUNTEER_ID, { smsAlerts: !(volProfile?.smsAlerts ?? true) })],
          ] as [string,boolean,()=>void][]).map(([l,v,fn]) => (
            <div key={l} style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:12 }}>
              <p style={{ fontSize:13,color:C.text }}>{l}</p><Toggle on={v} onChange={fn}/>
            </div>
          ))}
          <div style={{ display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:6 }}>
            <p style={{ fontSize:13,color:C.text }}>Location Radius</p>
            <span style={{ fontSize:14,fontWeight:800,color:C.green }}>{volProfile?.radiusMiles ?? 15} mi</span>
          </div>
          <input type="range" min={5} max={75} value={volProfile?.radiusMiles ?? 15}
            onChange={e => updateUserProfile(CURRENT_VOLUNTEER_ID, { radiusMiles: +e.target.value })}
            style={{ width:"100%",accentColor:C.green }}/>
        </div>

        <button onClick={onLogOut} style={{ background:C.redLight,color:C.red,border:"none",borderRadius:14,padding:"14px",fontSize:14,fontWeight:700,cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",gap:8 }}>
          <LogOut size={16}/>Log Out
        </button>
      </div>

    </div>
  );
}

function computeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase();
}

// ── Onboarding (first-run profile setup — shown once per role, per device) ─────
function OnboardingPage({ role, profile, onComplete }: {
  role: Role; profile: UserProfile | null; onComplete: (data: { name: string; subtitle: string; phone: string }) => Promise<void>;
}) {
  const [name,     setName]     = useState(profile?.name ?? "");
  const [subtitle, setSubtitle] = useState(profile?.subtitle ?? "");
  const [phone,    setPhone]    = useState(profile?.phone ?? "");
  const [saving,   setSaving]   = useState(false);
  const ready = name.trim().length > 0;

  const handleSubmit = async () => {
    if (!ready) return;
    setSaving(true);
    try {
      await onComplete({
        name: name.trim(),
        subtitle: role === "admin" ? subtitle.trim() : "GSWNY Volunteer",
        phone: phone.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ flex: 1, overflowY: "auto", background: C.cream, position: "relative", paddingBottom: 86 }}>
      <div style={{ background: C.forest, padding: "28px 20px 22px" }}>
        <TrefoilMark size={40}/>
        <h1 style={{ color: C.white, fontSize: 22, fontWeight: 900, marginTop: 14 }}>Welcome to GSWNY Hub</h1>
        <p style={{ color: "rgba(255,255,255,0.6)", fontSize: 13, marginTop: 4 }}>
          Let's set up your {role === "admin" ? "council admin" : "volunteer"} profile.
        </p>
      </div>

      <div style={{ padding: "18px 16px" }}>
        <div style={{ background: C.white, borderRadius: 16, boxShadow: CARD_SHADOW, padding: 14,
          display: "flex", flexDirection: "column", gap: 13 }}>
          <TextField label="Full Name" value={name} onChange={setName} placeholder="Jamie Okafor"/>
          {role === "admin" && (
            <TextField label="Title" value={subtitle} onChange={setSubtitle}
              placeholder="Council Admin · GSWNY"/>
          )}
          <TextField label="Phone Number" value={phone} type="tel" onChange={setPhone} placeholder="(716) 555-0100"/>
        </div>
      </div>

      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: "12px 16px 18px",
        background: "rgba(250,249,245,0.94)", boxShadow: "0 -4px 18px rgba(0,0,0,0.06)" }}>
        <button onClick={handleSubmit} disabled={!ready || saving} style={{ width: "100%",
          background: ready ? C.green : C.border, color: ready ? C.white : C.sub,
          border: "none", borderRadius: 16, padding: "14px", fontSize: 14, fontWeight: 900,
          cursor: ready && !saving ? "pointer" : "default",
          boxShadow: ready ? "0 4px 14px rgba(0,174,88,0.22)" : "none" }}>
          {saving ? "Saving…" : "Get Started"}
        </button>
      </div>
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
  const [selectedSession, setSelectedSession] = useState<Session | null>(null);

  const { schools,  loading: schoolsLoading }  = useSchools();
  const { sessions, loading: sessionsLoading } = useSessions();
  const { requests: schoolRequests }   = useSchoolRequests();
  const { requests: presenceRequests } = usePresenceRequests();
  const { notifications } = useNotifications(role);
  const { profile: adminProfile, loading: adminProfileLoading } = useUserProfile(CURRENT_ADMIN_ID);
  const { profile: volProfile,   loading: volProfileLoading }   = useUserProfile(CURRENT_VOLUNTEER_ID);
  const dataLoading = schoolsLoading || sessionsLoading || adminProfileLoading || volProfileLoading;

  // Onboarding-complete flags live on this device only (localStorage), not in
  // Firestore — the profile fields themselves still save to the shared
  // userProfiles doc so the rest of the app keeps reading one source of truth.
  const [onboardingTick, setOnboardingTick] = useState(0);
  const activeProfileId = role === "admin" ? CURRENT_ADMIN_ID : CURRENT_VOLUNTEER_ID;
  const activeProfile   = role === "admin" ? adminProfile : volProfile;
  const needsOnboarding = !dataLoading && activeProfile != null && !isOnboarded(activeProfileId);
  void onboardingTick; // read only to force a re-check of isOnboarded() after completing it

  const completeOnboarding = async (data: { name: string; subtitle: string; phone: string }) => {
    await updateUserProfile(activeProfileId, { ...data, initials: computeInitials(data.name) });
    markOnboarded(activeProfileId);
    setOnboardingTick(t => t + 1);
  };

  const openNotifs    = () => setShowNotifs(true);
  const closeNotifs   = () => setShowNotifs(false);
  const openSession   = (s: Session) => setSelectedSession(s);
  const closeSession  = () => setSelectedSession(null);

  const adminScreens = [
    <AdminHome onBellClick={openNotifs} sessions={sessions} adminProfile={adminProfile}/>,
    <AdminDirectory schools={schools} sessions={sessions}/>,
    <AdminRequests schoolRequests={schoolRequests} presenceRequests={presenceRequests}/>,
    <AdminProfile onLogOut={()=>{}} onSessionClick={openSession} sessions={sessions} profile={adminProfile}/>,
  ];
  const volScreens = [
    <VolunteerHome onBellClick={openNotifs} onSessionClick={openSession} sessions={sessions} volProfile={volProfile}/>,
    <VolunteerFind sessions={sessions} volunteerProfile={volProfile}/>,
    <VolunteerCalendar sessions={sessions} volProfile={volProfile}/>,
    <VolunteerProfile onLogOut={()=>{}} onSessionClick={openSession} sessions={sessions} volProfile={volProfile}/>,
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
        {dataLoading ? (
          <LoadingState/>
        ) : needsOnboarding ? (
          <OnboardingPage role={role} profile={activeProfile} onComplete={completeOnboarding}/>
        ) : role==="admin" ? (
          <>{adminScreens[adminTab]}<BottomNav tabs={ADMIN_TABS} active={adminTab} setActive={setAdminTab}/></>
        ) : (
          <>{volScreens[volTab]}<BottomNav tabs={VOL_TABS} active={volTab} setActive={setVolTab}/></>
        )}
        {showNotifs && (
          <NotificationsHub onClose={closeNotifs} role={role} notifications={notifications}/>
        )}
        {selectedSession && (
          <SessionDetailModal session={selectedSession} onClose={closeSession}/>
        )}
      </PhoneFrame>

      <p style={{ color:"rgba(255,255,255,0.25)",fontSize:11,fontWeight:500 }}>GSWNY Hub · iOS Prototype · July 2026</p>
    </div>
  );
}
