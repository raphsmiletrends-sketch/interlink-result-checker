import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, History, ScrollText, Bell, UserCircle,
  Download, TrendingUp, Award, BookOpen
} from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';
import { getClassificationColor } from '../../lib/grading';

export default function StudentDashboard() {
  const { session } = useStudentAuth();
  const [student, setStudent] = useState<any>(null);
  const [cgpa, setCgpa] = useState<any>(null);
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [latestGpa, setLatestGpa] = useState<any>(null);
  const [notifications, setNotifications] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (session?.studentId) loadData();
  }, [session]);

  const loadData = async () => {
    const [
      { data: stu },
      { data: cgpaRec },
      { data: curr },
      { data: notifCount },
    ] = await Promise.all([
      supabase.from('students').select('*, departments(*), programmes(*)').eq('id', session!.studentId).single(),
      supabase.from('cgpa_records').select('*').eq('student_id', session!.studentId).single(),
      supabase.from('sessions').select('*').eq('is_current', true).single(),
      supabase.from('notifications').select('*', { count: 'exact', head: true }).eq('student_id', session!.studentId).eq('is_read', false),
    ]);

    setStudent(stu);
    setCgpa(cgpaRec);
    setCurrentSession(curr);
    setNotifications((notifCount as any)?.count || 0);

    if (curr) {
      const { data: gpa } = await supabase.from('gpa_records').select('*').eq('student_id', session!.studentId).eq('session_id', curr.id).order('updated_at', { ascending: false }).limit(1).single();
      setLatestGpa(gpa);
    }

    setLoading(false);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-[#1a2e5a]/20 border-t-[#1a2e5a] rounded-full animate-spin" /></div>;

  const classification = cgpa?.classification || (latestGpa ? null : null);
  const displayCgpa = cgpa?.cgpa?.toFixed(2) || '—';
  const displayGpa = latestGpa?.gpa?.toFixed(2) || '—';

  const quickActions = [
    { icon: FileText, label: 'View Results', to: '/student/results', color: 'text-blue-600 bg-blue-50' },
    { icon: Download, label: 'Download Result Slip', to: '/student/results', color: 'text-emerald-600 bg-emerald-50' },
    { icon: ScrollText, label: 'Request Transcript', to: '/student/transcripts', color: 'text-violet-600 bg-violet-50' },
    { icon: History, label: 'Academic History', to: '/student/history', color: 'text-amber-600 bg-amber-50' },
    { icon: Bell, label: `Notifications${notifications > 0 ? ` (${notifications})` : ''}`, to: '/student/notifications', color: 'text-orange-600 bg-orange-50' },
    { icon: UserCircle, label: 'Update Profile', to: '/student/profile', color: 'text-gray-600 bg-gray-100' },
  ];

  return (
    <div className="max-w-4xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-[#1a2e5a] rounded-2xl p-6 mb-6 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-12 translate-x-12" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-white/5 rounded-full translate-y-8 -translate-x-8" />
        <div className="relative flex flex-col sm:flex-row items-start gap-5">
          {/* Passport */}
          <div className="flex-shrink-0">
            {student?.passport_url ? (
              <img src={student.passport_url} alt="Passport" className="w-20 h-24 rounded-xl object-cover border-2 border-white/20 shadow-lg" />
            ) : (
              <div className="w-20 h-24 rounded-xl bg-white/10 border-2 border-white/20 flex items-center justify-center">
                <span className="text-white/40 text-3xl font-bold">?</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <p className="text-white/60 text-xs font-medium mb-0.5">Welcome back,</p>
            <h1 className="text-xl font-bold text-white mb-1 leading-tight">{student?.full_name}</h1>
            <p className="text-[#c9a227] font-mono text-sm">{student?.matric_number}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              <span className="bg-white/10 text-white/80 text-xs px-2.5 py-1 rounded-full">{student?.departments?.name || '—'}</span>
              <span className="bg-white/10 text-white/80 text-xs px-2.5 py-1 rounded-full">{student?.programmes?.name || '—'}</span>
              <span className="bg-[#c9a227]/20 text-[#c9a227] text-xs font-semibold px-2.5 py-1 rounded-full">{student?.level}</span>
            </div>
          </div>

          {/* GPA Card */}
          <div className="sm:text-right mt-2 sm:mt-0">
            <div className="bg-white/10 rounded-xl p-4">
              <p className="text-white/60 text-xs mb-1">Semester GPA</p>
              <p className="text-3xl font-bold text-white">{displayGpa}</p>
              <div className="border-t border-white/20 mt-2 pt-2">
                <p className="text-white/60 text-xs mb-0.5">CGPA</p>
                <p className="text-lg font-bold text-[#c9a227]">{displayCgpa}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Academic Standing */}
      {classification && (
        <div className={`rounded-xl p-4 mb-6 border flex items-center gap-3 ${getClassificationColor(classification)}`}>
          <Award size={20} />
          <div>
            <p className="font-semibold text-sm">Academic Standing: {classification}</p>
            <p className="text-xs opacity-70">{currentSession?.name || ''} Academic Session</p>
          </div>
        </div>
      )}

      {/* Info Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Programme', value: student?.programmes?.code || '—' },
          { label: 'Level', value: student?.level || '—' },
          { label: 'Session', value: currentSession?.name || '—' },
          { label: 'Gender', value: student?.gender || '—' },
        ].map((item) => (
          <div key={item.label} className="card p-4">
            <p className="text-gray-400 text-xs mb-1">{item.label}</p>
            <p className="font-semibold text-gray-900 text-sm">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-6">
        <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
          <BookOpen size={17} className="text-[#1a2e5a]" />
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {quickActions.map((action) => (
            <Link
              key={action.label}
              to={action.to}
              className="flex items-center gap-3 p-3.5 rounded-xl border border-gray-100 hover:border-[#1a2e5a]/20 hover:bg-gray-50 transition-all group"
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${action.color}`}>
                <action.icon size={18} />
              </div>
              <span className="text-sm font-medium text-gray-700 group-hover:text-[#1a2e5a] leading-tight">{action.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
