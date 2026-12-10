import React, { useState } from 'react';
import { Link, NavLink, Navigate, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  FolderTree,
  ShoppingBag,
  MessageCircle,
  Warehouse,
  Users,
  Tag,
  FileImage,
  Star,
  BarChart3,
  Settings,
  Shield,
  Bell,
  Search,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { IMG } from '../../data/seed';
import { ResilientImage } from '../common/ResilientImage';

export const RequireAdmin: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAdminAuthenticated } = useStore();
  if (!isAdminAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
};

interface AdminShellProps {
  title: string;
  children: React.ReactNode;
}

export const AdminShell: React.FC<AdminShellProps> = ({ title, children }) => {
  const navigate = useNavigate();
  const { db, currentAdmin, signOutAdmin } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickSearch, setQuickSearch] = useState('');

  const pendingWhatsAppCount = db.orders.filter(
    (o) =>
      o.status === 'pending_confirmation' ||
      o.whatsapp_confirmation_status === 'pending' ||
      o.whatsapp_confirmation_status === 'link_opened',
  ).length;

  const unreadNotifs = db.notifications.filter((n) => !n.is_read).length;

  const navItems = [
    { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/admin/products', label: 'Products', icon: Package },
    { to: '/admin/categories', label: 'Categories', icon: FolderTree },
    { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
    {
      to: '/admin/whatsapp-orders',
      label: 'WhatsApp Orders',
      icon: MessageCircle,
      badge: pendingWhatsAppCount,
    },
    { to: '/admin/inventory', label: 'Inventory', icon: Warehouse },
    { to: '/admin/customers', label: 'Customers', icon: Users },
    { to: '/admin/marketing/coupons', label: 'Coupons', icon: Tag },
    { to: '/admin/content', label: 'Content', icon: FileImage },
    { to: '/admin/reviews', label: 'Reviews', icon: Star },
    { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
    { to: '/admin/settings/shipping', label: 'Shipping', icon: Settings },
    { to: '/admin/settings/store', label: 'Store & Payments', icon: Settings },
    { to: '/admin/team', label: 'Team & Roles', icon: Shield },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
  ];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    navigate(`/admin/orders?q=${encodeURIComponent(quickSearch.trim())}`);
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#14263D] text-white">
      <div className="p-5 border-b border-[#1f3552] flex items-center justify-between">
        <Link to="/admin" className="font-extrabold tracking-tight text-lg text-white">
          {db.settings.store_name}
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] bg-secondary text-white px-2 py-0.5 rounded font-semibold">
            Admin
          </span>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-slate-300 hover:text-white"
            aria-label="Close admin sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2 rounded-lg text-label-md transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white font-semibold'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="ms-auto bg-emerald-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#1f3552] flex items-center gap-3">
        <ResilientImage
          src={IMG.managerAvatar}
          alt={currentAdmin?.full_name || 'Admin'}
          className="w-9 h-9 rounded-full object-cover shrink-0"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-white truncate">
            {currentAdmin?.full_name || 'Store Admin'}
          </p>
          <p className="text-xs text-slate-400 capitalize truncate">
            {currentAdmin?.role || 'staff'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            signOutAdmin();
            navigate('/admin/login');
          }}
          title="Sign out"
          aria-label="Sign out"
          className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-white/10"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 fixed inset-y-0 start-0 z-30 shadow-lg no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="w-64 h-full shadow-2xl">{renderSidebarContent()}</div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:ms-64 flex flex-col min-h-screen min-w-0">
        <header className="h-16 bg-surface-container-lowest border-b border-outline-variant px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-on-surface hover:bg-surface-container"
              aria-label="Open admin sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-headline-sm sm:text-headline-md text-on-surface truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            <form onSubmit={handleGlobalSearch} className="relative hidden md:block w-64">
              <Search className="w-4 h-4 absolute start-3 top-2.5 text-outline" />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Search order # or customer..."
                className="w-full bg-surface-container-low border border-outline-variant rounded-lg ps-9 pe-3 py-1.5 text-body-md focus:outline-none focus:border-primary"
              />
            </form>

            <Link
              to="/admin/notifications"
              className="relative p-2 text-on-surface-variant hover:text-primary transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifs > 0 && (
                <span className="absolute top-1.5 end-1.5 w-2 h-2 bg-error rounded-full" />
              )}
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-secondary hover:underline px-2.5 py-1.5 rounded-lg bg-secondary-container/50"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
