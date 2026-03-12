import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from '@/hooks/useAuth';
import { LoginPage } from '@/sections/LoginPage';
import { StudentDashboard } from '@/sections/student/StudentDashboard';
import { AdminDashboard } from '@/sections/admin/AdminDashboard';
import { FirstTimePasswordChange } from '@/sections/FirstTimePasswordChange';
import { Toaster } from '@/components/ui/sonner';
import { Loader2 } from 'lucide-react';

function AppContent() {
  const { user, role, isLoading } = useAuth();
  const [showPasswordChange, setShowPasswordChange] = useState(false);

  useEffect(() => {
    if (user && role === 'student' && (user as any).is_first_login) {
      setShowPasswordChange(true);
    }
  }, [user, role]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-white">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-12 w-12 animate-spin text-emerald-600" />
          <p className="text-emerald-700 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !role) {
    return <LoginPage />;
  }

  if (showPasswordChange && role === 'student') {
    return <FirstTimePasswordChange onComplete={() => setShowPasswordChange(false)} />;
  }

  if (role === 'student') {
    return <StudentDashboard />;
  }

  if (role === 'admin') {
    return <AdminDashboard />;
  }

  return <LoginPage />;
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
      <Toaster position="top-right" richColors />
    </AuthProvider>
  );
}

export default App;
