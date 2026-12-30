import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  ReceiptText,
  Tags,
  BarChart3,
  Target,
  Calculator,
  Wallet,
  LogOut,
  Menu,
  X,
  IndianRupee,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { getInitials } from '../utils/formatters.js';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/expenses', label: 'Expenses', icon: ReceiptText },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/savings', label: 'Savings Goals', icon: Target },
  { to: '/simulator', label: 'Savings Simulator', icon: Calculator },
  { to: '/budget', label: 'Monthly Budget', icon: Wallet },
];

export default function AppLayout() {
  const { user, signOut } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();

  const displayName =
    user?.full_name ||
    (user?.phone ? `User ${user.phone.slice(-4)}` : null) ||
    user?.email?.split('@')[0] ||
    'Friend';
  const contactLabel = user?.phone || user?.email || 'Verified Member';
  const currentNav = NAV_ITEMS.find((item) => location.pathname.startsWith(item.to));

  const renderSidebarContent = (onNavigate) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl kp-gradient-hero text-white shadow-glow">
          <IndianRupee className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
            Kharcha Pani
          </h1>
          <p className="text-[11px] font-medium text-brand-700 mt-1 truncate">
            Track Kharch, Plan Behtar!
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? 'kp-gradient-btn text-white shadow-glow'
                  : 'text-slate-600 hover:bg-brand-50/80 hover:text-brand-800'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User profile card & logout */}
      <div className="p-3 mt-auto border-t border-slate-100">
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-bold text-white">
            {getInitials(displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-slate-900">{displayName}</p>
            <p className="truncate text-[11px] text-slate-500">
              {contactLabel}
              {user?.age ? ` • ${user.age} yrs` : ''}
            </p>
          </div>
        </div>
        <button
          onClick={signOut}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-700 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-white h-full shadow-2xl z-10 flex flex-col">
            <button
              onClick={() => setDrawerOpen(false)}
              className="absolute right-3 top-5 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {renderSidebarContent(() => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile/Tablet top bar */}
        <header className="sticky top-0 z-20 flex lg:hidden items-center justify-between gap-3 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg kp-gradient-hero text-white">
                <IndianRupee className="h-4 w-4" />
              </div>
              <span className="font-bold text-slate-900 truncate">
                {currentNav?.label || 'Kharcha Pani'}
              </span>
            </div>
          </div>
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-700 text-[11px] font-bold text-white">
            {getInitials(displayName)}
          </div>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
