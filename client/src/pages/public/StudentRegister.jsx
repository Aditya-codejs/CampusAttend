import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Loader2 } from 'lucide-react';
import { authAPI, academicAPI } from '../../services/api';
import toast from 'react-hot-toast';

const StudentRegister = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState([]);
  const [sections, setSections] = useState([]);
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    rollNumber: '', courseId: '', sectionId: '', academicYear: '', phone: '',
  });

  useEffect(() => {
    academicAPI.getCourses().then((r) => setCourses(r.data.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.courseId) {
      academicAPI.getSections({ courseId: form.courseId }).then((r) => setSections(r.data.data || [])).catch(() => {});
    }
  }, [form.courseId]);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters');
    setLoading(true);
    try {
      await authAPI.registerStudent({
        name: form.name, email: form.email, password: form.password,
        rollNumber: form.rollNumber, courseId: form.courseId || undefined,
        sectionId: form.sectionId || undefined, academicYear: form.academicYear, phone: form.phone,
      });
      toast.success('Registration successful! Please log in.');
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
          <h1 className="text-2xl font-bold text-gray-900">Student Registration</h1>
        </div>

        <div className="card shadow-lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="student-name" className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                <input id="student-name" type="text" required value={form.name} onChange={(e) => set('name', e.target.value)} className="input-field" placeholder="John Doe" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="student-email" className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                <input id="student-email" type="email" required value={form.email} onChange={(e) => set('email', e.target.value)} className="input-field" placeholder="john@college.edu" />
              </div>
              <div>
                <label htmlFor="student-password" className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                <input id="student-password" type="password" required value={form.password} onChange={(e) => set('password', e.target.value)} className="input-field" placeholder="••••••••" />
              </div>
              <div>
                <label htmlFor="student-confirm-password" className="block text-sm font-medium text-gray-700 mb-1">Confirm Password *</label>
                <input id="student-confirm-password" type="password" required value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} className="input-field" placeholder="••••••••" />
              </div>
              <div>
                <label htmlFor="student-roll-number" className="block text-sm font-medium text-gray-700 mb-1">Roll Number</label>
                <input id="student-roll-number" type="text" value={form.rollNumber} onChange={(e) => set('rollNumber', e.target.value)} className="input-field" placeholder="CS21001" />
              </div>
              <div>
                <label htmlFor="student-academic-year" className="block text-sm font-medium text-gray-700 mb-1">Academic Year</label>
                <input id="student-academic-year" type="text" value={form.academicYear} onChange={(e) => set('academicYear', e.target.value)} className="input-field" placeholder="2024-25" />
              </div>
              <div>
                <label htmlFor="student-course" className="block text-sm font-medium text-gray-700 mb-1">Course</label>
                <select id="student-course" value={form.courseId} onChange={(e) => set('courseId', e.target.value)} className="input-field">
                  <option value="">Select course</option>
                  {courses.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="student-section" className="block text-sm font-medium text-gray-700 mb-1">Section</label>
                <select id="student-section" value={form.sectionId} onChange={(e) => set('sectionId', e.target.value)} className="input-field" disabled={!form.courseId}>
                  <option value="">Select section</option>
                  {sections.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="student-phone" className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                <input id="student-phone" type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} className="input-field" placeholder="+91 9876543210" />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Registering...' : 'Register as Student'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6 pt-6 border-t border-gray-100">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-600 font-medium hover:text-indigo-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default StudentRegister;
