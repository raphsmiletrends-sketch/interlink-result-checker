import React, { useEffect, useState, useCallback } from 'react';
import {
  Search, ChevronRight, Check, X, Eye, Upload,
  AlertCircle, BookOpen, Save, CheckCircle, EyeOff
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Student, Course, Session, Department, Result, Level, Semester } from '../../types';
import { calculateGrade, calculateGPA, getClassification, getGradeColor } from '../../lib/grading';
import Modal from '../../components/ui/Modal';

type StudentWithRelations = Student & { departments?: Department };

type ResultEntry = {
  course: Course;
  resultId: string | null;
  score: string;
  grade: string;
  gradePoint: number;
  qualityPoint: number;
};

const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];
const SEMESTERS: Semester[] = ['First', 'Second'];

export default function AdminResults() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [students, setStudents] = useState<StudentWithRelations[]>([]);
  const [filterSession, setFilterSession] = useState('');
  const [filterLevel, setFilterLevel] = useState<Level>('ND1');
  const [filterSemester, setFilterSemester] = useState<Semester>('First');
  const [filterDept, setFilterDept] = useState('');
  const [search, setSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<StudentWithRelations | null>(null);
  const [entries, setEntries] = useState<ResultEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => { loadInit(); }, []);
  useEffect(() => { if (sessions.length > 0 && !filterSession) setFilterSession(sessions.find(s => s.is_current)?.id || sessions[0]?.id || ''); }, [sessions]);
  useEffect(() => { loadStudents(); }, [filterDept, filterLevel]);

  const loadInit = async () => {
    const [{ data: sess }, { data: depts }] = await Promise.all([
      supabase.from('sessions').select('*').order('name', { ascending: false }),
      supabase.from('departments').select('*').eq('status', 'active').order('name'),
    ]);
    setSessions(sess || []);
    setDepartments(depts || []);
    setLoadingStudents(false);
  };

  const loadStudents = async () => {
    setLoadingStudents(true);
    let q = supabase.from('students').select('*, departments(*)').eq('level', filterLevel);
    if (filterDept) q = q.eq('department_id', filterDept);
    const { data } = await q.order('full_name');
    setStudents((data as StudentWithRelations[]) || []);
    setLoadingStudents(false);
  };

  const filteredStudents = students.filter(s => {
    const q = search.toLowerCase();
    return !q || s.full_name.toLowerCase().includes(q) || s.matric_number.toLowerCase().includes(q);
  });

  const selectStudent = async (student: StudentWithRelations) => {
    if (!filterSession) { setMessage({ type: 'error', text: 'Please select a session first.' }); return; }
    setSelectedStudent(student);
    setLoading(true);
    setEntries([]);

    // Load courses for this department/level/semester
    let courseQuery = supabase.from('courses').select('*').eq('level', filterLevel).eq('semester', filterSemester);
    if (student.department_id) courseQuery = courseQuery.eq('department_id', student.department_id);
    const { data: courses } = await courseQuery.order('code');

    // Load existing results
    const { data: existingResults } = await supabase
      .from('results')
      .select('*')
      .eq('student_id', student.id)
      .eq('session_id', filterSession)
      .eq('level', filterLevel)
      .eq('semester', filterSemester);

    const resultMap: Record<string, Result> = {};
    (existingResults || []).forEach((r: Result) => { resultMap[r.course_id] = r; });

    const newEntries: ResultEntry[] = (courses || []).map((course: Course) => {
      const existing = resultMap[course.id];
      const score = existing?.score != null ? String(existing.score) : '';
      const gradeInfo = score !== '' ? calculateGrade(parseFloat(score)) : { grade: '—', gradePoint: 0 };
      return {
        course,
        resultId: existing?.id || null,
        score,
        grade: gradeInfo.grade,
        gradePoint: gradeInfo.gradePoint,
        qualityPoint: score !== '' ? Math.round(gradeInfo.gradePoint * course.credit_units * 100) / 100 : 0,
      };
    });

    setEntries(newEntries);
    setLoading(false);
  };

  const updateScore = (idx: number, value: string) => {
    setEntries(prev => {
      const updated = [...prev];
      const entry = { ...updated[idx] };
      entry.score = value;
      const numScore = parseFloat(value);
      if (!isNaN(numScore) && value !== '') {
        const clamped = Math.min(100, Math.max(0, numScore));
        const { grade, gradePoint } = calculateGrade(clamped);
        entry.grade = grade;
        entry.gradePoint = gradePoint;
        entry.qualityPoint = Math.round(gradePoint * entry.course.credit_units * 100) / 100;
      } else {
        entry.grade = '—';
        entry.gradePoint = 0;
        entry.qualityPoint = 0;
      }
      updated[idx] = entry;
      return updated;
    });
  };

  const getGPA = () => {
    const validEntries = entries.filter(e => e.score !== '' && !isNaN(parseFloat(e.score)));
    if (validEntries.length === 0) return 0;
    return calculateGPA(validEntries.map(e => ({ creditUnits: e.course.credit_units, gradePoint: e.gradePoint })));
  };

  const saveResults = async (publish = false) => {
    if (!selectedStudent || !filterSession) return;
    setSaving(true); setMessage(null);

    const validEntries = entries.filter(e => e.score !== '' && !isNaN(parseFloat(e.score)));

    for (const entry of validEntries) {
      const score = parseFloat(entry.score);
      const { grade, gradePoint } = calculateGrade(score);
      const qualityPoint = Math.round(gradePoint * entry.course.credit_units * 100) / 100;

      const payload = {
        student_id: selectedStudent.id,
        course_id: entry.course.id,
        session_id: filterSession,
        level: filterLevel,
        semester: filterSemester,
        score,
        grade,
        grade_point: gradePoint,
        quality_point: qualityPoint,
        is_approved: true,
        is_published: publish,
      };

      if (entry.resultId) {
        await supabase.from('results').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', entry.resultId);
      } else {
        await supabase.from('results').insert(payload);
      }
    }

    // Recalculate GPA
    if (validEntries.length > 0) {
      const gpa = calculateGPA(validEntries.map(e => ({ creditUnits: e.course.credit_units, gradePoint: e.gradePoint })));
      const totalCredit = validEntries.reduce((s, e) => s + e.course.credit_units, 0);
      const totalPassed = validEntries.filter(e => e.gradePoint > 0).reduce((s, e) => s + e.course.credit_units, 0);
      const totalQP = validEntries.reduce((s, e) => s + e.qualityPoint, 0);

      await supabase.from('gpa_records').upsert({
        student_id: selectedStudent.id,
        session_id: filterSession,
        level: filterLevel,
        semester: filterSemester,
        total_credit_registered: totalCredit,
        total_credit_passed: totalPassed,
        total_quality_points: totalQP,
        gpa,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'student_id,session_id,level,semester' });

      // Recalculate CGPA from all GPA records
      const { data: allGpa } = await supabase.from('gpa_records').select('*').eq('student_id', selectedStudent.id);
      if (allGpa && allGpa.length > 0) {
        const totalAllCredit = allGpa.reduce((s: number, g: any) => s + g.total_credit_registered, 0);
        const totalAllQP = allGpa.reduce((s: number, g: any) => s + g.total_quality_points, 0);
        const cgpa = totalAllCredit > 0 ? Math.round((totalAllQP / totalAllCredit) * 100) / 100 : 0;
        const classification = getClassification(cgpa);

        await supabase.from('cgpa_records').upsert({
          student_id: selectedStudent.id,
          total_credit_units: totalAllCredit,
          total_quality_points: totalAllQP,
          cgpa,
          classification,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'student_id' });
      }
    }

    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('activity_logs').insert({
      admin_email: user?.email,
      action: `${publish ? 'Published' : 'Saved'} results for ${selectedStudent.full_name} (${filterLevel} ${filterSemester} Semester)`,
      entity_type: 'result',
    });

    setSaving(false);
    setMessage({ type: 'success', text: publish ? 'Results published successfully!' : 'Results saved successfully!' });
    selectStudent(selectedStudent);
  };

  const togglePublish = async (publish: boolean) => {
    if (!selectedStudent || !filterSession) return;
    setSaving(true);
    await supabase.from('results')
      .update({ is_published: publish, is_approved: true })
      .eq('student_id', selectedStudent.id)
      .eq('session_id', filterSession)
      .eq('level', filterLevel)
      .eq('semester', filterSemester);
    setSaving(false);
    setMessage({ type: 'success', text: publish ? 'Results published.' : 'Results unpublished.' });
    selectStudent(selectedStudent);
  };

  const gpa = getGPA();

  return (
    <div className="flex flex-col lg:flex-row gap-5 h-full">
      {/* Left Panel - Student Selector */}
      <div className="lg:w-72 xl:w-80 flex-shrink-0">
        <div className="card p-5 sticky top-0">
          <h2 className="font-semibold text-gray-900 mb-4">Select Student</h2>

          {/* Filters */}
          <div className="space-y-3 mb-4">
            <select value={filterSession} onChange={(e) => setFilterSession(e.target.value)} className="input-field text-sm">
              <option value="">Select Session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.name}{s.is_current ? ' (Current)' : ''}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={filterLevel} onChange={(e) => { setFilterLevel(e.target.value as Level); setSelectedStudent(null); setEntries([]); }} className="input-field text-sm">
                {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <select value={filterSemester} onChange={(e) => { setFilterSemester(e.target.value as Semester); setSelectedStudent(null); setEntries([]); }} className="input-field text-sm">
                {SEMESTERS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field text-sm">
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <div className="relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="text" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-9 text-sm" />
            </div>
          </div>

          {/* Student List */}
          <div className="space-y-1 max-h-80 overflow-y-auto scrollbar-thin">
            {loadingStudents ? (
              <p className="text-center py-6 text-gray-400 text-sm">Loading students...</p>
            ) : filteredStudents.length === 0 ? (
              <p className="text-center py-6 text-gray-400 text-sm">No students found.</p>
            ) : filteredStudents.map((s) => (
              <button
                key={s.id}
                onClick={() => selectStudent(s)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all text-sm ${
                  selectedStudent?.id === s.id
                    ? 'bg-[#1a2e5a] text-white'
                    : 'hover:bg-gray-50 text-gray-700'
                }`}
              >
                <p className="font-medium truncate">{s.full_name}</p>
                <p className={`text-xs font-mono ${selectedStudent?.id === s.id ? 'text-white/70' : 'text-gray-400'}`}>{s.matric_number}</p>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Result Entry */}
      <div className="flex-1 min-w-0">
        {!selectedStudent ? (
          <div className="card p-12 text-center">
            <BookOpen size={40} className="text-gray-200 mx-auto mb-4" />
            <h3 className="font-semibold text-gray-500 mb-2">No Student Selected</h3>
            <p className="text-gray-400 text-sm">Select a session, level, and semester on the left, then click a student to enter their results.</p>
          </div>
        ) : (
          <div className="card p-6">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
              <div>
                <h2 className="font-bold text-gray-900 text-lg">{selectedStudent.full_name}</h2>
                <p className="text-gray-500 text-sm font-mono">{selectedStudent.matric_number}</p>
                <p className="text-gray-500 text-xs mt-0.5">{selectedStudent.departments?.name} · {filterLevel} · {filterSemester} Semester</p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => togglePublish(false)}
                  disabled={saving}
                  className="btn-secondary flex items-center gap-2 text-sm py-2"
                >
                  <EyeOff size={14} /> Unpublish
                </button>
                <button
                  onClick={() => saveResults(false)}
                  disabled={saving}
                  className="btn-secondary flex items-center gap-2 text-sm py-2"
                >
                  <Save size={14} /> Save Draft
                </button>
                <button
                  onClick={() => saveResults(true)}
                  disabled={saving}
                  className="btn-primary flex items-center gap-2 text-sm py-2"
                >
                  {saving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Eye size={14} />}
                  Save & Publish
                </button>
              </div>
            </div>

            {message && (
              <div className={`flex items-center gap-2 px-4 py-3 rounded-xl mb-4 text-sm ${message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                {message.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
                {message.text}
              </div>
            )}

            {loading ? (
              <div className="text-center py-12 text-gray-400">Loading courses...</div>
            ) : entries.length === 0 ? (
              <div className="text-center py-12 text-gray-400">No courses registered for this student's department, level, and semester.</div>
            ) : (
              <>
                {/* Result Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-100">
                        <th className="text-left py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Code</th>
                        <th className="text-left py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Course Title</th>
                        <th className="text-center py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-14">Units</th>
                        <th className="text-center py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-24">Score (%)</th>
                        <th className="text-center py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-16">Grade</th>
                        <th className="text-center py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-16">GP</th>
                        <th className="text-center py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide w-16">QP</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((entry, idx) => (
                        <tr key={entry.course.id} className="border-b border-gray-50 hover:bg-gray-50/30">
                          <td className="py-2.5 pr-3">
                            <span className="font-mono text-xs font-bold text-[#1a2e5a]">{entry.course.code}</span>
                          </td>
                          <td className="py-2.5 pr-3 text-gray-700">{entry.course.title}</td>
                          <td className="py-2.5 text-center text-gray-600">{entry.course.credit_units}</td>
                          <td className="py-2.5 text-center">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={entry.score}
                              onChange={(e) => updateScore(idx, e.target.value)}
                              placeholder="—"
                              className="w-20 text-center border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#1a2e5a]/20 focus:border-[#1a2e5a] transition-all"
                            />
                          </td>
                          <td className={`py-2.5 text-center font-semibold text-sm ${getGradeColor(entry.grade)}`}>
                            {entry.grade}
                          </td>
                          <td className="py-2.5 text-center text-gray-600 text-sm">
                            {entry.score !== '' ? entry.gradePoint.toFixed(2) : '—'}
                          </td>
                          <td className="py-2.5 text-center text-gray-600 text-sm">
                            {entry.score !== '' ? entry.qualityPoint.toFixed(2) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Summary */}
                <div className="mt-5 bg-[#1a2e5a]/5 rounded-xl p-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Total Credit Units</p>
                      <p className="font-bold text-gray-900">{entries.reduce((s, e) => s + e.course.credit_units, 0)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Total Quality Points</p>
                      <p className="font-bold text-gray-900">{entries.reduce((s, e) => s + e.qualityPoint, 0).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Semester GPA</p>
                      <p className="font-bold text-[#1a2e5a] text-lg">{gpa.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 mb-0.5">Classification</p>
                      <p className="font-bold text-[#c9a227] text-sm">{gpa > 0 ? getClassification(gpa) : '—'}</p>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
