import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { authAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { User, Lock, Mail, Phone, BookOpen, Hash, Calendar, Shield, Save } from 'lucide-react';

const StudentProfile = () => {
  const { user, updateUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPassword, setChangingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    try {
      setSavingProfile(true);
      const res = await authAPI.updateProfile(profileData);
      updateUser(res.data.data);
      showSuccess('Profile information updated');
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwords.newPassword !== passwords.confirmPassword) {
      showError('New passwords do not match');
      return;
    }
    if (passwords.newPassword.length < 6) {
      showError('Password must be at least 6 characters long');
      return;
    }
    try {
      setChangingPassword(true);
      await authAPI.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      showSuccess('Password updated successfully');
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to update password');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-gray-900">Account & Profile Settings</h1>
        <p className="text-sm text-gray-500">Manage your contact details, security, and enrollment profile</p>
      </div>

      {/* Academic Details Summary */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h2 className="text-sm font-bold uppercase tracking-wider text-gray-400 mb-4 flex items-center">
          <Shield className="w-4 h-4 mr-2 text-indigo-600" /> Academic Enrollment Record
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 bg-gray-50 rounded-xl">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Roll Number</span>
            <p className="font-mono font-bold text-gray-900 text-sm mt-0.5">{user?.rollNumber || 'N/A'}</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Course</span>
            <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.course?.name || 'Assigned Course'}</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Section</span>
            <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.section?.name || 'Section A'}</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Academic Year</span>
            <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.academicYear || '2024-2025'}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal Details */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
            <User className="w-5 h-5 text-indigo-600 mr-2" /> Personal Information
          </h2>

          <form onSubmit={handleProfileSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={profileData.name}
                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                className="input-field text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="input-field text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                />
              </div>
              <p className="text-[11px] text-gray-400 mt-1">Official email is managed by your administrator.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Phone Number</label>
              <input
                type="tel"
                placeholder="+91 98765 43210"
                value={profileData.phone}
                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                className="input-field text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="btn-primary w-full text-sm flex items-center justify-center font-bold py-2.5"
            >
              <Save className="w-4 h-4 mr-2" />
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </button>
          </form>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center">
            <Lock className="w-5 h-5 text-indigo-600 mr-2" /> Security & Password
          </h2>

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="input-field text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">New Password</label>
              <input
                type="password"
                required
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="input-field text-sm"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={passwords.confirmPassword}
                onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                className="input-field text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={changingPassword}
              className="btn-primary w-full text-sm flex items-center justify-center font-bold py-2.5"
            >
              <Lock className="w-4 h-4 mr-2" />
              {changingPassword ? 'Updating Password...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default StudentProfile;

