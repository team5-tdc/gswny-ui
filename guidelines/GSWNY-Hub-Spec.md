# GSWNY Hub — Complete Architecture Spec

This is the authoritative product & design spec for the GSWNY Hub iOS Prototype.
All development on `src/app/App.tsx` should conform to it.

## Branding & Visual System

- **Theme:** Authentic Girl Scouts of Western New York (GSWNY) identity.
- **Core brand assets:** Clean, flat vector Girl Scouts Trefoil emblem shape in navigation bars.
- **Signature palette:**
  - `#00AE58` — Official Girl Scout Green (`C.green`)
  - `#0D3C1D` — Dark Forest Green (`C.forest`)
- **Background:** `#FAF9F5` — Warm Cream layout backdrop (`C.cream`)
- **Component blocks:** `#FFFFFF` — Solid pure white card containers (`C.white`)
- **Shadows:** Soft ambient elevation — `box-shadow: 0px 4px 12px rgba(0, 0, 0, 0.05);` (`CARD_SHADOW`)
- **Radius:** 16px highly rounded corners (tactile, badge-inspired feel)
- **Typography:** Clean, rounded sans-serif. **Strictly zero emojis** in functional data modules.

---

## Part 1 — Admin: Main Directory & Card Filter Pipeline

### Screen: School Directory

- **Top action trigger:** Button `+ Add New School` → `NavigateTo(AddNewSchoolPage)`.

### Directory card pill rendering rules (STRICT conditional visibility)

- IF `allows_in_person == true` → render **"Allows In-Person"** pill — pastel green fill, dark green text.
- IF `allows_in_person == false` → **remove and hide the pill entirely** (do NOT show a faded state).
- IF `accepts_flyers == true` → render **"Accepts Flyers"** pill — pastel green fill, dark green text.
- IF `accepts_flyers == false` → **remove and hide the pill entirely** (do NOT show a faded state).

---

## Part 2 — Admin: Full-Page Creation & Editing

### Screen: Add New School Page (full-screen layout)

- **Navigation header:** `< Cancel and Return to Directory` (discards inputs).
- **Form architecture:** Vertically stacked text inputs wrapped inside a white surface container.
- **Input schema:**
  - `school_name` — Text Input
  - `district` — Text Input
  - `county` — Dropdown Selector
  - `zip_code` — Short Number Input
  - `street_address` — Text Input
  - `contact_person` — Text Input
  - `phone_number` — Phone Input
  - `allows_in_person` — Toggle Switch
  - `accepts_flyers` — Toggle Switch
  - `logistical_guidance_notes` — Large Multiline Text Area (label: **"Notes & Arrival Instructions"**)
- **Footer sticky action:** Button `Publish New School` → Save to DB → `NavigateTo(SchoolDirectory)`.

### Screen: Edit School Page (full-screen layout)

- **Navigation header:** `< Cancel Changes` (aborts edits).
- **Behavior:** Pull the current record from `{schoolId}` and mount values into matching form blocks.
- **Editable fields:**
  - All baseline demographic and structural fields.
  - **CRITICAL:** `Notes & Arrival Instructions` — fully editable multiline text area, pre-loaded with current guidance content.
- **Footer sticky action:** Button `Save System Updates` → Patch DB → `NavigateTo(SchoolDetailPage, {schoolId})`.

---

## Part 3 — Volunteer: Suggestion Pipeline (Request New School)

### Screen: Request New School Form

- **Layout:** Full-screen form access.
- **Component fields:**
  - School Name — Text Input
  - School District / Area — Text Input
  - Zip Code — Number Input
  - **NEW:** `Volunteer Submission Notes` — large multi-row Text Area
    - Label: **"Additional Notes or Context"**
    - Placeholder: `Add any context here about who to call, building rules, or local scout interest...`
- **Submission hook:** Button `Submit School Request` → send payload to Admin Queue → Dismiss View.
