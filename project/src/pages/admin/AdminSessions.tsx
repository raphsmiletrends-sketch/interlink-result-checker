import React, { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, Star, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Session } from '../../types';
import Modal from '../../components/ui/Modal';

export default function AdminSessions() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editSession, setEditSession] = useState<Session | null>(null);
  const [name, setName] = useState('');
  const [isCurrent, setIsCurrent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => { loadSessions(); }, []);

  const loadSessions = async () => {
    setLoading(true);
    const { data } = await supabase.from('sessions').select('*').order('name', { ascending: false });
    setSessions(data || []);
    setLoading(false);
  };

  const openAdd = () => { setEditSession(null); setName(''); setIsCurrent(false); setError(''); setShowModal(true); };
  const openEdit = (s: Session) => { setEditSession(s); setName(s.name); setIsCurrent(s.is_current); setError(''); setShowModal(true); };

  const handleSave = async () => {
    if (!name.trim()) { setError('Session name is required.'); return; }
    setSaving(true); setError('');

    if (isCurrent) {
      await supabase.from('sessions').update({ is_current: false }).neq('id', editSession?.id || '');
    }

    if (editSession) {
      const { error: err } = await supabase.from('sessions').update({ name: name.trim(), is_current: isCurrent }).eq('id', editSession.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('sessions').insert({ name: name.trim(), is_current: isCurrent });
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false); setShowModal(false); loadSessions();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('sessions').delete().eq('id', id);
    setDeleteConfirm(null); loadSessions();
  };

  const setCurrent = async (id: string) => {
    await supabase.from('sessions').update({ is_current: false }).neq('id', id);
    await supabase.from('sessions').update({ is_current: true }).eq('id', id);
    loadSessions();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sessions</h1>
          <p className="text-gray-500 text-sm mt-0.5">{sessions.length} academic sessions</p>
        </div>
        <button onClick={openAdd} className="btn-primary flex items-center gap-2 text-sm py-2">
          <Plus size={15} /> Add Session
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Session</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Created</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : sessions.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-12 text-gray-400">No sessions yet.</td></tr>
              ) : sessions.map((s) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      {s.is_current && <Star size={14} className="text-[#c9a227] fill-[#c9a227] flex-shrink-0" />}
                      <span className="font-semibold text-gray-900">{s.name}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5">
                    {s.is_current ? (
                      <span className="badge-active">Current Session</span>
                    ) : (
                      <span className="badge-inactive">Past Session</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-gray-500 text-xs">{new Date(s.created_at).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1">
                      {!s.is_current && (
                        <button onClick={() => setCurrent(s.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-[#c9a227] hover:bg-amber-50 transition-colors" title="Set as Current">
                          <Star size={14} />
                        </button>
                      )}
                      <button onClick={() => openEdit(s)} className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a2e5a] hover:bg-blue-50 transition-colors">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => setDeleteConfirm(s.id)} className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors">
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

      <Modal open={showModal} onClose={() => setShowModal(false)} title={editSession ? 'Edit Session' : 'Add Session'} size="sm">
        {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700"><AlertCircle size={15} />{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Session Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="input-field" placeholder="2024/2025" />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={isCurrent} onChange={(e) => setIsCurrent(e.target.checked)} className="w-4 h-4 rounded accent-[#1a2e5a]" />
            <span className="text-sm text-gray-700">Set as current session</span>
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : editSession ? 'Save Changes' : 'Add Session'}
          </button>
        </div>
      </Modal>

      <Modal open={!!deleteConfirm} onClose={() => setDeleteConfirm(null)} title="Delete Session" size="sm">
        <p className="text-gray-600 text-sm mb-6">This will permanently delete this session. All associated results will be removed.</p>
        <div className="flex justify-end gap-3">
          <button onClick={() => setDeleteConfirm(null)} className="btn-secondary">Cancel</button>
          <button onClick={() => deleteConfirm && handleDelete(deleteConfirm)} className="btn-danger">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
