import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { academicAPI, attendanceAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import PercentageRing from '../../components/attendance/PercentageRing';
import { FileText, Users, AlertTriangle, Filter, CheckCircle2 } from 'lucide-react';

const FacultyReports = () => {
  const [searchParams] = useSearchParams();
  const initialSection = searchParams.get('sectionId') || '';

  const { showError } = useToast();
  const [sections, setSections] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [selectedSectionId, setSelectedSectionId] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [defaulters, setDefaulters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDefaulters, setLoadingDefaulters] = useState(false);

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
      } catch (err) {
        showError('Failed to load academic filters');
      } finally {
        setLoading(false);
      }
    };
    fetchMetadata();
  }, [initialSection]);

  useEffect(() => {
    if (!selectedSectionId) return;

    const fetchDefaulters = async () => {
      try {
        setLoadingDefaulters(true);
        const params = {};
        if (selectedSubjectId) params.subjectId = selectedSubjectId;
        const res = await attendanceAPI.getDefaulters(selectedSectionId, params);
        setDefaulters(res.data.data || []);
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingDefaulters(false);
      }
    };

    fetchDefaulters();
  }, [selectedSectionId, selectedSubjectId]);

  if (loading) return <LoadingSpinner />;

  const currentSection = sections.find((s) => s._id === selectedSectionId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center">
          <FileText className="w-7 h-7 text-indigo-600 mr-2.5" />
          Class Defaulter & Attendance Report
        </h1>
        <p className="text-sm text-gray-500">
          Identify students under the 75% attendance threshold to take preventative interventions
        </p>
      </div>

      {/* Filter Row */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Filter className="w-5 h-5 text-gray-400 hidden sm:block" />
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Section</label>
            <select
              value={selectedSectionId}
              onChange={(e) => setSelectedSectionId(e.target.value)}
              className="input-field text-sm font-semibold"
            >
              {sections.map((sec) => (
                <option key={sec._id} value={sec._id}>
                  {sec.name} ({sec.course?.name || 'Class'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Subject Scope</label>
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              className="input-field text-sm font-semibold"
            >
              <option value="">All Subjects (Cumulative)</option>
              {subjects.map((sub) => (
                <option key={sub._id} value={sub._id}>
                  {sub.code} - {sub.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="text-right">
          <span className="text-xs text-gray-400 font-mono">
            {currentSection?.academicYear || 'Academic Year 2024-2025'}
          </span>
          <p className="text-sm font-bold text-gray-800">
            Total Class Strength: {currentSection?.students?.length || 0}
          </p>
        </div>
      </div>

      {/* Defaulters Table */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertTriangle className="w-5 h-5 text-rose-500" />
            <h3 className="font-bold text-gray-900 text-sm">
              Defaulter List (Below 75%) — {defaulters.length} Student{defaulters.length === 1 ? '' : 's'}
            </h3>
          </div>
          <span className="text-xs text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full font-bold">
            Shortage Risk
          </span>
        </div>

        {loadingDefaulters ? (
          <div className="py-12">
            <LoadingSpinner />
          </div>
        ) : defaulters.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-2" />
            <p className="text-base font-bold text-gray-800">Zero Defaulters Detected!</p>
            <p className="text-xs text-gray-400 mt-1">
              All students in this section maintain attendance at or above the 75% required threshold.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 text-xs font-semibold uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3">Roll Number</th>
                  <th className="px-5 py-3">Student Name</th>
                  <th className="px-5 py-3 text-center">Attended / Total</th>
                  <th className="px-5 py-3 text-center">Attendance %</th>
                  <th className="px-5 py-3 text-center">Shortage Margin</th>
                  <th className="px-5 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {defaulters.map((item, idx) => (
                  <tr key={idx} className="hover:bg-rose-50/30 transition">
                    <td className="px-5 py-3.5 font-mono font-bold text-gray-700">
                      {item.student?.rollNumber || 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 font-semibold text-gray-900">
                      {item.student?.name}
                      <p className="text-xs text-gray-400 font-normal">{item.student?.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-center font-medium text-gray-700">
                      {item.attended} / {item.total}
                    </td>
                    <td className="px-5 py-3.5 text-center font-black text-rose-600">
                      {item.percentage}%
                    </td>
                    <td className="px-5 py-3.5 text-center text-xs font-semibold text-rose-700">
                      -{Math.round(item.shortage)}% below 75%
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <StatusBadge status={item.percentage < 65 ? 'shortage' : 'warning'} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default FacultyReports;

