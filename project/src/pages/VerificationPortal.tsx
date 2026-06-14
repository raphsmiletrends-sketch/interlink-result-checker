import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ShieldCheck, CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { supabase } from '../lib/supabase';

export default function VerificationPortal() {
  const [verificationCode, setVerificationCode] = useState('');
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = verificationCode.trim().toUpperCase();
    if (!code) { setError('Please enter a verification number.'); return; }
    setLoading(true); setError(''); setResult(null);

    const { data, error: err } = await supabase
      .from('result_verification')
      .select('*, students(full_name, departments(name), programmes(name, code), level), sessions(name)')
      .eq('verification_number', code)
      .single();

    if (err || !data) {
      setError('No record found for this verification number. Please check and try again.');
      setLoading(false); return;
    }

    // Get CGPA for classification
    const { data: cgpa } = await supabase.from('cgpa_records').select('classification, cgpa').eq('student_id', data.student_id).single();

    setResult({ ...data, cgpa });
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#f0ede6' }}>
      {/* Header */}
      <header className="w-full px-6 py-4 border-b border-gray-200/60">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full overflow-hidden bg-white border border-gray-200 flex-shrink-0">
              <img src={LOGO} alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="font-bold text-[#1a2e5a] text-sm">INTERLINK POLYTECHNIC</span>
          </Link>
          <Link to="/" className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#1a2e5a] transition-colors">
            <ArrowLeft size={14} />
            Back
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-16">
        {/* Title */}
        <div className="text-center mb-10">
          <div className="w-14 h-14 bg-[#1a2e5a] rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldCheck size={28} className="text-[#c9a227]" />
          </div>
          <h1 className="text-2xl font-bold text-[#1a2e5a]" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
            Result Verification Portal
          </h1>
          <p className="text-gray-500 text-sm mt-2">
            Verify the authenticity of Interlink Polytechnic academic documents
          </p>
        </div>

        {/* Verification Form */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 mb-6">
          <h2 className="font-semibold text-gray-900 mb-1">Enter Verification Number</h2>
          <p className="text-gray-500 text-xs mb-5">
            The verification number can be found at the bottom of any official result slip or transcript.
          </p>

          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-200 rounded-xl px-4 py-3 mb-4 text-sm text-red-700">
              <AlertCircle size={15} /> {error}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="e.g., IPV-A2B3C4D5"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                className="input-field pl-10 font-mono uppercase"
                autoCapitalize="characters"
              />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2 py-3">
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Verifying...</>
              ) : (
                <><ShieldCheck size={17} />Verify Document</>
              )}
            </button>
          </form>
        </div>

        {/* Result */}
        {result && (
          <div className="bg-white rounded-2xl shadow-xl border border-emerald-200 overflow-hidden">
            <div className="bg-emerald-500 p-5 text-white">
              <div className="flex items-center gap-3">
                <CheckCircle size={24} />
                <div>
                  <p className="font-bold">Document Verified Successfully</p>
                  <p className="text-emerald-100 text-sm">This document is authentic and was issued by Interlink Polytechnic.</p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                {[
                  ['Student Name', result.students?.full_name],
                  ['Programme', result.students?.programmes?.name],
                  ['Department', result.students?.departments?.name],
                  ['Level', result.level || result.students?.level],
                  ['Session', result.sessions?.name],
                  ['Semester', result.semester ? `${result.semester} Semester` : 'N/A'],
                  ['Classification', result.cgpa?.classification || '—'],
                  ['Verification No.', result.verification_number],
                ].map(([label, value]) => (
                  <div key={label} className="p-3 bg-gray-50 rounded-xl">
                    <p className="text-gray-400 text-xs mb-0.5">{label}</p>
                    <p className="font-medium text-gray-900">{value || '—'}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 p-4 bg-emerald-50 border border-emerald-100 rounded-xl text-center">
                <p className="text-emerald-700 text-xs">
                  This verification was performed on {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}.
                  Specific academic scores are not disclosed through this portal.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Note */}
        <div className="mt-8 p-5 bg-white/60 rounded-2xl border border-gray-200 text-sm text-gray-500">
          <p className="font-medium text-gray-700 mb-2">Important Notice</p>
          <ul className="space-y-1 text-xs">
            <li>• This portal verifies the authenticity of result documents only.</li>
            <li>• Specific academic scores and GPA figures are not displayed for privacy.</li>
            <li>• For official transcripts, contact the Academic Registry directly.</li>
            <li>• Suspected forgeries should be reported to the institution immediately.</li>
          </ul>
        </div>
      </main>

      <footer className="border-t border-gray-200/60 py-4 px-6 text-center">
        <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} Interlink Polytechnic. All rights reserved.</p>
      </footer>
    </div>
  );
}
