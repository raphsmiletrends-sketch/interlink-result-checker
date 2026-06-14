import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, History, ScrollText, Bell,
  UserCircle, LogOut, Menu, X
} from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { useStudentAuth } from '../../contexts/StudentAuthContext';

const navItems = [
  { path: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/student/results', label: 'Results', icon: FileText },
  { path: '/student/history', label: 'Academic History', icon: History },
  { path: '/student/transcripts', label: 'Transcript Requests', icon: ScrollText },
  { path: '/student/notifications', label: 'Notifications', icon: Bell },
  { path: '/student/profile', label: 'Profile', icon: UserCircle },
];

export default function StudentLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useStudentAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Nav */}
      <header className="bg-[#1a2e5a] text-white sticky top-0 z-30 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/student/dashboard" className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-white border border-white/30 flex items-center justify-center flex-shrink-0">
                <img src={LOGO} alt="Interlink Polytechnic" className="w-8 h-8 object-contain" />
              </div>
              <div className="hidden sm:block">
                <span className="font-bold text-sm leading-none">INTERLINK POLYTECHNIC</span>
                <p className="text-[10px] text-[#c9a227] font-medium">Student Portal</p>
              </div>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      active ? 'bg-[#c9a227] text-white' : 'text-gray-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <item.icon size={14} />
                    {item.label}
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-gray-300 hover:bg-red-500/20 hover:text-red-300 transition-all ml-2"
              >
                <LogOut size={14} />
                Logout
              </button>
            </nav>

            {/* Mobile menu button */}
            <button
              className="md:hidden p-2 rounded-lg text-gray-300 hover:bg-white/10"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>

          {/* Mobile Nav */}
          {menuOpen && (
            <div className="md:hidden border-t border-white/10 py-2 pb-3">
              {navItems.map((item) => {
                const active = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all ${
                      active ? 'text-[#c9a227]' : 'text-gray-300 hover:text-white'
                    }`}
                  >
                    <item.icon size={16} />
                    {item.label}
                  </Link>
                );
              })}
              <button
                onClick={handleLogout}
                className="flex items-center gap-3 px-4 py-2.5 w-full text-sm font-medium text-red-300 hover:text-red-200"
              >
                <LogOut size={16} />
                Logout
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {children}
      </main>
    </div>
  );
}
