import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { academicAPI, leaveAPI, correctionAPI } from '../../services/api';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  CheckSquare,
  Users,
  BookOpen,
  ClipboardList,
  AlertTriangle,
  ArrowRight,
  Clock,
  CheckCircle,
  FileText,
} from 'lucide-react';

const FacultyDashboard = () => {
  const { user } = useAuth();
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [pendingCorrections, setPendingCorrections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [secRes, subRes, leaveRes, corrRes] = await Promise.all([
          academicAPI.getSections(),
          academicAPI.getSubjects(),
          leaveAPI.getPending(),
          correctionAPI.getPending(),
        ]);
        setSections(secRes.data.data || []);
        setSubjects(subRes.data.data || []);
        setPendingLeaves(leaveRes.data.data || []);
        setPendingCorrections(corrRes.data.data || []);
      } catch (err) {
        console.error('Error loading faculty dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <LoadingSpinner />;

  const isPendingApproval = user?.status === 'pending';
  const totalStudents = sections.reduce((acc, s) => acc + (s.students?.length || 0), 0);

  return (
    <div className="space-y-6">
      {/* Pending Account Alert */}
      {isPendingApproval && (
        <div className="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-xl shadow-sm">
          <div className="flex items-center">
            <AlertTriangle className="h-6 w-6 text-amber-600 mr-3 flex-shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-amber-800">Faculty Registration Under Review</h3>
              <p className="text-xs text-amber-700 mt-0.5">
                Your account is currently in <strong>Pending Approval</strong> state. Full administrative approval is required to mark attendance and manage official university records.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-900 rounded-2xl p-6 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
            Faculty Workspace
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2">
            Welcome, Prof. {user?.name || 'Faculty Member'}
          </h1>
          <p className="text-indigo-100 text-sm mt-1">
            Employee ID: <span className="font-semibold text-white">{user?.employeeId || 'N/A'}</span> •{' '}
            Department: <span className="font-semibold text-white">{user?.department?.name || 'Assigned Dept'}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/faculty/mark-attendance"
            className="inline-flex items-center px-4 py-2 bg-white text-indigo-700 font-semibold text-sm rounded-xl hover:bg-indigo-50 transition shadow"
          >
            <CheckSquare className="w-4 h-4 mr-2" /> Mark Attendance
          </Link>
          <Link
            to="/faculty/requests"
            className="inline-flex items-center px-4 py-2 bg-indigo-500/40 text-white font-semibold text-sm rounded-xl hover:bg-indigo-500/60 transition border border-white/20"
          >
            <ClipboardList className="w-4 h-4 mr-2" /> Review Requests ({pendingLeaves.length + pendingCorrections.length})
          </Link>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Active Sections</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{sections.length}</h3>
            <p className="text-xs text-gray-500 mt-1">{totalStudents} Total enrolled students</p>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl text-indigo-600">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Curriculum Subjects</p>
            <h3 className="text-2xl font-bold text-gray-900 mt-1">{subjects.length}</h3>
            <p className="text-xs text-gray-500 mt-1">Available for tracking</p>
          </div>
          <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
            <BookOpen className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Pending Leave Apps</p>
            <h3 className="text-2xl font-bold text-amber-500 mt-1">{pendingLeaves.length}</h3>
            <p className="text-xs text-gray-500 mt-1">Medical/sanctioned leaves</p>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl text-amber-500">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Correction Tickets</p>
            <h3 className="text-2xl font-bold text-purple-600 mt-1">{pendingCorrections.length}</h3>
            <p className="text-xs text-gray-500 mt-1">Disputes raised by students</p>
          </div>
          <div className="p-3 bg-purple-50 rounded-xl text-purple-600">
            <ClipboardList className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sections and Quick Launch */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Assigned Sections & Quick Actions</h2>
            <Link to="/faculty/mark-attendance" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800">
              Open Full Register →
            </Link>
          </div>

          {sections.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-gray-500">
              No sections configured. Ask the administrator to create academic sections.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {sections.map((sec) => (
                <div
                  key={sec._id}
                  className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:border-indigo-300 transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full">
                        Semester {sec.semester}
                      </span>
                      <span className="text-xs text-gray-400 font-mono">{sec.academicYear}</span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mt-2">{sec.name}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {sec.course?.name} ({sec.department?.name})
                    </p>
                    <p className="text-xs font-medium text-gray-700 mt-3">
                      Enrolled: <strong className="text-indigo-700">{sec.students?.length || 0} students</strong>
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <Link
                      to={`/faculty/mark-attendance?sectionId=${sec._id}`}
                      className="inline-flex items-center text-xs font-bold text-indigo-600 hover:text-indigo-800"
                    >
                      Mark Attendance <ArrowRight className="w-3.5 h-3.5 ml-1" />
                    </Link>
                    <Link
                      to={`/faculty/reports?sectionId=${sec._id}`}
                      className="text-xs font-medium text-gray-500 hover:text-gray-700"
                    >
                      Defaulters
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Requests quick panel */}
        <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="font-bold text-gray-900 text-sm">Action Items Required</h3>
            <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full">
              {pendingLeaves.length + pendingCorrections.length} Total
            </span>
          </div>

          <div className="space-y-3">
            {pendingLeaves.slice(0, 3).map((l) => (
              <div key={l._id} className="p-3 bg-amber-50/50 border border-amber-100 rounded-lg text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-900">{l.student?.name || 'Student'}</span>
                  <span className="text-[10px] text-gray-400">Leave</span>
                </div>
                <p className="text-gray-600 truncate">{l.reason}</p>
                <Link
                  to="/faculty/requests"
                  className="text-indigo-600 font-semibold inline-block pt-1 hover:underline"
                >
                  Review Application →
                </Link>
              </div>
            ))}

            {pendingCorrections.slice(0, 3).map((c) => (
              <div key={c._id} className="p-3 bg-purple-50/50 border border-purple-100 rounded-lg text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-purple-900">{c.student?.name || 'Student'}</span>
                  <span className="text-[10px] text-gray-400">Correction</span>
                </div>
                <p className="text-gray-600 truncate">{c.reason}</p>
                <Link
                  to="/faculty/requests"
                  className="text-indigo-600 font-semibold inline-block pt-1 hover:underline"
                >
                  View Discussion →
                </Link>
              </div>
            ))}

            {pendingLeaves.length === 0 && pendingCorrections.length === 0 && (
              <div className="py-8 text-center text-gray-400 text-xs">
                <CheckCircle className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                All pending student requests have been addressed!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default FacultyDashboard;

