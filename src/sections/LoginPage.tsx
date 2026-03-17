import React, { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, Moon, Sun, Users, Shield, Utensils } from 'lucide-react';
import type { UserRole } from '@/types';

export function LoginPage() {
  const { login } = useAuth();
  const [activeTab, setActiveTab] = useState<UserRole>('student');
  const [studentId, setStudentId] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setError(null);
      setIsLoading(true);

      const id = activeTab === 'student' ? studentId : adminUsername;
      const result = await login(id, password, activeTab);

      if (!result.success) {
        setError(result.error || 'Login failed');
      }
    } catch (err) {
      console.error('Login submit error:', err);
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-emerald-50 relative overflow-hidden flex items-center justify-center p-4">
      {/* Background Pattern */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl opacity-30 translate-x-1/2 translate-y-1/2" />
        <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-amber-100 rounded-full mix-blend-multiply filter blur-3xl opacity-20 -translate-x-1/2 -translate-y-1/2" />
      </div>

      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">

        {/* Left Side Quote (Hidden on mobile) */}
        <div className="hidden lg:flex flex-col items-center text-center px-8">
          <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mb-6 shadow-inner ring-4 ring-white">
            <Moon className="h-12 w-12 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-emerald-800 mb-4 font-serif italic">Ramadan Mubarak</h2>
          <p className="text-emerald-700/80 leading-relaxed text-sm">
            "O you who have believed, decreed upon you is fasting as it was decreed upon those before you that you may become righteous."
          </p>
          <p className="mt-4 text-xs font-semibold text-emerald-600 tracking-widest uppercase">— Quran 2:183</p>
        </div>

        {/* Center Login Form */}
        <div className="w-full max-w-md mx-auto">
          {/* Logo Section */}
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">SSN/SNU Muslims</h1>
            <p className="text-gray-600">Ramadan Food Management System</p>
            <div className="flex items-center justify-center gap-2 mt-3 flex-wrap">
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-sm font-medium">
                <Utensils className="h-3 w-3" />
                Sahar & Iftar
              </span>
              <span className="inline-flex items-center gap-1 px-3 py-1 bg-amber-100 text-amber-700 rounded-full text-sm font-medium">
                <Sun className="h-3 w-3" />
                Ramadan {new Date().getFullYear()}
              </span>
            </div>
          </div>

          <Card className="border-0 shadow-2xl bg-white/80 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <CardTitle className="text-xl text-center">Welcome Back</CardTitle>
              <CardDescription className="text-center">
                Sign in to manage your food orders
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as UserRole)} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="student" className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Student
                  </TabsTrigger>
                  <TabsTrigger value="admin" className="flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    Admin
                  </TabsTrigger>
                </TabsList>

                {error && (
                  <Alert variant="destructive" className="mb-4">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <form onSubmit={handleSubmit}>
                  <TabsContent value="student" className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="studentId">Digital ID</Label>
                      <Input
                        id="studentId"
                        placeholder="Enter your Digital ID"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        className="h-11"
                        required={activeTab === 'student'}
                      />
                    </div>
                  </TabsContent>

                  <TabsContent value="admin" className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="adminUsername">Username</Label>
                      <Input
                        id="adminUsername"
                        placeholder="Enter admin username"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        className="h-11"
                        required={activeTab === 'admin'}
                      />
                    </div>

                  </TabsContent>

                  <div className="space-y-2 mt-4">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="h-11"
                      required
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full h-11 mt-6 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 shadow-md"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      'Sign In'
                    )}
                  </Button>
                </form>
              </Tabs>
            </CardContent>
          </Card>

          {/* Footer Info removed cleanly as requested. Keep a spacer just in case. */}
          <div className="mt-8"></div>
        </div>

        {/* Right Side Quote (Hidden on mobile) */}
        <div className="hidden lg:flex flex-col items-center text-center px-8">
          <div className="w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center mb-6 shadow-inner ring-4 ring-white">
            <Sun className="h-12 w-12 text-amber-600" />
          </div>
          <h2 className="text-2xl font-bold text-amber-800 mb-4 font-serif italic">Month of Blessings</h2>
          <p className="text-amber-700/80 leading-relaxed text-sm">
            "May this Ramadan bring joy, health and wealth to you. May the spirit of Ramadan stay in our hearts and illuminate our souls from within."
          </p>
          <p className="mt-4 text-xs font-semibold text-amber-600 tracking-widest uppercase">— Ramadan Wishes</p>
        </div>

      </div>
    </div>
  );
}
