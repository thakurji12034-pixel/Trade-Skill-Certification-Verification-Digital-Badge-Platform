import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LoadingSkeleton } from './StateViews.jsx';

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-12">
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={roles.includes('admin') && roles.length === 1 ? '/admin/login' : '/login'} replace />;
  }

  if (roles.length && !roles.includes(user.role)) {
    const dest =
      user.role === 'admin' ? '/admin' : user.role === 'institute' ? '/institute' : '/student';
    return <Navigate to={dest} replace />;
  }

  return children;
}
