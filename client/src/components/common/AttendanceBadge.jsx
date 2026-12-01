import React from 'react';

const getColor = (pct) => {
  if (pct >= 75) return { text: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', ring: '#16a34a' };
  if (pct >= 65) return { text: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200', ring: '#d97706' };
  return { text: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', ring: '#dc2626' };
};

const AttendanceBadge = ({ percentage }) => {
  const pct = Math.round(percentage);
  const colors = getColor(pct);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-semibold ${colors.bg} ${colors.text} border ${colors.border}`}>
      {pct}%
    </span>
  );
};

export default AttendanceBadge;
