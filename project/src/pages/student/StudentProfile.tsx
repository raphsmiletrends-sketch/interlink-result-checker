import React, { useEffect, useState } from 'react';
import {
  UserCircle, Mail, Phone, Lock, Eye, EyeOff,
  CheckCircle, AlertCircle, Save
} from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { useStudentAuth } from '../../contexts/StudentAuthContext';
import { supabase } from '../../lib/supabase';

export default function StudentProfile() {
  const { session } = useStudentAuth();
  const [student, setStudent] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [form, setForm] = useState({ email: '', phone: '' });
  const [passwordForm, setPasswordForm] = useState({ current: '', newPass: '', confirm: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase.from('students').select('*, departments(*), programmes(*)').eq('id', session!.studentId).single();
      setStudent(data);
      setForm({ email: data?.email || '', phone: data?.phone || '' });
      setLoading(false);
    };
    if (session?.studentId) load();
  }, [session]);

  const handleSaveProfile = async () => {
    setSaving(true); setMessage(null);
    const { error } = await supabase.from('students').update({ email: form.email || null, phone: form.phone || null, updated_at: new Date().toISOString() }).eq('id', session!.studentId);
    if (error) setMessage({ type: 'error', text: error.message });
    else setMessage({ type: 'success', text: 'Profile updated successfully.' });
    setSaving(false);
    setTimeout(() => setMessage(null), 3000);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-4 border-[#1a2e5a]/20 border-t-[#1a2e5a] rounded-full animate-spin" /></div>;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Profile Settings</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your personal information</p>
      </div>

      {message && (
        <div className={`flex items-center gap-2 px-4 py-3 rounded-xl mb-4 text-sm ${message.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle size={15} /> : <AlertCircle size={15} />}
          {message.text}
        </div>
      )}

      {/* Student Info Card */}
      <div className="card p-6 mb-5">
        <div className="flex items-start gap-5 mb-5">
          <div className="flex-shrink-0">
            {student?.passport_url ? (
              <img src={student.passport_url} alt="" className="w-20 h-20 rounded-2xl object-cover border-2 border-gray-200" />
            ) : (
              <div className="w-20 h-20 rounded-2xl bg-gray-100 border-2 border-gray-200 flex items-center justify-center">
                <span className="text-gray-300 text-2xl font-bold">?</span>
              </div>
            )}
          </div>
          <div>
            <h2 className="font-bold text-gray-900 text-lg">{student?.full_name}</h2>
            <p className="text-gray-500 font-mono text-sm">{student?.matric_number}</p>
            <div className="flex flex-wrap gap-2 mt-2">
              <span className="text-xs bg-[#1a2e5a]/10 text-[#1a2e5a] px-2.5 py-0.5 rounded-full font-medium">{student?.departments?.name || '—'}</span>
              <span className="text-xs bg-[#c9a227]/10 text-[#c9a227] px-2.5 py-0.5 rounded-full font-medium">{student?.programmes?.code} — {student?.level}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4 text-sm">
          {[
            ['Gender', student?.gender || '—'],
            ['Admission Year', student?.admission_year || '—'],
          ].map(([label, value]) => (
            <div key={label} className="p-3 bg-gray-50 rounded-xl">
              <p className="text-gray-400 text-xs mb-0.5">{label}</p>
              <p className="font-medium text-gray-700">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Editable Contact Info */}
      <div className="card p-6 mb-5">
        <h2 className="font-semibold text-gray-900 mb-4">Contact Information</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="email" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} className="input-field pl-10" placeholder="your@email.com" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Phone Number</label>
            <div className="relative">
              <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input type="tel" value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} className="input-field pl-10" placeholder="08012345678" />
            </div>
          </div>
        </div>
        <div className="flex justify-end mt-5 pt-4 border-t border-gray-100">
          <button onClick={handleSaveProfile} disabled={saving} className="btn-primary flex items-center gap-2">
            {saving ? <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Save size={14} />}
            Save Changes
          </button>
        </div>
      </div>

      {/* PIN Notice */}
      <div className="card p-5 bg-amber-50 border-amber-200">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Lock size={16} className="text-amber-600" />
          </div>
          <div>
            <h3 className="font-semibold text-amber-800 text-sm">Result Checking PIN</h3>
            <p className="text-amber-700 text-xs mt-1 leading-relaxed">
              Your Result Checking PIN can only be changed by the institution's ICT department or your Head of Department.
              If you have lost your PIN, please contact the ICT department with your matriculation number to request a PIN reset.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
