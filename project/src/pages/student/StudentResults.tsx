import React, { useEffect, useState, useRef } from 'react';
import { Download, Printer, FileText, Award } from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';
import { Session, Level, Semester, Result, GpaRecord } from '../../types';
import { getGradeColor, getClassification, getClassificationColor, generateVerificationNumber } from '../../lib/grading';

const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];
const SEMESTERS: Semester[] = ['First', 'Second'];

export default function StudentResults() {
  const { session } = useStudentAuth();
  const printRef = useRef<HTMLDivElement>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [student, setStudent] = useState<any>(null);
  const [selectedSession, setSelectedSession] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<Level>('ND1');
  const [selectedSemester, setSelectedSemester] = useState<Semester>('First');
  const [results, setResults] = useState<Result[]>([]);
  const [gpaRecord, setGpaRecord] = useState<GpaRecord | null>(null);
  const [cgpa, setCgpa] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [verificationNumber, setVerificationNumber] = useState('');

  useEffect(() => {
    const load = async () => {
      const [{ data: sess }, { data: stu }, { data: cgpaRec }] = await Promise.all([
        supabase.from('sessions').select('*').order('name', { ascending: false }),
        supabase.from('students').select('*, departments(*), programmes(*)').eq('id', session!.studentId).single(),
        supabase.from('cgpa_records').select('*').eq('student_id', session!.studentId).single(),
      ]);
      setSessions(sess || []);
      setStudent(stu);
      setCgpa(cgpaRec);
      const curr = (sess || []).find((s: Session) => s.is_current);
      if (curr) setSelectedSession(curr.id);
      if (stu) setSelectedLevel(stu.level);
    };
    if (session?.studentId) load();
  }, [session]);

  useEffect(() => {
    if (selectedSession) loadResults();
  }, [selectedSession, selectedLevel, selectedSemester]);

  const loadResults = async () => {
    if (!session?.studentId || !selectedSession) return;
    setLoading(true);

    const [{ data: res }, { data: gpa }] = await Promise.all([
      supabase.from('results').select('*, courses(code, title, credit_units)').eq('student_id', session.studentId).eq('session_id', selectedSession).eq('level', selectedLevel).eq('semester', selectedSemester).eq('is_published', true).order('courses(code)'),
      supabase.from('gpa_records').select('*, sessions(name)').eq('student_id', session.studentId).eq('session_id', selectedSession).eq('level', selectedLevel).eq('semester', selectedSemester).single(),
    ]);

    setResults((res as Result[]) || []);
    setGpaRecord(gpa);
    setLoaded(true);
    setLoading(false);

    // Get/create verification number
    const { data: verif } = await supabase.from('result_verification').select('verification_number').eq('student_id', session.studentId).eq('session_id', selectedSession).eq('level', selectedLevel).eq('semester', selectedSemester).single();
    if (verif) {
      setVerificationNumber(verif.verification_number);
    } else if (res && res.length > 0) {
      const vn = generateVerificationNumber();
      await supabase.from('result_verification').insert({ student_id: session.studentId, session_id: selectedSession, level: selectedLevel, semester: selectedSemester, verification_number: vn, qr_code_data: vn });
      setVerificationNumber(vn);
    }
  };

  const handlePrint = () => {
    if (printRef.current) window.print();
  };

  const sessionName = sessions.find(s => s.id === selectedSession)?.name || '';

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Results</h1>
          <p className="text-gray-500 text-sm mt-0.5">View your semester academic results</p>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-5 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Academic Session</label>
            <select value={selectedSession} onChange={(e) => setSelectedSession(e.target.value)} className="input-field text-sm">
              <option value="">Select Session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.name}{s.is_current ? ' (Current)' : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Level</label>
            <select value={selectedLevel} onChange={(e) => setSelectedLevel(e.target.value as Level)} className="input-field text-sm">
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Semester</label>
            <select value={selectedSemester} onChange={(e) => setSelectedSemester(e.target.value as Semester)} className="input-field text-sm">
              {SEMESTERS.map(s => <option key={s} value={s}>{s} Semester</option>)}
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-gray-400">Loading results...</div>
      ) : loaded && results.length === 0 ? (
        <div className="card p-12 text-center">
          <FileText size={40} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-500 mb-2">No Published Results</h3>
          <p className="text-gray-400 text-sm">No results have been published for this selection yet. Check back later or contact the administration.</p>
        </div>
      ) : loaded && results.length > 0 ? (
        <div ref={printRef}>
          {/* Result Slip */}
          <div className="card overflow-hidden">
            {/* Header */}
            <div className="bg-[#1a2e5a] p-6 text-white text-center relative">
              <div className="flex items-center justify-center gap-3 mb-3">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-lg overflow-hidden">
                  <img src={LOGO} alt="Interlink Polytechnic" className="w-14 h-14 object-contain" />
                </div>
              </div>
              <h1 className="font-bold text-lg tracking-wide" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>INTERLINK POLYTECHNIC</h1>
              <p className="text-white/60 text-xs italic mt-0.5">Technological Advancement & Virtue</p>
              <p className="text-[#c9a227] font-semibold text-sm mt-2">STUDENT RESULT SLIP</p>

              {/* Print & Download Buttons */}
              <div className="absolute top-4 right-4 flex gap-2 print:hidden">
                <button onClick={handlePrint} className="bg-white/10 hover:bg-white/20 text-white text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors">
                  <Printer size={13} /> Print
                </button>
              </div>
            </div>

            {/* Student Info */}
            <div className="p-6 border-b border-gray-100">
              <div className="flex flex-col sm:flex-row gap-5">
                {student?.passport_url ? (
                  <img src={student.passport_url} alt="" className="w-24 h-28 object-cover rounded-xl border-2 border-gray-200 flex-shrink-0 mx-auto sm:mx-0" />
                ) : (
                  <div className="w-24 h-28 bg-gray-100 rounded-xl border-2 border-gray-200 flex items-center justify-center flex-shrink-0 mx-auto sm:mx-0">
                    <span className="text-gray-300 text-3xl font-bold">?</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-x-8 gap-y-2 flex-1 text-sm">
                  {[
                    ['Student Name', student?.full_name],
                    ['Matric Number', student?.matric_number],
                    ['Department', student?.departments?.name],
                    ['Programme', student?.programmes?.name],
                    ['Level', selectedLevel],
                    ['Session', sessionName],
                    ['Semester', `${selectedSemester} Semester`],
                  ].map(([label, value]) => (
                    <div key={label as string}>
                      <span className="text-gray-400 text-xs">{label}:</span>
                      <p className="font-medium text-gray-900">{value || '—'}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Results Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-gray-600 uppercase">Code</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Course Title</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Units</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Score</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">Grade</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">GP</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-gray-600 uppercase">QP</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                      <td className="px-5 py-3 font-mono text-xs font-bold text-[#1a2e5a]">{(r as any).courses?.code}</td>
                      <td className="px-4 py-3 text-gray-800">{(r as any).courses?.title}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{(r as any).courses?.credit_units}</td>
                      <td className="px-4 py-3 text-center font-semibold text-gray-800">{r.score?.toFixed(1) || '—'}</td>
                      <td className={`px-4 py-3 text-center font-bold text-sm ${getGradeColor(r.grade || '')}`}>{r.grade || '—'}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{r.grade_point?.toFixed(2) || '—'}</td>
                      <td className="px-4 py-3 text-center text-gray-600">{r.quality_point?.toFixed(2) || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary */}
            {gpaRecord && (
              <div className="p-6 bg-[#1a2e5a]/3 border-t border-gray-100">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                  <div className="text-center p-3 bg-white rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 mb-0.5">Total Credit Units</p>
                    <p className="font-bold text-gray-900 text-lg">{gpaRecord.total_credit_registered}</p>
                  </div>
                  <div className="text-center p-3 bg-white rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 mb-0.5">Total Quality Points</p>
                    <p className="font-bold text-gray-900 text-lg">{gpaRecord.total_quality_points.toFixed(2)}</p>
                  </div>
                  <div className="text-center p-3 bg-white rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 mb-0.5">Semester GPA</p>
                    <p className="font-bold text-[#1a2e5a] text-2xl">{gpaRecord.gpa.toFixed(2)}</p>
                  </div>
                  <div className="text-center p-3 bg-white rounded-xl border border-gray-100">
                    <p className="text-xs text-gray-500 mb-0.5">CGPA</p>
                    <p className="font-bold text-[#c9a227] text-2xl">{cgpa?.cgpa?.toFixed(2) || '—'}</p>
                  </div>
                </div>

                {cgpa?.classification && (
                  <div className={`rounded-xl p-3 border text-center ${getClassificationColor(cgpa.classification)}`}>
                    <p className="font-semibold text-sm flex items-center justify-center gap-2">
                      <Award size={16} />
                      Academic Standing: {cgpa.classification}
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Verification */}
            <div className="p-5 border-t border-gray-100 bg-gray-50">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
                <div>
                  <p><span className="font-semibold text-gray-700">Verification Number:</span> {verificationNumber || '—'}</p>
                  <p className="mt-0.5">Generated: {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
                </div>
                <div className="text-center sm:text-right">
                  <p className="font-semibold text-gray-700">Interlink Polytechnic</p>
                  <p>Official Academic Record</p>
                  <p className="mt-0.5 text-[#1a2e5a] font-medium">Verify at: interlink.edu.ng/verify</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
