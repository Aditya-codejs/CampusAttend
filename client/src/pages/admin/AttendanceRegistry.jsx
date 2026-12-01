import React, { useState, useEffect } from 'react';
import { adminAPI, academicAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import { format } from 'date-fns';
import {
  Database,
  Filter,
  Search,
  Check,
  AlertCircle,
  FileCheck,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  X,
  Edit2,
} from 'lucide-react';

const AttendanceRegistry = () => {
  const { showSuccess, showError } = useToast();
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filter options
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Approve edit modal
  const [editingRecord, setEditingRecord] = useState(null);
  const [editStatus, setEditStatus] = useState('present');
  const [editRemarks, setEditRemarks] = useState('');
  const [submittingEdit, setSubmittingEdit] = useState(false);

  // Condonation modal
  const [condoningStudentId, setCondoningStudentId] = useState(null);
  const [condoneSubjectId, setCondoneSubjectId] = useState('');
  const [condoneReason, setCondoneReason] = useState('');
  const [submittingCondone, setSubmittingCondone] = useState(false);

  useEffect(() => {
    const fetchDropdowns = async () => {
      try {
        const [secRes, subRes] = await Promise.all([
          academicAPI.getSections(),
          academicAPI.getSubjects(),
        ]);
        setSections(secRes.data.data || []);
        setSubjects(subRes.data.data || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchDropdowns();
  }, []);

  const fetchRegistry = async () => {
    try {
      setLoading(true);
      const params = { page, limit: 30 };
      if (selectedSection) params.sectionId = selectedSection;
      if (selectedSubject) params.subjectId = selectedSubject;
      if (selectedStatus) params.status = selectedStatus;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const res = await adminAPI.getAttendanceRegistry(params);
      const data = res.data.data;
      setRecords(data.records || []);
      setTotal(data.total || 0);
      setPages(data.pages || 1);
    } catch (err) {
      showError('Failed to fetch attendance registry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRegistry();
  }, [page, selectedSection, selectedSubject, selectedStatus, startDate, endDate]);

  const handleApproveEdit = async (e) => {
    e.preventDefault();
    try {
      setSubmittingEdit(true);
      await adminAPI.approveEdit(editingRecord._id, {
        status: editStatus,
        remarks: editRemarks,
      });
      showSuccess('Attendance override approved and recorded');
      setEditingRecord(null);
      fetchRegistry();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to approve edit');
    } finally {
      setSubmittingEdit(false);
    }
  };

  const handleCondoneShortage = async (e) => {
    e.preventDefault();
    if (!condoneSubjectId || !condoneReason.trim()) {
      showError('Please choose a subject and provide an official reason');
      return;
    }
    try {
      setSubmittingCondone(true);
      await adminAPI.condone(condoningStudentId, {
        subjectId: condoneSubjectId,
        remarks: condoneReason,
      });
      showSuccess('Condonation granted and documented in student records');
      setCondoningStudentId(null);
      setCondoneReason('');
      fetchRegistry();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to apply condonation');
    } finally {
      setSubmittingCondone(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center">
            <Database className="w-7 h-7 text-indigo-600 mr-2.5" />
            Master Attendance Registry
          </h1>
          <p className="text-sm text-gray-500">
            Comprehensive institutional ledger with override approval and shortage condonation support
          </p>
        </div>

        <div className="text-xs text-gray-500 bg-white px-3 py-1.5 rounded-lg border border-gray-200">
          Total Logs: <strong className="text-gray-900">{total}</strong> records
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Section
          </label>
          <select
            value={selectedSection}
            onChange={(e) => {
              setSelectedSection(e.target.value);
              setPage(1);
            }}
            className="input-field text-xs py-2"
          >
            <option value="">All Sections</option>
            {sections.map((sec) => (
              <option key={sec._id} value={sec._id}>
                {sec.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Subject
          </label>
          <select
            value={selectedSubject}
            onChange={(e) => {
              setSelectedSubject(e.target.value);
              setPage(1);
            }}
            className="input-field text-xs py-2"
          >
            <option value="">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            Status
          </label>
          <select
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
            className="input-field text-xs py-2"
          >
            <option value="">All Statuses</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            From Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            className="input-field text-xs py-2"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
            To Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            className="input-field text-xs py-2"
          />
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : records.length === 0 ? (
          <div className="py-12 text-center text-gray-500">
            <Database className="w-12 h-12 text-gray-300 mx-auto mb-2" />
            <p className="text-base font-bold text-gray-800">No records match the current filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Faculty Marker</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Audit Flags</th>
                  <th className="px-5 py-3 text-right">Administrative Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {records.map((rec) => (
                  <tr key={rec._id} className="hover:bg-gray-50 transition">
                    <td className="px-5 py-3.5 font-mono text-xs text-gray-700 whitespace-nowrap">
                      {rec.date ? format(new Date(rec.date), 'dd MMM yyyy') : '-'}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-gray-900">{rec.student?.name || 'Student'}</p>
                      <p className="text-xs font-mono text-gray-400">
                        {rec.student?.rollNumber || 'No Roll'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-700">
                      <span className="font-mono text-xs font-bold text-gray-500 mr-1.5">
                        {rec.subject?.code}
                      </span>
                      {rec.subject?.name}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-gray-600">
                      {rec.faculty?.name || 'System / Auto'}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={rec.status} />
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {rec.requiresAdminApproval ? (
                        <span className="inline-flex items-center text-amber-700 bg-amber-50 px-2 py-0.5 rounded font-bold border border-amber-200">
                          <AlertCircle className="w-3 h-3 mr-1" /> Late Edit Req
                        </span>
                      ) : rec.isEdited ? (
                        <span className="text-gray-400 text-[11px]">Edited</span>
                      ) : (
                        <span className="text-gray-400 text-[11px]">Verified</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-2">
                      <button
                        onClick={() => {
                          setEditingRecord(rec);
                          setEditStatus(rec.status);
                          setEditRemarks(rec.remarks || '');
                        }}
                        className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-md transition"
                      >
                        <Edit2 className="w-3 h-3 mr-1" /> Override
                      </button>
                      <button
                        onClick={() => {
                          setCondoningStudentId(rec.student?._id);
                          setCondoneSubjectId(rec.subject?._id || '');
                          setCondoneReason('');
                        }}
                        className="inline-flex items-center text-xs font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md transition"
                      >
                        <ShieldAlert className="w-3 h-3 mr-1" /> Condone
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {pages > 1 && (
          <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between text-xs text-gray-600">
            <span>
              Page <strong>{page}</strong> of <strong>{pages}</strong>
            </span>
            <div className="flex space-x-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="p-1.5 rounded-lg border border-gray-300 hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= pages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-gray-300 hover:bg-white disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Admin Override Modal */}
      {editingRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setEditingRecord(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Administrative Attendance Override</h3>
            <p className="text-xs text-gray-500 mb-4">
              Student: {editingRecord.student?.name} • Date:{' '}
              {editingRecord.date ? format(new Date(editingRecord.date), 'dd MMM yyyy') : ''}
            </p>

            <form onSubmit={handleApproveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Set Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="input-field text-sm font-semibold"
                >
                  <option value="present">Present</option>
                  <option value="absent">Absent</option>
                  <option value="late">Late</option>
                  <option value="on_leave">On Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Reason / Approval Note <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g. Dean's special sanction granted for sports championship..."
                  value={editRemarks}
                  onChange={(e) => setEditRemarks(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRecord(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingEdit}
                  className="btn-primary text-sm font-bold"
                >
                  {submittingEdit ? 'Saving...' : 'Commit Override'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Condonation Modal */}
      {condoningStudentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setCondoningStudentId(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-1">Approve Shortage Condonation</h3>
            <p className="text-xs text-gray-500 mb-4">
              Grant official attendance condonation for this subject with verified administrative documentation.
            </p>

            <form onSubmit={handleCondoneShortage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Applicable Subject
                </label>
                <select
                  value={condoneSubjectId}
                  onChange={(e) => setCondoneSubjectId(e.target.value)}
                  className="input-field text-sm font-semibold"
                >
                  <option value="">Select Subject</option>
                  {subjects.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.code} - {sub.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Official Documented Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows="3"
                  required
                  placeholder="e.g. Hospitalization medical certificate verified; Vice Chancellor approved..."
                  value={condoneReason}
                  onChange={(e) => setCondoneReason(e.target.value)}
                  className="input-field text-sm"
                />
              </div>

              <div className="flex justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCondoningStudentId(null)}
                  className="btn-secondary text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingCondone}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm rounded-xl shadow"
                >
                  {submittingCondone ? 'Applying...' : 'Authorize Condonation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceRegistry;

