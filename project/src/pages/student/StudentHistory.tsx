import React, { useEffect, useState } from 'react';
import { History, TrendingUp, Award } from 'lucide-react';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';
import { getClassification, getClassificationColor } from '../../lib/grading';

type GpaEntry = {
  id: string;
  session_id: string;
  level: string;
  semester: string;
  total_credit_registered: number;
  total_credit_passed: number;
  total_quality_points: number;
  gpa: number;
  sessions: { name: string };
};

export default function StudentHistory() {
  const { session } = useStudentAuth();
  const [history, setHistory] = useState<GpaEntry[]>([]);
  const [cgpa, setCgpa] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: gpa }, { data: cgpaRec }] = await Promise.all([
        supabase.from('gpa_records').select('*, sessions(name)').eq('student_id', session!.studentId).order('sessions(name)', { ascending: true }),
        supabase.from('cgpa_records').select('*').eq('student_id', session!.studentId).single(),
      ]);
      setHistory((gpa as GpaEntry[]) || []);
      setCgpa(cgpaRec);
      setLoading(false);
    };
    if (session?.studentId) load();
  }, [session]);

  // Group by level
  const grouped: Record<string, GpaEntry[]> = {};
  history.forEach(h => {
    const key = h.level;
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(h);
  });

  const levelOrder = ['ND1', 'ND2', 'HND1', 'HND2'];

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-[#1a2e5a]/20 border-t-[#1a2e5a] rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Academic History</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your complete academic performance record</p>
      </div>

      {/* CGPA Summary */}
      {cgpa && (
        <div className="bg-[#1a2e5a] text-white rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start justify-between gap-4">
            <div>
              <p className="text-white/60 text-xs font-medium uppercase tracking-wide mb-1">Cumulative GPA</p>
              <p className="text-5xl font-bold text-white">{cgpa.cgpa.toFixed(2)}</p>
              <p className="text-white/60 text-xs mt-1">out of 4.00</p>
            </div>
            <div className="text-center sm:text-right">
              <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border ${getClassificationColor(cgpa.classification || '')}`}>
                <Award size={16} />
                <span className="font-semibold text-sm">{cgpa.classification || '—'}</span>
              </div>
              <p className="text-white/50 text-xs mt-2">{cgpa.total_credit_units} Credit Units Completed</p>
            </div>
          </div>
        </div>
      )}

      {history.length === 0 ? (
        <div className="card p-12 text-center">
          <History size={40} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-500 mb-2">No Academic History</h3>
          <p className="text-gray-400 text-sm">Your academic history will appear here once results are published.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {levelOrder.filter(l => grouped[l]).map(level => (
            <div key={level} className="card overflow-hidden">
              <div className="bg-[#1a2e5a]/5 px-5 py-3 border-b border-gray-100">
                <h2 className="font-semibold text-[#1a2e5a] text-sm flex items-center gap-2">
                  <TrendingUp size={16} />
                  {level} — Results
                </h2>
              </div>
              <div className="divide-y divide-gray-50">
                {grouped[level].sort((a, b) => a.semester.localeCompare(b.semester)).map(entry => {
                  const cls = getClassification(entry.gpa);
                  return (
                    <div key={entry.id} className="px-5 py-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900 text-sm">{entry.semester} Semester</p>
                          <p className="text-gray-400 text-xs mt-0.5">{entry.sessions?.name} · {entry.total_credit_registered} Credit Units · {entry.total_credit_passed} Passed</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-[#1a2e5a]">{entry.gpa.toFixed(2)}</p>
                          <span className={`inline-flex text-xs px-2 py-0.5 rounded-full border font-medium ${
                            cls === 'Distinction' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            cls === 'Upper Credit' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                            cls === 'Lower Credit' ? 'bg-sky-50 text-sky-700 border-sky-200' :
                            cls === 'Pass' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-red-50 text-red-700 border-red-200'
                          }`}>{cls}</span>
                        </div>
                      </div>
                      {/* Mini progress bar */}
                      <div className="mt-3 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1a2e5a] transition-all duration-500"
                          style={{ width: `${(entry.gpa / 4) * 100}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
