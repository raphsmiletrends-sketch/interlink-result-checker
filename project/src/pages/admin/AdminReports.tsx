import React, { useEffect, useState } from 'react';
import { BarChart3, Download, TrendingUp, Users, BookOpen, Award } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Session, Department, Level, Semester } from '../../types';
import { getClassification } from '../../lib/grading';

const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];
const SEMESTERS: Semester[] = ['First', 'Second'];

export default function AdminReports() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterSession, setFilterSession] = useState('');
  const [filterLevel, setFilterLevel] = useState<Level>('ND1');
  const [filterSemester, setFilterSemester] = useState<Semester>('First');
  const [filterDept, setFilterDept] = useState('');
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  useEffect(() => {
    const load = async () => {
      const [{ data: sess }, { data: depts }] = await Promise.all([
        supabase.from('sessions').select('*').order('name', { ascending: false }),
        supabase.from('departments').select('*').eq('status', 'active').order('name'),
      ]);
      setSessions(sess || []);
      setDepartments(depts || []);
      const curr = (sess || []).find((s: Session) => s.is_current);
      if (curr) setFilterSession(curr.id);
    };
    load();
  }, []);

  const generateReport = async () => {
    if (!filterSession) return;
    setLoading(true);

    let q = supabase.from('gpa_records')
      .select('*, students(full_name, matric_number, department_id, departments(name), programmes(code))')
      .eq('session_id', filterSession)
      .eq('level', filterLevel)
      .eq('semester', filterSemester)
      .order('gpa', { ascending: false });

    if (filterDept) {
      const { data: dept_students } = await supabase.from('students').select('id').eq('department_id', filterDept);
      const ids = (dept_students || []).map((s: any) => s.id);
      if (ids.length > 0) q = q.in('student_id', ids);
    }

    const { data } = await q;
    setReportData(data || []);
    setGenerated(true);
    setLoading(false);
  };

  const exportCSV = () => {
    const session = sessions.find(s => s.id === filterSession);
    const rows = [['Name', 'Matric No.', 'Department', 'Programme', 'Level', 'Semester', 'Session', 'Total Credits', 'Total QP', 'GPA', 'Classification']];
    reportData.forEach((r: any) => {
      rows.push([
        r.students?.full_name, r.students?.matric_number, r.students?.departments?.name,
        r.students?.programmes?.code, r.level, r.semester, session?.name || '',
        r.total_credit_registered, r.total_quality_points.toFixed(2), r.gpa.toFixed(2), getClassification(r.gpa)
      ]);
    });
    const csv = rows.map(row => row.map((c: any) => `"${c ?? ''}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `report_${filterLevel}_${filterSemester}_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const classificationStats = (() => {
    const stats: Record<string, number> = { 'Distinction': 0, 'Upper Credit': 0, 'Lower Credit': 0, 'Pass': 0, 'Probation': 0 };
    reportData.forEach((r: any) => { const c = getClassification(r.gpa); stats[c] = (stats[c] || 0) + 1; });
    return stats;
  })();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
        <p className="text-gray-500 text-sm mt-0.5">Generate academic performance reports</p>
      </div>

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Report Filters</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Session</label>
            <select value={filterSession} onChange={(e) => setFilterSession(e.target.value)} className="input-field text-sm">
              <option value="">Select Session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Level</label>
            <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value as Level)} className="input-field text-sm">
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Semester</label>
            <select value={filterSemester} onChange={(e) => setFilterSemester(e.target.value as Semester)} className="input-field text-sm">
              {SEMESTERS.map(s => <option key={s} value={s}>{s} Semester</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Department</label>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field text-sm">
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>
        <button onClick={generateReport} disabled={loading || !filterSession} className="btn-primary flex items-center gap-2">
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <BarChart3 size={16} />}
          Generate Report
        </button>
      </div>

      {generated && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-6">
            {Object.entries(classificationStats).map(([key, count]) => (
              <div key={key} className="card p-4 text-center">
                <p className="text-2xl font-bold text-gray-900 mb-1">{count}</p>
                <p className="text-xs text-gray-500">{key}</p>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900">
                {filterLevel} — {filterSemester} Semester ({reportData.length} students)
              </h2>
              {reportData.length > 0 && (
                <button onClick={exportCSV} className="btn-secondary flex items-center gap-2 text-sm py-2">
                  <Download size={14} /> Export CSV
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Rank</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Credits</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">GPA</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Classification</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.length === 0 ? (
                    <tr><td colSpan={6} className="text-center py-10 text-gray-400">No data for this selection.</td></tr>
                  ) : reportData.map((r: any, idx: number) => {
                    const cls = getClassification(r.gpa);
                    return (
                      <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="px-5 py-3">
                          <span className={`w-7 h-7 inline-flex items-center justify-center rounded-full text-xs font-bold ${idx === 0 ? 'bg-[#c9a227] text-white' : idx === 1 ? 'bg-gray-300 text-gray-700' : idx === 2 ? 'bg-amber-700 text-white' : 'bg-gray-100 text-gray-600'}`}>
                            {idx + 1}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900">{r.students?.full_name}</p>
                          <p className="text-gray-400 text-xs font-mono">{r.students?.matric_number}</p>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{r.students?.departments?.name || '—'}</td>
                        <td className="px-4 py-3 text-center text-gray-600">{r.total_credit_registered}</td>
                        <td className="px-4 py-3 text-center font-bold text-[#1a2e5a]">{r.gpa.toFixed(2)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                            cls === 'Distinction' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            cls === 'Upper Credit' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            cls === 'Lower Credit' ? 'bg-sky-50 text-sky-700 border-sky-200' :
                            cls === 'Pass' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-red-50 text-red-700 border-red-200'
                          }`}>{cls}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
