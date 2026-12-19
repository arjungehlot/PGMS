import { NavLink, useLocation } from 'react-router-dom';
import { LayoutDashboard, Building2, BedDouble, Users, Wallet, Wrench, Briefcase, ShieldCheck, BarChart3, Settings, Building, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { cx, initials } from '../../utils/format';

export const NAV = [
  { id: 'dashboard', to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'properties', to: '/properties', label: 'Properties', icon: Building2, children: [['all', 'All Properties'], ['overview', 'Property Overview'], ['buildings', 'Buildings & Floors'], ['documents', 'Documents']] },
  { id: 'rooms', to: '/rooms', label: 'Rooms & Occupancy', icon: BedDouble, children: [['register', 'Room Register'], ['beds', 'Bed Management'], ['availability', 'Room Availability'], ['pricing', 'Room Pricing']] },
  { id: 'tenants', to: '/tenants', label: 'Tenants', icon: Users, children: [['all', 'All Tenants'], ['bookings', 'Bookings'], ['checkouts', 'Upcoming Check-outs'], ['vacated', 'Vacated']] },
  { id: 'finance', to: '/finance', label: 'Rent & Finance', icon: Wallet, children: [['billing', 'Monthly Billing'], ['invoices', 'Invoices'], ['collection', 'Rent Collection'], ['pending', 'Pending Payments'], ['expenses', 'Expenses']] },
  { id: 'maintenance', to: '/maintenance', label: 'Maintenance', icon: Wrench, children: [['all', 'All Issues'], ['open', 'Open Issues'], ['preventive', 'Preventive']] },
  { id: 'operations', to: '/operations', label: 'Staff & Operations', icon: Briefcase, children: [['employees', 'Employees'], ['attendance', 'Attendance'], ['salary', 'Salary'], ['inventory', 'Inventory']] },
  { id: 'visitors', to: '/visitors', label: 'Visitors & Security', icon: ShieldCheck },
  { id: 'reports', to: '/reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', to: '/settings', label: 'Settings', icon: Settings },
];

function Brand({ collapsed, org }) {
  return (
    <div className="h-12 px-3 flex items-center gap-2.5 border-b border-slate-200 shrink-0">
      <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-teal-500 to-navy-700 flex items-center justify-center text-white shadow-md shrink-0"><Building className="w-[18px] h-[18px]" /></div>
      {!collapsed && <div className="min-w-0"><div className="font-bold text-[14px] text-ink-900 leading-tight truncate">Mishra PG</div><div className="text-[10.5px] text-ink-400 truncate">{org.name}</div></div>}
    </div>
  );
}

function Items({ collapsed, onNavigate }) {
  const { canPage } = useApp(); const loc = useLocation(); const tab = new URLSearchParams(loc.search).get('tab');
  return (
    <nav className="flex-1 overflow-y-auto px-2 pt-4 pb-2 space-y-1">
      {NAV.filter((n) => canPage(n.id)).map((n) => {
        const active = loc.pathname.startsWith(n.to);
        return (
          <div key={n.id}>
            <NavLink to={n.to} onClick={n.children ? undefined : onNavigate} className={cx('group relative flex items-center gap-2.5 h-9 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors', active ? 'bg-primary-50 text-primary-700' : 'text-ink-600 hover:bg-slate-50 hover:text-ink-900', collapsed && 'justify-center px-0')}>
              {active && <motion.span layoutId="nav-active" className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-primary-600" />}
              <n.icon className="w-[18px] h-[18px] shrink-0" strokeWidth={active ? 2.3 : 2} />
              {!collapsed && <span className="truncate flex-1">{n.label}</span>}
              {!collapsed && n.children && <ChevronRight className={cx('w-3.5 h-3.5 text-ink-400 transition-transform', active && 'rotate-90')} />}
              {collapsed && <span className="pointer-events-none absolute left-full ml-2 z-50 whitespace-nowrap rounded-md bg-ink-900 text-white text-xs px-2 py-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg">{n.label}</span>}
            </NavLink>
            <AnimatePresence initial={false}>
              {!collapsed && active && n.children && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="ml-[18px] pl-3 border-l border-slate-200 my-1 space-y-0.5">
                    {n.children.map(([k, l]) => <NavLink key={k} to={`${n.to}?tab=${k}`} onClick={onNavigate} className={cx('block rounded-md px-2 py-1.5 text-[12.5px]', tab === k ? 'text-primary-700 font-semibold bg-primary-50/60' : 'text-ink-500 hover:text-ink-800 hover:bg-slate-50')}>{l}</NavLink>)}
                  </div>
                </motion.div>)}
            </AnimatePresence>
          </div>
        );
      })}
    </nav>
  );
}

function Profile({ collapsed }) {
  const { user, role } = useApp();
  return (
    <div className="border-t border-slate-100 p-2.5 shrink-0">
      <div className={cx('flex items-center gap-2.5 rounded-lg p-1.5', collapsed && 'justify-center')} title={collapsed ? `${user.name} • ${role.name}` : undefined}>
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-400 to-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">{initials(user.name)}</div>
        {!collapsed && <div className="min-w-0"><div className="text-[12.5px] font-semibold text-ink-800 truncate">{user.name}</div><div className="text-[11px] text-ink-400 truncate">{role.name}</div></div>}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { collapsed, mobileNav, setMobileNav, org } = useApp();
  return (
    <>
      <motion.aside animate={{ width: collapsed ? 68 : 230 }} transition={{ type: 'tween', duration: 0.2 }} className="hidden lg:flex flex-col bg-white border-r border-slate-200 h-screen sticky top-0 shrink-0 z-30">
        <Brand collapsed={collapsed} org={org} /><Items collapsed={collapsed} /><Profile collapsed={collapsed} />
      </motion.aside>
      <AnimatePresence>
        {mobileNav && (
          <div className="lg:hidden fixed inset-0 z-[90]">
            <motion.div className="absolute inset-0 bg-slate-900/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileNav(false)} />
            <motion.aside initial={{ x: -260 }} animate={{ x: 0 }} exit={{ x: -260 }} transition={{ type: 'tween', duration: 0.2 }} className="absolute left-0 top-0 h-full w-[250px] bg-white flex flex-col shadow-2xl">
              <div className="relative"><Brand collapsed={false} org={org} /><button onClick={() => setMobileNav(false)} className="icon-btn absolute right-2 top-3.5"><X className="w-4 h-4" /></button></div>
              <Items collapsed={false} onNavigate={() => setMobileNav(false)} /><Profile collapsed={false} />
            </motion.aside>
          </div>)}
      </AnimatePresence>
    </>
  );
}
