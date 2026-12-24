const STORAGE_KEYS = {
  ACCESS_TOKEN: "jwt", // Kept as "jwt" so existing screens keep working seamlessly
  REFRESH_TOKEN: "refreshToken",
  USER: "user",
  PENDING_REG: "goodness_pending_reg",
  RESET_FLOW: "goodness_reset_flow",
};

const API_BASE = process.env.REACT_APP_AUTH_API_URL || "/api/auth";

export class AuthApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK_ERROR", data = null } = {}) {
    super(message);
    this.name = "AuthApiError";
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

export const tokenStorage = {
  getAccessToken: () => localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
  getRefreshToken: () => localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN),
  getUser: () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSession: ({ accessToken, refreshToken, user }) => {
    if (accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    }
    if (refreshToken) {
      localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    }
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }
  },
  setAccessToken: (accessToken) => {
    if (accessToken) {
      localStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, accessToken);
    }
  },
  setUser: (user) => {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
    }
  },
  clearSession: () => {
    localStorage.removeItem(STORAGE_KEYS.ACCESS_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  },
  setPendingRegistration: (pending) => {
    if (pending) {
      const ttlMs = (pending.pendingExpiresInSeconds || 1800) * 1000;
      const payload = {
        ...pending,
        expiresAt: pending.expiresAt || Date.now() + ttlMs,
      };
      sessionStorage.setItem(STORAGE_KEYS.PENDING_REG, JSON.stringify(payload));
    }
  },
  getPendingRegistration: () => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.PENDING_REG);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.registrationToken) return null;
      if (parsed.expiresAt && Date.now() >= parsed.expiresAt) {
        sessionStorage.removeItem(STORAGE_KEYS.PENDING_REG);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },
  clearPendingRegistration: () => {
    sessionStorage.removeItem(STORAGE_KEYS.PENDING_REG);
  },
  setResetFlow: (flow) => {
    if (flow) {
      const payload = {
        ...flow,
        requestedAt: Date.now(),
        expiresAt: flow.expiresAt || Date.now() + 15 * 60 * 1000,
      };
      sessionStorage.setItem(STORAGE_KEYS.RESET_FLOW, JSON.stringify(payload));
    }
  },
  getResetFlow: () => {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.RESET_FLOW);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.requestedAt) return null;
      if (parsed.expiresAt && Date.now() >= parsed.expiresAt) {
        sessionStorage.removeItem(STORAGE_KEYS.RESET_FLOW);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  },
  clearResetFlow: () => {
    sessionStorage.removeItem(STORAGE_KEYS.RESET_FLOW);
  },
};

let refreshPromise = null;

async function parseJsonSafe(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

async function performRefresh() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = tokenStorage.getRefreshToken();
  refreshPromise = (async () => {
    const res = await fetch(`${API_BASE}/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(refreshToken ? { refreshToken } : {}),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok || !data?.accessToken) {
      tokenStorage.clearSession();
      throw new AuthApiError(
        data?.error || "Your session has expired. Please sign in again.",
        { status: res.status, code: data?.code || "REFRESH_FAILED", data }
      );
    }
    tokenStorage.setSession({
      accessToken: data.accessToken,
      refreshToken: data.refreshToken,
      user: data.user,
    });
    return data;
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
}

export async function authRequest(
  endpoint,
  { method = "GET", body, auth = false, retryOnExpire = true } = {}
) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = tokenStorage.getAccessToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let res;
  try {
    res = await fetch(`${API_BASE}${endpoint}`, {
      method,
      headers,
      credentials: "include",
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new AuthApiError(
      "Network error. Could not connect to the server — please check if it is running.",
      { status: 0, code: "NETWORK_ERROR" }
    );
  }

  const data = await parseJsonSafe(res);

  if (
    auth &&
    retryOnExpire &&
    res.status === 401 &&
    data?.code === "TOKEN_EXPIRED"
  ) {
    await performRefresh();
    return authRequest(endpoint, { method, body, auth, retryOnExpire: false });
  }

  if (!res.ok || data?.success === false || data?.error) {
    throw new AuthApiError(
      data?.error || "Unable to complete request. Please try again.",
      { status: res.status, code: data?.code || "REQUEST_FAILED", data }
    );
  }

  return data;
}

export const authApi = {
  register: (payload) => authRequest("/register", { method: "POST", body: payload }),

  updatePendingEmail: ({ registrationToken, newEmail }) =>
    authRequest("/register/email", {
      method: "PATCH",
      body: { registrationToken, newEmail },
    }),

  verifyEmail: ({ email, otp, registrationToken }) =>
    authRequest("/verify-email", {
      method: "POST",
      body: { ...(registrationToken ? { registrationToken } : {}), ...(email ? { email } : {}), otp },
    }),

  resendVerificationOtp: ({ email, registrationToken }) =>
    authRequest("/resend-verification-otp", {
      method: "POST",
      body: { ...(registrationToken ? { registrationToken } : {}), ...(email ? { email } : {}) },
    }),

  login: ({ identifier, password }) =>
    authRequest("/login", { method: "POST", body: { identifier, password } }),

  refresh: performRefresh,

  logout: () => {
    const refreshToken = tokenStorage.getRefreshToken();
    return authRequest("/logout", {
      method: "POST",
      auth: true,
      retryOnExpire: false,
      body: refreshToken ? { refreshToken } : {},
    });
  },

  logoutAll: () => authRequest("/logout-all", { method: "POST", auth: true }),

  me: () => authRequest("/me", { method: "GET", auth: true }),

  checkUsername: (username) =>
    authRequest(`/profile/username/check?username=${encodeURIComponent(username)}`, {
      method: "GET",
      auth: true,
    }),

  updateUsername: (username) =>
    authRequest("/profile/username", {
      method: "PATCH",
      auth: true,
      body: { username },
    }),

  updateProfile: (updates) =>
    authRequest("/profile", {
      method: "PATCH",
      auth: true,
      body: updates,
    }),

  forgotPassword: ({ identifier }) =>
    authRequest("/forgot-password", {
      method: "POST",
      body: { identifier },
    }),

  verifyResetOtp: ({ email, otp }) =>
    authRequest("/verify-reset-otp", {
      method: "POST",
      body: { email, otp },
    }),

  resetPassword: ({ email, otp, resetToken, newPassword }) =>
    authRequest("/reset-password", {
      method: "POST",
      body: {
        ...(resetToken ? { resetToken } : { email, otp }),
        newPassword,
      },
    }),

  changePassword: ({ currentPassword, newPassword }) =>
    authRequest("/change-password", {
      method: "POST",
      auth: true,
      body: { currentPassword, newPassword },
    }),
};
