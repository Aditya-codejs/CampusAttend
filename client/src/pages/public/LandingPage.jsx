import React from 'react';
import { Link } from 'react-router-dom';
import { GraduationCap, CheckCircle, BarChart3, Shield, Users, Clock } from 'lucide-react';

const features = [
  { icon: CheckCircle, title: 'Real-time Attendance', desc: 'Mark and track attendance in real-time with instant notifications.' },
  { icon: BarChart3, title: 'Analytics Dashboard', desc: 'Detailed analytics and insights for students, faculty, and admins.' },
  { icon: Shield, title: 'Secure & Reliable', desc: 'Role-based access control with JWT authentication.' },
  { icon: Users, title: 'Multi-role Support', desc: 'Dedicated portals for students, faculty, and administrators.' },
  { icon: Clock, title: 'What-If Calculator', desc: 'Students can predict attendance impact before missing classes.' },
  { icon: GraduationCap, title: 'Academic Setup', desc: 'Complete academic management including departments, courses, and timetables.' },
];

const LandingPage = () => (
  <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
    {/* Header */}
    <header className="bg-white/80 backdrop-blur border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-600 rounded-lg">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-xl text-gray-900">CampusAttend</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="btn-secondary text-sm">Log In</Link>
          <Link to="/register/student" className="btn-primary text-sm">Get Started</Link>
        </div>
      </div>
    </header>

    {/* Hero */}
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16 text-center">
      <div className="inline-flex items-center gap-2 bg-indigo-50 text-indigo-700 text-sm font-medium px-4 py-2 rounded-full mb-6 border border-indigo-200">
        <span>🎓</span> Smart Attendance Management
      </div>
      <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-gray-900 mb-6">
        Streamline Attendance{' '}
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600">
          Effortlessly
        </span>
      </h1>
      <p className="text-xl text-gray-600 max-w-3xl mx-auto mb-10">
        CampusAttend is a comprehensive attendance management system for educational institutions.
        Track, analyze, and manage attendance with ease.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link to="/register/student" className="btn-primary text-base px-8 py-3">
          Register as Student
        </Link>
        <Link to="/register/faculty" className="btn-secondary text-base px-8 py-3">
          Register as Faculty
        </Link>
        <Link to="/login" className="text-indigo-600 hover:text-indigo-700 font-medium text-base flex items-center justify-center">
          Already have an account →
        </Link>
      </div>
    </section>

    {/* Features */}
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center mb-12">
        <h2 className="text-3xl font-bold text-gray-900">Everything you need</h2>
        <p className="text-gray-600 mt-3">Powerful features for every stakeholder</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card hover:shadow-md transition-shadow">
            <div className="p-2 bg-indigo-50 rounded-lg w-fit mb-4">
              <Icon className="h-6 w-6 text-indigo-600" />
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
            <p className="text-gray-600 text-sm">{desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* Stats */}
    <section className="bg-indigo-600 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {[
            { value: '75%', label: 'Min. Attendance Required' },
            { value: '3', label: 'Role Portals' },
            { value: '24hr', label: 'Edit Window' },
            { value: '100%', label: 'Secure & Encrypted' },
          ].map(({ value, label }) => (
            <div key={label}>
              <div className="text-4xl font-extrabold text-white">{value}</div>
              <div className="text-indigo-200 mt-1 text-sm">{label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Footer */}
    <footer className="bg-gray-900 text-gray-400 py-8 text-center text-sm">
      <div className="flex items-center justify-center gap-2 mb-2">
        <GraduationCap className="h-4 w-4 text-indigo-400" />
        <span className="text-white font-medium">CampusAttend</span>
      </div>
      <p>© {new Date().getFullYear()} CampusAttend. All rights reserved.</p>
    </footer>
  </div>
);

export default LandingPage;
