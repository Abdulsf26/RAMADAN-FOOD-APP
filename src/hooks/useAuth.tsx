import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import type { Student, Admin, UserRole } from '@/types';

// Columns to select (excluding password from session checks)
const STUDENT_SAFE_COLUMNS = 'id,student_id,name,email,phone,dob,gender,course,department,year,college,hostel,profile_pic,is_first_login,created_at,updated_at';
const ADMIN_SAFE_COLUMNS = 'id,username,name,created_at';

/** Strip the password field from any user object before storing in state */
function stripPassword<T extends Record<string, unknown>>(obj: T): T {
  const { password: _, ...rest } = obj as Record<string, unknown>;
  return rest as T;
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
      const savedRole = localStorage.getItem('userRole') as UserRole | null;
      const savedUserId = localStorage.getItem('userId');

      if (savedRole && savedUserId) {
        if (savedRole === 'student') {
          const { data, error } = await supabase
            .from('students')
            .select(STUDENT_SAFE_COLUMNS)
            .eq('id', savedUserId)
            .single();

          if (data && !error) {
            setUser(data as Student);
            setRole('student');
          }
        } else if (savedRole === 'admin') {
          const { data, error } = await supabase
            .from('admins')
            .select(ADMIN_SAFE_COLUMNS)
            .eq('id', savedUserId)
            .single();

          if (data && !error) {
            const isAdminFirstLogin = localStorage.getItem('adminFirstLogin') === 'true';
            setUser({ ...(data as Admin), is_first_login: isAdminFirstLogin });
            setRole('admin');
          }
        }
      }
    } catch {
      // Session check failed silently — user will be redirected to login
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (id: string, password: string, userRole: UserRole): Promise<{ success: boolean; error?: string }> => {
    try {
      if (userRole === 'student') {
        const { data, error } = await supabase
          .from('students')
          .select('*')
          .eq('student_id', id)
          .single();

        if (error || !data) {
          return { success: false, error: 'Invalid student ID' };
        }

        if (data.password !== password) {
          return { success: false, error: 'Invalid password' };
        }

        setUser(stripPassword(data) as Student);
        setRole('student');
        localStorage.setItem('userRole', 'student');
        localStorage.setItem('userId', data.id);

        return { success: true };
      } else {
        const { data, error } = await supabase
          .from('admins')
          .select('*')
          .eq('username', id);

        if (error || !data || data.length === 0) {
          return { success: false, error: 'Invalid admin username' };
        }

        const adminData = data[0];

        if (adminData.password !== password) {
          return { success: false, error: 'Invalid password' };
        }

        const isAdminFirstLogin = password === 'ADMIN';
        const adminState = { ...stripPassword(adminData), is_first_login: isAdminFirstLogin } as Admin;
        setUser(adminState);
        setRole('admin');
        localStorage.setItem('userRole', 'admin');
        localStorage.setItem('userId', adminData.id);
        if (isAdminFirstLogin) {
          localStorage.setItem('adminFirstLogin', 'true');
        } else {
          localStorage.removeItem('adminFirstLogin');
        }

        return { success: true };
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      return { success: false, error: message };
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

        // Update local user state (password is not stored in state)
        setUser({ ...user, is_first_login: false } as Student);
      } else {
        const { error } = await supabase
          .from('admins')
          .update({ password: newPassword })
          .eq('id', user.id);

        if (error) {
          return { success: false, error: error.message };
        }
        localStorage.removeItem('adminFirstLogin');
        setUser({ ...user, is_first_login: false } as Admin);
      }

      return { success: true };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Password update failed';
      return { success: false, error: message };
    }
  };

  const refreshUser = async () => {
    if (!user || !role) return;

    try {
      if (role === 'student') {
        const { data } = await supabase
          .from('students')
          .select(STUDENT_SAFE_COLUMNS)
          .eq('id', user.id)
          .single();

        if (data) {
          setUser(data as Student);
        }
      }
    } catch {
      // Refresh failed silently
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
