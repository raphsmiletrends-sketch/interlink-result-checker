import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, Building2, BookOpen, Calendar,
  ClipboardList, BarChart3, FileText, Key, Layers, Bell,
  LogOut, Menu, X, ChevronRight, Shield
} from 'lucide-react';

const LOGO = '/WhatsApp_Image_2026-06-12_at_04.52.47_(1).jpeg';
import { useAdminAuth } from '../../contexts/AdminAuthContext';

const navItems = [
  {
    section: 'OVERVIEW',
    items: [
      { path: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ],
  },
  {
    section: 'ACADEMIC',
    items: [
      { path: '/admin/students', label: 'Students', icon: Users },
      { path: '/admin/departments', label: 'Departments', icon: Building2 },
      { path: '/admin/courses', label: 'Courses', icon: BookOpen },
      { path: '/admin/sessions', label: 'Sessions', icon: Calendar },
    ],
  },
  {
    section: 'RESULTS',
    items: [
      { path: '/admin/results', label: 'Manage Results', icon: ClipboardList },
      { path: '/admin/reports', label: 'Reports', icon: BarChart3 },
      { path: '/admin/transcripts', label: 'Transcripts', icon: FileText },
    ],
  },
  {
    section: 'SYSTEM',
    items: [
      { path: '/admin/pins', label: 'PIN Management', icon: Key },
      { path: '/admin/bulk-pins', label: 'Bulk PIN Generator', icon: Layers },
      { path: '/admin/notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

type Props = { children: React.ReactNode };

export default function AdminLayout({ children }: Props) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAdminAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 bg-white border border-white/20">
            <img src={LOGO} alt="Logo" className="w-8 h-8 object-contain" />
          </div>
          <div>
            <div className="text-white font-bold text-sm leading-tight">INTERLINK</div>
            <div className="text-white font-bold text-sm leading-tight">POLYTECHNIC</div>
          </div>
        </div>
        <div className="mt-2">
          <span className="text-[#c9a227] text-xs font-semibold tracking-widest flex items-center gap-1">
            <Shield size={10} />
            ADMIN PORTAL
          </span>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin px-3">
        {navItems.map((group) => (
          <div key={group.section} className="mb-5">
            <p className="text-gray-400 text-[10px] font-semibold tracking-widest px-2 mb-2">{group.section}</p>
            {group.items.map((item) => {
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium mb-0.5 transition-all duration-150 group ${
                    active
                      ? 'bg-[#c9a227] text-white shadow-lg'
                      : 'text-gray-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <item.icon size={17} className={active ? 'text-white' : 'text-gray-400 group-hover:text-white'} />
                  {item.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="px-3 py-4 border-t border-white/10">
        <div className="px-3 py-2 mb-2">
          <p className="text-white text-xs font-medium truncate">{user?.email}</p>
          <p className="text-gray-400 text-[11px]">Administrator</p>
        </div>
        <button
          onClick={handleSignOut}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-gray-300 hover:bg-white/10 hover:text-white transition-all"
        >
          <LogOut size={17} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col w-52 bg-[#1a2e5a] flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="absolute left-0 top-0 bottom-0 w-52 bg-[#1a2e5a] z-50">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header */}
        <div className="lg:hidden bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-lg text-gray-600 hover:bg-gray-100">
            <Menu size={20} />
          </button>
          <span className="font-semibold text-[#1a2e5a] text-sm">Admin Portal</span>
          <div className="w-9" />
        </div>

        <main className="flex-1 overflow-y-auto p-6 scrollbar-thin">
          {children}
        </main>
      </div>
    </div>
  );
}
