import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminAPI, reportAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import PercentageRing from '../../components/attendance/PercentageRing';
import {
  Users,
  GraduationCap,
  Building,
  UserCheck,
  Calendar,
  AlertTriangle,
  Download,
  ArrowRight,
  TrendingUp,
  FileSpreadsheet,
  FileText,
  Shield,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

const COLORS = ['#10b981', '#ef4444', '#f59e0b', '#3b82f6'];

const AdminDashboard = () => {
  const { showSuccess, showError } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportingCsv, setExportingCsv] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const res = await adminAPI.getStats();
        setStats(res.data.data);
      } catch (err) {
        showError('Failed to fetch administrative analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const handleExportPDF = async () => {
    try {
      setExportingPdf(true);
      const res = await reportAPI.adminPDF();
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `University-Attendance-Report-${new Date().toISOString().slice(0, 10)}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showSuccess('University PDF report generated');
    } catch (err) {
      showError('Failed to download PDF report');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportCSV = async () => {
    try {
      setExportingCsv(true);
      const res = await reportAPI.adminCSV();
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `University-Attendance-Dump-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showSuccess('Full CSV master archive exported');
    } catch (err) {
      showError('Failed to export CSV archive');
    } finally {
      setExportingCsv(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  const counts = stats?.counts || {};
  const trendData = stats?.trend || [];

  // Pie chart aggregation from trend
  const totalPresent = trendData.reduce((acc, t) => acc + (t.present || 0), 0);
  const totalAbsent = trendData.reduce((acc, t) => acc + (t.absent || 0), 0);
  const totalLate = trendData.reduce((acc, t) => acc + (t.late || 0), 0);

  const pieData = [
    { name: 'Present', value: totalPresent || 1 },
    { name: 'Absent', value: totalAbsent },
    { name: 'Late', value: totalLate },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Top Banner with One-Click Exports */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider bg-white/20 text-indigo-200 px-3 py-1 rounded-full border border-white/10">
            University Administrative Console
          </span>
          <h1 className="text-2xl md:text-3xl font-black mt-2">
            Campus-Wide Attendance Hub
          </h1>
          <p className="text-gray-300 text-sm mt-1">
            Real-time analytics, compliance verification, and institutional academic governance
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportPDF}
            disabled={exportingPdf}
            className="inline-flex items-center px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl transition shadow disabled:opacity-50"
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" />
            {exportingPdf ? 'Generating...' : 'Export Master PDF'}
          </button>
          <button
            onClick={handleExportCSV}
            disabled={exportingCsv}
            className="inline-flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-semibold text-xs rounded-xl border border-white/20 transition disabled:opacity-50"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 mr-1.5" />
            {exportingCsv ? 'Exporting...' : 'Export Master CSV'}
          </button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Total Enrolled</p>
            <h3 className="text-2xl font-black text-gray-900 mt-1">{counts.totalStudents || 0}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Active Students</p>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <GraduationCap className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Active Faculty</p>
            <h3 className="text-2xl font-black text-gray-900 mt-1">{counts.totalFaculty || 0}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">Approved Staff</p>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Pending Review</p>
            <h3 className="text-2xl font-black text-amber-500 mt-1">{counts.pendingFaculty || 0}</h3>
            <Link
              to="/admin/faculty-approvals"
              className="text-[11px] text-indigo-600 hover:underline font-semibold mt-0.5 block"
            >
              Review queue →
            </Link>
          </div>
          <div className="p-3 bg-amber-50 text-amber-500 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Departments</p>
            <h3 className="text-2xl font-black text-gray-900 mt-1">{counts.totalDepts || 0}</h3>
            <p className="text-[11px] text-gray-400 mt-0.5">{counts.sections || 0} Class Sections</p>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <Building className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-gray-500">Overall Rate</p>
            <h3 className="text-2xl font-black text-gray-900 mt-1">
              {stats?.overallAttendancePercent || 0}%
            </h3>
            <p className="text-[11px] text-emerald-600 font-semibold mt-0.5">Campus Average</p>
          </div>
          <PercentageRing percentage={stats?.overallAttendancePercent || 0} size={50} strokeWidth={5} />
        </div>
      </div>

      {/* Recharts Data Visualizations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Attendance Trend Area Chart */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-gray-900 text-base">7-Day Attendance Trend</h3>
              <p className="text-xs text-gray-500">Daily breakdown of present, absent, and late entries</p>
            </div>
            <span className="flex items-center text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">
              <TrendingUp className="w-3.5 h-3.5 mr-1" /> Live Sync
            </span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="absentGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderRadius: '8px',
                    color: '#fff',
                    border: 'none',
                    fontSize: '12px',
                  }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                <Area
                  type="monotone"
                  dataKey="present"
                  name="Present"
                  stroke="#10b981"
                  fillOpacity={1}
                  fill="url(#presentGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="absent"
                  name="Absent"
                  stroke="#ef4444"
                  fillOpacity={1}
                  fill="url(#absentGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Donut Chart */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-gray-900 text-base">Weekly Distribution</h3>
            <p className="text-xs text-gray-500 mb-4">Proportion of marked student statuses</p>

            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      color: '#fff',
                      border: 'none',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center pt-4 border-t border-gray-100 text-xs">
            <div>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 mr-1"></span>
              <p className="font-bold text-gray-900 mt-1">{totalPresent}</p>
              <p className="text-gray-400 text-[10px]">Present</p>
            </div>
            <div>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-rose-500 mr-1"></span>
              <p className="font-bold text-gray-900 mt-1">{totalAbsent}</p>
              <p className="text-gray-400 text-[10px]">Absent</p>
            </div>
            <div>
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-amber-500 mr-1"></span>
              <p className="font-bold text-gray-900 mt-1">{totalLate}</p>
              <p className="text-gray-400 text-[10px]">Late</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Access Control Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/admin/attendance"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-400 transition flex items-center justify-between group"
        >
          <div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition">
              Master Registry
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Filter, search & late edits</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition" />
        </Link>

        <Link
          to="/admin/faculty-approvals"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-400 transition flex items-center justify-between group"
        >
          <div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition">
              Faculty Approvals
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">
              {counts.pendingFaculty || 0} registrations awaiting review
            </p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition" />
        </Link>

        <Link
          to="/admin/academic-setup"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-400 transition flex items-center justify-between group"
        >
          <div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition">
              Academic Setup
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Curriculum, courses, sections</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition" />
        </Link>

        <Link
          to="/admin/audit-logs"
          className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm hover:border-indigo-400 transition flex items-center justify-between group"
        >
          <div>
            <h4 className="font-bold text-gray-900 text-sm group-hover:text-indigo-600 transition">
              Audit Logs
            </h4>
            <p className="text-xs text-gray-500 mt-0.5">Immutable security trace</p>
          </div>
          <ArrowRight className="w-5 h-5 text-gray-300 group-hover:text-indigo-600 transition" />
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;

