import React from 'react';

const PercentageRing = ({ percentage, size = 100, strokeWidth = 8 }) => {
  const pct = Math.min(100, Math.max(0, percentage));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (pct / 100) * circumference;

  const color = pct >= 75 ? '#16a34a' : pct >= 65 ? '#d97706' : '#dc2626';
  const bgColor = pct >= 75 ? '#dcfce7' : pct >= 65 ? '#fef9c3' : '#fee2e2';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={bgColor} strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2} cy={size / 2} r={radius}
          fill="none" stroke={color} strokeWidth={strokeWidth}
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" className="transition-all duration-500"
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-lg font-bold" style={{ color }}>{Math.round(pct)}%</span>
      </div>
    </div>
  );
};

export default PercentageRing;
