import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { LogIn, ShieldCheck, LogOut } from 'lucide-react';

const Login = () => {
  const { login, isLoading } = useAuth();
  const [showLoggedOut, setShowLoggedOut] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('logged_out')) {
      setShowLoggedOut(true);
      // Clean the URL without reloading
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 px-4">
      <div className="max-w-sm w-full bg-white dark:bg-gray-800 rounded-2xl border dark:border-gray-700 shadow-lg overflow-hidden">
        {/* Blue accent bar */}
        <div className="h-1.5 bg-gradient-to-r from-indigo-600 to-purple-600" />

        <div className="px-8 pt-8 pb-10 space-y-6">
          {/* Logged-out banner */}
          {showLoggedOut && (
            <div className="flex items-center gap-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg px-4 py-3">
              <LogOut className="h-4 w-4 text-green-600 dark:text-green-400 shrink-0" />
              <p className="text-sm text-green-700 dark:text-green-300">
                You have been signed out successfully.
              </p>
            </div>
          )}

          {/* Header */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-blue-50 dark:bg-blue-900/40 mb-4">
              <ShieldCheck className="h-7 w-7 text-blue-600 dark:text-blue-400" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              AIFA 360
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              AIFA Project Management
            </p>
          </div>

          {/* Divider */}
          <div className="border-t dark:border-gray-700" />

          {/* Sign-in section */}
          <div className="text-center space-y-5">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Sign in with your organization account to continue.
            </p>

            <button
              onClick={login}
              disabled={isLoading}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg shadow-sm text-sm font-medium text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isLoading ? (
                <span className="animate-spin h-5 w-5 border-2 border-indigo-300 border-t-white rounded-full" />
              ) : (
                <LogIn className="h-5 w-5" />
              )}
              {isLoading ? 'Signing in...' : 'Sign in with Microsoft'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
