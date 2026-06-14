import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, AlertCircle, Building2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Department, School } from '../../types';
import Modal from '../../components/ui/Modal';

type DeptWithSchool = Department & { schools?: School };

type FormData = {
  name: string;
  code: string;
  school_id: string;
  hod_name: string;
  status: 'active' | 'inactive';
};

const defaultForm: FormData = { name: '', code: '', school_id: '', hod_name: '', status: 'active' };

export default function AdminDepartments() {
  const [departments, setDepartments] = useState<DeptWithSchool[]>([]);
  const [schools, setSchools] = useState<School[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editDept, setEditDept] = useState<DeptWithSchool | null>(null);
  const [form, setForm] = useState<FormData>(defaultForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    setLoading(true);
    const [{ data: depts }, { data: schs }] = await Promise.all([
      supabase.from('departments').select('*, schools(*)').order('name'),
      supabase.from('schools').select('*').order('name'),
    ]);
    setDepartments((depts as DeptWithSchool[]) || []);
    setSchools(schs || []);
    setLoading(false);
  };

  const openAdd = () => { setEditDept(null); setForm(defaultForm); setError(''); setShowModal(true); };
  const openEdit = (d: DeptWithSchool) => {
    setEditDept(d);
    setForm({ name: d.name, code: d.code, school_id: d.school_id || '', hod_name: d.hod_name || '', status: d.status });
    setError('');
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.code) { setError('Name and code are required.'); return; }
    setSaving(true); setError('');
    const payload = { name: form.name.trim(), code: form.code.trim().toUpperCase(), school_id: form.school_id || null, hod_name: form.hod_name || null, status: form.status };

    if (editDept) {
      const { error: err } = await supabase.from('departments').update(payload).eq('id', editDept.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('departments').insert(payload);
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false); setShowModal(false); loadAll();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('departments').delete().eq('id', id);
    setDeleteConfirm(null); loadAll();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
          <p className="text-gray-500 text-sm mt-0.5">{departments.length} departments</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2">
          <Plus size={15} /> Add Department
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Name</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Code</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">School</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">HOD</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : departments.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">No departments yet. Add one to get started.</td></tr>
              ) : departments.map((d) => (
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5 font-medium text-gray-900">{d.name}</td>
                  <td className="px-4 py-3.5">
                    <span className="inline-block bg-[#1a2e5a]/10 text-[#1a2e5a] text-xs font-bold px-2 py-0.5 rounded-md">{d.code}</span>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{d.schools?.name || '—'}</td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{d.hod_name || '—'}</td>
                  <td className="px-4 py-3.5">
                    <span className={d.status === 'active' ? 'badge-active' : 'badge-inactive'}>{d.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => openEdit(d)} className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a2e5a] hover:bg-blue-50 transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setDeleteConfirm(d.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editDept ? 'Edit Department' : 'Add Department'}>
        {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700"><AlertCircle size={15} />{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Department Name *</label>
            <input value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} className="input-field" placeholder="Computer Engineering" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Code *</label>
            <input value={form.code} onChange={(e) => setForm(f => ({ ...f, code: e.target.value }))} className="input-field" placeholder="COE" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">School / Faculty</label>
            <select value={form.school_id} onChange={(e) => setForm(f => ({ ...f, school_id: e.target.value }))} className="input-field">
              <option value="">Select School</option>
              {schools.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">HOD Name</label>
            <input value={form.hod_name} onChange={(e) => setForm(f => ({ ...f, hod_name: e.target.value }))} className="input-field" placeholder="Dr. John Smith" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Status</label>
            <select value={form.status} onChange={(e) => setForm(f => ({ ...f, status: e.target.value as 'active' | 'inactive' }))} className="input-field">
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : editDept ? 'Save Changes' : 'Add Department'}
          </button>
        </div>
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Department" size="sm">
        <p className="text-gray-600 text-sm mb-6">This will permanently delete this department. Students assigned to it will have their department removed.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
