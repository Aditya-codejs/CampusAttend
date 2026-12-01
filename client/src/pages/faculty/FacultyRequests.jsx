import React, { useState, useEffect } from 'react';
import { leaveAPI, correctionAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { format } from 'date-fns';
import {
  FileText,
  MessageSquare,
  CheckCircle,
  XCircle,
  ExternalLink,
  Calendar,
  Send,
  X,
  User,
  ShieldCheck,
} from 'lucide-react';

const FacultyRequests = () => {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState('leaves'); // 'leaves' | 'corrections'
  const [leaves, setLeaves] = useState([]);
  const [corrections, setCorrections] = useState([]);
  const [loading, setLoading] = useState(true);

  // Review Leave modal
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [leaveStatus, setLeaveStatus] = useState('approved');
  const [leaveRemarks, setLeaveRemarks] = useState('');
  const [submittingLeave, setSubmittingLeave] = useState(false);

  // Reply Correction modal
  const [selectedCorrection, setSelectedCorrection] = useState(null);
  const [replyMessage, setReplyMessage] = useState('');
  const [correctionStatus, setCorrectionStatus] = useState('resolved');
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [leaveRes, corrRes] = await Promise.all([
        leaveAPI.getPending(),
        correctionAPI.getPending(),
      ]);
      setLeaves(leaveRes.data.data || []);
      setCorrections(corrRes.data.data || []);
    } catch (err) {
      showError('Failed to load pending requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleReviewLeave = async (e) => {
    e.preventDefault();
    try {
      setSubmittingLeave(true);
      await leaveAPI.review(selectedLeave._id, {
        status: leaveStatus,
        remarks: leaveRemarks,
      });
      showSuccess(`Leave application marked as ${leaveStatus}`);
      setSelectedLeave(null);
      setLeaveRemarks('');
      fetchData();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to review leave');
    } finally {
      setSubmittingLeave(false);
    }
  };

  const handleReplyCorrection = async (e) => {
    e.preventDefault();
    if (!replyMessage.trim()) {
      showError('Please write a reply message');
      return;
    }
    try {
      setSubmittingCorrection(true);
      const action = correctionStatus === 'resolved'
        ? 'approve'
        : correctionStatus === 'rejected'
          ? 'reject'
          : 'reply';
      await correctionAPI.reply(selectedCorrection._id, {
        message: replyMessage,
        action,
        ...(action === 'approve' ? { newStatus: 'present' } : {}),
      });
      showSuccess(`Correction request updated to ${correctionStatus}`);
      setSelectedCorrection(null);
      setReplyMessage('');
      fetchData();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to update correction');
    } finally {
      setSubmittingCorrection(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900">Student Requests Queue</h1>
          <p className="text-sm text-gray-500">
            Authorize student leave applications and address attendance correction appeals
          </p>
        </div>

        {/* Tab switch */}
        <div className="flex bg-gray-200/80 p-1 rounded-xl">
          <button
            onClick={() => setActiveTab('leaves')}
            className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'leaves'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FileText className="w-4 h-4 mr-1.5" />
            Leave Applications ({leaves.length})
          </button>
          <button
            onClick={() => setActiveTab('corrections')}
            className={`flex items-center px-4 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'corrections'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <MessageSquare className="w-4 h-4 mr-1.5" />
            Correction Tickets ({corrections.length})
          </button>
        </div>
      </div>

      {/* Leave Applications Tab */}
      {activeTab === 'leaves' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-gray-900">Pending Leave Review</h2>
          {leaves.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700">No Pending Leave Requests</p>
              <p className="text-xs text-gray-500 mt-1">All student leave submissions have been reviewed.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {leaves.map((leave) => (
                <div
                  key={leave._id}
                  className="p-5 border border-gray-200 rounded-xl hover:border-indigo-200 transition space-y-3 bg-gray-50/40"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center space-x-3">
                      <div className="h-9 w-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                        {leave.student?.name ? leave.student.name[0] : 'S'}
                      </div>
                      <div>
                        <h3 className="font-bold text-gray-900 text-sm">
                          {leave.student?.name || 'Student'}{' '}
                          <span className="font-mono text-xs text-gray-500 font-normal">
                            ({leave.student?.rollNumber || 'No Roll'})
                          </span>
                        </h3>
                        <p className="text-xs text-gray-500">
                          Duration: {format(new Date(leave.fromDate), 'dd MMM yyyy')} to{' '}
                          {format(new Date(leave.toDate), 'dd MMM yyyy')}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <StatusBadge status={leave.status} />
                      <button
                        onClick={() => {
                          setSelectedLeave(leave);
                          setLeaveStatus('approved');
                          setLeaveRemarks('');
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        Review Application
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-gray-700 bg-white p-3 rounded-lg border border-gray-100">
                    <p className="font-semibold text-gray-900 mb-1">Reason for Absence:</p>
                    <p>{leave.reason}</p>
                  </div>

                  {leave.attachments && leave.attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <span className="text-xs font-semibold text-gray-500">Attachments:</span>
                      {leave.attachments.map((att, i) => (
                        <a
                          key={i}
                          href={`/${att.path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded font-medium hover:underline"
                        >
                          <ExternalLink className="w-3 h-3 mr-1" />
                          {att.filename || `Doc ${i + 1}`}
                        </a>
                      ))}
                    </div>
                  )}

                  <div className="text-[11px] text-gray-400 flex items-center justify-between pt-1">
                    <span>Submitted on: {format(new Date(leave.createdAt), 'dd MMM yyyy, hh:mm a')}</span>
                    <span className="font-mono">Ref: {leave.reportCode}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Corrections Tab */}
      {activeTab === 'corrections' && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-gray-900">Pending Correction Disputes</h2>
          {corrections.length === 0 ? (
            <div className="py-12 text-center text-gray-400">
              <CheckCircle className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
              <p className="text-sm font-semibold text-gray-700">No Pending Attendance Disputes</p>
              <p className="text-xs text-gray-500 mt-1">
                There are no open correction tickets from students.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {corrections.map((corr) => (
                <div
                  key={corr._id}
                  className="p-5 border border-gray-200 rounded-xl hover:border-indigo-200 transition space-y-3 bg-gray-50/40"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 pb-3">
                    <div>
                      <h3 className="font-bold text-gray-900 text-sm">
                        {corr.student?.name || 'Student'}{' '}
                        <span className="font-mono text-xs text-gray-500 font-normal">
                          ({corr.student?.rollNumber || 'No Roll'})
                        </span>
                      </h3>
                      <p className="text-xs text-gray-500">
                        Subject: {corr.attendance?.subject?.name || 'Class Subject'} • Class Date:{' '}
                        {corr.attendance?.date ? format(new Date(corr.attendance.date), 'dd MMM yyyy') : 'N/A'}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <StatusBadge status={corr.status} />
                      <button
                        onClick={() => {
                          setSelectedCorrection(corr);
                          setCorrectionStatus('resolved');
                          setReplyMessage('');
                        }}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        Respond / Resolve
                      </button>
                    </div>
                  </div>

                  <div className="text-xs text-gray-700 bg-white p-3 rounded-lg border border-gray-100">
                    <p className="font-semibold text-gray-900 mb-1">Student's Grievance:</p>
                    <p>{corr.reason}</p>
                    {corr.evidence && (
                      <p className="mt-1 text-gray-500 italic">Evidence: {corr.evidence}</p>
                    )}
                  </div>

                  {corr.thread && corr.thread.length > 0 && (
                    <div className="space-y-2 pl-3 border-l-2 border-indigo-200">
                      <p className="text-[10px] uppercase font-bold text-gray-400">Discussion History</p>
                      {corr.thread.map((t, idx) => (
                        <div key={idx} className="text-xs bg-white p-2 rounded border border-gray-100">
                          <span className="font-bold text-gray-800">{t.senderName || 'Participant'}: </span>
                          <span className="text-gray-600">{t.message}</span>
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

      {/* Review Leave Modal */}
      {selectedLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedLeave(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Review Leave Application</h3>
            <p className="text-xs text-gray-500 mb-4">
              Student: {selectedLeave.student?.name} ({selectedLeave.student?.rollNumber})
            </p>

            <form onSubmit={handleReviewLeave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Decision</label>
                <div className="flex gap-4">
                  <label className="flex items-center text-xs font-semibold cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      value="approved"
                      checked={leaveStatus === 'approved'}
                      onChange={() => setLeaveStatus('approved')}
                      className="mr-1.5 accent-emerald-600"
                    />
                    Approve Leave
                  </label>
                  <label className="flex items-center text-xs font-semibold cursor-pointer">
                    <input
                      type="radio"
                      name="decision"
                      value="rejected"
                      checked={leaveStatus === 'rejected'}
                      onChange={() => setLeaveStatus('rejected')}
                      className="mr-1.5 accent-rose-600"
                    />
                    Reject Leave
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Faculty Remarks / Feedback
                </label>
                <textarea
                  rows="3"
                  placeholder="e.g. Approved against medical certificate submitted..."
                  value={leaveRemarks}
                  onChange={(e) => setLeaveRemarks(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedLeave(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingLeave}
                  className="btn-primary text-sm font-bold"
                >
                  {submittingLeave ? 'Submitting...' : 'Confirm Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review / Reply Correction Modal */}
      {selectedCorrection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setSelectedCorrection(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Respond to Correction</h3>
            <p className="text-xs text-gray-500 mb-4">
              Student: {selectedCorrection.student?.name} • Subject:{' '}
              {selectedCorrection.attendance?.subject?.name}
            </p>

            <form onSubmit={handleReplyCorrection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Status Resolution
                </label>
                <select
                  value={correctionStatus}
                  onChange={(e) => setCorrectionStatus(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="resolved">Resolved (Approved & Adjusted)</option>
                  <option value="rejected">Rejected (Record Remains Unchanged)</option>
                  <option value="pending">Keep Pending (Need more info)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reply Message <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="Explain your finding or confirmation..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedCorrection(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCorrection}
                  className="btn-primary text-sm font-bold flex items-center"
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  {submittingCorrection ? 'Posting...' : 'Send Reply'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyRequests;

