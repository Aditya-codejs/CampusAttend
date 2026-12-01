import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { format } from 'date-fns';
import {
  UserCheck,
  UserX,
  Check,
  X,
  Clock,
  Building,
  Mail,
  ShieldAlert,
  AlertCircle,
} from 'lucide-react';

const FacultyApprovals = () => {
  const { showSuccess, showError } = useToast();
  const [statusFilter, setStatusFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected'
  const [facultyList, setFacultyList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Reject modal
  const [rejectingFaculty, setRejectingFaculty] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchFaculty = async () => {
    try {
      setLoading(true);
      const res = await adminAPI.getFacultyApprovals({ status: statusFilter });
      setFacultyList(res.data.data || []);
    } catch (err) {
      showError('Failed to fetch faculty list');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaculty();
  }, [statusFilter]);

  const handleApprove = async (faculty) => {
    try {
      await adminAPI.reviewFaculty(faculty._id, { action: 'approve' });
      showSuccess(`Approved account for ${faculty.name}`);
      fetchFaculty();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to approve faculty');
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminAPI.reviewFaculty(rejectingFaculty._id, {
        action: 'reject',
        reason: rejectReason,
      });
      showSuccess(`Rejected registration for ${rejectingFaculty.name}`);
      setRejectingFaculty(null);
      setRejectReason('');
      fetchFaculty();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to reject faculty');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center">
            <UserCheck className="w-7 h-7 text-indigo-600 mr-2.5" />
            Faculty Registration Queue
          </h1>
          <p className="text-sm text-gray-500">
            Verify academic credentials and grant institutional role permissions
          </p>
        </div>

        {/* Status filter tabs */}
        <div className="flex bg-gray-200/80 p-1 rounded-xl">
          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center ${
              statusFilter === 'pending'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5 mr-1.5" /> Pending Approvals
          </button>
          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center ${
              statusFilter === 'approved'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 mr-1.5" /> Approved
          </button>
          <button
            onClick={() => setStatusFilter('rejected')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center ${
              statusFilter === 'rejected'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <UserX className="w-3.5 h-3.5 mr-1.5" /> Rejected
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : facultyList.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            <UserCheck className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-base font-bold text-gray-800">No {statusFilter} faculty registrations</p>
            <p className="text-xs text-gray-400 mt-1">
              New faculty sign-ups will appear in this review queue immediately.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Applicant Name</th>
                  <th className="px-5 py-3">Employee ID</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Registered On</th>
                  <th className="px-5 py-3">Status</th>
                  {statusFilter === 'pending' && (
                    <th className="px-5 py-3 text-right">Review Action</th>
                  )}
                  {statusFilter === 'rejected' && (
                    <th className="px-5 py-3">Rejection Reason</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {facultyList.map((fac) => (
                  <tr key={fac._id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5 font-semibold text-gray-900">
                      {fac.name}
                      <p className="text-xs text-gray-400 font-normal">{fac.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs font-bold text-gray-700">
                      {fac.employeeId || 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-gray-700">
                      {fac.department?.name || 'Department'}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-500 whitespace-nowrap">
                      {fac.createdAt ? format(new Date(fac.createdAt), 'dd MMM yyyy, hh:mm a') : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={fac.status} />
                    </td>

                    {statusFilter === 'pending' && (
                      <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                        <button
                          onClick={() => handleApprove(fac)}
                          className="inline-flex items-center px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-sm"
                        >
                          <Check className="w-3.5 h-3.5 mr-1" /> Approve
                        </button>
                        <button
                          onClick={() => {
                            setRejectingFaculty(fac);
                            setRejectReason('');
                          }}
                          className="inline-flex items-center px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-bold transition border border-rose-200"
                        >
                          <X className="w-3.5 h-3.5 mr-1" /> Reject
                        </button>
                      </td>
                    )}

                    {statusFilter === 'rejected' && (
                      <td className="px-5 py-3.5 text-xs text-rose-600 italic">
                        {fac.rejectionReason || 'No reason specified'}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Reject Modal */}
      {rejectingFaculty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setRejectingFaculty(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Reject Faculty Registration</h3>
            <p className="text-xs text-gray-500 mb-4">
              Applicant: <strong>{rejectingFaculty.name}</strong> ({rejectingFaculty.email})
            </p>

            <form onSubmit={handleConfirmReject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason for Rejection <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g. Employee ID not found in institutional HR records..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectingFaculty(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-bold shadow"
                >
                  {submitting ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacultyApprovals;

