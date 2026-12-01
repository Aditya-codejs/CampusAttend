# CampusAttend • University Student Attendance Management System

**CampusAttend** is a modern, role-based university attendance management web portal built with the **MERN stack** (MongoDB, Express, React, Node.js), **Tailwind CSS**, **Lucide Icons**, and **Recharts**.

---

## 🌟 Key Features

### 1. Multi-Role Workspaces & Role-Based Access Control (RBAC)

#### Student Portal
- Independent student registration with roll number, course, section, and academic year.
- Subject-wise attendance dashboard with live percentage and color-coded status (Safe / Warning / Shortage).
- Monthly and semester attendance calendar view (Present, Absent, Late, On Leave).
- "What-if" calculator: shows how many classes must be attended to reach the minimum percentage.
- Leave application with document upload (images and PDFs up to 5 MB).
- Attendance correction request with a discussion thread for the subject teacher.
- Downloadable personal attendance report (PDF/CSV).
- Profile and password management.

#### Faculty / Teacher Portal
- Independent registration with Employee ID and Department (accounts start in **Pending Approval** status).
- Subject and class list assigned by the administrator.
- Fast attendance marking: mark all present, then toggle absentees (Present, Absent, Late, On Leave).
- Edit attendance within a configurable window (e.g., 24 hours); later edits require admin approval.
- Review and approve or reject student leave and correction requests with remarks.
- Class-wise and subject-wise reports with a defaulter list.

#### Administration & Analytics Hub
- Initial administrator bootstrapped from environment settings.
- **Faculty Registration Review Queue:** one-click approve or reject with reason.
- **Master Attendance Registry:** view, search, and filter records by student, subject, date, or section.
- **Academic Setup Manager:** create and configure departments, courses, subjects, sections, semesters, and timetables.
- **Live Analytics Dashboards (Recharts):** attendance trend, department-wise attendance, subject-wise attendance, and shortage-risk students.
- **Audit Logs:** immutable log of logins, approvals, attendance edits, and overrides, with IP addresses.
- **CSV / PDF Export:** one-click export of complete attendance data.

#### Public Verification Page
- Public `/verify/:code` page where a parent or authority can verify an attendance report using a unique report code, with sensitive student details masked.

### 2. Attendance Rules Engine

Automatic percentage calculation and status classification based on configurable thresholds:

| Status | Attendance Range | Action |
|---|---|---|
| Safe | 75% and above | No action |
| Warning | 65% – 74% | Alert sent to student |
| Shortage | Below 65% | Alert to student, faculty, and admin |

- Condonation support: admin can approve a shortage condonation with a documented reason.
- Background cron scheduler (`node-cron`) recalculates percentages nightly, flags shortage risks, sends weekly summaries, and auto-locks attendance edits after the edit window.

### 3. Email Notification System

Nodemailer SMTP service with branded HTML email templates for:
- Welcome and registration confirmation.
- Faculty account approval and rejection.
- Low-attendance warning and shortage alerts.
- Leave request submission, approval, and rejection.
- Attendance correction updates.
- Weekly attendance summary.
- Password reset links.

Graceful development fallback: email content is logged to the console if SMTP credentials are placeholders.

---

## 🏗️ Backend Infrastructure

The backend uses **MongoDB Atlas** as the database and is hosted on **Render** as the API service:

| Layer | Service | Purpose |
|---|---|---|
| Database | **MongoDB Atlas** (cloud, free M0 tier works) | Stores users, attendance records, leave requests, audit logs, and all other data |
| Backend API | **Render** (Node.js Web Service) | Hosts the Express REST API; the frontend sends all API requests here |
| Frontend | GitHub Pages | Serves the React client, which calls the Render API via `VITE_API_URL` |

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js (v18+ or v20+)
- npm (v9+)
- A **MongoDB Atlas** cluster and connection string (or local MongoDB on `127.0.0.1:27017` for development)

### 1. Install Dependencies

Run from the root directory:

```bash
npm run install:all
```

(Or install manually: `cd server && npm install` and `cd ../client && npm install`)

### 2. Seed the Database

Creates default departments, courses, and subjects, and bootstraps the initial administrator:

```bash
npm run seed
```

### 3. Start the Application

**Terminal 1 (Backend API, port 5000):**

```bash
npm run server
```

**Terminal 2 (Frontend client, port 5173):**

```bash
npm run client
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

