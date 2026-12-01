# CampusAttend • University Student Attendance Management System

CampusAttend is an enterprise-grade university student attendance tracking web platform built with the **MERN Stack** (MongoDB, Express, React, Node.js), **Tailwind CSS**, **Lucide Icons**, and **Recharts**.

---

## 🌟 Architecture & Features

### 1. Student Portal (`/student`)
- **Real-Time Dashboard**: Subject-wise percentage rings, color-coded badges (Safe ≥75%, Warning 65-74%, Shortage <65%).
- **Attendance Calendar & Registry**: Date-wise logs and interactive monthly calendar with color indicators.
- **Attendance Correction System**: Dispute absences with discussion threads directly with the faculty instructor.
- **"What-If" Calculator**: Interactive scenario simulator modeling consecutive classes required for exam eligibility or safe buffer to miss.
- **Leave Application Engine**: File upload support (PDFs and images up to 5 MB) generating unique verification reference codes.
- **Official Reports & Transcripts**: Instant PDF transcript and raw CSV ledger exports.
- **Profile & Security**: Manage phone number and password securely.

### 2. Faculty Portal (`/faculty`)
- **Self-Registration Workflow**: Starts in "Pending Approval" until validated by institution administrators.
- **Rapid Attendance Roll Call**: Single-click "Mark All Present" with fast absentee toggles (Present, Absent, Late, On Leave).
- **24-Hour Edit Window**: Enforces institutional integrity; late adjustments require administrative override.
- **Student Requests Queue**: Review and sanction leave applications with formal remarks; respond to correction disputes.
- **Defaulter Analytics**: Class-wise and subject-wise deficit lists identifying students below the 75% cutoff.

### 3. Administration & Governance Hub (`/admin`)
- **Recharts Live Dashboards**: 7-day attendance trends, weekly status distribution, and key performance indicators.
- **Faculty Approval Queue**: Review credentials and grant single-click account activations or rejections with reasons.
- **Master Registry**: Institution-wide attendance search, date filters, override approval, and shortage condonations.
- **Academic Setup Manager**: Configure departments, degree courses, curriculum subjects, class sections, and academic semesters.
- **User Directory**: Search and toggle active status across all student and faculty accounts.
- **Audit Ledger**: Immutable cryptographic audit logging recording actor, IP address, and payload parameters.

### 4. Public Document Verification (`/verify/:code`)
- Authenticate student leave records and certificates with masked student details for parents, guardians, and external reviewers.

---

## 🛠️ Tech Stack

- **Backend**: Node.js, Express.js, MongoDB (Mongoose), JWT, BcryptJS, Helmet, Morgan, Express Rate Limit, Multer, Nodemailer, node-cron, PDFKit, json2csv.
- **Frontend**: React 18, Vite, React Router v6, Tailwind CSS, Recharts, Lucide Icons, Date-fns, React Hot Toast, Axios.

---

## 🚀 Getting Started

### 1. Install Dependencies

```bash
# In the root directory:
npm run install:all
```

Or manually:
```bash
cd server && npm install
cd ../client && npm install
```

### 2. Configure Environment

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/attendance_system
# Or your MongoDB Atlas URI:
# MONGO_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/attendance_system?retryWrites=true&w=majority

JWT_SECRET=<generate-a-unique-random-secret-of-at-least-32-characters>
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173

ADMIN_NAME=CampusAttend Administrator
ADMIN_EMAIL=<your-administrator-email>
ADMIN_PASSWORD=<your-unique-strong-password>

MIN_ATTENDANCE_PERCENT=75
WARNING_ATTENDANCE_PERCENT=65
EDIT_WINDOW_HOURS=24
```

### 3. Seed Database & Bootstrap Admin

```bash
npm run seed
```

This seeds default departments (CSE, EEE, MECH, etc.), degree courses, curriculum subjects, academic sections, and a bootstrap administrator account using the private `ADMIN_EMAIL` and `ADMIN_PASSWORD` values in `server/.env`. Replace all template values with unique credentials before seeding, and never commit the populated `.env` file.

### 4. Start Development Servers

**Terminal 1 (Backend API):**
```bash
npm run server
```

**Terminal 2 (Frontend Client):**
```bash
npm run client
```

Navigate to `http://localhost:5173`.

---

## 🌐 Deploy the frontend to GitHub Pages

The React/Vite frontend can be deployed as a GitHub Pages project site. The
GitHub Actions workflow builds only `client/`; the Node.js API and MongoDB
database must be hosted separately.

For local frontend development, set `VITE_API_BASE_URL` in an untracked
`client/.env.local` to the backend API URL ending in `/api`. If it is unset,
the client uses the local `/api` Vite proxy.

Before the first deployment:

1. Host the Node.js backend and MongoDB separately. Configure the backend's
   allowed client origin (`CLIENT_URL`) to
   `https://aditya-codejs.github.io`.
2. In the GitHub repository, open **Settings → Secrets and variables →
   Actions → Variables** and create the repository variable
   `VITE_API_BASE_URL` with the public backend API URL, for example
   `https://your-backend.example.com/api`. This is a URL, not a secret; do not
   put credentials or private keys in a `VITE_` variable.
3. If Pages has not been enabled yet, create a fine-grained personal access
   token limited to this repository with **Administration: write** and
   **Pages: write** permissions. Save it as the repository Actions secret
   `PAGES_ENABLEMENT_TOKEN`. The workflow uses this token only to enable Pages
   and configure the site for GitHub Actions; it does not print or expose it.
4. Open **Settings → Pages** and confirm **Build and deployment → Source** is
   **GitHub Actions**.
5. Push to `main` or run **Deploy frontend to GitHub Pages** from the
   **Actions** tab. The workflow sets the project base path and creates a
   `404.html` fallback so React Router routes continue to load on refresh.

The expected site URL is
[`https://aditya-codejs.github.io/CampusAttend/`](https://aditya-codejs.github.io/CampusAttend/).
The site will be available after Pages is enabled, the API URL variable is
configured, and the workflow completes successfully.

---

## 🧪 Automated Tests

Run all backend and frontend tests from the project root:

```bash
npm test
```

Run a single test suite:

```bash
npm run test:server
npm run test:client
```

Backend API tests use Supertest and an isolated `mongodb-memory-server` database
named `attendance_test`; they do not connect to or alter the configured
development database. Frontend component and workflow tests use Vitest,
React Testing Library, and jsdom.

Run the browser-based end-to-end suite:

```bash
npm run test:e2e
```

Playwright launches an isolated API server and in-memory MongoDB database
(`attendance_e2e`) on dedicated local ports. E2E accounts are temporary test
fixtures; they do not use the configured development database. Screenshots and
test traces are written under `e2e-artifacts/`.

## 🧪 Feature Testing Checklist

- [x] Student registration, login, profile, and roll number assignment.
- [x] Faculty registration with initial pending status.
- [x] Admin approval of faculty accounts with automated email notification.
- [x] Attendance roll call with mark all present and fast absentee toggle.
- [x] What-if simulation and percentage threshold warnings (<65%, 65-74%, ≥75%).
- [x] Leave application with document attachment and public code generation.
- [x] Public `/verify/:code` with masked privacy details.
- [x] Attendance correction dispute threads between student and faculty.
- [x] PDF / CSV student and admin report exports.
- [x] Academic setup CRUD (departments, courses, subjects, sections, semesters).
- [x] Immutable audit logs with client IP address recording.
