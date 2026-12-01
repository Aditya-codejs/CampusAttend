import React, { useState, useEffect } from 'react';
import { reportAPI, attendanceAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { FileText, Download, FileSpreadsheet, ShieldCheck, CheckCircle2 } from 'lucide-react';

const StudentReports = () => {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();
  const [subjectsSummary, setSubjectsSummary] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [downloadingCsv, setDownloadingCsv] = useState(false);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const res = await attendanceAPI.getMy();
        setSubjectsSummary(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  const handleDownloadPDF = async () => {
    try {
      setDownloadingPdf(true);
      const res = await reportAPI.studentPDF();
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Attendance-Report-${user?.rollNumber || 'student'}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showSuccess('PDF Attendance transcript downloaded');
    } catch (err) {
      showError('Failed to generate PDF report');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleDownloadCSV = async () => {
    try {
      setDownloadingCsv(true);
      const res = await reportAPI.studentCSV();
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `Attendance-Log-${user?.rollNumber || 'student'}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      showSuccess('CSV Attendance data downloaded');
    } catch (err) {
      showError('Failed to generate CSV data');
    } finally {
      setDownloadingCsv(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Attendance Reports & Transcripts</h1>
        <p className="text-sm text-gray-500">
          Generate digitally verifiable PDF attendance certificates and detailed raw CSV datasets
        </p>
      </div>

      {/* Export Action Card */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-2xl p-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="bg-indigo-500/30 text-indigo-300 text-xs font-semibold px-3 py-1 rounded-full border border-indigo-400/20">
            Official University Document
          </span>
          <h2 className="text-xl font-bold mt-2">Export Personal Attendance Record</h2>
          <p className="text-gray-300 text-xs mt-1 max-w-lg leading-relaxed">
            Download an authenticated PDF statement with subject breakdown, total hours, and attendance percentage, suitable for exam registration or scholarship submission.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <button
            onClick={handleDownloadPDF}
            disabled={downloadingPdf}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm rounded-xl transition shadow-lg disabled:opacity-50"
          >
            <FileText className="w-4 h-4 mr-2" />
            {downloadingPdf ? 'Generating PDF...' : 'Download Official PDF'}
          </button>
          <button
            onClick={handleDownloadCSV}
            disabled={downloadingCsv}
            className="inline-flex items-center justify-center px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-semibold text-sm rounded-xl border border-white/20 transition disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 mr-2" />
            {downloadingCsv ? 'Exporting...' : 'Export Raw CSV'}
          </button>
        </div>
      </div>

      {/* Report Preview Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h3 className="font-bold text-gray-900">Summary Statement Preview</h3>
            <p className="text-xs text-gray-500">Current semester attendance standing</p>
          </div>
          <div className="flex items-center text-xs text-emerald-700 font-semibold bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200">
            <ShieldCheck className="w-4 h-4 mr-1.5" /> Verified Registry Sync
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
            <thead className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Subject Code</th>
                <th className="px-4 py-3">Subject Name</th>
                <th className="px-4 py-3 text-center">Attended</th>
                <th className="px-4 py-3 text-center">Total Classes</th>
                <th className="px-4 py-3 text-center">Percentage</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {subjectsSummary.length === 0 ? (
                <tr>
                  <td colSpan="6" className="text-center text-gray-500 py-8">
                    No subject records to display.
                  </td>
                </tr>
              ) : (
                subjectsSummary.map((sub) => (
                  <tr key={sub.subjectId} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-bold text-xs text-gray-700">
                      {sub.subjectCode}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{sub.subjectName}</td>
                    <td className="px-4 py-3 text-center font-bold text-indigo-600">{sub.attended}</td>
                    <td className="px-4 py-3 text-center text-gray-700">{sub.total}</td>
                    <td className="px-4 py-3 text-center font-black text-gray-900">
                      {sub.percentage}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <StatusBadge status={sub.attendanceStatus} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentReports;

