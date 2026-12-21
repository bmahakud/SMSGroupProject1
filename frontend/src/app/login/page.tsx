'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LoginView } from '../../components/LoginView';
import { AuthUser, verifyCurrentToken } from '../../lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState<boolean>(true);

  useEffect(() => {
    let active = true;

    async function checkExistingSession() {
      try {
        const access = localStorage.getItem('access');
        const savedUser = localStorage.getItem('sms_user');

        if (access && access !== 'demo-access-token') {
          const verifiedUser = await verifyCurrentToken();
          if (verifiedUser) {
            if (active) router.replace('/');
            return;
          }
          if (savedUser) {
            const parsed = JSON.parse(savedUser);
            if (parsed && parsed.username && parsed.role) {
              if (active) router.replace('/');
              return;
            }
          }
        }
      } catch (e) {
        console.warn('Login session check warning:', e);
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    checkExistingSession();
    return () => {
      active = false;
    };
  }, [router]);

  const handleLoginSuccess = (
    user: AuthUser,
    access: string,
    refresh: string
  ) => {
    try {
      localStorage.setItem('access', access);
      localStorage.setItem('refresh', refresh);
      localStorage.setItem('sms_user', JSON.stringify(user));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }

    router.replace('/');
  };

  if (checkingSession) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#F8FAFC',
          color: '#0F172A',
          fontSize: '0.92rem',
          fontWeight: 600,
          gap: '0.75rem',
        }}
      >
        <span
          className="spinner-sm"
          style={{
            borderColor: 'rgba(15, 23, 42, 0.2)',
            borderTopColor: '#EA580C',
          }}
        />
        Initializing SMS Group Portal...
      </div>
    );
  }

  return <LoginView onLoginSuccess={handleLoginSuccess} />;
}
