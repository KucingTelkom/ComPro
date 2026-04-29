'use client';

import { createContext, useContext, useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/browser-client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    
    // Check active session
    const getSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        // Fetch role from public.users
        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single();
          
        if (userData) {
          setUser({ ...session.user, ...userData });
        } else {
          setUser(session.user);
        }
      }
      setLoading(false);
    };
    
    getSession();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      // Run asynchronously outside the auth lock to prevent hanging/deadlock
      setTimeout(async () => {
        if (session?.user) {
          try {
            const { data: userData } = await supabase
              .from('users')
              .select('*')
              .eq('id', session.user.id)
              .single();
            setUser({ ...session.user, ...(userData || {}) });
          } catch (e) {
            setUser(session.user);
          }
        } else {
          setUser(null);
        }
        setLoading(false);
      }, 0);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const login = async (email, password) => {
    try {
      console.log('auth.js: Memulai createClient');
      const supabase = createClient();
      console.log('auth.js: Memanggil signInWithPassword');
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      console.log('auth.js: Selesai signInWithPassword', { error: error?.message });

      if (error) {
        return { success: false, error: error.message };
      }
      
      console.log('auth.js: Memanggil fetch users table');
      // Fetch user details for role
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      console.log('auth.js: Selesai fetch users table', { userError: userError?.message });

      if (userError && userError.code !== 'PGRST116') {
        console.error('Error fetching user data:', userError);
      }

      const fullUser = { ...data.user, ...(userData || {}) };
      console.log('auth.js: Memanggil setUser');
      setUser(fullUser);
      console.log('auth.js: Mengembalikan result');
      
      return { success: true, user: fullUser };
    } catch (err) {
      console.error('Login auth error:', err);
      return { success: false, error: 'Koneksi ke database gagal: ' + err.message };
    }
  };

  const logout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
