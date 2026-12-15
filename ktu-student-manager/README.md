# KTU Student Academic Manager

An independent, local-first academic companion web application for **APJ Abdul Kalam Technological University (KTU)** B.Tech students covering semesters **S1–S8**.

> **Disclaimer:** This is an independent personal student organization tool. It is not affiliated with, endorsed by, or connected to APJ Abdul Kalam Technological University (KTU). Preset scheme parameters are labeled unverified until you confirm them against official KTU ordinances and your college portal.

---

## Key Features

- **100% Local-First Architecture:** Powered by **Dexie.js / IndexedDB** for structured records, optional **File System Access API** folder storage (`KTU Student Manager/Certificates`, `Projects`, `Documents`, `Semester 1..8`, `Backups`), and **OPFS / IndexedDB Blob** fallbacks.
- **No Mandatory Accounts or Cloud Servers:** Runs purely on the client device with zero tracking or external API dependencies.
- **Core Modules:**
  - **Dashboard:** Live CGPA (actual vs projected), latest SGPA, weighted overall attendance, internal mark progress, activity points, backlogs, upcoming deadlines, recent documents, and interactive Recharts visualizations.
  - **Semesters & Subjects (S1–S8) + Internal Marks:** Add/edit/delete subjects manually, import verified branch curricula JSON, compute scaled internal scores, minimum external marks required to pass, and predicted grade simulations.
  - **Attendance Tracker:** Subject-wise conducted/attended/missed classes, dated multi-session logging, configurable per-subject targets, consecutive classes needed to recover shortage, and permissible future absences (`totalAttended / totalConducted`).
  - **SGPA & CGPA Calculator:** Subject-wise grade entry, manual SGPA entry, credit-weighted CGPA, what-if simulator, personal year-wise GPA, and target CGPA feasibility calculator.
  - **Activity Points, Certificates & Documents Vault:** Drag-and-drop PDF/image management, SHA-256 duplicate warnings, in-app previews, and activity/certificate linking.
  - **Projects, Internships & Skills, Backlogs & Academic Planner:** Full project hardware BOM cost tracking, skills tracker, supplementary backlog tracking, weekly timetable, and day/week/month planner.
  - **Backup & Restore:** Export versioned JSON records or full ZIP archives (`JSZip`) containing records plus local documents, with inspect-before-restore preview and merge/replace strategies.
  - **Theme & PWA:** Persistent Light / Dark / System theme switcher, keyboard global search (`Ctrl/Cmd + K`), offline PWA shell, and responsive mobile bottom navigation.

---

## Development & Build

### Prerequisites
- **Node.js 18+** (tested with Node 24)
- **npm**

### Commands
```bash
# Install dependencies
npm install

# Run local development server
npm run dev

# Run automated unit & persistence tests
npm test

# Type-check and build production bundle
npm run build
```

---

## Deploying to Vercel

This project is a static frontend configured with `vercel.json` SPA rewrites:
1. Push the repository to GitHub/GitLab/Bitbucket (or run `npx vercel`).
2. Framework Preset: **Vite**
3. Build Command: `npm run build`
4. Output Directory: `dist`
5. No environment variables or backend services are required.

---

## Browser Compatibility & Storage Notes

| Feature | Chrome / Edge | Firefox / Safari |
| --- | --- | --- |
| IndexedDB Structured Records & Blobs | Supported | Supported |
| File System Access API (`Choose Storage Folder`) | Supported | Not supported (uses OPFS / IndexedDB fallback automatically) |
| OPFS (Origin Private File System) | Supported | Supported in modern versions |
| PWA Install & Offline Shell | Supported | Supported (varies by Safari version) |

**Important:** Browser-managed storage (IndexedDB / OPFS) can be cleared if you wipe browser site data. Export a full **ZIP backup** periodically in **Settings → Backup & Restore**.
