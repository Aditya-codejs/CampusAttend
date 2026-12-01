import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { attendanceAPI } from '../../services/api';
import PercentageRing from '../../components/attendance/PercentageRing';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { Calculator, ArrowRight, CheckCircle2, AlertTriangle, HelpCircle, Sparkles } from 'lucide-react';

const WhatIfCalculator = () => {
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subjectId') || '';

  const [subjectsSummary, setSubjectsSummary] = useState([]);
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [loading, setLoading] = useState(true);

  // Simulation parameters
  const [extraAttended, setExtraAttended] = useState(5);
  const [extraTotal, setExtraTotal] = useState(5);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const res = await attendanceAPI.getMy();
        const list = res.data.data || [];
        setSubjectsSummary(list);

        if (initialSubject && list.some((s) => s.subjectId === initialSubject)) {
          setSelectedSubjectId(initialSubject);
        } else if (list.length > 0) {
          setSelectedSubjectId(list[0].subjectId);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [initialSubject]);

  if (loading) return <LoadingSpinner />;

  if (subjectsSummary.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500 max-w-lg mx-auto mt-8">
        <Calculator className="w-12 h-12 text-gray-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-gray-800">No Enrolled Subjects</h3>
        <p className="text-sm text-gray-500 mt-1">
          Attendance records must be marked by your faculty before using the simulator.
        </p>
      </div>
    );
  }

  const currentSubject =
    subjectsSummary.find((s) => s.subjectId === selectedSubjectId) || subjectsSummary[0];

  const attended = currentSubject?.attended || 0;
  const total = currentSubject?.total || 0;
  const currentPct = currentSubject?.percentage || 0;

  // Projected math
  const projectedAttended = attended + Number(extraAttended);
  const projectedTotal = total + Number(extraTotal);
  const projectedPct =
    projectedTotal > 0 ? Math.round((projectedAttended / projectedTotal) * 100) : 0;

  const minRequiredPct = 75;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-gray-900 flex items-center">
          <Calculator className="w-7 h-7 text-indigo-600 mr-2.5" />
          Attendance "What-If" Calculator
        </h1>
        <p className="text-sm text-gray-500">
          Simulate future attendance, anticipate shortage risks, and plan exam eligibility with 100% precision.
        </p>
      </div>

      {/* Select Subject */}
      <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
            Choose Subject to Simulate
          </label>
          <select
            value={selectedSubjectId}
            onChange={(e) => setSelectedSubjectId(e.target.value)}
            className="input-field text-base font-semibold py-2 max-w-md"
          >
            {subjectsSummary.map((sub) => (
              <option key={sub.subjectId} value={sub.subjectId}>
                {sub.subjectCode} - {sub.subjectName} ({sub.percentage}%)
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-3">
          <div className="text-right">
            <p className="text-xs text-gray-500">Current Standing</p>
            <p className="text-lg font-black text-gray-900">{currentPct}%</p>
          </div>
          <PercentageRing percentage={currentPct} size={50} strokeWidth={5} />
        </div>
      </div>

      {/* Analytics Card */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Current State card */}
        <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-bold text-gray-800">Current Status & Thresholds</h3>
              <StatusBadge status={currentSubject.attendanceStatus} />
            </div>

            <div className="grid grid-cols-2 gap-4 my-5 text-center">
              <div className="bg-gray-50 p-4 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">Attended Classes</p>
                <p className="text-2xl font-black text-indigo-600 mt-1">{attended}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-xl">
                <p className="text-xs text-gray-500 font-medium">Total Classes Held</p>
                <p className="text-2xl font-black text-gray-800 mt-1">{total}</p>
              </div>
            </div>

            <div className="space-y-3">
              {currentPct >= minRequiredPct ? (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-start space-x-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-sm">You are in the Safe Zone!</p>
                    <p className="mt-0.5">
                      You can safely miss up to{' '}
                      <strong className="text-emerald-700 text-sm">{currentSubject.canMiss}</strong> upcoming
                      class{currentSubject.canMiss === 1 ? '' : 'es'} without dropping below 75%.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold text-sm">Attendance Deficit Warning!</p>
                    <p className="mt-0.5">
                      You must attend the next{' '}
                      <strong className="text-rose-700 text-sm">{currentSubject.classesNeeded}</strong>{' '}
                      consecutive class{currentSubject.classesNeeded === 1 ? '' : 'es'} to regain the 75% minimum threshold.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="text-[11px] text-gray-400 mt-4 pt-3 border-t border-gray-100 flex items-center">
            <HelpCircle className="w-3.5 h-3.5 mr-1" />
            University rule: Attendance below 75% may result in semester exam debarment.
          </div>
        </div>

        {/* Projection Simulator Card */}
        <div className="bg-gradient-to-br from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 rounded-2xl shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-indigo-700/60 pb-3">
              <h3 className="font-bold text-white flex items-center">
                <Sparkles className="w-4 h-4 text-indigo-300 mr-2" />
                Live Projection Simulator
              </h3>
              <span className="text-xs bg-indigo-500/30 text-indigo-200 px-2.5 py-0.5 rounded-full font-mono">
                Interactive
              </span>
            </div>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-indigo-200 mb-1 font-semibold">
                  How many upcoming classes will take place?
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min="1"
                    max="50"
                    value={extraTotal}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setExtraTotal(val);
                      if (extraAttended > val) setExtraAttended(val);
                    }}
                    className="w-full accent-indigo-400 cursor-pointer"
                  />
                  <span className="font-mono text-base font-bold text-indigo-300 w-8 text-right">
                    {extraTotal}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs text-indigo-200 mb-1 font-semibold">
                  How many of them will you attend?
                </label>
                <div className="flex items-center space-x-3">
                  <input
                    type="range"
                    min="0"
                    max={extraTotal}
                    value={extraAttended}
                    onChange={(e) => setExtraAttended(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <span className="font-mono text-base font-bold text-emerald-300 w-8 text-right">
                    {extraAttended}
                  </span>
                </div>
              </div>

              <div className="bg-white/10 backdrop-blur-md rounded-xl p-4 mt-6 flex items-center justify-between border border-white/10">
                <div>
                  <p className="text-xs text-indigo-200">Projected Attendance</p>
                  <p className="text-3xl font-black text-white mt-1">{projectedPct}%</p>
                  <p className="text-[11px] text-indigo-300 mt-1">
                    {projectedAttended} of {projectedTotal} total classes
                  </p>
                </div>
                <div className="text-right">
                  <span
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold ${
                      projectedPct >= 75
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                        : projectedPct >= 65
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                    }`}
                  >
                    {projectedPct >= 75 ? 'Safe Standing' : projectedPct >= 65 ? 'Warning Status' : 'Shortage Alert'}
                  </span>
                  <p className="text-[11px] text-indigo-200 mt-2">
                    Net Change: {projectedPct >= currentPct ? `+${projectedPct - currentPct}%` : `${projectedPct - currentPct}%`}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-indigo-300 mt-4 text-center">
            Adjust the sliders to test various scenarios throughout your semester.
          </p>
        </div>
      </div>
    </div>
  );
};

export default WhatIfCalculator;

