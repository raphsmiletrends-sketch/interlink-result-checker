import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Hash, Lock, ShieldCheck, Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { supabase } from '../lib/supabase';
import { useStudentAuth } from '../contexts/StudentAuthContext';
import { Student, StudentPin, Level } from '../types';

const MAX_ATTEMPTS = 5;

function simpleVerifyPin(enteredPin: string, storedHash: string): boolean {
  // Simple comparison - in production, use proper bcrypt via Edge Function
  return enteredPin === storedHash;
}

export default function StudentLogin() {
  const navigate = useNavigate();
  const { setSession } = useStudentAuth();
  const [matric, setMatric] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const matricTrimmed = matric.trim().toUpperCase();
    const pinTrimmed = pin.trim();

    if (!matricTrimmed || !pinTrimmed) {
      setError('Please enter both Matriculation Number and PIN.');
      setLoading(false);
      return;
    }

    try {
      // Check recent failed attempts
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { count: recentFails } = await supabase
        .from('login_attempts')
        .select('*', { count: 'exact', head: true })
        .eq('matric_number', matricTrimmed)
        .eq('success', false)
        .gte('attempted_at', fiveMinutesAgo);

      if ((recentFails || 0) >= MAX_ATTEMPTS) {
        setError('Account is temporarily locked due to too many failed attempts. Please contact the ICT department.');
        setLoading(false);
        return;
      }

      // Find student
      const { data: student, error: studentErr } = await supabase
        .from('students')
        .select('*, departments(*), programmes(*)')
        .eq('matric_number', matricTrimmed)
        .single();

      if (studentErr || !student) {
        await logAttempt(matricTrimmed, false);
        setError('Invalid Matriculation Number or PIN. Please try again.');
        setLoading(false);
        return;
      }

      if (student.status === 'inactive') {
        setError('Your account has been deactivated. Please contact the administration.');
        setLoading(false);
        return;
      }

      if (student.status === 'locked') {
        setError('Your account is locked. Please contact the ICT department for assistance.');
        setLoading(false);
        return;
      }

      // Get active PIN
      const { data: pinRecord } = await supabase
        .from('student_pins')
        .select('*')
        .eq('student_id', student.id)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (!pinRecord) {
        setError('No active PIN found for your account. Please contact the ICT department.');
        setLoading(false);
        return;
      }

      // Verify PIN - stored as plain text for now (admin should set it)
      // In production, use bcrypt via Supabase Edge Function
      const pinMatches = pinTrimmed === pinRecord.pin_hash;

      if (!pinMatches) {
        await logAttempt(matricTrimmed, false);

        // Check if this locks the account
        const { count: totalFails } = await supabase
          .from('login_attempts')
          .select('*', { count: 'exact', head: true })
          .eq('matric_number', matricTrimmed)
          .eq('success', false)
          .gte('attempted_at', fiveMinutesAgo);

        const fails = (totalFails || 0);
        const remaining = MAX_ATTEMPTS - fails;

        if (remaining <= 0) {
          await supabase
            .from('students')
            .update({ status: 'locked' })
            .eq('id', student.id);
          setError('Account locked after too many failed attempts. Please contact the ICT department.');
        } else {
          setError(`Invalid Matriculation Number or PIN. ${remaining} attempt(s) remaining.`);
        }
        setLoading(false);
        return;
      }

      // Success
      await logAttempt(matricTrimmed, true);

      setSession({
        studentId: student.id,
        matricNumber: student.matric_number,
        fullName: student.full_name,
        departmentId: student.department_id,
        programmeId: student.programme_id,
        level: student.level as Level,
      });

      navigate('/student/dashboard');
    } catch (err) {
      setError('A system error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const logAttempt = async (matricNumber: string, success: boolean) => {
    await supabase.from('login_attempts').insert({ matric_number: matricNumber, success });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12" style={{ background: '#f0ede6' }}>
      {/* Back link */}
      <Link
        to="/"
        className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1a2e5a] transition-colors mb-8 self-start max-w-sm mx-auto w-full"
      >
        <ArrowLeft size={15} />
        Back to home
      </Link>

      {/* Crest & Title */}
      <div className="text-center mb-8">
        <div className="w-24 h-24 mx-auto mb-4 bg-white rounded-full shadow-xl border-4 border-[#1a2e5a]/15 flex items-center justify-center overflow-hidden">
          <img src={LOGO} alt="Interlink Polytechnic" className="w-20 h-20 object-contain" />
        </div>
        <h1
          className="text-2xl font-bold text-[#1a2e5a]"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          INTERLINK POLYTECHNIC
        </h1>
        <p className="text-[#c9a227] italic text-sm mt-1">Technological Advancement &amp; Virtue</p>
        <div className="mt-3 inline-flex items-center gap-1.5 bg-[#1a2e5a]/10 text-[#1a2e5a] text-xs font-medium px-3 py-1.5 rounded-full">
          <ShieldCheck size={13} />
          Student Result Portal
        </div>
      </div>

      {/* Login Card */}
      <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 w-full max-w-sm">
        {error && (
          <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-6">
            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Matriculation Number
            </label>
            <div className="relative">
              <Hash size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="E.G. KAIP/ND/2024/001"
                value={matric}
                onChange={(e) => setMatric(e.target.value)}
                className="input-field pl-10"
                autoComplete="username"
                autoCapitalize="characters"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Result Checking PIN
            </label>
            <div className="relative">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type={showPin ? 'text' : 'password'}
                placeholder="Enter your PIN"
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                className="input-field pl-10 pr-10"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full flex items-center justify-center gap-2 py-3"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <ShieldCheck size={17} />
                Check Results
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-6">
          Lost your PIN?{' '}
          <span className="text-[#1a2e5a] font-medium">
            Contact the ICT department or your HOD for a PIN reset.
          </span>
        </p>
      </div>

      {/* Footer */}
      <p className="mt-8 text-xs text-gray-400">
        &copy; {new Date().getFullYear()} Interlink Polytechnic. All rights reserved.
      </p>
    </div>
  );
}
