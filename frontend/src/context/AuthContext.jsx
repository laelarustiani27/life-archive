import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const AuthContext = createContext(null);

const DEMO_SESSION_KEY = 'life_archive_demo_active';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(() => {
    if (!isSupabaseConfigured) return true;
    return localStorage.getItem(DEMO_SESSION_KEY) === 'true';
  });
  const [loading, setLoading] = useState(true);

  const loadProfile = async (userId) => {
    if (!supabase || !userId) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (!error && data) {
      setProfile(data);
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!active) return;
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        setIsDemoMode(false);
        localStorage.removeItem(DEMO_SESSION_KEY);
        loadProfile(currentUser.id);
      }
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      if (currentUser) {
        setIsDemoMode(false);
        localStorage.removeItem(DEMO_SESSION_KEY);
        loadProfile(currentUser.id);
      } else {
        setProfile(null);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setIsDemoMode(false);
    localStorage.removeItem(DEMO_SESSION_KEY);
    return data;
  };

  const signUp = async (email, password, fullName) => {
    if (!supabase) throw new Error('Supabase is not configured yet.');
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
      },
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (supabase && user) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setProfile(null);
    if (isSupabaseConfigured) {
      setIsDemoMode(false);
      localStorage.removeItem(DEMO_SESSION_KEY);
    }
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    localStorage.setItem(DEMO_SESSION_KEY, 'true');
  };

  const exitDemoMode = () => {
    setIsDemoMode(false);
    localStorage.removeItem(DEMO_SESSION_KEY);
  };

  const updateProfile = async (updates) => {
    if (!supabase || !user) return null;
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (error) throw error;
    setProfile(data);
    return data;
  };

  const isAuthenticated = Boolean(user) || isDemoMode;

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isDemoMode,
        isSupabaseConfigured,
        isAuthenticated,
        signIn,
        signUp,
        signOut,
        enterDemoMode,
        exitDemoMode,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
