import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';
import LoadingSpinner from './components/common/LoadingSpinner';

const routerBasename = import.meta.env.BASE_URL.replace(/\/$/, '') || '/';

// Public pages
const LandingPage = lazy(() => import('./pages/public/LandingPage'));
const LoginPage = lazy(() => import('./pages/public/LoginPage'));
const StudentRegister = lazy(() => import('./pages/public/StudentRegister'));
const FacultyRegister = lazy(() => import('./pages/public/FacultyRegister'));
const ForgotPassword = lazy(() => import('./pages/public/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/public/ResetPassword'));
const VerifyReport = lazy(() => import('./pages/public/VerifyReport'));

// Student pages
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard'));
const MyAttendance = lazy(() => import('./pages/student/MyAttendance'));
const LeaveRequests = lazy(() => import('./pages/student/LeaveRequests'));
const WhatIfCalculator = lazy(() => import('./pages/student/WhatIfCalculator'));
const StudentReports = lazy(() => import('./pages/student/StudentReports'));
const StudentProfile = lazy(() => import('./pages/student/StudentProfile'));

// Faculty pages
const FacultyDashboard = lazy(() => import('./pages/faculty/FacultyDashboard'));
const MarkAttendance = lazy(() => import('./pages/faculty/MarkAttendance'));
const FacultyRequests = lazy(() => import('./pages/faculty/FacultyRequests'));
const FacultyReports = lazy(() => import('./pages/faculty/FacultyReports'));
const FacultyProfile = lazy(() => import('./pages/faculty/FacultyProfile'));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AttendanceRegistry = lazy(() => import('./pages/admin/AttendanceRegistry'));
const FacultyApprovals = lazy(() => import('./pages/admin/FacultyApprovals'));
const UserManagement = lazy(() => import('./pages/admin/UserManagement'));
const AcademicSetup = lazy(() => import('./pages/admin/AcademicSetup'));
const AuditLogs = lazy(() => import('./pages/admin/AuditLogs'));

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router basename={routerBasename}>
          <Toaster position="top-right" reverseOrder={false} />
          <Suspense fallback={<LoadingSpinner fullScreen />}>
            <Routes>
            {/* Public Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register/student" element={<StudentRegister />} />
            <Route path="/register/faculty" element={<FacultyRegister />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password/:token" element={<ResetPassword />} />
            <Route path="/verify/:code" element={<VerifyReport />} />

            {/* Student Protected Routes */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <StudentDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attendance"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <MyAttendance />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/leaves"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <LeaveRequests />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/whatif"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <WhatIfCalculator />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/reports"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <StudentReports />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DashboardLayout>
                    <StudentProfile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Faculty Protected Routes */}
            <Route
              path="/faculty"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <DashboardLayout>
                    <FacultyDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/mark-attendance"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <DashboardLayout>
                    <MarkAttendance />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/requests"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <DashboardLayout>
                    <FacultyRequests />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/reports"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <DashboardLayout>
                    <FacultyReports />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/profile"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <DashboardLayout>
                    <FacultyProfile />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Admin Protected Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <AdminDashboard />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/faculty-approvals"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <FacultyApprovals />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <UserManagement />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/attendance"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <AttendanceRegistry />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/academic-setup"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <AcademicSetup />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout>
                    <AuditLogs />
                  </DashboardLayout>
                </ProtectedRoute>
              }
            />

            {/* Catch-all redirect */}
            <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
