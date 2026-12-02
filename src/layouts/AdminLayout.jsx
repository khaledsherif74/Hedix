import { Suspense, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import Toaster from '../components/Toaster';
import Splash from '../components/Splash';

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="flex min-h-full flex-col bg-canvas text-ink">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <Topbar onMenu={() => setMenuOpen(true)} />
      <main className="min-w-0 flex-1 px-4 py-5 md:px-7 md:py-6 print:p-0">
        <Suspense fallback={<Splash />}>
          <Outlet />
        </Suspense>
      </main>
      <Toaster />
    </div>
  );
}
