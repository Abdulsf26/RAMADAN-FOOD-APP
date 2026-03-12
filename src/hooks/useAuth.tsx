import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Admin, UserRole } from '@/types';

// Type for database response
interface StudentRow {
  id: string;
  student_id: string;
  name: string;
  email: string | null;
  phone: string;
  password: string;
  is_first_login: boolean;
  [key: string]: any;
}

interface AdminRow {
  id: string;
  username: string;
  password: string;
  name: string;
  [key: string]: any;
}

interface AuthContextType {
  user: Student | Admin | null;
  role: UserRole | null;
  isLoading: boolean;
  login: (id: string, password: string, role: UserRole) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updatePassword: (newPassword: string) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Student | Admin | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    checkSession();
  }, []);

  const checkSession = async () => {
    try {
      // Check localStorage for saved session
      const savedRole = localStorage.getItem('userRole') as UserRole | null;
      const savedUserId = localStorage.getItem('userId');

      if (savedRole && savedUserId) {
        if (savedRole === 'student') {
          const { data, error } = await supabase
            .from('students')
            .select('*')
            .eq('id', savedUserId)
            .single();
          
          if (data && !error) {
            setUser(data as Student);
            setRole('student');
          }
        } else if (savedRole === 'admin') {
          const { data, error } = await supabase
            .from('admins')
            .select('*')
            .eq('id', savedUserId)
            .single();
          
          if (data && !error) {
            setUser(data as Admin);
            setRole('admin');
          }
        }
      }
    } catch (error) {
      console.error('Session check error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (id: string, password: string, userRole: UserRole): Promise<{ success: boolean; error?: string }> => {
    try {
      setIsLoading(true);

      if (userRole === 'student') {
        // Student login with student_id
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .eq('student_id', id)
          .single();

        if (error || !data) {
          return { success: false, error: 'Invalid student ID' };
        }

        // Simple password comparison (in production, use bcrypt)
        if (data.password !== password) {
          return { success: false, error: 'Invalid password' };
        }

        setUser(data as Student);
        setRole('student');
        localStorage.setItem('userRole', 'student');
        localStorage.setItem('userId', data.id);
        
        return { success: true };
      } else {
        // Admin login with username
        const { data, error } = await supabase
          .from('admins')
          .select('*')
          .eq('username', id)
          .single();

        if (error || !data) {
          return { success: false, error: 'Invalid admin username' };
        }

        if (data.password !== password) {
          return { success: false, error: 'Invalid password' };
        }

        setUser(data as Admin);
        setRole('admin');
        localStorage.setItem('userRole', 'admin');
        localStorage.setItem('userId', data.id);
        
        return { success: true };
      }
    } catch (error: any) {
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    setUser(null);
    setRole(null);
    localStorage.removeItem('userRole');
    localStorage.removeItem('userId');
  };

  const updatePassword = async (newPassword: string): Promise<{ success: boolean; error?: string }> => {
    try {
      if (!user || !role) {
        return { success: false, error: 'Not logged in' };
      }

      if (role === 'student') {
        const { error } = await supabase
          .from('students')
          .update({ 
            password: newPassword, 
            is_first_login: false,
            updated_at: new Date().toISOString()
          })
          .eq('id', user.id);

        if (error) {
          return { success: false, error: error.message };
        }

        // Update local user state
        setUser({ ...user, password: newPassword, is_first_login: false } as Student);
      } else {
        const { error } = await supabase
          .from('admins')
          .update({ password: newPassword })
          .eq('id', user.id);

        if (error) {
          return { success: false, error: error.message };
        }
      }

      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  };

  const refreshUser = async () => {
    if (!user || !role) return;

    try {
      if (role === 'student') {
        const { data } = await supabase
          .from('students')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (data) {
          setUser(data as Student);
        }
      }
    } catch (error) {
      console.error('Refresh user error:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, role, isLoading, login, logout, updatePassword, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export function useStudent() {
  const { user, role } = useAuth();
  if (role !== 'student') return null;
  return user as Student;
}

export function useAdmin() {
  const { user, role } = useAuth();
  if (role !== 'admin') return null;
  return user as Admin;
}
