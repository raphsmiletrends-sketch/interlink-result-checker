import React, { useEffect, useState, useRef } from 'react';
import { Plus, Edit2, Trash2, Search, Upload, AlertCircle, FileSpreadsheet } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Course, Department, Programme, Level, Semester } from '../../types';
import Modal from '../../components/ui/Modal';

type CourseWithRelations = Course & { departments?: Department; programmes?: Programme };

type FormData = {
  code: string; title: string; credit_units: string;
  department_id: string; programme_id: string;
  level: Level; semester: Semester; status: 'active' | 'inactive';
};

const defaultForm: FormData = {
  code: '', title: '', credit_units: '3',
  department_id: '', programme_id: '',
  level: 'ND1', semester: 'First', status: 'active',
};

const LEVELS: Level[] = ['ND1', 'ND2', 'HND1', 'HND2'];
const SEMESTERS: Semester[] = ['First', 'Second'];

export default function AdminCourses() {
  const [courses, setCourses] = useState<CourseWithRelations[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterLevel, setFilterLevel] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterSem, setFilterSem] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState<CourseWithRelations | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{ success: number; errors: string[] } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: c }, { data: d }, { data: p }] = await Promise.all([
      supabase.from('courses').select('*, departments(*), programmes(*)').order('code'),
      supabase.from('departments').select('*').eq('status', 'active').order('name'),
      supabase.from('programmes').select('*').order('name'),
    ]);
    setCourses((c as CourseWithRelations[]) || []);
    setDepartments(d || []);
    setProgrammes(p || []);
    setLoading(false);
  };

  const filtered = courses.filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !q || c.code.toLowerCase().includes(q) || c.title.toLowerCase().includes(q);
    const matchLevel = !filterLevel || c.level === filterLevel;
    const matchDept = !filterDept || c.department_id === filterDept;
    const matchSem = !filterSem || c.semester === filterSem;
    return matchSearch && matchLevel && matchDept && matchSem;
  });

  const openAdd = () => { setEditCourse(null); setForm(defaultForm); setError(''); setShowModal(true); };
  const openEdit = (c: CourseWithRelations) => {
    setEditCourse(c);
    setForm({ code: c.code, title: c.title, credit_units: String(c.credit_units), department_id: c.department_id || '', programme_id: c.programme_id || '', level: c.level, semester: c.semester, status: c.status });
    setError(''); setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.code || !form.title || !form.credit_units) { setError('Code, title, and credit units are required.'); return; }
    setSaving(true); setError('');
    const payload = { code: form.code.trim().toUpperCase(), title: form.title.trim(), credit_units: parseInt(form.credit_units), department_id: form.department_id || null, programme_id: form.programme_id || null, level: form.level, semester: form.semester, status: form.status };

    if (editCourse) {
      const { error: err } = await supabase.from('courses').update(payload).eq('id', editCourse.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('courses').insert(payload);
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false); setShowModal(false); loadAll();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('courses').delete().eq('id', id);
    setDeleteConfirm(null); loadAll();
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
      const [code, title, credits, deptCode, level, semester] = row;
      if (!code || !title) { errors.push(`Skipped row (missing code or title): ${row.join(', ')}`); continue; }
      const dept = departments.find(d => d.code.toLowerCase() === deptCode?.toLowerCase() || d.name.toLowerCase() === deptCode?.toLowerCase());
      const { error: err } = await supabase.from('courses').insert({
        code: code.toUpperCase(),
        title,
        credit_units: parseInt(credits) || 3,
        department_id: dept?.id || null,
        level: (level as Level) || 'ND1',
        semester: (semester as Semester) || 'First',
      });
      if (err) { errors.push(`Error for ${code}: ${err.message}`); } else { success++; }
    }
    setImportResult({ success, errors });
    setImporting(false);
    if (success > 0) loadAll();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Courses</h1>
          <p className="text-gray-500 text-sm mt-0.5">{courses.length} courses</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setShowBulkImport(true)} className="btn-secondary flex items-center gap-2 text-sm py-2">
            <Upload size={15} /> Import CSV/Excel
          </button>
          <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2">
            <Plus size={15} /> Add Course
          </button>
        </div>
      </div>

      <div className="card p-4 mb-5">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-9 text-sm" />
          </div>
          <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)} className="input-field w-auto text-sm">
            <option value="">All Levels</option>
            {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          <select value={filterSem} onChange={(e) => setFilterSem(e.target.value)} className="input-field w-auto text-sm">
            <option value="">All Semesters</option>
            {SEMESTERS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={filterDept} onChange={(e) => setFilterDept(e.target.value)} className="input-field w-auto text-sm">
            <option value="">All Departments</option>
            {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Code</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Title</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Credits</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Level</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Semester</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-12 text-gray-400">No courses found.</td></tr>
              ) : filtered.map((c) => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-xs font-bold text-[#1a2e5a] bg-[#1a2e5a]/8 px-2 py-0.5 rounded">{c.code}</span>
                  </td>
                  <td className="px-4 py-3.5 text-gray-800">{c.title}</td>
                  <td className="px-4 py-3.5 text-center">
                    <span className="bg-gray-100 text-gray-700 text-xs font-semibold px-2 py-0.5 rounded-full">{c.credit_units}</span>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{c.departments?.name || '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-block bg-[#1a2e5a]/10 text-[#1a2e5a] text-xs font-semibold px-2 py-0.5 rounded-md">{c.level}</span>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{c.semester}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(c)} className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a2e5a] hover:bg-blue-50 transition-colors"><Edit2 size={14} /></button>
                      <button onClick={() => setDeleteConfirm(c.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editCourse ? 'Edit Course' : 'Add Course'} size="lg">
        {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700"><AlertCircle size={15} />{error}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Course Code *</label>
            <input value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} className="input-field" placeholder="MTH101" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Credit Units *</label>
            <input type="number" min="1" max="6" value={form.credit_units} onChange={(e) => setForm(f => ({ ...f, credit_units: e.target.value }))} className="input-field" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Course Title *</label>
            <input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="input-field" placeholder="Mathematics I" />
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
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Semester</label>
            <select value={form.semester} onChange={(e) => setForm(f => ({ ...f, semester: e.target.value as Semester }))} className="input-field">
              {SEMESTERS.map(s => <option key={s} value={s}>{s} Semester</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : editCourse ? 'Save Changes' : 'Add Course'}
          </button>
        </div>
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Course" size="sm">
        <p className="text-gray-600 text-sm mb-6">This will permanently delete this course. Associated results will also be removed.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
        </div>
      </Modal>

      <Modal open={showBulkImport} onClose={() => { setShowBulkImport(false); setImportResult(null); setParsedRows([]); setSelectedFileName(''); }} title="Bulk Import Courses" size="lg">
        {/* Column guide */}
        <div className="bg-[#1a2e5a]/5 rounded-xl p-3 mb-4 text-xs text-[#1a2e5a]">
          <p className="mb-1 font-semibold text-gray-700">Required columns (in order):</p>
          <p className="font-mono text-[11px] text-gray-600">code &nbsp;|&nbsp; title &nbsp;|&nbsp; credit_units &nbsp;|&nbsp; department_code &nbsp;|&nbsp; level &nbsp;|&nbsp; semester</p>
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
                    {['Code', 'Title', 'Credits', 'Dept.', 'Level', 'Semester'].map(h => (
                      <th key={h} className="text-left px-3 py-2 font-semibold text-gray-500 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {parsedRows.slice(0, 5).map((row, i) => (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50/50">
                      {Array.from({ length: 6 }).map((_, j) => (
                        <td key={j} className="px-3 py-1.5 text-gray-600 truncate max-w-[120px]">{row[j] || '—'}</td>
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
            <p className="text-green-700 font-semibold">{importResult.success} course{importResult.success !== 1 ? 's' : ''} imported successfully.</p>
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
