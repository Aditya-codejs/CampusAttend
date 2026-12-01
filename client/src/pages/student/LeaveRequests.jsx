import React, { useState, useEffect } from 'react';
import { leaveAPI, academicAPI } from '../../services/api';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { useToast } from '../../context/ToastContext';
import { format } from 'date-fns';
import {
  FileText,
  UploadCloud,
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  ShieldCheck,
  Calendar,
  AlertCircle,
} from 'lucide-react';

const LeaveRequests = () => {
  const { showSuccess, showError } = useToast();
  const [leaves, setLeaves] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    subjectId: '',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [files, setFiles] = useState([]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [leavesRes, subjectsRes] = await Promise.all([
        leaveAPI.getMy(),
        academicAPI.getSubjects(),
      ]);
      setLeaves(leavesRes.data.data || []);
      setSubjects(subjectsRes.data.data || []);
    } catch (err) {
      showError('Failed to fetch leave history or subjects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files);
    // Check sizes (5MB each)
    const valid = selected.filter((f) => f.size <= 5 * 1024 * 1024);
    if (valid.length < selected.length) {
      showError('Some files were ignored because they exceed the 5 MB limit.');
    }
    setFiles(valid);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.fromDate || !formData.toDate || !formData.reason.trim()) {
      showError('Please complete all required fields.');
      return;
    }
    if (new Date(formData.toDate) < new Date(formData.fromDate)) {
      showError('End date cannot precede the start date.');
      return;
    }

    try {
      setSubmitting(true);
      const data = new FormData();
      if (formData.subjectId) data.append('subjectId', formData.subjectId);
      data.append('fromDate', formData.fromDate);
      data.append('toDate', formData.toDate);
      data.append('reason', formData.reason);
      files.forEach((file) => {
        data.append('attachments', file);
      });

      await leaveAPI.submit(data);
      showSuccess('Leave application successfully submitted!');
      setFormData({ subjectId: '', fromDate: '', toDate: '', reason: '' });
      setFiles([]);
      fetchData();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to submit leave application');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Leave Applications</h1>
        <p className="text-sm text-gray-500">
          Apply for authorized medical or personal leave with verified documentation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form Column */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-6">
            <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
              <FileText className="w-5 h-5 text-indigo-600 mr-2" />
              New Application
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Subject Scope (Optional)
                </label>
                <select
                  value={formData.subjectId}
                  onChange={(e) => setFormData({ ...formData, subjectId: e.target.value })}
                  className="input-field text-sm"
                >
                  <option value="">All Subjects (Full Day/Period Leave)</option>
                  {subjects.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.code} - {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    From Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.fromDate}
                    onChange={(e) => setFormData({ ...formData, fromDate: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    To Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.toDate}
                    onChange={(e) => setFormData({ ...formData, toDate: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for Absence <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="Specify illness, family emergency, or university sanctioned event..."
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  className="input-field text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Supporting Documents (PDF or Images, ≤5MB)
                </label>
                <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 text-center hover:border-indigo-400 transition cursor-pointer relative bg-gray-50/50">
                  <input
                    type="file"
                    multiple
                    accept=".pdf,image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  <UploadCloud className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                  <p className="text-xs text-gray-600 font-medium">Click or drag files here</p>
                  <p className="text-[10px] text-gray-400">Doctor's slip, event letter, etc.</p>
                </div>
                {files.length > 0 && (
                  <div className="mt-2 space-y-1">
                    {files.map((f, idx) => (
                      <p key={idx} className="text-xs text-indigo-700 truncate font-mono">
                        ✓ {f.name} ({(f.size / 1024 / 1024).toFixed(2)} MB)
                      </p>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn-primary w-full text-sm font-bold py-2.5 shadow-md flex items-center justify-center"
              >
                {submitting ? 'Uploading Application...' : 'Submit Leave Request'}
              </button>
            </form>
          </div>
        </div>

        {/* History Column */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">Application History ({leaves.length})</h2>
            <span className="text-xs text-gray-500">Each leave carries an official verification code</span>
          </div>

          {leaves.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500">
              No leave requests submitted yet. Use the form to file your first leave.
            </div>
          ) : (
            <div className="space-y-4">
              {leaves.map((leave) => (
                <div
                  key={leave._id}
                  className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-gray-100 pb-3">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-bold text-gray-900">
                        {format(new Date(leave.fromDate), 'dd MMM yyyy')} —{' '}
                        {format(new Date(leave.toDate), 'dd MMM yyyy')}
                      </span>
                      {leave.subject && (
                        <span className="bg-gray-100 text-gray-700 text-xs px-2 py-0.5 rounded font-mono">
                          {leave.subject.code || leave.subject.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <StatusBadge status={leave.status} />
                    </div>
                  </div>

                  <div className="text-sm text-gray-700">
                    <p className="font-medium text-gray-900 text-xs text-gray-500 uppercase tracking-wider mb-0.5">
                      Reason
                    </p>
                    <p className="bg-gray-50 p-2.5 rounded-lg border border-gray-100">{leave.reason}</p>
                  </div>

                  {leave.remarks && (
                    <div className="text-xs bg-amber-50/70 border border-amber-200/80 p-2.5 rounded-lg text-amber-900">
                      <p className="font-bold">Reviewer Remarks:</p>
                      <p className="mt-0.5">{leave.remarks}</p>
                    </div>
                  )}

                  {leave.attachments && leave.attachments.length > 0 && (
                    <div className="pt-2">
                      <p className="text-xs font-semibold text-gray-600 mb-1">Attachments:</p>
                      <div className="flex flex-wrap gap-2">
                        {leave.attachments.map((att, i) => (
                          <a
                            key={i}
                            href={`/${att.path}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-xs bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-md hover:bg-indigo-100 font-medium"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                            {att.filename || `Document ${i + 1}`}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
                    <div className="flex items-center space-x-1">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Report Code:</span>
                      <strong className="font-mono text-gray-800">{leave.reportCode}</strong>
                    </div>
                    <a
                      href={`/verify/${leave.reportCode}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 hover:text-indigo-800 font-semibold inline-flex items-center"
                    >
                      Public Verification Link <ExternalLink className="w-3 h-3 ml-1" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LeaveRequests;

