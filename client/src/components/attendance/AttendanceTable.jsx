import React from 'react';
import StatusBadge from '../common/StatusBadge';
import { format } from 'date-fns';

const AttendanceTable = ({ records, showStudent = false }) => {
  if (!records || records.length === 0) {
    return <p className="text-center text-gray-500 py-8">No attendance records found.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
            {showStudent && (
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Student</th>
            )}
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Remarks</th>
          </tr>
        </thead>
        <tbody className="bg-white divide-y divide-gray-100">
          {records.map((rec, idx) => (
            <tr key={rec._id || idx} className="hover:bg-gray-50 transition-colors">
              <td className="px-4 py-3 text-sm text-gray-700">
                {rec.date ? format(new Date(rec.date), 'dd MMM yyyy') : '-'}
              </td>
              {showStudent && (
                <td className="px-4 py-3 text-sm">
                  <p className="font-medium text-gray-900">{rec.student?.name || '-'}</p>
                  <p className="text-gray-500">{rec.student?.rollNumber || ''}</p>
                </td>
              )}
              <td className="px-4 py-3 text-sm text-gray-700">
                {rec.subject?.name || '-'} {rec.subject?.code ? `(${rec.subject.code})` : ''}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={rec.status} />
              </td>
              <td className="px-4 py-3 text-sm text-gray-500">{rec.remarks || '-'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AttendanceTable;
