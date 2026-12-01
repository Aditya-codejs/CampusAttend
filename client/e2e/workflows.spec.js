import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const ADMIN_EMAIL = 'e2e-admin@campusattend.test';
const E2E_PASSWORD = 'temporary-e2e-account-only';
const STUDENT_NAME = 'E2E Student';
const STUDENT_EMAIL = 'e2e-student@campusattend.test';
const FACULTY_NAME = 'E2E Faculty';
const FACULTY_EMAIL = 'e2e-faculty@campusattend.test';
const E2E_PASSWORD_CONFIRM = E2E_PASSWORD;
const screenshotDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../e2e-artifacts/screenshots');

test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(15000);
});

const takeScreenshot = async (page, name) => {
  fs.mkdirSync(screenshotDir, { recursive: true });
  await page.screenshot({
    path: path.join(screenshotDir, name),
    fullPage: true,
    animations: 'disabled',
  });
};

const login = async (page, email, password = E2E_PASSWORD) => {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
};

const logout = async (page) => {
  await page.getByRole('status').first().waitFor({ state: 'hidden', timeout: 10000 });
  await page.locator('nav').getByRole('button').last().click();
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page).toHaveURL(/\/login$/);
};

const checkNoHorizontalOverflow = async (page) => {
  const dimensions = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
  expect(dimensions.body, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport);
  return dimensions;
};

