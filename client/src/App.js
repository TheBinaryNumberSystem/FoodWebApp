import React, { createContext, useCallback, useEffect, useReducer } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./components/screens/Home";
import Profile from "./components/screens/Profile";
import CreatePost from "./components/screens/CreatePost";
import Product from "./components/screens/Product";
import Offer from "./components/screens/Offer";
import Cart from "./components/screens/Cart";
import Footer from "./components/screens/Footer";
import ProductDescription from "./components/screens/ProductDescription";
import MainCom from "./components/screens/MainCom";
import UserProfile from "./components/screens/UserProfile";
import { reducer, initialState } from "./reducers/userReducer";
import { ToastProvider, useToast } from "./components/ToastProvider";
import {
  AuthProvider,
  ProtectedRoute,
  SignIn,
  SignUp,
  VerifyEmail,
  ForgotPassword,
  ResetPassword,
  AccountSettings,
  useAuth,
} from "../auth-app";

export const UserContext = createContext();

const PUBLIC_AUTH_PATHS = [
  "/signin",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/reset-password",
];

const Routing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, loading } = useAuth();

  useEffect(() => {
    if (loading) return;
    const isPublicAuth = PUBLIC_AUTH_PATHS.some((p) => location.pathname.startsWith(p));
    if (!isAuthenticated && !isPublicAuth) {
      navigate("/signin", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, isAuthenticated]);

  return null;
};

const AppShell = () => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const { showToast } = useToast();

  const handleUserChange = useCallback(
    (nextUser) => {
      if (nextUser) {
        dispatch({ type: "USER", payload: nextUser });
      } else {
        dispatch({ type: "CLEAR" });
      }
    },
    [dispatch]
  );

  return (
    <UserContext.Provider value={{ state, dispatch }}>
      <AuthProvider onUserChange={handleUserChange}>
        <BrowserRouter>
          <div className="flex min-h-screen flex-col bg-stone-50 text-stone-900">
            <Routes>
              <Route
                path="/"
                element={
                  <>
                    <Navbar />
                    <Routing />
                  </>
                }
              >
                <Route
                  index
                  element={
                    <>
                      <MainCom />
                      <Home />
                      <Offer />
                      <Footer />
                    </>
                  }
                />
                <Route
                  path="home"
                  element={
                    <>
                      <MainCom />
                      <Home />
                      <Offer />
                      <Footer />
                    </>
                  }
                />
                {/* Shared Auth App routes (customer, restaurant, admin, super-admin) */}
                <Route path="signin" element={<SignIn onNotify={showToast} />} />
                <Route path="signup" element={<SignUp onNotify={showToast} />} />
                <Route path="verify-email" element={<VerifyEmail onNotify={showToast} />} />
                <Route
                  path="forgot-password"
                  element={<ForgotPassword onNotify={showToast} />}
                />
                <Route
                  path="reset-password"
                  element={<ResetPassword onNotify={showToast} />}
                />
                <Route
                  path="account"
                  element={
                    <ProtectedRoute>
                      <AccountSettings onNotify={showToast} />
                    </ProtectedRoute>
                  }
                />

                <Route path="profile" element={<Profile />} />
                <Route path="productdescription/:postid" element={<ProductDescription />} />
                <Route path="createpost" element={<CreatePost />} />
                <Route
                  path="product"
                  element={
                    <>
                      <Product />
                      <Footer />
                    </>
                  }
                />
                <Route path="offer" element={<Offer />} />
                <Route path="Footer" element={<Footer />} />
                <Route path="Cart" element={<Cart />} />
                <Route path="cart" element={<Cart />} />
                <Route path="profile/:userid" element={<UserProfile />} />
              </Route>
            </Routes>
          </div>
        </BrowserRouter>
      </AuthProvider>
    </UserContext.Provider>
  );
};

function App() {
  return (
    <ToastProvider>
      <AppShell />
    </ToastProvider>
  );
}

export default App;
