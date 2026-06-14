import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Check, Megaphone } from 'lucide-react';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';

export default function StudentNotifications() {
  const { session } = useStudentAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: notif }, { data: ann }] = await Promise.all([
        supabase.from('notifications').select('*').eq('student_id', session!.studentId).order('created_at', { ascending: false }),
        supabase.from('announcements').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(5),
      ]);
      setNotifications(notif || []);
      setAnnouncements(ann || []);
      setLoading(false);

      // Mark all as read
      await supabase.from('notifications').update({ is_read: true }).eq('student_id', session!.studentId).eq('is_read', false);
    };
    if (session?.studentId) load();
  }, [session]);

  const typeStyles: Record<string, string> = {
    info: 'bg-blue-50 border-blue-100 text-blue-700',
    success: 'bg-emerald-50 border-emerald-100 text-emerald-700',
    warning: 'bg-amber-50 border-amber-100 text-amber-700',
    error: 'bg-red-50 border-red-100 text-red-700',
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-[#1a2e5a]/20 border-t-[#1a2e5a] rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
        <p className="text-gray-500 text-sm mt-0.5">Your messages and institution announcements</p>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold text-gray-700 text-sm mb-3 flex items-center gap-2">
            <Megaphone size={15} className="text-[#c9a227]" />
            Institution Announcements
          </h2>
          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="card p-4 border-l-4 border-[#c9a227]">
                <p className="font-semibold text-gray-900 text-sm">{a.title}</p>
                <p className="text-gray-600 text-sm mt-1">{a.content}</p>
                <p className="text-gray-400 text-xs mt-2">{new Date(a.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Notifications */}
      <h2 className="font-semibold text-gray-700 text-sm mb-3 flex items-center gap-2">
        <Bell size={15} className="text-[#1a2e5a]" />
        Your Notifications
      </h2>

      {notifications.length === 0 ? (
        <div className="card p-12 text-center">
          <BellOff size={40} className="text-gray-200 mx-auto mb-4" />
          <h3 className="font-semibold text-gray-500 mb-2">No Notifications</h3>
          <p className="text-gray-400 text-sm">You have no notifications at this time.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id} className={`p-4 rounded-xl border text-sm flex gap-3 ${typeStyles[n.type] || typeStyles.info} ${n.is_read ? 'opacity-70' : ''}`}>
              <div className="w-1.5 h-1.5 rounded-full bg-current mt-1.5 flex-shrink-0 opacity-60" />
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{n.title}</p>
                <p className="mt-0.5 opacity-80">{n.message}</p>
                <p className="text-xs opacity-60 mt-1">{new Date(n.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
