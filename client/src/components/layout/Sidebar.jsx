import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { X, GraduationCap } from 'lucide-react';

const studentLinks = [
  { to: '/student', label: 'Dashboard', icon: '🏠' },
  { to: '/student/attendance', label: 'My Attendance', icon: '📊' },
  { to: '/student/leaves', label: 'Leave Requests', icon: '📋' },
  { to: '/student/whatif', label: 'What-If Calculator', icon: '🧮' },
  { to: '/student/reports', label: 'Reports', icon: '📄' },
  { to: '/student/profile', label: 'Profile', icon: '👤' },
];

const facultyLinks = [
  { to: '/faculty', label: 'Dashboard', icon: '🏠' },
  { to: '/faculty/mark-attendance', label: 'Mark Attendance', icon: '✅' },
  { to: '/faculty/requests', label: 'Requests', icon: '📋' },
  { to: '/faculty/reports', label: 'Reports', icon: '📄' },
  { to: '/faculty/profile', label: 'Profile', icon: '👤' },
];

const adminLinks = [
  { to: '/admin', label: 'Dashboard', icon: '🏠' },
  { to: '/admin/faculty-approvals', label: 'Faculty Approvals', icon: '✅' },
  { to: '/admin/users', label: 'User Management', icon: '👥' },
  { to: '/admin/attendance', label: 'Attendance Registry', icon: '📊' },
  { to: '/admin/academic-setup', label: 'Academic Setup', icon: '🎓' },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: '🔍' },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { user } = useAuth();

  const links = user?.role === 'student' ? studentLinks
    : user?.role === 'faculty' ? facultyLinks
    : adminLinks;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-full w-64 bg-white border-r border-gray-200 z-40 transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-600 rounded-lg">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <span className="font-bold text-gray-900">CampusAttend</span>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-gray-100 rounded-lg lg:hidden">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* User info */}
        <div className="p-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-100 rounded-full flex items-center justify-center">
              <span className="text-indigo-700 font-semibold text-sm">
                {user?.name?.[0]?.toUpperCase()}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-gray-800 truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1 overflow-y-auto h-[calc(100vh-160px)]">
          {links.map(({ to, label, icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to.split('/').length === 2}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                ${isActive
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`
              }
            >
              <span className="text-base">{icon}</span>
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
};

export default Sidebar;
