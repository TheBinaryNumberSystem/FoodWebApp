import React, { createContext, useReducer, useContext, useEffect } from "react";
import "./App.css";
import Navbar from "./components/Navbar";
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import Home from "./components/screens/Home";
import SignIn from "./components/screens/SignIn";
import SignUp from "./components/screens/SignUp";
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
import { ToastProvider } from "./components/ToastProvider";

export const UserContext = createContext();

const Routing = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { dispatch } = useContext(UserContext);

  useEffect(() => {
    const user = JSON.parse(localStorage.getItem("user"));
    if (user) {
      dispatch({ type: "USER", payload: user });
    } else if (!location.pathname.startsWith("/reset") && location.pathname !== "/signup") {
      navigate("/signin");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
};

function App() {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <ToastProvider>
      <UserContext.Provider value={{ state, dispatch }}>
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
                <Route path="signin" element={<SignIn />} />
                <Route path="signup" element={<SignUp />} />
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
      </UserContext.Provider>
    </ToastProvider>
  );
}

export default App;
