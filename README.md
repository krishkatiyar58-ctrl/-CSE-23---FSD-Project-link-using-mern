# CampusSMS v2.0 — MERN Campus & Student Management System

A full-stack **Campus & Student Management System** built with **MongoDB, Express.js, React (Vite), and Node.js**, containerized with **Docker**, and ready for deployment on **Render**.

## Student Details
- **Name:** Krish Katiyar
- **Section:** CSE-23
- **Course:** B. Tech (Semester III) — FSD Workshop-I (`25VA351`)
- **Live Demo (Vercel):** https://campus-sms-mern.vercel.app
- **Repository:** https://github.com/krishkatiyar58-ctrl/-CSE-23---FSD-Project-link-using-mern

---

## Key Modules & Features
- **Dashboard & Analytics:** Live KPI cards, 6-month enrollment trend chart, course distribution bar chart, attendance donut chart, grade distribution chart, pinned announcements, and recent activity feed.
- **Students Directory:** Full CRUD, pagination, sorting, search & multi-filter (course, section, status), profile modal with attendance/GPA/fee tabs, bulk CSV import, and RFC-4180 CSV export.
- **Courses Catalog:** Course codes, credits, semesters, capacity, assigned faculty, syllabus topics, and department filters.
- **Faculty Directory:** Employee profiles, departments, designations, qualifications, specializations, and office rooms.
- **Attendance Tracker:** Bulk class marking sheet (`Present`, `Absent`, `Late`, `Excused`), history log, per-student percentage summary, low-attendance alerts (`<75%`), and CSV export.
- **Grades & GPA:** Assessment recording (`Quiz`, `Assignment`, `Lab`, `Midterm`, `Final`), automatic percentage/letter/grade-point calculation, weighted GPA, transcripts, and CSV export.
- **Fees & Billing:** Invoice management, partial/full payment recording, automatic overdue/partial/paid status sync, collection summary, and CSV export.
- **Announcements Board:** Campus notices with priorities, categories, target audiences, and dashboard pinning.
- **Reports & Audit Logs:** Centralized CSV export center, printable view, and filterable system audit trail.
- **Authentication & Settings:** Light/Dark theme toggle, API/MongoDB health diagnostics, salted PBKDF2 password hashing, and HMAC-SHA256 bearer token authentication.
- **Automated Tests:** Built-in `node:test` suite verifying utilities, validators, CSV round-trip, crypto tokens, and Mongoose schema rules.

---

## Documentation
- [API Reference](docs/API.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Docker & Render Deployment Guide](docs/DEPLOYMENT.md)

---

## Quick Start (Local)
```bash
# 1. Install backend and frontend dependencies
npm run install:all

# 2. Configure environment
cp backend/.env.example backend/.env

# 3. Seed realistic demo records (requires MongoDB)
npm --prefix backend run seed

# 4. Run tests
npm --prefix backend test

# 5. Start backend & frontend in dev mode
npm run dev:backend
npm run dev:frontend
```

### Production Build Check
```bash
npm run build
npm start
```
Open http://localhost:5000 — Express serves both the built React app and `/api/*`.

### Demo Login (After Seeding)
- **Email:** `admin@campus.edu`
- **Password:** `Admin@123`

---

## Deploy on Render
1. Create a free MongoDB Atlas **M0** cluster and copy `MONGO_URI` (allow `0.0.0.0/0` in Network Access).
2. On https://render.com, choose **New → Blueprint** and connect:
   `https://github.com/krishkatiyar58-ctrl/-CSE-23---FSD-Project-link-using-mern`
3. Set `MONGO_URI` in Render environment variables and click **Apply**.
4. Verify `/api/health` shows `"db": "connected"` and share your live `https://*.onrender.com` URL.
