import { Loader2 } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Logo } from '@/components/ui/Logo';
import { LandingPage } from '@/pages/LandingPage';
import { useAuthStore } from '@/store/authStore';

const SplashScreen = () => (
  <div className="flex h-dvh flex-col items-center justify-center gap-5 bg-bg-primary">
    <Logo />
    <Loader2 size={18} className="animate-spin text-text-muted" />
  </div>
);

/**
 * Wraps the whole signed-in app.
 * - signed out at "/"        -> landing page
 * - signed out anywhere else -> login (remembers where they were going)
 * - signed in                -> sidebar layout + the requested page
 */
export const Shell = () => {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === 'loading') return <SplashScreen />;

  if (status === 'unauthenticated') {
    if (location.pathname === '/') return <LandingPage />;
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
};

/** Login / signup pages: signed-in users are sent on to the app. */
export const PublicOnly = ({ children }: { children: ReactNode }) => {
  const status = useAuthStore((s) => s.status);
  const location = useLocation();

  if (status === 'loading') return <SplashScreen />;

  if (status === 'authenticated') {
    const from = (location.state as { from?: string } | null)?.from;
    const safe = from && from.startsWith('/') && !from.startsWith('//') ? from : '/';
    return <Navigate to={safe} replace />;
  }

  return <>{children}</>;
};