test('public navigation and student/faculty/admin attendance workflows', async ({ page }) => {
  const uncaughtPageErrors = [];
  page.on('pageerror', (error) => uncaughtPageErrors.push(error.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Streamline Attendance/ })).toBeVisible();
  await takeScreenshot(page, 'homepage-desktop.png');

  await page.getByRole('link', { name: 'Get Started' }).click();
  await expect(page).toHaveURL(/\/register\/student$/);
  await expect(page.getByRole('heading', { name: 'Student Registration' })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: 'Register as Faculty' }).click();
  await expect(page).toHaveURL(/\/register\/faculty$/);
  await expect(page.getByRole('heading', { name: 'Faculty Registration' })).toBeVisible();

  await login(page, ADMIN_EMAIL);
  await expect(page.getByRole('heading', { name: 'Campus-Wide Attendance Hub' })).toBeVisible();
  await takeScreenshot(page, 'admin-dashboard-desktop.png');

  await page.locator('aside').getByRole('link', { name: /Academic Setup/ }).click();
  await expect(page.getByRole('heading', { name: 'Academic Setup Manager' })).toBeVisible();

  await page.getByRole('button', { name: 'Add department' }).click();
  await page.getByPlaceholder('e.g. Computer Science & Engineering').fill('E2E Engineering');
  await page.getByPlaceholder('e.g. CSE').fill('E2E');
  await page.getByRole('button', { name: 'Save Department' }).click();
  await expect(page.getByText('E2E Engineering')).toBeVisible();

  await page.getByRole('button', { name: /Courses/ }).click();
  await page.getByRole('button', { name: 'Add course' }).click();
  await page.getByPlaceholder('e.g. B.Tech Computer Science').fill('E2E Bachelor');
  await page.getByPlaceholder('e.g. BT-CSE').fill('E2EB');
  await page.locator('.fixed.inset-0 select').nth(0).selectOption({ label: 'E2E Engineering (E2E)' });
  await page.getByRole('button', { name: 'Save Course' }).click();
  await expect(page.getByText('E2E Bachelor')).toBeVisible();

  await page.getByRole('button', { name: /Subjects/ }).click();
  await page.getByRole('button', { name: 'Add subject' }).click();
  await page.getByPlaceholder('e.g. Data Structures and Algorithms').fill('E2E Systems');
  await page.getByPlaceholder('e.g. CS201').fill('E2E101');
  await page.locator('.fixed.inset-0 select').nth(0).selectOption({ label: 'E2E' });
  await page.locator('.fixed.inset-0 select').nth(1).selectOption({ label: 'E2EB' });
  await page.getByRole('button', { name: 'Save Subject' }).click();
  await expect(page.getByText('E2E Systems', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Sections/ }).click();
  await page.getByRole('button', { name: 'Add section' }).click();
  await page.getByPlaceholder('e.g. Section A').fill('E2E-A');
  await page.locator('.fixed.inset-0 select').nth(0).selectOption({ label: 'E2E Bachelor' });
  await page.locator('.fixed.inset-0 select').nth(1).selectOption({ label: 'E2E Engineering' });
  await page.getByPlaceholder('2024-2025').fill('2026-27');
  await page.getByRole('button', { name: 'Save Section' }).click();
  await expect(page.getByText('E2E-A')).toBeVisible();
  await takeScreenshot(page, 'academic-setup-desktop.png');

  await page.goto('/register/student');
  await page.getByLabel('Full Name *').fill(STUDENT_NAME);
  await page.getByLabel('Email *').fill(STUDENT_EMAIL);
  await page.getByLabel('Password *', { exact: true }).fill(E2E_PASSWORD);
  await page.getByLabel('Confirm Password *', { exact: true }).fill(E2E_PASSWORD_CONFIRM);
  await page.getByLabel('Roll Number').fill('E2E001');
  await page.getByLabel('Academic Year').fill('2026-27');
  await page.getByLabel('Course').selectOption({ label: 'E2E Bachelor' });
  await expect(page.getByLabel('Section').locator('option', { hasText: 'E2E-A' })).toHaveCount(1);
  await page.getByLabel('Section').selectOption({ label: 'E2E-A' });
  await page.getByRole('button', { name: 'Register as Student' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, STUDENT_EMAIL);
  await expect(page.getByRole('heading', { name: /Welcome back, E2E Student/ })).toBeVisible();
  await takeScreenshot(page, 'student-dashboard-desktop.png');
  await page.getByRole('link', { name: /My Attendance/ }).click();
  await expect(page.getByRole('heading', { name: 'Attendance Log & Calendar' })).toBeVisible();
  await takeScreenshot(page, 'student-attendance-desktop.png');
  await logout(page);
  await page.goto('/student/attendance');
  await expect(page).toHaveURL(/\/login$/);

  await page.goto('/register/faculty');
  await page.getByLabel('Full Name *', { exact: true }).fill(FACULTY_NAME);
  await page.getByLabel('Email *', { exact: true }).fill(FACULTY_EMAIL);
  await page.getByLabel('Password *', { exact: true }).fill(E2E_PASSWORD);
  await page.getByLabel('Confirm Password *', { exact: true }).fill(E2E_PASSWORD_CONFIRM);
  await page.getByLabel('Employee ID', { exact: true }).fill('E2EF001');
  await page.getByLabel('Department', { exact: true }).selectOption({ label: 'E2E Engineering' });
  await page.getByRole('button', { name: 'Submit Registration' }).click();
  await expect(page).toHaveURL(/\/login$/);

  await login(page, FACULTY_EMAIL);
  await expect(page.getByText(/pending admin approval/i)).toBeVisible();

  await login(page, ADMIN_EMAIL);
  await page.locator('aside').getByRole('link', { name: /Faculty Approvals/ }).click();
  await expect(page.getByRole('heading', { name: 'Faculty Registration Queue' })).toBeVisible();
  const facultyRow = page.getByRole('row').filter({ hasText: FACULTY_EMAIL });
  await expect(facultyRow).toBeVisible();
  await facultyRow.getByRole('button', { name: 'Approve' }).click();
  await expect(facultyRow).not.toBeVisible();

  await logout(page);
  await login(page, FACULTY_EMAIL);
  await page.getByRole('link', { name: 'Mark Attendance' }).first().click();
  await expect(page.getByRole('heading', { name: 'Mark Class Attendance' })).toBeVisible();
  await page.getByRole('button', { name: 'Save & Publish Attendance' }).click();
  await expect(page.getByRole('status').filter({ hasText: /not assigned/i })).toBeVisible();
  await logout(page);
  await login(page, ADMIN_EMAIL);

  await page.locator('aside').getByRole('link', { name: /User Management/ }).click();
  await expect(page.getByRole('heading', { name: 'User Directory & Access Control' })).toBeVisible();
  const userSearch = page.getByRole('textbox', { name: /Search by name, email/ });
  await expect(userSearch).toBeVisible();
  await userSearch.fill(STUDENT_EMAIL);
  await userSearch.press('Enter');
  await expect(page.getByText(STUDENT_NAME)).toBeVisible();
  const managedStudentRow = page.getByRole('row').filter({ hasText: STUDENT_EMAIL });
  await managedStudentRow.getByRole('button', { name: 'Active', exact: true }).click();
  await expect(managedStudentRow.getByRole('button', { name: 'Deactivated', exact: true })).toBeVisible();
  await page.getByRole('status').first().waitFor({ state: 'hidden', timeout: 10000 });
  await managedStudentRow.getByRole('button', { name: 'Deactivated', exact: true }).click();
  await expect(managedStudentRow.getByRole('button', { name: 'Active', exact: true })).toBeVisible();
  await takeScreenshot(page, 'admin-user-management-desktop.png');

  await page.locator('aside').getByRole('link', { name: /Academic Setup/ }).click();
  await page.getByRole('button', { name: /Faculty Assignments/ }).click();
  await page.getByLabel('Faculty Member').selectOption({ label: `${FACULTY_NAME} (${FACULTY_EMAIL})` });
  await page.getByRole('checkbox', { name: 'E2E-A' }).check();
  await page.getByRole('checkbox', { name: 'E2E101 - E2E Systems' }).check();
  await page.getByRole('button', { name: 'Save Faculty Assignments' }).click();
  await expect(page.getByText('Sections: E2E-A')).toBeVisible();
  await expect(page.getByText('Subjects: E2E101')).toBeVisible();
  await takeScreenshot(page, 'faculty-assignments-desktop.png');

  await logout(page);
  await login(page, FACULTY_EMAIL);
  await expect(page.getByRole('heading', { name: /Welcome, Prof\. E2E Faculty/ })).toBeVisible();
  await page.getByRole('link', { name: 'Mark Attendance' }).first().click();
  await expect(page.getByRole('heading', { name: 'Mark Class Attendance' })).toBeVisible();
  await expect(page.getByText(STUDENT_NAME)).toBeVisible();
  await expect(page.locator('select').nth(1).locator('option:checked')).toHaveText('E2E101 - E2E Systems');
  await takeScreenshot(page, 'faculty-mark-attendance-desktop.png');

  const studentRow = page.getByRole('row').filter({ hasText: STUDENT_NAME });
  await studentRow.getByRole('button', { name: 'Absent' }).click();
  await page.getByRole('button', { name: 'Save & Publish Attendance' }).click();
  await expect(page.getByText(/Attendance successfully saved/)).toBeVisible();
  await studentRow.getByRole('button', { name: 'Present' }).click();
  await page.getByRole('button', { name: 'Save & Publish Attendance' }).click();
  await expect(page.getByText(/Attendance successfully saved/)).toBeVisible();

  await logout(page);
  await login(page, STUDENT_EMAIL);
  await page.getByRole('link', { name: /My Attendance/ }).click();
  const historyRow = page.getByRole('row').filter({ hasText: 'E2E101' });
  await expect(historyRow).toBeVisible();
  await expect(page.getByText('Present', { exact: true })).toBeVisible();
  await expect(historyRow).toContainText('E2E Systems');

  await page.locator('aside').getByRole('link', { name: /Reports/ }).click();
  await expect(page.getByRole('heading', { name: 'Attendance Reports & Transcripts' })).toBeVisible();
  await expect(page.getByText('100%', { exact: true })).toBeVisible();
  const studentCsv = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Raw CSV' }).click();
  const studentDownload = await studentCsv;
  expect(studentDownload.suggestedFilename()).toMatch(/\.csv$/i);
  expect(fs.readFileSync(await studentDownload.path(), 'utf8')).toContain('present');

  await expect(page.getByRole('link', { name: /My Attendance/ })).toBeVisible();
  await checkNoHorizontalOverflow(page);
  await takeScreenshot(page, 'student-reports-desktop.png');
  await logout(page);

  await login(page, ADMIN_EMAIL);
  await page.locator('aside').getByRole('link', { name: /Attendance Registry/ }).click();
  await expect(page.getByRole('heading', { name: 'Master Attendance Registry' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: STUDENT_NAME })).toContainText('E2E101');
  await takeScreenshot(page, 'admin-attendance-registry-desktop.png');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Campus-Wide Attendance Hub' })).toBeVisible();
  const pdfDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Master PDF' }).click();
  expect((await pdfDownload).suggestedFilename()).toMatch(/\.pdf$/i);
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export Master CSV' }).click();
  const adminDownload = await csvDownload;
  expect(adminDownload.suggestedFilename()).toMatch(/\.csv$/i);
  expect(fs.readFileSync(await adminDownload.path(), 'utf8')).toContain(STUDENT_NAME);
  await takeScreenshot(page, 'admin-analytics-desktop.png');
  await logout(page);

  expect(uncaughtPageErrors).toEqual([]);
});

