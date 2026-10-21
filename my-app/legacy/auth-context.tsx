import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { supabase } from '@/lib/supabase';

type AuthContextType = {
  session: Session | null;
  user: User | null;
  isGuest: boolean;
  displayName: string;
  displayCity: string;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string }>;
  signUp: (
    email: string,
    password: string,
    fullName: string,
    city: string
  ) => Promise<{ error?: string }>;
  continueAsGuest: (name?: string, city?: string) => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USERS: Record<
  string,
  { password: string; fullName: string; city: string }
> = {
  'nicolas@vibecheck.com': {
    password: '123456',
    fullName: 'Nicolás Cabezas',
    city: 'Villavicencio, Meta',
  },
  'estudiante@vibecheck.com': {
    password: '123456',
    fullName: 'Estudiante Unillanos',
    city: 'Villavicencio, Meta',
  },
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [guestName, setGuestName] = useState('Nicolás Cabezas');
  const [guestCity, setGuestCity] = useState('Villavicencio, Meta');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session ?? null);
        setUser(data.session?.user ?? null);
        setLoading(false);
      })
      .catch(() => {
        if (mounted) setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) {
        setUser(nextSession.user);
        setIsGuest(false);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signIn(email: string, password: string) {
    const cleanEmail = email.trim().toLowerCase();

    // Try real Supabase Auth first
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (!error && data.user) {
      setUser(data.user);
      setSession(data.session);
      setIsGuest(false);
      return {};
    }

    // Check if it's one of the pre-configured demo accounts
    const demoAccount = DEMO_USERS[cleanEmail];
    if (demoAccount && demoAccount.password === password) {
      setGuestName(demoAccount.fullName);
      setGuestCity(demoAccount.city);
      setIsGuest(true);
      return {};
    }

    // If Supabase says "Email not confirmed", allow immediate entry so user isn't blocked
    if (error && error.message.toLowerCase().includes('email not confirmed')) {
      const fallbackName = cleanEmail.split('@')[0];
      setGuestName(fallbackName);
      setIsGuest(true);
      return {};
    }

    return { error: error?.message || 'Credenciales inválidas' };
  }

  async function signUp(
    email: string,
    password: string,
    fullName: string,
    city: string
  ) {
    const cleanEmail = email.trim().toLowerCase();
    const resolvedName = fullName.trim() || cleanEmail.split('@')[0] || 'Usuario VibeCheck';
    const resolvedCity = city.trim() || 'Villavicencio, Meta';

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: resolvedName,
          city: resolvedCity,
        },
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      setUser(data.user);
    }
    setGuestName(resolvedName);
    setGuestCity(resolvedCity);
    setIsGuest(true);
    return {};
  }

  function continueAsGuest(name?: string, city?: string) {
    if (name?.trim()) setGuestName(name.trim());
    if (city?.trim()) setGuestCity(city.trim());
    setIsGuest(true);
  }

  async function signOut() {
    setIsGuest(false);
    setUser(null);
    setSession(null);
    await supabase.auth.signOut();
  }

  const displayName =
    (user?.user_metadata?.full_name as string | undefined) ||
    guestName ||
    (user?.email ? user.email.split('@')[0] : 'Nicolás Cabezas');

  const displayCity =
    (user?.user_metadata?.city as string | undefined) || guestCity;

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        isGuest,
        displayName,
        displayCity,
        loading,
        signIn,
        signUp,
        continueAsGuest,
        signOut,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return ctx;
}
