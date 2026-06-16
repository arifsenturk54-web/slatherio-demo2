import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function ProtectedRoute({ children, admin = false }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#070b14]">
        <div className="text-emerald-400 font-mono animate-pulse">Yükleniyor...</div>
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;

  // Admin routes need the profile loaded to verify the admin flag.
  if (admin) {
    if (!profile) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#070b14]">
          <div className="text-emerald-400 font-mono animate-pulse">Yükleniyor...</div>
        </div>
      );
    }
    if (!profile.is_admin) return <Navigate to="/app" replace />;
  }

  return children;
}
