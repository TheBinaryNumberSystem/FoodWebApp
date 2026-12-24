export { authApi, authRequest, tokenStorage, AuthApiError } from "./api/authApi";
export { AuthProvider, useAuth, ROLES } from "./context/AuthContext";

export { default as AuthLayout } from "./components/AuthLayout";
export { default as AuthAlert } from "./components/AuthAlert";
export { default as OtpInput } from "./components/OtpInput";
export { default as ProtectedRoute } from "./components/ProtectedRoute";
export { default as RoleBadge } from "./components/RoleBadge";

export { default as SignIn } from "./pages/SignIn";
export { default as SignUp } from "./pages/SignUp";
export { default as VerifyEmail } from "./pages/VerifyEmail";
export { default as ForgotPassword } from "./pages/ForgotPassword";
export { default as ResetPassword } from "./pages/ResetPassword";
export { default as AccountSettings } from "./pages/AccountSettings";

export {
  fetchCurrentLocationAddress,
  getBrowserCoordinates,
  reverseGeocode,
  parseGoogleAddressComponents,
} from "./utils/location";
