import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowRight, CheckCircle } from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: '#f0ede6' }}>
      {/* Header */}
      <header className="w-full px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full overflow-hidden bg-white border border-gray-200 flex items-center justify-center flex-shrink-0">
              <img src={LOGO} alt="Logo" className="w-8 h-8 object-contain" />
            </div>
            <span className="font-bold text-[#1a2e5a] text-sm tracking-wide hidden sm:block">INTERLINK POLYTECHNIC</span>
          </div>
          <Link
            to="/check"
            className="flex items-center gap-2 bg-[#1a2e5a] text-white text-sm font-medium px-4 py-2 rounded-xl hover:bg-[#243d73] transition-all shadow-sm"
          >
            <ShieldCheck size={15} />
            Check Results
          </Link>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        <div className="text-center max-w-2xl mx-auto">
          {/* Crest */}
          <div className="w-32 h-32 mx-auto mb-8 bg-white rounded-full shadow-xl border-4 border-[#1a2e5a]/10 flex items-center justify-center overflow-hidden">
            <img src={LOGO} alt="Interlink Polytechnic Logo" className="w-28 h-28 object-contain" />
          </div>

          <h1
            className="text-4xl sm:text-5xl font-bold text-[#1a2e5a] mb-3 tracking-tight"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            INTERLINK POLYTECHNIC
          </h1>
          <p className="text-[#c9a227] font-medium italic text-lg mb-6">
            Technological Advancement &amp; Virtue
          </p>
          <p className="text-gray-500 text-base mb-10 leading-relaxed max-w-md mx-auto">
            Access your academic results securely online. Use your Matriculation Number and Result Checking PIN to view your results.
          </p>

          <Link
            to="/check"
            className="inline-flex items-center gap-2.5 bg-[#1a2e5a] text-white text-base font-semibold px-8 py-4 rounded-2xl hover:bg-[#243d73] transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:scale-95"
          >
            <ShieldCheck size={20} />
            Check My Results
            <ArrowRight size={18} />
          </Link>
        </div>

        {/* Verify Link */}
        <div className="mt-8 text-center">
          <Link
            to="/verify"
            className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-[#1a2e5a] transition-colors"
          >
            <CheckCircle size={15} />
            Verify a result document
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-200/60 py-5 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full overflow-hidden bg-white border border-gray-200 flex-shrink-0">
              <img src={LOGO} alt="Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-xs font-medium text-gray-600">INTERLINK POLYTECHNIC</span>
          </div>
          <p className="text-xs text-gray-400">
            &copy; {new Date().getFullYear()} Interlink Polytechnic. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
