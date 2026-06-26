# FieldOps — Device Health &amp; Complaint Tracker

A single-page web app for an operations/support team to monitor a fleet of
field-deployed machines and to log, track, and resolve complaints against them.

Built for the **Sarathi Labs Internship Take-Home — Option 1**.

Pure **HTML5 + CSS3 + Vanilla JavaScript (ES6)**. No frameworks, no build step,
no backend. Open `index.html` and it runs.

---

## Project Overview

The tool gives a support team an at-a-glance "control console" view of every
machine in the field (status, last sync, temperature, battery, whether it needs
attention) and a lightweight complaint tracker beside it. Complaints persist in
the browser via Local Storage, so a refresh never loses data.

Machine data is hardcoded sample data; complaints are user-generated and stored
locally.

---

## Features

**Device Health (Section 1)**
- 6 sample machines, each shown as an instrument-style card with ID, name,
  location, online/offline status, last sync, temperature, and battery.
- Battery rendered as a colour-coded mini meter; temperature flags amber/red
  when it crosses safe thresholds.
- Colour-coded badges — green (Online), red (Offline), amber (Needs Attention).
- Filters: **All / Online / Offline / Needs Attention** — applied instantly.
- Search by **Machine ID, Name, or Location** — filters as you type.

**Complaint Tracker (Section 2)**
- Complaint form: Machine, Issue Type, Priority, Description, Status.
- Full client-side validation with friendly, per-field error messages.
- Complaints appear immediately, newest first, with a priority colour bar.
- Filters: **All / Open / In Progress / Resolved** — applied instantly.
- One-click **Mark Resolved**.
- Persisted in Local Storage (survives refresh).

**Dashboard &amp; polish**
- Summary cards (Total / Online / Offline / Open Complaints) that update live.
- Live header clock and date.
- Success toast after adding a complaint; duplicate rapid submissions blocked.
- Empty states: "No machines found", "No complaints found".
- Hover animations, smooth transitions, pulsing live-status indicator.
- Responsive across desktop, tablet, and mobile.
- Accessible: semantic HTML, ARIA labels, `aria-pressed` on filters,
  visible keyboard focus, `prefers-reduced-motion` respected.

---

## Folder Structure

```
SarathiLabs_Assignment/
├── index.html       # Markup and page structure
├── style.css        # All styling (tokens, layout, responsive, animation)
├── script.js        # State, rendering, filtering, validation, storage
├── README.md        # This file
└── test-cases.md    # Manual test cases
```

CSS and JavaScript are kept in separate files — nothing is inlined in the HTML.

---

## How to Run

No install, no server, no dependencies.

1. Download / clone the folder.
2. open folder in VS CODE
3. And in VS Code run the index.html by right clicking on live server.

That's it. To clear stored complaints, clear the site's Local Storage from your
browser dev tools (key: `fieldops.complaints.v1`).

---

## Assumptions

- **No backend / API / auth**, per the brief — machine data is hardcoded and
  machine status is static.
- **Last sync** is stored as "minutes ago" and formatted into a friendly label
  at render time (e.g. `2 min ago`, `3 hrs ago`, `1 day ago`).
- **"Needs Attention"** is an explicit per-machine flag (matching the required
  data field) rather than derived; battery and temperature are visually flagged
  separately as supporting signals.
- **Open Complaints** in the summary counts everything not yet `Resolved`
  (i.e. `Open` + `In Progress`).
- A complaint's machine is referenced by **Machine ID**, so the display name
  stays correct even if a machine's label changed.
- Local Storage is treated as best-effort: if it's disabled or full, the app
  degrades gracefully and keeps working in memory.

---

## Future Improvements (with more time)

- Edit / delete complaints and an "In Progress" toggle, not just resolve.
- Assign complaints to a technician and add a follow-up/activity log.
- Sort complaints by priority or date; persist active filters.
- Export complaints to CSV/PDF.
- Live telemetry via a real device API and auto-refreshing sync times.
- Dark mode; a small unit-test suite for the pure functions
  (`relativeSync`, `visibleMachines`, validation).
- Toast/notification centre for newly offline machines.

---

## Technologies Used

- **HTML5** — semantic, accessible markup.
- **CSS3** — custom properties (design tokens), Grid &amp; Flexbox, container-free
  responsive layout, keyframe animations.
- **Vanilla JavaScript (ES6)** — modules-free but modular: `Map` lookups,
  array methods, event delegation, Local Storage, no external libraries.
- **System font stack** (sans + monospace) so the app is fully offline and has
  no third-party font dependency.

---

## Screenshots

> Placeholder — add exported images here before submitting.

- `"C:\Users\Admin\Pictures\Screenshots\Screenshot 2026-06-26 230608.png"` — full dashboard (desktop)
- `"C:\Users\Admin\Downloads\complaint.jpeg"` — responsive layout (mobile)
- `"C:\Users\Admin\Pictures\Screenshots\Screenshot 2026-06-26 230716.png"` — complaint logged + success state

---

## AI Usage Note

- **Tool used:** Claude (Anthropic).
- **What it was used for:** scaffolding the HTML/CSS/JS structure, drafting the
  visual design direction (the "control console" look, status colour system,
  telemetry readouts), writing the documentation, and generating the test
  cases.
- **How the output was verified:** the app was rendered in a headless browser,
  screenshotted on desktop and mobile viewports, and checked end-to-end —
  adding complaints, validation, filtering, search, resolve, and Local Storage
  persistence across reload. JavaScript was syntax-checked, and the code was
  reviewed for modularity, escaping of user input, and graceful storage
  failure before finalising.
