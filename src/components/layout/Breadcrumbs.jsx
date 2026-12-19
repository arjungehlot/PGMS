import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { NAV } from './Sidebar';

export default function Breadcrumbs() {
  const { pathname, search } = useLocation(); const tab = new URLSearchParams(search).get('tab');
  const nav = NAV.find((n) => pathname.startsWith(n.to));
  const child = nav?.children?.find(([k]) => k === tab);
  return (
    <div className="flex items-center gap-1 text-xs text-ink-500 min-w-0">
      <Link to="/dashboard" className="hover:text-primary-700"><Home className="w-3.5 h-3.5" /></Link>
      {nav && <><ChevronRight className="w-3 h-3 text-ink-400" /><Link to={nav.to} className={child ? 'hover:text-primary-700 truncate' : 'text-ink-800 font-semibold truncate'}>{nav.label}</Link></>}
      {child && <><ChevronRight className="w-3 h-3 text-ink-400" /><span className="text-ink-800 font-semibold truncate">{child[1]}</span></>}
    </div>
  );
}
