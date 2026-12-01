import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { authAPI, academicAPI } from '../../services/api';
import toast from 'react-hot-toast';

const FacultyRegister = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '', employeeId: '', departmentId: '', phone: '',
  });

  useEffect(() => {
    academicAPI.getDepartments().then((r) => setDepartments(r.data.data || [])).catch(() => {});
  }, []);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await authAPI.registerFaculty({
        name: form.name, email: form.email, password: form.password,
        employeeId: form.employeeId, departmentId: form.departmentId || undefined, phone: form.phone,
      });
      toast.success('Registration submitted! Waiting for admin approval.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-8 px-4">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 justify-center mb-4">
            <div className="p-2 bg-indigo-600 rounded-xl"><GraduationCap className="h-6 w-6 text-white" /></div>
            <span className="text-2xl font-bold text-gray-900">CampusAttend</span>
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Faculty Registration</h1>
          <p className="text-gray-600 mt-1 text-sm">Your account will be reviewed by the administrator</p>
        </div>

        <div className="card shadow-lg">
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 mb-6">
            <p className="text-sm text-amber-800">⚠️ Faculty registrations require admin approval before you can log in.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="faculty-name" className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input id="faculty-name" type="text" required value={form.name} onChange={(e) => set('name', e.target.value)} className="input-field" placeholder="Dr. Jane Smith" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="faculty-email" className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input id="faculty-email" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} className="input-field" placeholder="faculty@college.edu" />
              </div>
              <div>
                <label htmlFor="faculty-password" className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                <input id="faculty-password" type="password" required value={form.password} onChange={(e) => set('password', e.target.value)} className="input-field" />
              </div>
              <div>
                <label htmlFor="faculty-confirm-password" className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
                <input id="faculty-confirm-password" type="password" required value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} className="input-field" />
              </div>
              <div>
                <label htmlFor="faculty-employee-id" className="block text-sm font-medium text-gray-700 mb-1">Employee ID</label>
                <input id="faculty-employee-id" type="text" value={form.employeeId} onChange={(e) => set('employeeId', e.target.value)} className="input-field" placeholder="EMP001" />
              </div>
              <div>
                <label htmlFor="faculty-department" className="block text-sm font-medium text-gray-700 mb-1">Department</label>
                <select id="faculty-department" value={form.departmentId} onChange={(e) => set('departmentId', e.target.value)} className="input-field">
                  <option value="">Select department</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="faculty-phone" className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input id="faculty-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className="input-field" placeholder="+91 9876543210" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Submitting...' : 'Submit Registration'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6 pt-6 border-t border-gray-100">
            Already approved?{' '}
            <Link to="/login" className="text-indigo-600 font-medium hover:text-indigo-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default FacultyRegister;
