import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi, tokenStorage } from "../api/authApi";

export const ROLES = Object.freeze({
  CUSTOMER: "customer",
  RESTAURANT: "restaurant",
  ADMIN: "admin",
  SUPER_ADMIN: "super-admin",
});

const AuthContext = createContext(null);

export const AuthProvider = ({ children, onUserChange }) => {
  const [user, setUserState] = useState(() => tokenStorage.getUser());
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.getAccessToken()));

  const syncUser = useCallback(
    (nextUser) => {
      setUserState(nextUser);
      if (typeof onUserChange === "function") {
        onUserChange(nextUser);
      }
    },
    [onUserChange]
  );

  const setSession = useCallback(
    ({ accessToken, refreshToken, user: sessionUser }) => {
      tokenStorage.setSession({ accessToken, refreshToken, user: sessionUser });
      syncUser(sessionUser || tokenStorage.getUser());
    },
    [syncUser]
  );

  const updateUser = useCallback(
    (nextUser, accessToken) => {
      if (accessToken) {
        tokenStorage.setAccessToken(accessToken);
      }
      tokenStorage.setUser(nextUser);
      syncUser(nextUser);
    },
    [syncUser]
  );

  const clearSession = useCallback(() => {
    tokenStorage.clearSession();
    tokenStorage.clearPendingRegistration();
    tokenStorage.clearResetFlow();
    syncUser(null);
  }, [syncUser]);

  const refreshProfile = useCallback(async () => {
    const token = tokenStorage.getAccessToken();
    if (!token) {
      setLoading(false);
      return null;
    }
    try {
      const data = await authApi.me();
      if (data?.user) {
        tokenStorage.setUser(data.user);
        syncUser(data.user);
        return data.user;
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        clearSession();
      }
    } finally {
      setLoading(false);
    }
    return null;
  }, [clearSession, syncUser]);

  useEffect(() => {
    refreshProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session even if the server token was already expired/revoked
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await authApi.logoutAll();
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const hasRole = useCallback(
    (...allowedRoles) => Boolean(user && allowedRoles.includes(user.role)),
    [user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user && tokenStorage.getAccessToken()),
        setSession,
        updateUser,
        clearSession,
        refreshProfile,
        logout,
        logoutAll,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
};
