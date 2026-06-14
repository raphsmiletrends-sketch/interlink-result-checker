import React, { useEffect, useState } from 'react';
import {
  Users, Building2, BookOpen, Calendar, ClipboardList,
  CheckCircle, Clock, TrendingUp, Award, AlertTriangle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Stats = {
  students: number;
  departments: number;
  courses: number;
  sessions: number;
  published: number;
  pending: number;
  transcriptRequests: number;
};

type GpaDistribution = { range: string; count: number; color: string }[];

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    students: 0, departments: 0, courses: 0, sessions: 0,
    published: 0, pending: 0, transcriptRequests: 0,
  });
  const [topStudents, setTopStudents] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [gpaData, setGpaData] = useState<GpaDistribution>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    setLoading(true);
    const [
      { count: students },
      { count: departments },
      { count: courses },
      { count: sessions },
      { count: published },
      { count: pending },
      { count: transcriptRequests },
      { data: cgpaRecords },
      { data: activity },
    ] = await Promise.all([
      supabase.from('students').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('departments').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabase.from('courses').select('*', { count: 'exact', head: true }),
      supabase.from('sessions').select('*', { count: 'exact', head: true }),
      supabase.from('results').select('*', { count: 'exact', head: true }).eq('is_published', true),
      supabase.from('results').select('*', { count: 'exact', head: true }).eq('is_published', false).eq('is_approved', false),
      supabase.from('transcript_requests').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('cgpa_records').select('*, students(full_name, matric_number, departments(name), programmes(code))').order('cgpa', { ascending: false }).limit(5),
      supabase.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(8),
    ]);

    setStats({
      students: students || 0,
      departments: departments || 0,
      courses: courses || 0,
      sessions: sessions || 0,
      published: published || 0,
      pending: pending || 0,
      transcriptRequests: transcriptRequests || 0,
    });

    setTopStudents(cgpaRecords || []);
    setRecentActivity(activity || []);

    // Build GPA distribution
    const records = cgpaRecords || [];
    const dist = [
      { range: 'Distinction (3.50–4.00)', count: records.filter((r: any) => r.cgpa >= 3.5).length, color: '#059669' },
      { range: 'Upper Credit (3.00–3.49)', count: records.filter((r: any) => r.cgpa >= 3.0 && r.cgpa < 3.5).length, color: '#2563eb' },
      { range: 'Lower Credit (2.50–2.99)', count: records.filter((r: any) => r.cgpa >= 2.5 && r.cgpa < 3.0).length, color: '#0284c7' },
      { range: 'Pass (2.00–2.49)', count: records.filter((r: any) => r.cgpa >= 2.0 && r.cgpa < 2.5).length, color: '#d97706' },
      { range: 'Probation (<2.00)', count: records.filter((r: any) => r.cgpa < 2.0).length, color: '#dc2626' },
    ];
    setGpaData(dist);
    setLoading(false);
  };

  const statCards = [
    { label: 'Total Students', value: stats.students, icon: Users, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100' },
    { label: 'Departments', value: stats.departments, icon: Building2, color: 'bg-emerald-50 text-emerald-600', border: 'border-emerald-100' },
    { label: 'Courses', value: stats.courses, icon: BookOpen, color: 'bg-violet-50 text-violet-600', border: 'border-violet-100' },
    { label: 'Sessions', value: stats.sessions, icon: Calendar, color: 'bg-amber-50 text-amber-600', border: 'border-amber-100' },
    { label: 'Published Results', value: stats.published, icon: CheckCircle, color: 'bg-green-50 text-green-600', border: 'border-green-100' },
    { label: 'Pending Results', value: stats.pending, icon: Clock, color: 'bg-orange-50 text-orange-600', border: 'border-orange-100' },
    { label: 'Transcript Requests', value: stats.transcriptRequests, icon: ClipboardList, color: 'bg-pink-50 text-pink-600', border: 'border-pink-100' },
  ];

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">Welcome to Interlink Polytechnic Admin Portal</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map((s) => (
          <div key={s.label} className={`card p-5 border ${s.border}`}>
            <div className="flex items-center justify-between mb-3">
              <p className="text-gray-500 text-xs font-medium">{s.label}</p>
              <div className={`w-8 h-8 rounded-lg ${s.color} flex items-center justify-center`}>
                <s.icon size={16} />
              </div>
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {loading ? '—' : s.value.toLocaleString()}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Students */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-gray-900 flex items-center gap-2">
              <Award size={18} className="text-[#c9a227]" />
              Top Performing Students
            </h2>
          </div>
          {topStudents.length === 0 ? (
            <div className="text-center py-10 text-gray-400 text-sm">
              No CGPA records yet. Upload results to see rankings.
            </div>
          ) : (
            <div className="space-y-3">
              {topStudents.map((s: any, idx: number) => (
                <div key={s.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${
                    idx === 0 ? 'bg-[#c9a227] text-white' :
                    idx === 1 ? 'bg-gray-300 text-gray-700' :
                    idx === 2 ? 'bg-amber-700 text-white' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-gray-900 text-sm truncate">{s.students?.full_name}</p>
                    <p className="text-gray-400 text-xs">{s.students?.matric_number} · {s.students?.departments?.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#1a2e5a] text-sm">{s.cgpa.toFixed(2)}</p>
                    <p className="text-xs text-gray-400">{s.classification}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* GPA Distribution */}
        <div className="card p-6">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-5">
            <TrendingUp size={18} className="text-[#1a2e5a]" />
            GPA Classification
          </h2>
          {gpaData.every(d => d.count === 0) ? (
            <div className="text-center py-10 text-gray-400 text-sm">No data available yet</div>
          ) : (
            <div className="space-y-3">
              {gpaData.map((d) => {
                const total = gpaData.reduce((a, b) => a + b.count, 0);
                const pct = total > 0 ? Math.round((d.count / total) * 100) : 0;
                return (
                  <div key={d.range}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-600 truncate mr-2">{d.range}</span>
                      <span className="font-medium text-gray-800 flex-shrink-0">{d.count}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, background: d.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Activity */}
      {recentActivity.length > 0 && (
        <div className="card p-6 mt-6">
          <h2 className="font-semibold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-2">
            {recentActivity.map((log: any) => (
              <div key={log.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                <div className="w-2 h-2 rounded-full bg-[#1a2e5a] flex-shrink-0" />
                <p className="text-sm text-gray-700 flex-1">{log.action}</p>
                <span className="text-xs text-gray-400 flex-shrink-0">
                  {new Date(log.created_at).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
