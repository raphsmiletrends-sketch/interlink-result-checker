import React, { useEffect, useState } from 'react';
import {
  Layers, RefreshCw, Download, CheckCircle, AlertCircle,
  Eye, EyeOff, Copy, Check
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Session, Department, Level } from '../../types';
import { generatePIN } from '../../lib/grading';

type GeneratedPin = { studentId: string; name: string; matric: string; level: string; dept: string; pin: string };
const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];

export default function AdminBulkPINGenerator() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filterSession, setFilterSession] = useState('');
  const [filterLevel, setFilterLevel] = useState<Level>('ND1');
  const [filterDept, setFilterDept] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState<GeneratedPin[]>([]);
  const [showPins, setShowPins] = useState(false);
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

  const handleGenerate = async () => {
    if (!filterSession) { setMessage({ type: 'error', text: 'Please select a session.' }); return; }
    setGenerating(true); setMessage(null);

    let q = supabase.from('students').select('*, departments(*)').eq('level', filterLevel).eq('status', 'active');
    if (filterDept) q = q.eq('department_id', filterDept);
    const { data: students } = await q;

    if (!students || students.length === 0) {
      setMessage({ type: 'error', text: 'No active students found for the selected criteria.' });
      setGenerating(false); return;
    }

    const results: GeneratedPin[] = [];

    for (const student of students) {
      const newPin = generatePIN();
      const { data: existing } = await supabase.from('student_pins').select('pin_hash').eq('student_id', student.id).eq('is_active', true).single();

      if (existing) {
        await supabase.from('pin_history').insert({ student_id: student.id, pin_hash: existing.pin_hash, reason: `Bulk regeneration for ${filterLevel} ${filterSession}` });
        await supabase.from('student_pins').update({ is_active: false }).eq('student_id', student.id);
      }
      await supabase.from('student_pins').insert({ student_id: student.id, pin_hash: newPin, session_id: filterSession, is_active: true });

      results.push({ studentId: student.id, name: student.full_name, matric: student.matric_number, level: student.level, dept: (student as any).departments?.name || '', pin: newPin });
    }

    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('activity_logs').insert({ admin_email: user?.email, action: `Bulk generated ${results.length} PINs for ${filterLevel}`, entity_type: 'pin' });

    setGenerated(results);
    setMessage({ type: 'success', text: `Successfully generated ${results.length} PINs.` });
    setGenerating(false);
  };

  const exportCSV = () => {
    const rows = [['Student Name', 'Matric Number', 'Level', 'Department', 'PIN']];
    generated.forEach(g => rows.push([g.name, g.matric, g.level, g.dept, g.pin]));
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `pins_${filterLevel}_${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const printPins = () => {
    const printContent = `
      <html><head><title>PIN Slips - Interlink Polytechnic</title>
      <style>
        body { font-family: Arial, sans-serif; }
        .slip { border: 1px solid #ccc; padding: 15px; margin: 10px; display: inline-block; width: 45%; }
        h3 { margin: 0 0 8px; font-size: 14px; color: #1a2e5a; }
        p { margin: 3px 0; font-size: 12px; }
        .pin { font-size: 18px; font-weight: bold; color: #1a2e5a; font-family: monospace; background: #f0f0f0; padding: 5px 10px; border-radius: 4px; margin-top: 8px; display: inline-block; }
        @media print { @page { size: A4; } }
      </style></head><body>
      ${generated.map(g => `
        <div class="slip">
          <img src="${window.location.origin}/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg" alt="Logo" style="width:40px;height:40px;object-fit:contain;margin-bottom:5px;" /><br/>
        <h3>INTERLINK POLYTECHNIC</h3>
          <p><b>Name:</b> ${g.name}</p>
          <p><b>Matric:</b> ${g.matric}</p>
          <p><b>Level:</b> ${g.level}</p>
          <p><b>Department:</b> ${g.dept}</p>
          <p><b>Result Checking PIN:</b></p>
          <span class="pin">${g.pin}</span>
          <p style="margin-top:8px;font-size:10px;color:#999">Keep this PIN confidential. Do not share with anyone.</p>
        </div>
      `).join('')}
      </body></html>
    `;
    const win = window.open('', '_blank');
    if (win) { win.document.write(printContent); win.document.close(); win.print(); }
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Bulk PIN Generator</h1>
        <p className="text-gray-500 text-sm mt-0.5">Generate result checking PINs for all students at once</p>
      </div>

      {/* Config Card */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-gray-900 mb-4">Generation Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Session</label>
            <select value={filterSession} onChange={(e) => setFilterSession(e.target.value)} className="input-field">
              <option value="">Select Session</option>
              {sessions.map(s => <option key={s.id} value={s.id}>{s.name}{s.is_current ? ' (Current)' : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Level</label>
            <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value as Level)} className="input-field">
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Department (optional)</label>
            <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field">
              <option value="">All Departments</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>

        {message && (
          <div className={`flex items-center gap-2 px-4 py-3 rounded-xl mb-4 text-sm ${message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
            {message.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
            {message.text}
          </div>
        )}

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
          <div className="flex items-start gap-2">
            <AlertCircle size={16} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-amber-700 text-sm">
              <strong>Warning:</strong> Generating new PINs will replace all existing PINs for the selected students. Old PINs will be moved to history but will no longer work.
            </p>
          </div>
        </div>

        <button onClick={handleGenerate} disabled={generating} className="btn-gold flex items-center gap-2">
          {generating ? (
            <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Generating...</>
          ) : (
            <><Layers size={16} />Generate PINs</>
          )}
        </button>
      </div>

      {/* Results */}
      {generated.length > 0 && (
        <div className="card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{generated.length} PINs Generated</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowPins(!showPins)} className="btn-secondary flex items-center gap-2 text-sm py-2">
                {showPins ? <EyeOff size={14} /> : <Eye size={14} />}
                {showPins ? 'Hide' : 'Show'} PINs
              </button>
              <button onClick={exportCSV} className="btn-secondary flex items-center gap-2 text-sm py-2">
                <Download size={14} /> Export CSV
              </button>
              <button onClick={printPins} className="btn-primary flex items-center gap-2 text-sm py-2">
                Print PIN Slips
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Matric No.</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Level</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">PIN</th>
                </tr>
              </thead>
              <tbody>
                {generated.map((g, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50">
                    <td className="py-2.5 px-4 font-medium text-gray-900">{g.name}</td>
                    <td className="py-2.5 px-4 font-mono text-xs text-gray-600">{g.matric}</td>
                    <td className="py-2.5 px-4">
                      <span className="inline-block bg-[#1a2e5a]/10 text-[#1a2e5a] text-xs font-semibold px-2 py-0.5 rounded-md">{g.level}</span>
                    </td>
                    <td className="py-2.5 px-4 text-gray-600 text-xs">{g.dept}</td>
                    <td className="py-2.5 px-4">
                      <span className="font-mono text-sm font-bold text-[#1a2e5a]">
                        {showPins ? g.pin : '••••••••'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
