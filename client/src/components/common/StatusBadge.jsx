import React from 'react';

const statusConfig = {
  present: { label: 'Present', className: 'badge-safe' },
  absent: { label: 'Absent', className: 'badge-danger' },
  late: { label: 'Late', className: 'badge-warning' },
  on_leave: { label: 'On Leave', className: 'badge-info' },
  pending: { label: 'Pending', className: 'badge-warning' },
  approved: { label: 'Approved', className: 'badge-safe' },
  rejected: { label: 'Rejected', className: 'badge-danger' },
  safe: { label: 'Safe', className: 'badge-safe' },
  warning: { label: 'Warning', className: 'badge-warning' },
  shortage: { label: 'Shortage', className: 'badge-danger' },
};

const StatusBadge = ({ status }) => {
  const config = statusConfig[status] || { label: status, className: 'badge-info' };
  return <span className={config.className}>{config.label}</span>;
};

export default StatusBadge;
