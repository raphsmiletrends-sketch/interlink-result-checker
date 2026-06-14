import React, { useEffect, useState } from 'react';
import { FileText, Check, X, Clock, Eye } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { TranscriptRequest } from '../../types';
import Modal from '../../components/ui/Modal';

type RequestWithStudent = TranscriptRequest & { students?: any };

const statusColors: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  processing: 'bg-blue-50 text-blue-700 border-blue-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  rejected: 'bg-red-50 text-red-700 border-red-200',
};

export default function AdminTranscripts() {
  const [requests, setRequests] = useState<RequestWithStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [selected, setSelected] = useState<RequestWithStudent | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadRequests(); }, []);

  const loadRequests = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('transcript_requests')
      .select('*, students(full_name, matric_number, departments(name), programmes(code), level)')
      .order('created_at', { ascending: false });
    setRequests((data as RequestWithStudent[]) || []);
    setLoading(false);
  };

  const filtered = requests.filter(r => !filterStatus || r.status === filterStatus);

  const updateStatus = async (req: RequestWithStudent, status: TranscriptRequest['status']) => {
    setSaving(true);
    await supabase.from('transcript_requests').update({ status, admin_note: adminNote, resolved_at: new Date().toISOString() }).eq('id', req.id);
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('activity_logs').insert({ admin_email: user?.email, action: `Updated transcript request for ${req.students?.full_name} to ${status}`, entity_type: 'transcript' });
    setSaving(false); setSelected(null); setAdminNote('');
    loadRequests();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transcript Requests</h1>
          <p className="text-gray-500 text-sm mt-0.5">{requests.filter(r => r.status === 'pending').length} pending requests</p>
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="input-field w-auto text-sm">
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="processing">Processing</option>
          <option value="completed">Completed</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Student</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Purpose</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-gray-400">No requests found.</td></tr>
              ) : filtered.map((r) => (
                <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-gray-900">{r.students?.full_name || '—'}</p>
                    <p className="text-gray-400 text-xs font-mono">{r.students?.matric_number}</p>
                  </td>
                  <td className="px-4 py-3.5 text-gray-600 text-xs">{r.purpose || '—'}</td>
                  <td className="px-4 py-3.5 text-gray-500 text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusColors[r.status]}`}>{r.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end">
                      <button onClick={() => { setSelected(r); setAdminNote(r.admin_note || ''); }} className="p-1.5 rounded-lg text-gray-400 hover:text-[#1a2e5a] hover:bg-blue-50 transition-colors">
                        <Eye size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)} title="Transcript Request" size="lg">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-xl text-sm">
              <div><span className="text-gray-500">Student:</span> <span className="font-medium">{selected.students?.full_name}</span></div>
              <div><span className="text-gray-500">Matric:</span> <span className="font-mono text-xs">{selected.students?.matric_number}</span></div>
              <div><span className="text-gray-500">Department:</span> <span>{selected.students?.departments?.name}</span></div>
              <div><span className="text-gray-500">Programme:</span> <span>{selected.students?.programmes?.code} — {selected.students?.level}</span></div>
              <div><span className="text-gray-500">Purpose:</span> <span>{selected.purpose || '—'}</span></div>
              <div><span className="text-gray-500">Address:</span> <span>{selected.delivery_address || '—'}</span></div>
              <div><span className="text-gray-500">Submitted:</span> <span>{new Date(selected.created_at).toLocaleDateString()}</span></div>
              <div><span className="text-gray-500">Status:</span> <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${statusColors[selected.status]}`}>{selected.status}</span></div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Admin Note</label>
              <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="input-field h-24 resize-none" placeholder="Optional note to student..." />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button onClick={() => updateStatus(selected, 'processing')} disabled={saving} className="btn-secondary flex items-center gap-2 text-sm py-2">
                <Clock size={14} /> Mark Processing
              </button>
              <button onClick={() => updateStatus(selected, 'completed')} disabled={saving} className="btn-primary flex items-center gap-2 text-sm py-2">
                <Check size={14} /> Mark Completed
              </button>
              <button onClick={() => updateStatus(selected, 'rejected')} disabled={saving} className="btn-danger flex items-center gap-2 text-sm py-2">
                <X size={14} /> Reject
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
