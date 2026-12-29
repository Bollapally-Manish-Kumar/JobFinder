/**
 * Layout Component - Precision workspace shell with contextual top bar and architectural sidebar
 */

import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Bookmark,
  FileText,
  CreditCard,
  LogOut,
  Menu,
  X,
  ClipboardList,
  Sparkles,
  Shield,
  Bell,
  Zap,
  Map,
  ChevronRight,
  User,
} from 'lucide-react';
import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import useAuthStore from '../hooks/useAuthStore';

const coreNav = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, group: 'Workspace' },
  { name: 'Job Map', href: '/job-map', icon: Map, group: 'Workspace' },
  { name: 'AxonApply', href: '/axon-apply', icon: Zap, tag: 'Co-Pilot', group: 'Workspace' },
];

const toolsNav = [
  { name: 'AxonMatch', href: '/ai-match', icon: Sparkles, group: 'Intelligence' },
  { name: 'AxonResume', href: '/resume-builder', icon: FileText, group: 'Intelligence' },
];

const accountNav = [
  { name: 'Saved Jobs', href: '/saved-jobs', icon: Bookmark, group: 'Library' },
  { name: 'Applications', href: '/my-applications', icon: ClipboardList, group: 'Library' },
  { name: 'Plans & Billing', href: '/payment', icon: CreditCard, group: 'Account' },
];

const ROUTE_META = {
  '/dashboard': { section: 'Discovery', title: 'Job Feed' },
  '/job-map': { section: 'Discovery', title: 'Ecosystem Map' },
  '/axon-apply': { section: 'Workflow', title: 'AxonApply Co-Pilot' },
  '/ai-match': { section: 'Intelligence', title: 'Resume & Role Diagnostics' },
  '/resume-builder': { section: 'Intelligence', title: 'Resume Typesetting Studio' },
  '/saved-jobs': { section: 'Library', title: 'Saved Shortlist' },
  '/my-applications': { section: 'Library', title: 'Application Pipeline' },
  '/payment': { section: 'Account', title: 'Plans & Billing' },
  '/profile': { section: 'Account', title: 'Profile & Resume Dossier' },
  '/admin-dashboard': { section: 'Administration', title: 'Operations Console' },
  '/manage-jfp-9030405493': { section: 'Administration', title: 'Payment Verification' },
};

