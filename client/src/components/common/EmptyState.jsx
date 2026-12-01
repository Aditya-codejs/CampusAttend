import React from 'react';
import { InboxIcon } from 'lucide-react';

const EmptyState = ({ title = 'No data found', description = '', icon: Icon = InboxIcon }) => (
  <div className="flex flex-col items-center justify-center py-12 text-center">
    <div className="p-4 bg-gray-100 rounded-full mb-4">
      <Icon className="h-8 w-8 text-gray-400" />
    </div>
    <h3 className="text-base font-semibold text-gray-700">{title}</h3>
    {description && <p className="mt-1 text-sm text-gray-500 max-w-sm">{description}</p>}
  </div>
);

export default EmptyState;
