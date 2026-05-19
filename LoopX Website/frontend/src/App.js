import React from 'react';
import { BrowserRouter as Router, Routes, Route, Outlet, useLocation } from 'react-router-dom';
import './App.css';
import { BagProvider } from './context/BagContext';
import Home from './components/Home';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import SignUp from './components/SignUp';
import SignIn from './components/SignIn';
import Products from './components/Products';
import Profile from './components/Profile';
import Bag from './components/Bag';
import Checkout from './components/Checkout';
import AdminDashboard from './components/AdminDashboard';

function PageTransition({ children }) {
  const location = useLocation();
  return (
    <div key={location.pathname} className="page-transition">
      {children}
    </div>
  );
}

function MainLayout() {
  return (
    <>
      <Navbar />
      <main className="main-content">
        <PageTransition>
          <Outlet />
        </PageTransition>
      </main>
      <Footer />
    </>
  );
}

function AuthLayout() {
  return (
    <main className="main-content">
      <PageTransition>
        <Outlet />
      </PageTransition>
    </main>
  );
}

function App() {
  return (
    <BagProvider>
      <Router>
        <div className="App">
        <Routes>
          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
          </Route>
          <Route element={<MainLayout />}>
            <Route path="/products" element={<Products />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/bag" element={<Bag />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>
          <Route element={<AuthLayout />}>
            <Route path="/signup" element={<SignUp />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/checkout" element={<Checkout />} />
          </Route>
        </Routes>
      </div>
    </Router>
    </BagProvider>
  );
}

export default App;