function NavItem({ item, isActive, onClick }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.href}
      onClick={onClick}
      className={`group relative flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] transition-colors ${
        isActive
          ? 'bg-white/[0.06] text-[#F4F6FF] font-medium'
          : 'text-[#8A8F98] hover:text-[#E6E8F0] hover:bg-white/[0.03]'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#6870FF]"
        />
      )}
      <Icon
        className={`w-4 h-4 flex-shrink-0 transition-colors ${
          isActive ? 'text-[#6870FF]' : 'text-[#686D77] group-hover:text-[#AEB4C2]'
        }`}
      />
      <span className="truncate">{item.name}</span>
      {item.tag && (
        <span
          className={`ml-auto text-[10px] font-medium px-1.5 py-0.5 rounded border ${
            isActive
              ? 'border-[#6870FF]/40 bg-[#6870FF]/15 text-[#C9CEFF]'
              : 'border-white/[0.08] bg-white/[0.03] text-[#8A8F98]'
          }`}
        >
          {item.tag}
        </span>
      )}
    </Link>
  );
}

function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const currentMeta = ROUTE_META[location.pathname] || {
    section: 'Workspace',
    title: 'GoAxonAI',
  };

  return (
    <div className="min-h-screen bg-[#0B0B0F] text-[#F4F6FF] flex">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/65 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-60 bg-[#0D0F14] border-r border-white/[0.07] flex flex-col transform transition-transform duration-200 ease-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-14 px-4 flex items-center justify-between border-b border-white/[0.06] flex-shrink-0">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 rounded-md border border-white/10 overflow-hidden bg-[#141720] flex-shrink-0">
              <img src="/logo.png" alt="GoAxonAI" className="w-full h-full object-cover" />
            </div>
            <span className="text-sm font-semibold text-[#F4F6FF] tracking-tight">
              GoAxonAI
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-[#8A8F98] hover:text-white hover:bg-white/[0.05]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5 custom-sidebar-scroll">
          <div>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#5E636E]">
              Discovery & Workflow
            </div>
            <div className="space-y-0.5">
              {coreNav.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  isActive={location.pathname === item.href}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#5E636E]">
              Intelligence Tools
            </div>
            <div className="space-y-0.5">
              {toolsNav.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  isActive={location.pathname === item.href}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          </div>

          <div>
            <div className="px-3 mb-1.5 text-[11px] font-medium text-[#5E636E]">
              Tracking & Account
            </div>
            <div className="space-y-0.5">
              {accountNav.map((item) => (
                <NavItem
                  key={item.href}
                  item={item}
                  isActive={location.pathname === item.href}
                  onClick={() => setSidebarOpen(false)}
                />
              ))}
            </div>
          </div>

          {user?.role === 'ADMIN' && (
            <div>
              <div className="px-3 mb-1.5 text-[11px] font-medium text-[#5E636E]">
                Administration
              </div>
              <div className="space-y-0.5">
                <NavItem
                  item={{ name: 'Operations Console', href: '/admin-dashboard', icon: Shield }}
                  isActive={location.pathname === '/admin-dashboard'}
                  onClick={() => setSidebarOpen(false)}
                />
                <NavItem
                  item={{ name: 'UTR Verification', href: '/manage-jfp-9030405493', icon: CreditCard }}
                  isActive={location.pathname === '/manage-jfp-9030405493'}
                  onClick={() => setSidebarOpen(false)}
                />
              </div>
            </div>
          )}
        </nav>

        {/* Bottom User Account Dock */}
        <div className="p-3 border-t border-white/[0.06] flex-shrink-0">
          <div
            className={`flex items-center gap-2 rounded-lg p-2 border transition-colors ${
              location.pathname === '/profile'
                ? 'bg-white/[0.06] border-[#6870FF]/50'
                : 'bg-[#11131A] border-white/[0.06] hover:border-white/[0.12]'
            }`}
          >
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              title="Account & Resume Dossier"
              className="flex items-center gap-2.5 min-w-0 flex-1"
            >
              <div className="w-8 h-8 rounded-md bg-[#1B1F2B] border border-white/[0.08] flex items-center justify-center text-xs font-semibold text-[#F4F6FF] flex-shrink-0">
                {(user?.name?.charAt(0) || 'U').toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-[#F4F6FF] truncate">
                    {user?.name || 'User'}
                  </span>
                  <span
                    className={`text-[9px] font-mono px-1.5 py-0.2 rounded border flex-shrink-0 ${
                      user?.role === 'ADMIN'
                        ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                        : 'bg-white/[0.04] text-[#AEB4C2] border-white/[0.08]'
                    }`}
                  >
                    {user?.role === 'ADMIN' ? 'ADMIN' : user?.plan || 'BASIC'}
                  </span>
                </div>
                <div className="text-[11px] text-[#686D77] truncate">
                  {user?.email || 'Manage profile'}
                </div>
              </div>
            </Link>
            <button
              onClick={handleLogout}
              className="p-1.5 text-[#686D77] hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors flex-shrink-0"
              title="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0 min-h-screen">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-[#0B0B0F]/90 backdrop-blur-sm border-b border-white/[0.06] px-4 md:px-7 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 -ml-1 text-[#8A8F98] hover:text-white hover:bg-white/[0.05] rounded-md transition-colors"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] min-w-0">
              <span className="text-[#686D77] hidden sm:inline">{currentMeta.section}</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#4A4E58] hidden sm:inline flex-shrink-0" />
              <span className="text-[#F4F6FF] font-medium truncate">{currentMeta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden md:inline text-xs text-[#686D77] tabular-nums">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              })}
            </span>

            <div className="hidden md:block h-3.5 w-px bg-white/[0.08]" />

            <button
              onClick={() =>
                toast('AxonApply Co-Pilot is ready in your workspace.', { duration: 2500 })
              }
              className="p-1.5 text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.05] rounded-md transition-colors relative"
              title="Notifications"
            >
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#6870FF] rounded-full" />
              <Bell className="w-4 h-4" />
            </button>

            <Link
              to="/profile"
              className="p-1.5 text-[#8A8F98] hover:text-[#F4F6FF] hover:bg-white/[0.05] rounded-md transition-colors"
              title="Profile & Resume"
            >
              <User className="w-4 h-4" />
            </Link>

            {user?.role !== 'ADMIN' && (!user?.paymentVerified || user?.plan === 'BASIC') && (
              <Link
                to="/payment"
                className="inline-flex items-center gap-1.5 bg-[#F4F6FF] hover:bg-white text-[#0B0B0F] text-xs font-semibold px-3 py-1.5 rounded-md transition-colors"
              >
                <span>Upgrade</span>
              </Link>
            )}
          </div>
        </header>

        {/* Scrollable Content Canvas */}
        <main className="flex-1 min-w-0 px-4 py-5 md:px-7 md:py-6">
          {children}
        </main>
      </div>

      {/* Storex Ad - subtle dismissible card */}
      <StorexAd />
    </div>
  );
}

function StorexAd() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem('storex_ad_dismissed')) return;
    const t = setTimeout(() => setVisible(true), 3000);
    return () => clearTimeout(t);
  }, []);

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem('storex_ad_dismissed', '1');
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-60 bg-[#12151D] border border-white/[0.08] rounded-xl shadow-2xl shadow-black/50 p-3 animate-fade-in">
      <button
        onClick={dismiss}
        className="absolute top-2 right-2 text-[#686D77] hover:text-white transition-colors"
        aria-label="Close"
      >
        <X className="w-3.5 h-3.5" />
      </button>
      <p className="text-[10px] font-medium text-[#686D77] mb-1.5">Sponsored</p>
      <a
        href="https://storexmedia.netlify.app"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2.5 group"
      >
        <div className="w-7 h-7 rounded-md bg-[#1B1F2B] border border-white/[0.08] flex items-center justify-center flex-shrink-0">
          <span className="text-[#F4F6FF] text-xs font-bold">S</span>
        </div>
        <div className="min-w-0">
          <p className="text-[#F4F6FF] text-xs font-semibold group-hover:text-[#6870FF] transition-colors leading-tight">
            Storex
          </p>
          <p className="text-[#8A8F98] text-[11px] truncate">storexmedia.netlify.app</p>
        </div>
      </a>
    </div>
  );
}

export default Layout;
