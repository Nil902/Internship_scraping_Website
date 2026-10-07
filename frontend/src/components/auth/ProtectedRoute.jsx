import { useContext } from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { AuthContext } from '../../context/AuthContext';

export default function ProtectedRoute({ children, requiredRole }) {
  const { isAuthenticated, user, isAdmin, loading } = useContext(AuthContext);
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-2">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Not logged in -> redirect to appropriate sign in page
  if (!isAuthenticated) {
    const redirectPath = requiredRole === 'admin' ? '/admin/signin' : '/signin';
    return <Navigate to={redirectPath} state={{ from: location }} replace />;
  }

  // Admin access required but user is not admin
  if (requiredRole === 'admin' && !isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface-2 p-6">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 shadow-xl text-center">
          <div className="w-16 h-16 rounded-2xl bg-error-bg text-error mx-auto flex items-center justify-center mb-4">
            <span className="material-symbols-rounded text-3xl">shield_person</span>
          </div>
          <h2 className="font-display font-bold text-xl text-text-hi mb-2">
            Admin Access Required
          </h2>
          <p className="text-text-md text-sm mb-6 leading-relaxed">
            Your account ({user?.email}) has the <strong>{user?.role || 'student'}</strong> role and does not have permission to view the Admin Portal.
          </p>
          <div className="flex flex-col gap-2.5">
            <Link
              to="/dashboard"
              className="bg-primary text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-primary-light transition-all shadow-sm"
            >
              Go to Student Dashboard
            </Link>
            <Link
              to="/"
              className="bg-surface-2 text-text-hi py-2.5 rounded-xl font-semibold text-sm hover:bg-surface-3 transition-colors"
            >
              Return to Homepage
            </Link>
          </div>

        </div>
      </div>
    );
  }

  if (!requiredRole && isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  return children;
}
