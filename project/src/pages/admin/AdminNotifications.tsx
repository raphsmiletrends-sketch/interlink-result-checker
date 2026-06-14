import React, { useEffect, useState } from 'react';
import { Plus, Bell, Send, Trash2, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Modal from '../../components/ui/Modal';

type NotifForm = { title: string; message: string; type: string; targetAll: boolean };

export default function AdminNotifications() {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [form, setForm] = useState<NotifForm>({ title: '', message: '', type: 'info', targetAll: true });
  const [annForm, setAnnForm] = useState({ title: '', content: '', is_published: true });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { loadAll(); }, []);

  const loadAll = async () => {
    const [{ data: ann }, { data: notif }] = await Promise.all([
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('notifications').select('*, students(full_name, matric_number)').order('created_at', { ascending: false }).limit(50),
    ]);
    setAnnouncements(ann || []);
    setNotifications(notif || []);
  };

  const sendNotification = async () => {
    if (!form.title || !form.message) { setError('Title and message are required.'); return; }
    setSaving(true); setError('');

    if (form.targetAll) {
      const { data: students } = await supabase.from('students').select('id').eq('status', 'active');
      if (students && students.length > 0) {
        const batch = students.map((s: any) => ({ student_id: s.id, title: form.title, message: form.message, type: form.type }));
        await supabase.from('notifications').insert(batch);
      }
    }

    setSaving(false); setShowModal(false); setForm({ title: '', message: '', type: 'info', targetAll: true });
    loadAll();
  };

  const saveAnnouncement = async () => {
    if (!annForm.title || !annForm.content) { setError('Title and content are required.'); return; }
    setSaving(true); setError('');
    const { data: { user } } = await supabase.auth.getUser();
    await supabase.from('announcements').insert({ ...annForm, created_by: user?.id });
    setSaving(false); setShowAnnouncementModal(false); setAnnForm({ title: '', content: '', is_published: true });
    loadAll();
  };

  const deleteAnnouncement = async (id: string) => {
    await supabase.from('announcements').delete().eq('id', id);
    loadAll();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <p className="text-gray-500 text-sm mt-0.5">Manage student notifications and announcements</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowAnnouncementModal(true)} className="btn-secondary flex items-center gap-2 text-sm py-2">
            <Plus size={15} /> Add Announcement
          </button>
          <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2 text-sm py-2">
            <Send size={15} /> Send Notification
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Announcements */}
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Announcements ({announcements.length})</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto scrollbar-thin">
            {announcements.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">No announcements yet.</p>
            ) : announcements.map((a) => (
              <div key={a.id} className="p-4 bg-gray-50 rounded-xl">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-medium text-gray-900 text-sm">{a.title}</p>
                      <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border ${a.is_published ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-gray-100 text-gray-600 border-gray-200'}`}>
                        {a.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <p className="text-gray-500 text-xs">{a.content}</p>
                    <p className="text-gray-400 text-xs mt-1">{new Date(a.created_at).toLocaleDateString()}</p>
                  </div>
                  <button onClick={() => deleteAnnouncement(a.id)} className="p-1 text-gray-400 hover:text-red-600 flex-shrink-0">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notifications */}
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 mb-4">Recent Notifications ({notifications.length})</h2>
          <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
            {notifications.length === 0 ? (
              <p className="text-gray-400 text-sm text-center py-8">No notifications sent yet.</p>
            ) : notifications.map((n) => (
              <div key={n.id} className={`p-3 rounded-xl border text-sm ${
                n.type === 'success' ? 'bg-emerald-50 border-emerald-100' :
                n.type === 'warning' ? 'bg-amber-50 border-amber-100' :
                n.type === 'error' ? 'bg-red-50 border-red-100' :
                'bg-blue-50 border-blue-100'
              }`}>
                <p className="font-medium text-gray-900">{n.title}</p>
                <p className="text-gray-600 text-xs mt-0.5">{n.message}</p>
                <div className="flex justify-between mt-1">
                  <p className="text-gray-400 text-xs">{n.students?.full_name || 'Broadcast'}</p>
                  <p className="text-gray-400 text-xs">{new Date(n.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Send Notification Modal */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="Send Notification">
        {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700"><AlertCircle size={15} />{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
            <input value={form.title} onChange={(e) => setForm(f => ({ ...f, title: e.target.value }))} className="input-field" placeholder="Notification title" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Message *</label>
            <textarea value={form.message} onChange={(e) => setForm(f => ({ ...f, message: e.target.value }))} className="input-field h-28 resize-none" placeholder="Notification message..." />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Type</label>
            <select value={form.type} onChange={(e) => setForm(f => ({ ...f, type: e.target.value }))} className="input-field">
              <option value="info">Info</option>
              <option value="success">Success</option>
              <option value="warning">Warning</option>
              <option value="error">Alert</option>
            </select>
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.targetAll} onChange={(e) => setForm(f => ({ ...f, targetAll: e.target.checked }))} className="w-4 h-4 rounded accent-[#1a2e5a]" />
            <span className="text-sm text-gray-700">Send to all active students</span>
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={sendNotification} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send size={14} />}
            Send
          </button>
        </div>
      </Modal>

      {/* Announcement Modal */}
      <Modal open={showAnnouncementModal} onClose={() => setShowAnnouncementModal(false)} title="New Announcement">
        {error && <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700"><AlertCircle size={15} />{error}</div>}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Title *</label>
            <input value={annForm.title} onChange={(e) => setAnnForm(f => ({ ...f, title: e.target.value }))} className="input-field" placeholder="Announcement title" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Content *</label>
            <textarea value={annForm.content} onChange={(e) => setAnnForm(f => ({ ...f, content: e.target.value }))} className="input-field h-28 resize-none" placeholder="Announcement content..." />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={annForm.is_published} onChange={(e) => setAnnForm(f => ({ ...f, is_published: e.target.checked }))} className="w-4 h-4 rounded accent-[#1a2e5a]" />
            <span className="text-sm text-gray-700">Publish immediately</span>
          </label>
        </div>
        <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-100">
          <button onClick={() => setShowAnnouncementModal(false)} className="btn-secondary">Cancel</button>
          <button onClick={saveAnnouncement} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Plus size={14} />}
            Publish
          </button>
        </div>
      </Modal>
    </div>
  );
}
