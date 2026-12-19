import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cx } from '../../utils/format';

export default function RightDrawer({ open, onClose, title, subtitle, recordId, badge, width = 'md', footer, children, level = 0, headerExtra, icon: Icon }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  const w = width === 'lg' ? 'sm:w-[560px]' : width === 'xl' ? 'sm:w-[700px]' : 'sm:w-[480px]';
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0" style={{ zIndex: 100 + level * 2 }}>
          <motion.div className="absolute inset-0 bg-slate-900/35 backdrop-blur-[1px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside role="dialog" aria-modal="true" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className={cx('absolute right-0 top-0 h-full w-full bg-white shadow-drawer flex flex-col sm:rounded-l-2xl overflow-hidden', w)}>
            <div className="h-1 shrink-0 bg-gradient-to-r from-primary-500 via-teal-400 to-sky-500" />
            <header className="shrink-0 px-4 py-3 border-b border-slate-100 bg-gradient-to-b from-slate-50/80 to-white">
              <div className="flex items-start gap-3">
                {Icon && <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0"><Icon className="w-4.5 h-4.5" /></div>}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap"><h2 className="text-[14.5px] font-bold text-ink-900 truncate leading-tight">{title}</h2>{badge}{recordId && <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] font-mono text-ink-500">{recordId}</span>}</div>
                  {subtitle && <p className="text-[11.5px] text-ink-500 mt-0.5 truncate">{subtitle}</p>}
                </div>
                {headerExtra}
                <button onClick={onClose} className="w-7 h-7 rounded-lg flex items-center justify-center text-ink-400 hover:bg-slate-100 hover:text-ink-800 transition-colors" aria-label="Close"><X className="w-4 h-4" /></button>
              </div>
            </header>
            <div className="flex-1 overflow-y-auto">{children}</div>
            {footer && <footer className="shrink-0 px-4 py-2.5 border-t border-slate-100 bg-white flex items-center justify-end gap-2 flex-wrap">{footer}</footer>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
