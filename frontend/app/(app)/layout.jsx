'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AuthProvider, useAuth } from '@/lib/auth';
import { I18nProvider } from '@/lib/i18n';
import { ThemeProvider } from '@/lib/theme';
import { ToastProvider } from '@/components/Toast';
import { LoadingState } from '@/components/States';
import ForceChangePassword from '@/components/ForceChangePassword';

function Guard({ children }) {
  const { status, user } = useAuth();
  const router = useRouter();
  useEffect(() => { if (status === 'anon') router.replace('/login'); }, [status, router]);
  if (status === 'loading') return <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}><LoadingState /></div>;
  if (status === 'anon') return null;
  if (user?.must_change_password) return <ForceChangePassword />;
  return children;
}

export default function AppLayout({ children }) {
  return (
    <I18nProvider>
      <ThemeProvider>
        <AuthProvider>
          <ToastProvider>
            <Guard>{children}</Guard>
          </ToastProvider>
        </AuthProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
