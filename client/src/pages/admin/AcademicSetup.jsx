import React, { useState, useEffect } from 'react';
import { academicAPI, adminAPI } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  GraduationCap,
  Building,
  BookOpen,
  Users,
  Calendar,
  Clock,
  Plus,
  Trash2,
  Edit2,
  X,
} from 'lucide-react';

const AcademicSetup = () => {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState('departments');
  const [loading, setLoading] = useState(true);

  // Data states
  const [departments, setDepartments] = useState([]);
  const [courses, setCourses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [sections, setSections] = useState([]);
  const [semesters, setSemesters] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [assignmentForm, setAssignmentForm] = useState({
    facultyId: '',
    sectionIds: [],
    subjectIds: [],
  });

  // Modal states
  const [modalType, setModalType] = useState(null); // 'dept' | 'course' | 'subject' | 'section' | 'semester'
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [deptForm, setDeptForm] = useState({ name: '', code: '', description: '' });
  const [courseForm, setCourseForm] = useState({ name: '', code: '', department: '', duration: 4 });
  const [subjectForm, setSubjectForm] = useState({
    name: '',
    code: '',
    department: '',
    course: '',
    semester: 1,
    credits: 3,
  });
  const [sectionForm, setSectionForm] = useState({
    name: '',
    course: '',
    department: '',
    semester: 1,
    academicYear: '2024-2025',
  });
  const [semesterForm, setSemesterForm] = useState({
    name: '',
    startDate: '',
    endDate: '',
    isCurrent: false,
  });

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [deptRes, courseRes, subRes, secRes, semRes, facultyRes] = await Promise.all([
        academicAPI.getDepartments(),
        academicAPI.getCourses(),
        academicAPI.getSubjects(),
        academicAPI.getSections(),
        academicAPI.getSemesters(),
        adminAPI.getUsers({ role: 'faculty', limit: 100 }),
      ]);
      setDepartments(deptRes.data.data || []);
      setCourses(courseRes.data.data || []);
      setSubjects(subRes.data.data || []);
      setSections(secRes.data.data || []);
      setSemesters(semRes.data.data || []);
      setFaculty(facultyRes.data.data?.users || []);
    } catch (err) {
      showError('Failed to load academic setup data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const handleFacultySelection = (facultyId) => {
    const selectedFaculty = faculty.find((member) => member._id === facultyId);
    setAssignmentForm({
      facultyId,
      sectionIds: selectedFaculty?.assignedSections?.map((section) => section._id) || [],
      subjectIds: selectedFaculty?.assignedSubjects?.map((subject) => subject._id) || [],
    });
  };

  const toggleAssignment = (field, id) => {
    setAssignmentForm((current) => ({
      ...current,
      [field]: current[field].includes(id)
        ? current[field].filter((value) => value !== id)
        : [...current[field], id],
    }));
  };

  const handleSaveFacultyAssignments = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminAPI.updateFacultyAssignments(assignmentForm.facultyId, {
        assignedSectionIds: assignmentForm.sectionIds,
        assignedSubjectIds: assignmentForm.subjectIds,
      });
      showSuccess('Faculty assignments updated');
      await fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to update faculty assignments');
    } finally {
      setSubmitting(false);
    }
  };

  // Creation Handlers
  const handleCreateDept = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicAPI.createDepartment(deptForm);
      showSuccess('Department created');
      setModalType(null);
      setDeptForm({ name: '', code: '', description: '' });
      fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to create department');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicAPI.createCourse(courseForm);
      showSuccess('Course created');
      setModalType(null);
      setCourseForm({ name: '', code: '', department: '', duration: 4 });
      fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to create course');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicAPI.createSubject(subjectForm);
      showSuccess('Subject created');
      setModalType(null);
      setSubjectForm({ name: '', code: '', department: '', course: '', semester: 1, credits: 3 });
      fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to create subject');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicAPI.createSection(sectionForm);
      showSuccess('Section created');
      setModalType(null);
      setSectionForm({ name: '', course: '', department: '', semester: 1, academicYear: '2024-2025' });
      fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to create section');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateSemester = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await academicAPI.createSemester(semesterForm);
      showSuccess('Semester created');
      setModalType(null);
      setSemesterForm({ name: '', startDate: '', endDate: '', isCurrent: false });
      fetchAll();
    } catch (err) {
      showError(err.response?.data?.error || 'Failed to create semester');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 flex items-center">
            <GraduationCap className="w-7 h-7 text-indigo-600 mr-2.5" />
            Academic Setup Manager
          </h1>
          <p className="text-sm text-gray-500">
            Define institutional structures: departments, degree courses, curriculum, and class cohorts
          </p>
        </div>

        {activeTab !== 'facultyAssignments' && <button
          onClick={() => {
            if (activeTab === 'departments') setModalType('dept');
            if (activeTab === 'courses') setModalType('course');
            if (activeTab === 'subjects') setModalType('subject');
            if (activeTab === 'sections') setModalType('section');
            if (activeTab === 'semesters') setModalType('semester');
          }}
          className="btn-primary text-xs font-bold py-2.5 px-4 flex items-center shadow-md self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          Add {activeTab.slice(0, -1)}
        </button>}
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 overflow-x-auto space-x-6 text-sm font-bold text-gray-500">
        {[
          { key: 'departments', label: `Departments (${departments.length})`, icon: Building },
          { key: 'courses', label: `Courses (${courses.length})`, icon: GraduationCap },
          { key: 'subjects', label: `Subjects (${subjects.length})`, icon: BookOpen },
          { key: 'sections', label: `Sections (${sections.length})`, icon: Users },
          { key: 'semesters', label: `Semesters (${semesters.length})`, icon: Calendar },
          { key: 'facultyAssignments', label: `Faculty Assignments (${faculty.length})`, icon: Users },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 flex items-center space-x-2 border-b-2 transition whitespace-nowrap ${
                activeTab === tab.key
                  ? 'border-indigo-600 text-indigo-600'
                  : 'border-transparent hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        {/* Departments Panel */}
        {activeTab === 'departments' && (
          <div className="divide-y divide-gray-100">
            {departments.length === 0 ? (
              <p className="p-12 text-center text-gray-500 text-sm">No departments created yet.</p>
            ) : (
              departments.map((d) => (
                <div key={d._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {d.code}
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm">{d.name}</h4>
                    </div>
                    {d.description && <p className="text-xs text-gray-500 mt-1">{d.description}</p>}
                  </div>
                  <span className="text-xs text-gray-400">Active</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Courses Panel */}
        {activeTab === 'courses' && (
          <div className="divide-y divide-gray-100">
            {courses.length === 0 ? (
              <p className="p-12 text-center text-gray-500 text-sm">No courses created yet.</p>
            ) : (
              courses.map((c) => (
                <div key={c._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {c.code}
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm">{c.name}</h4>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Dept: {c.department?.name || 'Assigned'} • Duration: {c.duration} Years
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">Active Program</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Subjects Panel */}
        {activeTab === 'subjects' && (
          <div className="divide-y divide-gray-100">
            {subjects.length === 0 ? (
              <p className="p-12 text-center text-gray-500 text-sm">No subjects created yet.</p>
            ) : (
              subjects.map((s) => (
                <div key={s._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {s.code}
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm">{s.name}</h4>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      Course: {s.course?.name || 'Degree'} • Sem: {s.semester} • Credits: {s.credits}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">Curriculum Core</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Sections Panel */}
        {activeTab === 'sections' && (
          <div className="divide-y divide-gray-100">
            {sections.length === 0 ? (
              <p className="p-12 text-center text-gray-500 text-sm">No sections created yet.</p>
            ) : (
              sections.map((sec) => (
                <div key={sec._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        Sem {sec.semester}
                      </span>
                      <h4 className="font-bold text-gray-900 text-sm">{sec.name}</h4>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {sec.course?.name} ({sec.department?.name}) • Year: {sec.academicYear} • Enrolled:{' '}
                      <strong className="text-gray-800">{sec.students?.length || 0} students</strong>
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">Cohort</span>
                </div>
              ))
            )}
          </div>
        )}

        {/* Semesters Panel */}
        {activeTab === 'semesters' && (
          <div className="divide-y divide-gray-100">
            {semesters.length === 0 ? (
              <p className="p-12 text-center text-gray-500 text-sm">No semesters created yet.</p>
            ) : (
              semesters.map((sem) => (
                <div key={sem._id} className="p-4 flex items-center justify-between hover:bg-gray-50">
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-gray-900 text-sm">{sem.name}</h4>
                      {sem.isCurrent && (
                        <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded">
                          Current Active Semester
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      {new Date(sem.startDate).toLocaleDateString()} to{' '}
                      {new Date(sem.endDate).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-xs text-gray-400">Term</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'facultyAssignments' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 p-5">
            <form onSubmit={handleSaveFacultyAssignments} className="space-y-5">
              <div>
                <h3 className="text-lg font-bold text-gray-900">Assign Faculty Classes</h3>
                <p className="text-sm text-gray-500 mt-1">
                  Faculty can only view and record attendance for their assigned sections and subjects.
                </p>
              </div>

              <div>
                <label htmlFor="assignment-faculty" className="block text-xs font-semibold text-gray-700 mb-1">
                  Faculty Member
                </label>
                <select
                  id="assignment-faculty"
                  required
                  value={assignmentForm.facultyId}
                  onChange={(e) => handleFacultySelection(e.target.value)}
                  className="input-field text-sm"
                >
                  <option value="">Select faculty</option>
                  {faculty.map((member) => (
                    <option key={member._id} value={member._id}>{member.name} ({member.email})</option>
                  ))}
                </select>
              </div>

              <fieldset disabled={!assignmentForm.facultyId} className="space-y-2">
                <legend className="block text-xs font-semibold text-gray-700 mb-2">Assigned Sections</legend>
                {sections.length === 0 ? (
                  <p className="text-sm text-gray-500">Create a section before assigning faculty.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {sections.map((section) => (
                      <label key={section._id} className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-sm">
                        <input
                          type="checkbox"
                          checked={assignmentForm.sectionIds.includes(section._id)}
                          onChange={() => toggleAssignment('sectionIds', section._id)}
                        />
                        {section.name}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              <fieldset disabled={!assignmentForm.facultyId} className="space-y-2">
                <legend className="block text-xs font-semibold text-gray-700 mb-2">Assigned Subjects</legend>
                {subjects.length === 0 ? (
                  <p className="text-sm text-gray-500">Create a subject before assigning faculty.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {subjects.map((subject) => (
                      <label key={subject._id} className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-sm">
                        <input
                          type="checkbox"
                          checked={assignmentForm.subjectIds.includes(subject._id)}
                          onChange={() => toggleAssignment('subjectIds', subject._id)}
                        />
                        {subject.code} - {subject.name}
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>

              <button
                type="submit"
                disabled={submitting || !assignmentForm.facultyId}
                className="btn-primary text-sm font-bold disabled:opacity-50"
              >
                {submitting ? 'Saving Assignments...' : 'Save Faculty Assignments'}
              </button>
            </form>

            <div className="space-y-3">
              <h3 className="text-lg font-bold text-gray-900">Current Assignments</h3>
              {faculty.length === 0 ? (
                <p className="rounded-xl bg-gray-50 p-5 text-sm text-gray-500">No faculty accounts found.</p>
              ) : (
                faculty.map((member) => (
                  <div key={member._id} className="rounded-xl border border-gray-200 p-4">
                    <p className="font-semibold text-gray-900">{member.name}</p>
                    <p className="text-xs text-gray-500">{member.email}</p>
                    <p className="mt-2 text-xs text-gray-700">
                      Sections: {member.assignedSections?.map((section) => section.name).join(', ') || 'None'}
                    </p>
                    <p className="mt-1 text-xs text-gray-700">
                      Subjects: {member.assignedSubjects?.map((subject) => subject.code).join(', ') || 'None'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Creation Modals */}
      {modalType === 'dept' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add Department</h3>
            <form onSubmit={handleCreateDept} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Department Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Computer Science & Engineering"
                  value={deptForm.name}
                  onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CSE"
                  value={deptForm.code}
                  onChange={(e) => setDeptForm({ ...deptForm, code: e.target.value.toUpperCase() })}
                  className="input-field text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Description (Optional)</label>
                <input
                  type="text"
                  value={deptForm.description}
                  onChange={(e) => setDeptForm({ ...deptForm, description: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm font-bold">
                  {submitting ? 'Creating...' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalType === 'course' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add Course / Degree</h3>
            <form onSubmit={handleCreateCourse} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Course Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. B.Tech Computer Science"
                  value={courseForm.name}
                  onChange={(e) => setCourseForm({ ...courseForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BT-CSE"
                  value={courseForm.code}
                  onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value.toUpperCase() })}
                  className="input-field text-sm uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                <select
                  required
                  value={courseForm.department}
                  onChange={(e) => setCourseForm({ ...courseForm, department: e.target.value })}
                  className="input-field text-sm"
                >
                  <option value="">Select Department</option>
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Duration (Years)</label>
                <input
                  type="number"
                  min="1"
                  max="6"
                  required
                  value={courseForm.duration}
                  onChange={(e) => setCourseForm({ ...courseForm, duration: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm font-bold">
                  {submitting ? 'Creating...' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalType === 'subject' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add Curriculum Subject</h3>
            <form onSubmit={handleCreateSubject} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Subject Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Data Structures and Algorithms"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. CS201"
                  value={subjectForm.code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value.toUpperCase() })}
                  className="input-field text-sm uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                  <select
                    required
                    value={subjectForm.department}
                    onChange={(e) => setSubjectForm({ ...subjectForm, department: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="">Select Dept</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.code}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Course</label>
                  <select
                    required
                    value={subjectForm.course}
                    onChange={(e) => setSubjectForm({ ...subjectForm, course: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="">Select Course</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>{c.code}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Semester</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={subjectForm.semester}
                    onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Credits</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={subjectForm.credits}
                    onChange={(e) => setSubjectForm({ ...subjectForm, credits: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm font-bold">
                  {submitting ? 'Creating...' : 'Save Subject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalType === 'section' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add Class Section</h3>
            <form onSubmit={handleCreateSection} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Section Identifier</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Section A"
                  value={sectionForm.name}
                  onChange={(e) => setSectionForm({ ...sectionForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Course</label>
                  <select
                    required
                    value={sectionForm.course}
                    onChange={(e) => {
                      const cId = e.target.value;
                      const foundCourse = courses.find((c) => c._id === cId);
                      setSectionForm({
                        ...sectionForm,
                        course: cId,
                        department: foundCourse?.department?._id || foundCourse?.department || sectionForm.department,
                      });
                    }}
                    className="input-field text-sm"
                  >
                    <option value="">Select Course</option>
                    {courses.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                  <select
                    required
                    value={sectionForm.department}
                    onChange={(e) => setSectionForm({ ...sectionForm, department: e.target.value })}
                    className="input-field text-sm"
                  >
                    <option value="">Select Dept</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Semester Number</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    required
                    value={sectionForm.semester}
                    onChange={(e) => setSectionForm({ ...sectionForm, semester: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Academic Year</label>
                  <input
                    type="text"
                    required
                    placeholder="2024-2025"
                    value={sectionForm.academicYear}
                    onChange={(e) => setSectionForm({ ...sectionForm, academicYear: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm font-bold">
                  {submitting ? 'Creating...' : 'Save Section'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {modalType === 'semester' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl relative">
            <button onClick={() => setModalType(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-lg font-bold text-gray-900 mb-4">Add Semester Term</h3>
            <form onSubmit={handleCreateSemester} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Semester Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fall 2024 / Spring 2025"
                  value={semesterForm.name}
                  onChange={(e) => setSemesterForm({ ...semesterForm, name: e.target.value })}
                  className="input-field text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={semesterForm.startDate}
                    onChange={(e) => setSemesterForm({ ...semesterForm, startDate: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={semesterForm.endDate}
                    onChange={(e) => setSemesterForm({ ...semesterForm, endDate: e.target.value })}
                    className="input-field text-sm"
                  />
                </div>
              </div>
              <div className="pt-2">
                <label className="flex items-center text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={semesterForm.isCurrent}
                    onChange={(e) => setSemesterForm({ ...semesterForm, isCurrent: e.target.checked })}
                    className="mr-2 rounded text-indigo-600 accent-indigo-600"
                  />
                  Mark as Current Active Semester
                </label>
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setModalType(null)} className="btn-secondary text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary text-sm font-bold">
                  {submitting ? 'Creating...' : 'Save Semester'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicSetup;
