import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { attendanceAPI, leaveAPI } from '../../services/api';
import PercentageRing from '../../components/attendance/PercentageRing';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  BookOpen,
  Calendar,
  AlertTriangle,
  CheckCircle,
  FileText,
  Clock,
  ArrowRight,
  Calculator,
  PlusCircle,
} from 'lucide-react';

const StudentDashboard = () => {
  const { user } = useAuth();
  const [subjectsSummary, setSubjectsSummary] = useState([]);
  const [recentLeaves, setRecentLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [attRes, leaveRes] = await Promise.all([
          attendanceAPI.getMy(),
          leaveAPI.getMy(),
        ]);
        setSubjectsSummary(attRes.data.data || []);
        setRecentLeaves((leaveRes.data.data || []).slice(0, 3));
      } catch (err) {
        console.error('Error fetching student dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;

  // Calculate overall stats
  const totalAttended = subjectsSummary.reduce((acc, s) => acc + s.attended, 0);
  const totalClasses = subjectsSummary.reduce((acc, s) => acc + s.total, 0);
  const overallPercentage = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 0;

  const safeSubjects = subjectsSummary.filter((s) => s.percentage >= 75).length;
  const warningSubjects = subjectsSummary.filter((s) => s.percentage >= 65 && s.percentage < 75).length;
  const shortageSubjects = subjectsSummary.filter((s) => s.percentage < 65).length;

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
            Student Workspace
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2">
            Welcome back, {user?.name || 'Student'}!
          </h1>
          <p className="text-indigo-100 text-sm mt-1">
            Roll No: <span className="font-semibold text-white">{user?.rollNumber || 'N/A'}</span> •{' '}
            Academic Year: <span className="font-semibold text-white">{user?.academicYear || 'Current'}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/student/leaves"
            className="inline-flex items-center px-4 py-2 bg-white text-indigo-700 font-semibold text-sm rounded-xl hover:bg-indigo-50 transition shadow"
          >
            <PlusCircle className="w-4 h-4 mr-2" /> Apply Leave
          </Link>
          <Link
            to="/student/whatif"
            className="inline-flex items-center px-4 py-2 bg-indigo-500/40 text-white font-semibold text-sm rounded-xl hover:bg-indigo-500/60 transition border border-white/20"
          >
            <Calculator className="w-4 h-4 mr-2" /> What-If Calc
          </Link>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Overall Attendance</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{overallPercentage}%</h3>
            <p className="text-xs text-gray-500 mt-1">
              {totalAttended} of {totalClasses} classes attended
            </p>
          </div>
          <PercentageRing percentage={overallPercentage} size={56} strokeWidth={6} />
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Safe Status (≥75%)</p>
            <h3 className="text-2xl font-bold text-green-600 mt-1">{safeSubjects}</h3>
            <p className="text-xs text-gray-500 mt-1">Subjects in good standing</p>
          </div>
          <div className="p-3 bg-green-50 rounded-xl text-green-600">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Warning (65-74%)</p>
            <h3 className="text-2xl font-bold text-amber-500 mt-1">{warningSubjects}</h3>
            <p className="text-xs text-gray-500 mt-1">Needs immediate attention</p>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl text-amber-500">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Shortage (&lt;65%)</p>
            <h3 className="text-2xl font-bold text-rose-600 mt-1">{shortageSubjects}</h3>
            <p className="text-xs text-gray-500 mt-1">Risk of exam detention</p>
          </div>
          <div className="p-3 bg-rose-50 rounded-xl text-rose-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Subject-wise Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Enrolled Subjects & Attendance</h2>
            <p className="text-sm text-gray-500">Live percentage updated upon every faculty entry</p>
          </div>
          <Link
            to="/student/attendance"
            className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center"
          >
            Detailed View <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>

        {subjectsSummary.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
            No attendance records or enrolled subjects available yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {subjectsSummary.map((sub) => (
              <div
                key={sub.subjectId}
                className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs font-mono font-bold text-gray-500 uppercase">
                        {sub.subjectCode}
                      </span>
                      <h3 className="font-bold text-gray-900 text-base mt-0.5 line-clamp-1">
                        {sub.subjectName}
                      </h3>
                    </div>
                    <StatusBadge status={sub.attendanceStatus} />
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div>
                      <p className="text-2xl font-black text-gray-900">{sub.percentage}%</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {sub.attended} attended / {sub.total} held
                      </p>
                    </div>
                    <PercentageRing percentage={sub.percentage} size={60} strokeWidth={6} />
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                  {sub.percentage >= 75 ? (
                    <span className="text-emerald-700 font-medium">
                      Can miss {sub.canMiss} more classes
                    </span>
                  ) : (
                    <span className="text-rose-600 font-semibold">
                      Must attend next {sub.classesNeeded} classes
                    </span>
                  )}
                  <Link
                    to={`/student/whatif?subjectId=${sub.subjectId}`}
                    className="text-indigo-600 hover:text-indigo-800 font-medium"
                  >
                    Calculate →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recent Activity & Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-gray-900">Recent Leave Applications</h3>
            <Link to="/student/leaves" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              View All
            </Link>
          </div>
          {recentLeaves.length === 0 ? (
            <p className="text-sm text-gray-500 py-4 text-center">No leave applications submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {recentLeaves.map((l) => (
                <div
                  key={l._id}
                  className="p-3 rounded-lg border border-gray-100 bg-gray-50/50 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{l.reason}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(l.fromDate).toLocaleDateString()} to {new Date(l.toDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <StatusBadge status={l.status} />
                    {l.reportCode && (
                      <p className="text-[10px] font-mono text-gray-400 mt-1">Ref: {l.reportCode}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-3">Quick Resources</h3>
          <div className="space-y-2">
            <Link
              to="/student/reports"
              className="flex items-center p-3 rounded-lg hover:bg-indigo-50/60 text-gray-700 hover:text-indigo-700 transition border border-gray-100"
            >
              <FileText className="w-5 h-5 text-indigo-600 mr-3" />
              <div>
                <p className="text-sm font-semibold">Attendance Reports</p>
                <p className="text-xs text-gray-500">Download official PDF / CSV</p>
              </div>
            </Link>
            <Link
              to="/student/attendance"
              className="flex items-center p-3 rounded-lg hover:bg-indigo-50/60 text-gray-700 hover:text-indigo-700 transition border border-gray-100"
            >
              <Calendar className="w-5 h-5 text-indigo-600 mr-3" />
              <div>
                <p className="text-sm font-semibold">Monthly Calendar</p>
                <p className="text-xs text-gray-500">Review date-wise attendance records</p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;

