import { Outlet } from 'react-router';
import { useDemo } from '../store/useDemo';
import { T2Sidebar } from './T2Sidebar';
import { T2Header } from './T2Header';
import { DemoToolbar } from './DemoToolbar';
import { OverlayHost } from './OverlayHost';
import { ToastViewport } from '../components/ToastViewport';

export function AppShell() {
  const preferencesDraft = useDemo((s) => s.preferencesDraft);

  return (
    <div
      data-font-scale={preferencesDraft.fontSize}
      data-contrast={preferencesDraft.highContrast ? 'high' : 'normal'}
      className="min-h-screen flex bg-canvas text-ink"
    >
      <T2Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <T2Header />
        <main className="flex-1 p-6 pb-20 max-w-[1360px] w-full">
          <Outlet />
        </main>
      </div>
      <OverlayHost />
      <ToastViewport />
      <DemoToolbar />
    </div>
  );
}

export function StandaloneShell() {
  const preferencesDraft = useDemo((s) => s.preferencesDraft);

  return (
    <div
      data-font-scale={preferencesDraft.fontSize}
      data-contrast={preferencesDraft.highContrast ? 'high' : 'normal'}
      className="min-h-screen bg-canvas text-ink pb-16"
    >
      <Outlet />
      <OverlayHost />
      <ToastViewport />
      <DemoToolbar />
    </div>
  );
}