test('homepage, login, and authenticated admin pages at required viewport widths', async ({ page }) => {
  const viewports = [
    { name: 'mobile-375', width: 375, height: 812 },
    { name: 'tablet-768', width: 768, height: 1024 },
    { name: 'desktop-1366', width: 1366, height: 900 },
  ];

  const responsiveStudentEmail = 'e2e-responsive-student@campusattend.test';
  const responsiveFacultyEmail = 'e2e-responsive-faculty@campusattend.test';
  const studentRegistration = await page.request.post('/api/auth/register/student', {
    data: {
      name: 'E2E Responsive Student',
      email: responsiveStudentEmail,
      password: E2E_PASSWORD,
    },
  });
  expect(studentRegistration.status()).toBe(201);
  const facultyRegistration = await page.request.post('/api/auth/register/faculty', {
    data: {
      name: 'E2E Responsive Faculty',
      email: responsiveFacultyEmail,
      password: E2E_PASSWORD,
    },
  });
  expect(facultyRegistration.status()).toBe(201);
  const adminLogin = await page.request.post('/api/auth/login', {
    data: { email: ADMIN_EMAIL, password: E2E_PASSWORD },
  });
  expect(adminLogin.status()).toBe(200);
  const facultyId = (await facultyRegistration.json()).data.user.id;
  const approval = await page.request.put(`/api/admin/faculty-approvals/${facultyId}`, {
    headers: { Authorization: `Bearer ${(await adminLogin.json()).data.token}` },
    data: { action: 'approve' },
  });
  expect(approval.status()).toBe(200);

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Streamline Attendance/ })).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await takeScreenshot(page, `homepage-${viewport.name}.png`);

    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
    await checkNoHorizontalOverflow(page);
  }

  await page.setViewportSize({ width: 1366, height: 900 });
  await login(page, ADMIN_EMAIL);
  await expect(page.getByRole('heading', { name: 'Campus-Wide Attendance Hub' })).toBeVisible();

  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: 'Campus-Wide Attendance Hub' })).toBeVisible();
    const dimensions = await checkNoHorizontalOverflow(page);
    await takeScreenshot(page, `admin-dashboard-${viewport.name}.png`);
    console.log(`[responsive] ${viewport.name}: ${JSON.stringify(dimensions)}`);
    await page.goto('/admin/academic-setup');
    await expect(page.getByRole('heading', { name: 'Academic Setup Manager' })).toBeVisible();
    await checkNoHorizontalOverflow(page);
  }

  await logout(page);
  await login(page, responsiveStudentEmail);
  await expect(page.getByRole('heading', { name: /Welcome back, E2E Responsive Student/ })).toBeVisible();
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/student');
    await expect(page.getByRole('heading', { name: /Welcome back, E2E Responsive Student/ })).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await takeScreenshot(page, `student-dashboard-${viewport.name}.png`);
    await page.goto('/student/attendance');
    await expect(page.getByRole('heading', { name: 'Attendance Log & Calendar' })).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await takeScreenshot(page, `student-attendance-${viewport.name}.png`);
  }

  await logout(page);
  await login(page, responsiveFacultyEmail);
  await expect(page.getByRole('heading', { name: /Welcome, Prof\. E2E Responsive Faculty/ })).toBeVisible();
  for (const viewport of viewports) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await page.goto('/faculty');
    await expect(page.getByRole('heading', { name: /Welcome, Prof\. E2E Responsive Faculty/ })).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await page.goto('/faculty/mark-attendance');
    await expect(page.getByRole('heading', { name: 'Mark Class Attendance' })).toBeVisible();
    await checkNoHorizontalOverflow(page);
    await takeScreenshot(page, `faculty-attendance-${viewport.name}.png`);
  }
});
