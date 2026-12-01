import React, { useState, useEffect } from 'react';
import { attendanceAPI, correctionAPI } from '../../services/api';
import AttendanceCalendar from '../../components/attendance/AttendanceCalendar';
import StatusBadge from '../../components/common/StatusBadge';
import PercentageRing from '../../components/attendance/PercentageRing';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  List,
  AlertCircle,
  MessageSquare,
  CheckCircle,
  Filter,
  Send,
  X,
} from 'lucide-react';

const MyAttendance = () => {
  const { showSuccess, showError } = useToast();
  const [subjectsSummary, setSubjectsSummary] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('all');
  const [subjectDetails, setSubjectDetails] = useState(null);
  const [allRecords, setAllRecords] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'calendar' | 'corrections'
  const [loading, setLoading] = useState(true);

  // Correction modal state
  const [selectedRecordForCorrection, setSelectedRecordForCorrection] = useState(null);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionEvidence, setCorrectionEvidence] = useState('');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const res = await attendanceAPI.getMy();
      const list = res.data.data || [];
      setSubjectsSummary(list);

      // Collect all flat records
      const flat = [];
      list.forEach((sub) => {
        (sub.records || []).forEach((r) => {
          flat.push({
            ...r,
            subject: { _id: sub.subjectId, name: sub.subjectName, code: sub.subjectCode },
          });
        });
      });
      // Sort by date descending
      flat.sort((a, b) => new Date(b.date) - new Date(a.date));
      setAllRecords(flat);
    } catch (err) {
      showError('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  const fetchCorrections = async () => {
    try {
      const res = await correctionAPI.getMy();
      setCorrections(res.data.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAttendance();
    fetchCorrections();
  }, []);

  const handleSubjectChange = async (e) => {
    const subId = e.target.value;
    setSelectedSubjectId(subId);
    if (subId !== 'all') {
      try {
        const res = await attendanceAPI.getMySubject(subId);
        setSubjectDetails(res.data.data);
      } catch (err) {
        showError('Failed to load subject details');
      }
    } else {
      setSubjectDetails(null);
    }
  };

  const handleOpenCorrection = (record) => {
    setSelectedRecordForCorrection(record);
    setCorrectionReason('');
    setCorrectionEvidence('');
  };

  const handleSubmitCorrection = async (e) => {
    e.preventDefault();
    if (!correctionReason.trim()) {
      showError('Please explain the reason for your correction request');
      return;
    }
    try {
      setSubmittingCorrection(true);
      await correctionAPI.submit({
        attendanceId: selectedRecordForCorrection.id || selectedRecordForCorrection._id,
        reason: correctionReason,
        evidence: correctionEvidence,
      });
      showSuccess('Correction request submitted to teacher');
      setSelectedRecordForCorrection(null);
      fetchCorrections();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to submit correction');
    } finally {
      setSubmittingCorrection(false);
    }
  };

  const displayedRecords =
    selectedSubjectId === 'all'
      ? allRecords
      : allRecords.filter((r) => r.subject?._id === selectedSubjectId);

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Attendance Log & Calendar</h1>
          <p className="text-sm text-gray-500">Track daily status, view history, or raise correction tickets</p>
        </div>

        {/* View Switcher */}
        <div className="flex bg-gray-200/80 p-1 rounded-xl">
          <button
            onClick={() => setViewMode('table')}
            className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'table' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <List className="w-4 h-4 mr-1.5" /> Registry View
          </button>
          <button
            onClick={() => setViewMode('calendar')}
            className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'calendar' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <CalendarIcon className="w-4 h-4 mr-1.5" /> Calendar
          </button>
          <button
            onClick={() => setViewMode('corrections')}
            className={`flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'corrections' ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageSquare className="w-4 h-4 mr-1.5" /> Corrections ({corrections.length})
          </button>
        </div>
      </div>

      {/* Filter by Subject */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <Filter className="w-5 h-5 text-gray-400" />
          <span className="text-sm font-semibold text-gray-700">Filter by Subject:</span>
          <select
            value={selectedSubjectId}
            onChange={handleSubjectChange}
            className="input-field text-sm py-1.5 max-w-xs"
          >
            <option value="all">All Enrolled Subjects</option>
            {subjectsSummary.map((sub) => (
              <option key={sub.subjectId} value={sub.subjectId}>
                {sub.subjectCode} - {sub.subjectName} ({sub.percentage}%)
              </option>
            ))}
          </select>
        </div>

        {selectedSubjectId !== 'all' && subjectDetails && (
          <div className="flex items-center space-x-4">
            <span className="text-xs text-gray-500">
              Classes: <strong className="text-gray-800">{subjectDetails.summary.attended}</strong> / {subjectDetails.summary.total}
            </span>
            <StatusBadge status={subjectDetails.summary.attendanceStatus} />
          </div>
        )}
      </div>

      {/* Main Views */}
      {viewMode === 'table' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-800 text-sm">
              Attendance Records ({displayedRecords.length})
            </h3>
            <span className="text-xs text-gray-500">
              Only records marked absent or late are eligible for correction requests.
            </span>
          </div>

          {displayedRecords.length === 0 ? (
            <p className="text-center text-gray-500 py-12">No records found for the selected filter.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 font-semibold text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Subject</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Faculty Remarks</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {displayedRecords.map((rec, index) => (
                    <tr key={rec.id || index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3.5 font-medium text-gray-900 whitespace-nowrap">
                        {rec.date ? format(new Date(rec.date), 'dd MMM yyyy') : '-'}
                      </td>
                      <td className="px-5 py-3.5 text-gray-700">
                        <span className="font-mono text-xs font-semibold text-gray-500 mr-2">
                          {rec.subject?.code}
                        </span>
                        {rec.subject?.name}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={rec.status} />
                      </td>
                      <td className="px-5 py-3.5 text-gray-500 text-xs max-w-xs truncate">
                        {rec.remarks || '—'}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        {rec.status !== 'present' && (
                          <button
                            onClick={() => handleOpenCorrection(rec)}
                            className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-md transition"
                          >
                            <MessageSquare className="w-3.5 h-3.5 mr-1" />
                            Request Correction
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <AttendanceCalendar records={displayedRecords} />
          </div>
          <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm space-y-4">
            <h3 className="font-bold text-gray-800 text-sm border-b border-gray-100 pb-2">
              Calendar Status Legend
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded-full bg-green-500"></span>
                <span className="font-medium text-gray-700">Present (Full Credit)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded-full bg-yellow-500"></span>
                <span className="font-medium text-gray-700">Late (Counted toward attendance)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded-full bg-blue-500"></span>
                <span className="font-medium text-gray-700">On Leave (Sanctioned absence)</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="w-3.5 h-3.5 rounded-full bg-red-500"></span>
                <span className="font-medium text-gray-700">Absent (Unexcused)</span>
              </div>
            </div>
            <div className="pt-4 border-t border-gray-100">
              <p className="text-xs text-gray-500 leading-relaxed">
                Click on the navigation arrows to review preceding or upcoming months. Dates outside active attendance logs appear neutral.
              </p>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'corrections' && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
          <h3 className="font-bold text-gray-900 mb-4">Correction Tickets & Discussion Threads</h3>
          {corrections.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-8">
              You haven't filed any attendance corrections yet.
            </p>
          ) : (
            <div className="space-y-4">
              {corrections.map((corr) => (
                <div key={corr._id} className="border border-gray-200 rounded-xl p-4 bg-gray-50/50">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="text-xs font-mono font-bold text-gray-500 uppercase">
                          {corr.attendance?.subject?.code || 'Subject'}
                        </span>
                        <span className="text-sm font-bold text-gray-900">
                          {corr.attendance?.subject?.name || 'Class Attendance'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Recorded Date:{' '}
                        {corr.attendance?.date ? format(new Date(corr.attendance.date), 'dd MMM yyyy') : 'N/A'}
                      </p>
                    </div>
                    <StatusBadge status={corr.status} />
                  </div>

                  <div className="mt-3 bg-white p-3 rounded-lg border border-gray-200 text-xs text-gray-700">
                    <p className="font-semibold text-gray-900 mb-1">Student's Request:</p>
                    <p>{corr.reason}</p>
                    {corr.evidence && (
                      <p className="mt-1 text-gray-500 italic">Evidence: {corr.evidence}</p>
                    )}
                  </div>

                  {corr.thread && corr.thread.length > 0 && (
                    <div className="mt-3 pl-4 border-l-2 border-indigo-200 space-y-2">
                      <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                        Thread Updates
                      </p>
                      {corr.thread.map((msg, i) => (
                        <div key={i} className="text-xs text-gray-700 bg-white p-2.5 rounded-lg border border-gray-100">
                          <div className="flex items-center justify-between font-semibold text-gray-800 mb-1">
                            <span>{msg.senderName || 'Faculty / Reviewer'}</span>
                            <span className="text-[10px] text-gray-400 font-normal">
                              {msg.timestamp ? format(new Date(msg.timestamp), 'dd MMM, hh:mm a') : ''}
                            </span>
                          </div>
                          <p>{msg.message}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Modal for raising a correction */}
      {selectedRecordForCorrection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedRecordForCorrection(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Request Attendance Correction</h3>
            <p className="text-xs text-gray-500 mb-4">
              Submit your dispute to the subject teacher. If approved, the record will be updated accordingly.
            </p>

            <div className="bg-gray-50 p-3 rounded-lg mb-4 text-xs space-y-1">
              <p>
                <strong>Subject:</strong> {selectedRecordForCorrection.subject?.name} (
                {selectedRecordForCorrection.subject?.code})
              </p>
              <p>
                <strong>Date:</strong>{' '}
                {selectedRecordForCorrection.date
                  ? format(new Date(selectedRecordForCorrection.date), 'dd MMM yyyy')
                  : 'N/A'}
              </p>
              <p>
                <strong>Current Status:</strong>{' '}
                <span className="capitalize font-semibold text-rose-600">
                  {selectedRecordForCorrection.status}
                </span>
              </p>
            </div>

            <form onSubmit={handleSubmitCorrection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for Correction <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows="3"
                  value={correctionReason}
                  onChange={(e) => setCorrectionReason(e.target.value)}
                  placeholder="e.g. Present in class, was sitting on the 3rd row; arrived 5 mins late..."
                  className="input-field text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Supporting Evidence / Note (Optional)
                </label>
                <input
                  type="text"
                  value={correctionEvidence}
                  onChange={(e) => setCorrectionEvidence(e.target.value)}
                  placeholder="e.g. Lab sheet submitted, partner confirmation"
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecordForCorrection(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="btn-primary text-sm flex items-center"
                >
                  {submittingCorrection ? (
                    'Submitting...'
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-1.5" /> Submit Request
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyAttendance;

