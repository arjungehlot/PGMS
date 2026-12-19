import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar';
import Header from './Header';

export default function MainLayout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen bg-bg">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Header />
        <main className="flex-1 p-3 lg:p-4 max-w-[1700px] w-full mx-auto">
          <Suspense fallback={<div className="py-24 text-center text-ink-400 text-sm">Loading…</div>}>
            <motion.div key={pathname} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}><Outlet /></motion.div>
          </Suspense>
        </main>
      </div>
    </div>
  );
}
