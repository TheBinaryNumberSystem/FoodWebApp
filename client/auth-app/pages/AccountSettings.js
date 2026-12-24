import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthAlert from "../components/AuthAlert";
import RoleBadge from "../components/RoleBadge";
import { authApi } from "../api/authApi";
import { ROLES, useAuth } from "../context/AuthContext";

/**
 * Shared account & security settings page for all roles:
 * - Visible & editable auto-generated username (with live availability check)
 * - Basic profile details
 * - Change password
 * - "Sell at Goodness" hook (seller profile request subject to admin/super-admin approval)
 * - Logout from all devices
 */
const AccountSettings = ({ onNotify, onSellAtGoodnessClick }) => {
  const { user, updateUser, setSession, logoutAll } = useAuth();
  const navigate = useNavigate();

  // Username editor
  const [username, setUsername] = useState(user?.username || "");
  const [usernameStatus, setUsernameStatus] = useState({ state: "idle", message: "" });
  const [savingUsername, setSavingUsername] = useState(false);

  // Profile editor
  const [profile, setProfile] = useState({
    name: user?.name || "",
    address: user?.address || "",
    sector: user?.sector || "",
    city: user?.city || "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState({ tone: "success", text: "" });

  // Change password
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState({ tone: "error", text: "" });

  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const notify = (msg, type = "info") => {
    if (typeof onNotify === "function") onNotify(msg, type);
  };

  useEffect(() => {
    if (user) {
      setUsername(user.username || "");
      setProfile({
        name: user.name || "",
        address: user.address || "",
        sector: user.sector || "",
        city: user.city || "",
      });
    }
  }, [user]);

  // Debounced live username availability check
  useEffect(() => {
    const cleaned = username.trim().toLowerCase();
    if (!cleaned || cleaned === user?.username) {
      setUsernameStatus({ state: "idle", message: "" });
      return undefined;
    }

    setUsernameStatus({ state: "checking", message: "Checking availability..." });
    const timer = setTimeout(async () => {
      try {
        const res = await authApi.checkUsername(cleaned);
        if (res.available) {
          setUsernameStatus({ state: "available", message: `@${res.username} is available` });
        } else {
          setUsernameStatus({
            state: "unavailable",
            message: res.reason || "Username is unavailable.",
          });
        }
      } catch (err) {
        setUsernameStatus({ state: "unavailable", message: err.message });
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [username, user?.username]);

  const handleSaveUsername = async (e) => {
    e.preventDefault();
    const cleaned = username.trim().toLowerCase();
    if (!cleaned || cleaned === user?.username) return;

    setSavingUsername(true);
    try {
      const data = await authApi.updateUsername(cleaned);
      updateUser(data.user, data.accessToken || data.token);
      setUsernameStatus({ state: "saved", message: "Username updated!" });
      notify("Username updated successfully!", "success");
    } catch (err) {
      setUsernameStatus({ state: "unavailable", message: err.message });
      notify(err.message || "Could not update username.", "error");
    } finally {
      setSavingUsername(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMessage({ tone: "success", text: "" });
    setSavingProfile(true);
    try {
      const data = await authApi.updateProfile({
        name: profile.name.trim(),
        address: profile.address.trim(),
        sector: profile.sector.trim(),
        city: profile.city.trim(),
      });
      updateUser(data.user);
      setProfileMessage({ tone: "success", text: "Profile details saved." });
      notify("Profile updated!", "success");
    } catch (err) {
      setProfileMessage({ tone: "error", text: err.message || "Update failed." });
      notify(err.message || "Update failed.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordMessage({ tone: "error", text: "" });

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordMessage({ tone: "error", text: "New passwords do not match." });
      return;
    }

    setSavingPassword(true);
    try {
      const data = await authApi.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setSession({
        accessToken: data.accessToken || data.token,
        refreshToken: data.refreshToken,
        user: data.user,
      });
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordMessage({ tone: "success", text: "Password changed successfully." });
      notify("Password updated!", "success");
    } catch (err) {
      setPasswordMessage({
        tone: "error",
        text: err.message || "Could not change password.",
      });
      notify(err.message || "Could not change password.", "error");
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await logoutAll();
      notify("Signed out from all devices.", "success");
      navigate("/signin", { replace: true });
    } catch (err) {
      notify(err.message || "Could not sign out from all devices.", "error");
    } finally {
      setLoggingOutAll(false);
    }
  };

  const handleSellClick = () => {
    if (typeof onSellAtGoodnessClick === "function") {
      onSellAtGoodnessClick();
      return;
    }
    notify("Seller onboarding & approval flow is coming soon!", "info");
  };

  const statusTextColor = {
    checking: "text-stone-500",
    available: "text-emerald-600",
    saved: "text-emerald-600",
    unavailable: "text-rose-600",
    idle: "text-stone-400",
  };

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-3xl font-bold text-stone-900">
              Account Settings
            </h1>
            <RoleBadge role={user?.role} />
          </div>
          <p className="mt-1 text-sm text-stone-500">
            Manage your username, personal details, and security preferences.
          </p>
        </div>

        {user?.role === ROLES.CUSTOMER && (
          <button
            type="button"
            onClick={handleSellClick}
            className="btn-primary"
          >
            Sell at Goodness
          </button>
        )}
      </div>

      <div className="space-y-6">
        {/* Editable Username Card */}
        <div className="card-surface p-6 sm:p-7">
          <h2 className="text-lg font-bold text-stone-900">Username</h2>
          <p className="mt-1 text-sm text-stone-500">
            Auto-generated from your email — you can change it anytime and also use it to sign in.
          </p>
          <form onSubmit={handleSaveUsername} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-stone-400">
                @
              </span>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                placeholder="your.username"
                className="input-field pl-8"
              />
            </div>
            <button
              type="submit"
              disabled={
                savingUsername ||
                !username.trim() ||
                username.trim().toLowerCase() === user?.username ||
                usernameStatus.state === "unavailable"
              }
              className="btn-primary sm:w-auto"
            >
              {savingUsername ? "Saving..." : "Save username"}
            </button>
          </form>
          {usernameStatus.message && (
            <p className={`mt-2 text-xs font-medium ${statusTextColor[usernameStatus.state]}`}>
              {usernameStatus.message}
            </p>
          )}
        </div>

        {/* Profile Details Card */}
        <div className="card-surface p-6 sm:p-7">
          <h2 className="text-lg font-bold text-stone-900">Profile Details</h2>
          <p className="mt-1 text-sm text-stone-500">
            {user?.email} · {user?.phoneno}
          </p>
          <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
            <AuthAlert message={profileMessage.text} tone={profileMessage.tone} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  City
                </label>
                <input
                  type="text"
                  value={profile.city}
                  onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Street Address
                </label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Sector / Locality
                </label>
                <input
                  type="text"
                  value={profile.sector}
                  onChange={(e) => setProfile((p) => ({ ...p, sector: e.target.value }))}
                  className="input-field"
                />
              </div>
            </div>
            <button type="submit" disabled={savingProfile} className="btn-primary">
              {savingProfile ? "Saving..." : "Save details"}
            </button>
          </form>
        </div>

        {/* Change Password Card */}
        <div className="card-surface p-6 sm:p-7">
          <h2 className="text-lg font-bold text-stone-900">Change Password</h2>
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4">
            <AuthAlert message={passwordMessage.text} tone={passwordMessage.tone} />
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                Current Password
              </label>
              <input
                type="password"
                autoComplete="current-password"
                value={passwords.currentPassword}
                onChange={(e) =>
                  setPasswords((p) => ({ ...p, currentPassword: e.target.value }))
                }
                className="input-field"
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  New Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  placeholder="Min 8 chars, Aa1"
                  value={passwords.newPassword}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-stone-600">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={passwords.confirmPassword}
                  onChange={(e) =>
                    setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                  className="input-field"
                />
              </div>
            </div>
            <button type="submit" disabled={savingPassword} className="btn-primary">
              {savingPassword ? "Updating..." : "Update password"}
            </button>
          </form>
        </div>

        {/* Session Management */}
        <div className="card-surface flex flex-col items-start justify-between gap-4 border-rose-100 p-6 sm:flex-row sm:items-center sm:p-7">
          <div>
            <h2 className="text-lg font-bold text-stone-900">Active Sessions</h2>
            <p className="mt-1 text-sm text-stone-500">
              Sign out of Goodness on every phone, tablet, and browser.
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogoutAll}
            disabled={loggingOutAll}
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {loggingOutAll ? "Signing out..." : "Log out all devices"}
          </button>
        </div>
      </div>
    </section>
  );
};

export default AccountSettings;
