# CampusAttend E2E Test Report

## Result

The second-stage browser test run completed successfully:

- **Playwright:** 2 tests passed, including complete user workflows and responsive checks.
- **Unit/API tests:** 15 passed (8 backend, 7 frontend).
- **Production build:** succeeded; Vite transformed 2,319 modules.
- **Development data:** untouched. E2E used a separate in-memory MongoDB database named `attendance_e2e` and dedicated local ports.

## Browser workflows exercised

Using temporary E2E accounts and academic records, Chromium exercised:

- Homepage navigation to student and faculty registration.
- Student registration and login, protected-route redirect after logout, attendance history, and attendance reports.
- Faculty registration, pending-login restriction, admin approval, and faculty login.
- Admin department, course, subject, and section creation; user search and active/deactivated toggles.
- Faculty attendance denied before assignment; admin section/subject assignment; attendance marking after assignment.
- Student attendance history and 100% attendance display after a present mark.
- Student CSV, admin PDF, and admin CSV downloads; admin attendance registry and analytics dashboard.
- Logout and protected student routes.

The unassigned faculty attempt was explicitly rejected by the server, and the same faculty could mark attendance after the administrator assigned the section and subject.

## Responsive checks

The homepage, login, admin dashboard and academic setup, student dashboard and attendance, and faculty dashboard and attendance were exercised at **375px**, **768px**, and **1366px** viewport widths.

No horizontal overflow was detected: document and body widths stayed within each viewport. The responsive browser run also completed without uncaught page errors in the main workflow.

Screenshots are in [`e2e-artifacts/screenshots/`](./e2e-artifacts/screenshots/), including:

- [`homepage-mobile-375.png`](./e2e-artifacts/screenshots/homepage-mobile-375.png), [`homepage-tablet-768.png`](./e2e-artifacts/screenshots/homepage-tablet-768.png), and [`homepage-desktop-1366.png`](./e2e-artifacts/screenshots/homepage-desktop-1366.png)
- [`admin-dashboard-mobile-375.png`](./e2e-artifacts/screenshots/admin-dashboard-mobile-375.png), [`admin-dashboard-tablet-768.png`](./e2e-artifacts/screenshots/admin-dashboard-tablet-768.png), and [`admin-dashboard-desktop-1366.png`](./e2e-artifacts/screenshots/admin-dashboard-desktop-1366.png)
- [`student-attendance-mobile-375.png`](./e2e-artifacts/screenshots/student-attendance-mobile-375.png), [`student-attendance-tablet-768.png`](./e2e-artifacts/screenshots/student-attendance-tablet-768.png), and [`student-attendance-desktop-1366.png`](./e2e-artifacts/screenshots/student-attendance-desktop-1366.png)
- [`faculty-attendance-mobile-375.png`](./e2e-artifacts/screenshots/faculty-attendance-mobile-375.png), [`faculty-attendance-tablet-768.png`](./e2e-artifacts/screenshots/faculty-attendance-tablet-768.png), and [`faculty-attendance-desktop-1366.png`](./e2e-artifacts/screenshots/faculty-attendance-desktop-1366.png)
- [`faculty-assignments-desktop.png`](./e2e-artifacts/screenshots/faculty-assignments-desktop.png), [`admin-attendance-registry-desktop.png`](./e2e-artifacts/screenshots/admin-attendance-registry-desktop.png), and [`admin-analytics-desktop.png`](./e2e-artifacts/screenshots/admin-analytics-desktop.png)

## Bugs found and fixed

1. **Faculty attendance was not restricted by class assignment.** Added an admin-only assignment endpoint and faculty assignment controls to Academic Setup. Attendance marking and related class/defaulter reads now require the relevant section and subject assignments. API tests and the browser workflow verify denial before assignment and success afterward.
2. **Bootstrap credential examples were committed in setup documentation.** Replaced the README and environment-template example values with placeholders and clarified that private, unique values must be set before seeding. The actual local `.env` was not opened or modified.
3. **Test reliability under load.** Changed the student registration unit-test fields to use direct controlled-input events instead of per-character typing. The E2E user-search step now waits for the lazy-loaded page heading and targets the accessible textbox.

## Bundle and build

The prior initial JavaScript bundle measured about **912 KB**. Route-level lazy loading reduced the main entry bundle to **275.68 KB** (**92.18 KB gzip**, about a 70% reduction). The admin dashboard/analytics is split into its own **446.37 KB** chunk (**119.71 KB gzip**); it remains the largest chunk and is a further optimization opportunity.

The final production build completed successfully with no build errors.

## Dependency audit and remaining issues

Production dependency audits reported unresolved advisories:

| Package area | Production advisories | Notes |
|---|---:|---|
| Client | 2 moderate | React Router advisories. npm proposes React Router DOM v7, a major-version change from the project’s v6 setup. |
| Server | 1 high, 2 moderate | Nodemailer high; node-cron/uuid moderate. npm’s suggested fixes include major-version changes. |

Full audits also report critical and moderate issues in the test/tooling dependency trees (including Vitest/tinypool). No major dependency upgrades were applied during this E2E phase because they carry compatibility risk and require a separate migration and regression test.

The generated production assets were checked for common credential/configuration markers; none were found. This was a targeted marker scan, not a review of the uninspected local `.env`.

Remaining work: assess and schedule dependency upgrades, and consider further splitting the large admin analytics chunk. Checks covered the listed browser workflows and page widths; they are not a complete assistive-technology audit or a test of live email delivery.
