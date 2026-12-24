import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Shared route guard for customer-app, restaurant-app, and admin-app.
 */
const ProtectedRoute = ({ allowedRoles = [], redirectTo = "/signin", children }) => {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-stone-200 border-t-brand-600" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={redirectTo} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <section className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 text-center">
        <div className="card-surface p-8">
          <h2 className="font-display text-2xl font-bold text-stone-900">Access restricted</h2>
          <p className="mt-2 text-sm text-stone-500">
            Your account role ({user.role}) does not have permission to view this page.
          </p>
        </div>
      </section>
    );
  }

  return children;
};

export default ProtectedRoute;
