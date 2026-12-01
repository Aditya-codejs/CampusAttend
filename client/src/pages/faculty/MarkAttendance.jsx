import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { academicAPI, attendanceAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import {
  CheckSquare,
  Users,
  Calendar,
  Save,
  Check,
  X,
  Clock,
  Coffee,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import { format } from 'date-fns';

const MarkAttendance = () => {
  const [searchParams] = useSearchParams();
  const initialSection = searchParams.get('sectionId') || '';

  const { showSuccess, showError } = useToast();
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  // Form selections
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Students & attendance statuses: { [studentId]: { status: 'present'|'absent'|'late'|'on_leave', remarks: '' } }
  const [attendanceRecords, setAttendanceRecords] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [loadingClass, setLoadingClass] = useState(false);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        setLoading(true);
        const [secRes, subRes] = await Promise.all([
          academicAPI.getSections(),
          academicAPI.getSubjects(),
        ]);
        const secList = secRes.data.data || [];
        const subList = subRes.data.data || [];
        setSections(secList);
        setSubjects(subList);

        if (initialSection && secList.some((s) => s._id === initialSection)) {
          setSelectedSectionId(initialSection);
        } else if (secList.length > 0) {
          setSelectedSectionId(secList[0]._id);
        }

        if (subList.length > 0) {
          setSelectedSubjectId(subList[0]._id);
        }
      } catch (err) {
        showError('Failed to load academic configuration');
      } finally {
        setLoading(false);
      }
    };
    fetchMetadata();
  }, [initialSection]);

  const currentSection = sections.find((s) => s._id === selectedSectionId);
  const students = currentSection?.students || [];

  // When section, subject, or date changes, check if attendance already exists
  useEffect(() => {
    if (!selectedSectionId || !selectedSubjectId || !selectedDate) return;

    const loadExistingAttendance = async () => {
      try {
        setLoadingClass(true);
        const res = await attendanceAPI.getClass(selectedSectionId, selectedSubjectId, {
          date: selectedDate,
        });
        const existing = res.data.data?.records || [];

        const mapping = {};
        // Default all enrolled students to 'present'
        students.forEach((stu) => {
          mapping[stu._id] = { status: 'present', remarks: '' };
        });

        // Overlay existing saved records if any
        existing.forEach((rec) => {
          const sId = rec.student?._id || rec.student;
          if (sId) {
            mapping[sId] = { status: rec.status, remarks: rec.remarks || '' };
          }
        });

        setAttendanceRecords(mapping);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingClass(false);
      }
    };

    loadExistingAttendance();
  }, [selectedSectionId, selectedSubjectId, selectedDate, currentSection]);

  const setStatus = (studentId, status) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], status },
    }));
  };

  const setRemarks = (studentId, remarks) => {
    setAttendanceRecords((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], remarks },
    }));
  };

  const handleMarkAll = (status) => {
    const updated = {};
    students.forEach((stu) => {
      updated[stu._id] = {
        ...attendanceRecords[stu._id],
        status,
      };
    });
    setAttendanceRecords(updated);
    showSuccess(`Marked all students as ${status.toUpperCase()}`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (students.length === 0) {
      showError('No students are enrolled in this section');
      return;
    }

    try {
      setSubmitting(true);
      const payloadRecords = students.map((stu) => ({
        studentId: stu._id,
        status: attendanceRecords[stu._id]?.status || 'present',
        remarks: attendanceRecords[stu._id]?.remarks || '',
      }));

      await attendanceAPI.mark({
        sectionId: selectedSectionId,
        subjectId: selectedSubjectId,
        date: selectedDate,
        records: payloadRecords,
      });

      showSuccess(`Attendance successfully saved for ${payloadRecords.length} students`);
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to submit attendance');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  // Quick stats
  const presentCount = Object.values(attendanceRecords).filter((r) => r.status === 'present').length;
  const absentCount = Object.values(attendanceRecords).filter((r) => r.status === 'absent').length;
  const lateCount = Object.values(attendanceRecords).filter((r) => r.status === 'late').length;
  const leaveCount = Object.values(attendanceRecords).filter((r) => r.status === 'on_leave').length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center">
          <CheckSquare className="w-7 h-7 text-indigo-600 mr-2.5" />
          Mark Class Attendance
        </h1>
        <p className="text-sm text-gray-500">
          Fast-marking roll call: mark all present with 1-click, toggle absentees, and commit to registry
        </p>
      </div>

      {/* Filter / Session Selectors */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
            Section / Class
          </label>
          <select
            value={selectedSectionId}
            onChange={(e) => setSelectedSectionId(e.target.value)}
            className="input-field text-sm font-semibold"
          >
            {sections.map((sec) => (
              <option key={sec._id} value={sec._id}>
                {sec.name} ({sec.course?.name || 'Class'}) - {sec.students?.length || 0} students
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
            Subject
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="input-field text-sm font-semibold"
          >
            {subjects.map((sub) => (
              <option key={sub._id} value={sub._id}>
                {sub.code} - {sub.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
            Attendance Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="input-field text-sm font-semibold"
          />
        </div>
      </div>

      {/* Control Bar: Bulk buttons & live tally */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-gray-400 uppercase font-semibold mr-1">Quick Bulk:</span>
          <button
            type="button"
            onClick={() => handleMarkAll('present')}
            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition flex items-center"
          >
            <Check className="w-3.5 h-3.5 mr-1" /> Mark All Present
          </button>
          <button
            type="button"
            onClick={() => handleMarkAll('absent')}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold transition flex items-center"
          >
            <X className="w-3.5 h-3.5 mr-1" /> Mark All Absent
          </button>
        </div>

        {/* Counts summary */}
        <div className="flex items-center space-x-4 text-xs font-semibold">
          <div className="flex items-center text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 mr-1.5"></span>
            Present: {presentCount}
          </div>
          <div className="flex items-center text-rose-400">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-400 mr-1.5"></span>
            Absent: {absentCount}
          </div>
          <div className="flex items-center text-amber-400">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 mr-1.5"></span>
            Late: {lateCount}
          </div>
          <div className="flex items-center text-blue-400">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-400 mr-1.5"></span>
            Leave: {leaveCount}
          </div>
        </div>
      </div>

      {/* Roster & Marking Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {loadingClass ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : students.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-base font-semibold">No students enrolled in this section.</p>
            <p className="text-xs text-gray-400 mt-1">
              Students who register with this section will automatically appear here.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-5 py-3">Roll Number</th>
                    <th className="px-5 py-3">Student Name</th>
                    <th className="px-5 py-3 text-center">Attendance Status</th>
                    <th className="px-5 py-3">Remarks (Optional)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {students.map((stu) => {
                    const current = attendanceRecords[stu._id] || { status: 'present', remarks: '' };
                    return (
                      <tr key={stu._id} className="hover:bg-gray-50 transition">
                        <td className="px-5 py-3.5 font-mono font-bold text-gray-700 whitespace-nowrap">
                          {stu.rollNumber || 'N/A'}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-gray-900 whitespace-nowrap">
                          {stu.name}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <div className="inline-flex rounded-lg p-1 bg-gray-100 gap-1">
                            <button
                              type="button"
                              onClick={() => setStatus(stu._id, 'present')}
                              className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center ${
                                current.status === 'present'
                                  ? 'bg-emerald-600 text-white shadow'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Present
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatus(stu._id, 'absent')}
                              className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center ${
                                current.status === 'absent'
                                  ? 'bg-rose-600 text-white shadow'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Absent
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatus(stu._id, 'late')}
                              className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center ${
                                current.status === 'late'
                                  ? 'bg-amber-500 text-white shadow'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Late
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatus(stu._id, 'on_leave')}
                              className={`px-3 py-1 rounded-md text-xs font-bold transition flex items-center ${
                                current.status === 'on_leave'
                                  ? 'bg-blue-600 text-white shadow'
                                  : 'text-gray-600 hover:text-gray-900'
                              }`}
                            >
                              Leave
                            </button>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <input
                            type="text"
                            placeholder="Add note..."
                            value={current.remarks}
                            onChange={(e) => setRemarks(stu._id, e.target.value)}
                            className="input-field text-xs py-1.5"
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
              <span className="text-xs text-gray-500">
                Attendance records are editable within the configured 24-hour window.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="btn-primary text-sm font-bold flex items-center px-6 py-2.5 shadow-md"
              >
                <Save className="w-4 h-4 mr-2" />
                {submitting ? 'Submitting Attendance...' : 'Save & Publish Attendance'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default MarkAttendance;

