import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  Plus, Search, Upload, Edit2, Trash2, Eye, EyeOff,
  Copy, Check, RefreshCw, UserX, UserCheck, X, AlertCircle,
  User, ChevronDown, Filter, FileSpreadsheet
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Student, Department, Programme, Level } from '../../types';
import Modal from '../../components/ui/Modal';
import { generatePIN } from '../../lib/grading';

const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];

type StudentWithRelations = Student & {
  departments?: Department;
  programmes?: Programme;
  pin?: string;
};

type FormData = {
  matric_number: string;
  full_name: string;
  department_id: string;
  programme_id: string;
  level: Level;
  email: string;
  phone: string;
  gender: string;
  admission_year: string;
};

const defaultForm: FormData = {
  matric_number: '', full_name: '', department_id: '', programme_id: '',
  level: 'ND1', email: '', phone: '', gender: '', admission_year: '',
};

export default function AdminStudents() {
  const [students, setStudents] = useState<StudentWithRelations[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editStudent, setEditStudent] = useState<StudentWithRelations | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [visiblePins, setVisiblePins] = useState<Record<string, boolean>>({});
  const [copiedPin, setCopiedPin] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [pinMap, setPinMap] = useState<Record<string, string>>({});
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: studs }, { data: depts }, { data: progs }, { data: pins }] = await Promise.all([
      supabase.from('students').select('*, departments(*), programmes(*)').order('full_name'),
      supabase.from('departments').select('*').eq('status', 'active').order('name'),
      supabase.from('programmes').select('*').order('name'),
      supabase.from('student_pins').select('student_id, pin_hash').eq('is_active', true),
    ]);
    setStudents((studs as StudentWithRelations[]) || []);
    setDepartments(depts || []);
    setProgrammes(progs || []);
    const pm: Record<string, string> = {};
    (pins || []).forEach((p: any) => { pm[p.student_id] = p.pin_hash; });
    setPinMap(pm);
    setLoading(false);
  };

  const filtered = students.filter((s) => {
    const q = search.toLowerCase();
    const matchSearch = !q || s.full_name.toLowerCase().includes(q) || s.matric_number.toLowerCase().includes(q);
    const matchLevel = !filterLevel || s.level === filterLevel;
    const matchDept = !filterDept || s.department_id === filterDept;
    return matchSearch && matchLevel && matchDept;
  });

  const openAdd = () => { setEditStudent(null); setForm(defaultForm); setError(''); setShowModal(true); };
  const openEdit = (s: StudentWithRelations) => {
    setEditStudent(s);
    setForm({
      matric_number: s.matric_number,
      full_name: s.full_name,
      department_id: s.department_id || '',
      programme_id: s.programme_id || '',
      level: s.level,
      email: s.email || '',
      phone: s.phone || '',
      gender: s.gender || '',
      admission_year: s.admission_year ? String(s.admission_year) : '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.matric_number || !form.full_name) {
      setError('Matric number and full name are required.');
      return;
    }
    setSaving(true);
    setError('');

    const payload = {
      matric_number: form.matric_number.trim().toUpperCase(),
      full_name: form.full_name.trim(),
      department_id: form.department_id || null,
      programme_id: form.programme_id || null,
      level: form.level,
      email: form.email || null,
      phone: form.phone || null,
      gender: form.gender || null,
      admission_year: form.admission_year ? parseInt(form.admission_year) : null,
    };

    if (editStudent) {
      const { error: err } = await supabase.from('students').update({ ...payload, updated_at: new Date().toISOString() }).eq('id', editStudent.id);
      if (err) { setError(err.message); setSaving(false); return; }
      await logActivity(`Updated student: ${payload.full_name}`);
    } else {
      const { data: newStudent, error: err } = await supabase.from('students').insert(payload).select().single();
      if (err) { setError(err.message); setSaving(false); return; }

      // Auto-generate PIN
      const pin = generatePIN();
      await supabase.from('student_pins').insert({ student_id: newStudent.id, pin_hash: pin, is_active: true });
      await logActivity(`Registered student: ${payload.full_name} (${payload.matric_number})`);
    }

    setSaving(false);
    setShowModal(false);
    loadAll();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('students').delete().eq('id', id);
    await logActivity('Deleted a student');
    setDeleteConfirm(null);
    loadAll();
  };

  const toggleStatus = async (s: StudentWithRelations) => {
    const newStatus = s.status === 'active' ? 'inactive' : 'active';
    await supabase.from('students').update({ status: newStatus }).eq('id', s.id);
    await logActivity(`${newStatus === 'active' ? 'Activated' : 'Deactivated'} student: ${s.full_name}`);
    loadAll();
  };

  const regeneratePin = async (s: StudentWithRelations) => {
    const newPin = generatePIN();
    // Archive old
    if (pinMap[s.id]) {
      await supabase.from('pin_history').insert({ student_id: s.id, pin_hash: pinMap[s.id], reason: 'Regenerated by admin' });
    }
    await supabase.from('student_pins').update({ is_active: false }).eq('student_id', s.id);
    await supabase.from('student_pins').insert({ student_id: s.id, pin_hash: newPin, is_active: true });
    await logActivity(`Regenerated PIN for: ${s.full_name}`);
    loadAll();
  };

  const copyPin = async (studentId: string) => {
    const pin = pinMap[studentId];
    if (pin) {
      await navigator.clipboard.writeText(pin);
      setCopiedPin(studentId);
      setTimeout(() => setCopiedPin(null), 2000);
    }
  };

  const logActivity = async (action: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('activity_logs').insert({ admin_email: user?.email, action, entity_type: 'student' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name);
    setParsedRows([]);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const { read, utils } = await import('xlsx');
      const data = ev.target?.result;
      const workbook = read(data, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const rows = utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '' });
      const dataRows = (rows as string[][])
        .slice(1)
        .filter(row => row.some(cell => String(cell).trim() !== ''))
        .map(row => row.map(cell => String(cell ?? '').trim()));
      setParsedRows(dataRows);
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleBulkImport = async () => {
    if (parsedRows.length === 0) return;
    setImporting(true);
    let success = 0;
    const errors: string[] = [];

    for (const row of parsedRows) {
      const [matric, name, deptCode, progCode, level, email, phone] = row;
      if (!matric || !name) { errors.push(`Skipped row (missing matric or name): ${row.join(', ')}`); continue; }

      const dept = departments.find(d => d.code.toLowerCase() === deptCode?.toLowerCase() || d.name.toLowerCase() === deptCode?.toLowerCase());
      const prog = programmes.find(p => p.code.toLowerCase() === progCode?.toLowerCase());

      const { data: newStudent, error: err } = await supabase.from('students').insert({
        matric_number: matric.toUpperCase(),
        full_name: name,
        department_id: dept?.id || null,
        programme_id: prog?.id || null,
        level: (level as Level) || 'ND1',
        email: email || null,
        phone: phone || null,
      }).select().single();

      if (err) { errors.push(`Error for ${matric}: ${err.message}`); continue; }

      const pin = generatePIN();
      await supabase.from('student_pins').insert({ student_id: newStudent.id, pin_hash: pin, is_active: true });
      success++;
    }

    setImportResult({ success, errors });
    setImporting(false);
    if (success > 0) loadAll();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Students</h1>
          <p className="text-gray-500 text-sm mt-0.5">{students.length} registered students</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowBulkImport(true)} className="btn-secondary flex items-center gap-2 text-sm py-2">
            <Upload size={15} /> Import CSV/Excel
          </button>
          <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2">
            <Plus size={15} /> Register Student
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 mb-5">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search students..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-field pl-9 text-sm"
            />
          </div>
          <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="input-field w-auto text-sm">
            <option value="">All Levels</option>
            {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field w-auto text-sm">
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Matric No.</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Programme</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Level</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">PIN</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">No students found.</td></tr>
              ) : filtered.map((s) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      {s.passport_url ? (
                        <img src={s.passport_url} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                          <User size={15} className="text-gray-400" />
                        </div>
                      )}
                      <span className="font-medium text-gray-900 truncate max-w-[180px]">{s.full_name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 font-mono text-xs">{s.matric_number}</td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{s.departments?.name || '—'}</td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{s.programmes?.code || '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-block bg-[#1a2e5a]/10 text-[#1a2e5a] text-xs font-semibold px-2 py-0.5 rounded-md">{s.level}</span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs text-gray-600">
                        {visiblePins[s.id] ? (pinMap[s.id] || '—') : '••••••••'}
                      </span>
                      <button
                        onClick={() => setVisiblePins(v => ({ ...v, [s.id]: !v[s.id] }))}
                        className="p-1 text-gray-400 hover:text-gray-600"
                      >
                        {visiblePins[s.id] ? <EyeOff size={12} /> : <Eye size={12} />}
                      </button>
                      <button onClick={() => copyPin(s.id)} className="p-1 text-gray-400 hover:text-gray-600">
                        {copiedPin === s.id ? <Check size={12} className="text-green-500" /> : <Copy size={12} />}
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    <span className={s.status === 'active' ? 'badge-active' : s.status === 'locked' ? 'badge-locked' : 'badge-inactive'}>
                      {s.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        onClick={() => openEdit(s)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a2e5a] hover:bg-blue-50 transition-colors"
                        title="Edit"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={() => regeneratePin(s)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#c9a227] hover:bg-amber-50 transition-colors"
                        title="Regenerate PIN"
                      >
                        <RefreshCw size={14} />
                      </button>
                      <button
                        onClick={() => toggleStatus(s)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
                        title={s.status === 'active' ? 'Deactivate' : 'Activate'}
                      >
                        {s.status === 'active' ? <UserX size={14} /> : <UserCheck size={14} />}
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(s.id)}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        title="Delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title={editStudent ? 'Edit Student' : 'Register Student'} size="lg">
        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700">
            <AlertCircle size={15} /> {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Matric Number *</label>
            <input value={form.matric_number} onChange={(e) => setForm(f => ({ ...f, matric_number: e.target.value }))} className="input-field" placeholder="KAIP/ND/2024/001" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Full Name *</label>
            <input value={form.full_name} onChange={(e) => setForm(f => ({ ...f, full_name: e.target.value }))} className="input-field" placeholder="John Doe" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Department</label>
            <select value={form.department_id} onChange={(e) => setForm(f => ({ ...f, department_id: e.target.value }))} className="input-field">
              <option value="">Select Department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Programme</label>
            <select value={form.programme_id} onChange={(e) => setForm(f => ({ ...f, programme_id: e.target.value }))} className="input-field">
              <option value="">Select Programme</option>
              {programmes.map(p => <option key={p.id} value={p.id}>{p.name} ({p.code})</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Level</label>
            <select value={form.level} onChange={(e) => setForm(f => ({ ...f, level: e.target.value as Level }))} className="input-field">
              {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Gender</label>
            <select value={form.gender} onChange={(e) => setForm(f => ({ ...f, gender: e.target.value }))} className="input-field">
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="input-field" placeholder="student@email.com" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone</label>
            <input value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} className="input-field" placeholder="08012345678" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Admission Year</label>
            <input type="number" value={form.admission_year} onChange={(e) => setForm(f => ({ ...f, admission_year: e.target.value }))} className="input-field" placeholder="2024" />
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : editStudent ? 'Save Changes' : 'Register Student'}
          </button>
        </div>
      </Modal>

      {/* Delete Confirm Modal */}
      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Student" size="sm">
        <p className="text-gray-600 text-sm mb-6">This will permanently delete the student and all associated records. This cannot be undone.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
        </div>
      </Modal>

      {/* Bulk Import Modal */}
      <Modal open={showBulkImport} onClose={() => { setShowBulkImport(false); setImportResult(null); setParsedRows([]); setSelectedFileName(''); }} title="Bulk Import Students" size="lg">
        {/* Column guide */}
        <div className="bg-[#1a2e5a]/5 rounded-xl p-3 mb-4 text-xs text-[#1a2e5a] font-medium">
          <p className="mb-1 font-semibold text-gray-700">Required columns (in order):</p>
          <p className="font-mono text-[11px] text-gray-600">matric_number &nbsp;|&nbsp; full_name &nbsp;|&nbsp; department_code &nbsp;|&nbsp; programme_code &nbsp;|&nbsp; level &nbsp;|&nbsp; email &nbsp;|&nbsp; phone</p>
        </div>

        {/* File drop zone */}
        <div
          onClick={() => !importResult && fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all ${importResult ? 'border-gray-100 bg-gray-50' : 'border-gray-200 cursor-pointer hover:border-[#1a2e5a]/40 hover:bg-gray-50'}`}
        >
          <input ref={fileInputRef} type="file" accept=".csv,.xlsx,.xls" onChange={handleFileChange} className="hidden" />
          {selectedFileName ? (
            <div>
              <FileSpreadsheet size={28} className="text-[#1a2e5a] mx-auto mb-2" />
              <p className="font-semibold text-[#1a2e5a] text-sm">{selectedFileName}</p>
              <p className="text-gray-400 text-xs mt-1">{parsedRows.length} data rows detected</p>
              {!importResult && (
                <button
                  onClick={(ev) => { ev.stopPropagation(); setParsedRows([]); setSelectedFileName(''); }}
                  className="mt-2 text-xs text-red-500 hover:text-red-700 underline"
                >Remove file</button>
              )}
            </div>
          ) : (
            <div>
              <Upload size={28} className="text-gray-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-600">Click to upload a CSV or Excel file</p>
              <p className="text-xs text-gray-400 mt-1">Supports .csv, .xlsx, .xls</p>
            </div>
          )}
        </div>

        {/* Row preview */}
        {parsedRows.length > 0 && !importResult && (
          <div className="mt-3 rounded-xl border border-gray-100 overflow-hidden">
            <p className="text-xs text-gray-500 px-3 py-2 bg-gray-50 border-b border-gray-100 font-medium">{parsedRows.length} rows ready to import — preview (first 5)</p>
            <div className="overflow-x-auto max-h-40">
              <table className="text-xs w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    {['Matric No.', 'Full Name', 'Dept.', 'Prog.', 'Level', 'Email', 'Phone'].map(h => (
                      <th key={h} className="text-left px-3 py-2 font-semibold text-gray-500 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 5).map((row, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50">
                      {Array.from({ length: 7 }).map((_, j) => (
                        <td key={j} className="px-3 py-1.5 text-gray-600 truncate max-w-[110px]">{row[j] || '—'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {parsedRows.length > 5 && <p className="text-xs text-gray-400 px-3 py-2 bg-gray-50">...and {parsedRows.length - 5} more rows</p>}
            </div>
          </div>
        )}

        {/* Import result */}
        {importResult && (
          <div className="mt-3 p-3 bg-gray-50 rounded-xl text-sm">
            <p className="text-green-700 font-semibold">{importResult.success} student{importResult.success !== 1 ? 's' : ''} imported successfully.</p>
            {importResult.errors.length > 0 && (
              <div className="mt-2 text-red-600 text-xs space-y-1 max-h-32 overflow-y-auto">
                {importResult.errors.map((e, i) => <p key={i}>{e}</p>)}
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-3 mt-4">
          <button onClick={() => { setShowBulkImport(false); setImportResult(null); setParsedRows([]); setSelectedFileName(''); }} className="btn-secondary">Close</button>
          <button onClick={handleBulkImport} disabled={importing || parsedRows.length === 0 || !!importResult} className="btn-primary flex items-center gap-2">
            {importing ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Importing...</> : <><Upload size={14} />Import {parsedRows.length > 0 ? `${parsedRows.length} rows` : ''}</>}
          </button>
        </div>
      </Modal>
    </div>
  );
}
