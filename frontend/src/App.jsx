import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
const Home = lazy(() => import('./pages/Home/index.jsx'));
const Login = lazy(() => import('./pages/Auth/index.js').then((module) => ({ default: module.Login })));
const Register = lazy(() => import('./pages/Auth/index.js').then((module) => ({ default: module.Register })));
const ForgotPassword = lazy(() => import('./pages/Auth/ForgotPassword.jsx'));
const ResetPassword = lazy(() => import('./pages/Auth/ResetPassword.jsx'));
const Marketplace = lazy(() => import('./pages/Marketplace'));
const CatalogueMarketplace = lazy(() => import('./pages/CatalogueMarketplace'));
const CatalogueProductDetails = lazy(() => import('./pages/CatalogueProductDetails'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Sell = lazy(() => import('./pages/Sell-tailwind/pages/Sell/index.jsx'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const ManageListings = lazy(() => import('./pages/ManageListings'));
const Messages = lazy(() => import('./pages/Messages'));
const Profile = lazy(() => import('./pages/Profile'));
const About = lazy(() => import('./pages/About'));
const Admin = lazy(() => import('./pages/Admin'));
const Notifications = lazy(() => import('./pages/Notifications'));

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<div className="grid min-h-screen place-items-center bg-canvas text-muted" role="status">Loading Campus Cart…</div>}>
          <Routes>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password/:token" element={<ResetPassword />} />
            <Route element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="marketplace" element={<Marketplace />} />
              <Route path="catalogue" element={<CatalogueMarketplace />} />
              <Route path="catalogue/:id" element={<CatalogueProductDetails />} />
              <Route path="product/:id" element={<ProductDetails />} />
              <Route path="about" element={<About />} />
              <Route path="dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="my-listings" element={<ProtectedRoute><ManageListings /></ProtectedRoute>} />
              <Route path="wishlist" element={<ProtectedRoute><Wishlist /></ProtectedRoute>} />
              <Route path="messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
              <Route path="notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
              <Route path="sell" element={<ProtectedRoute><Sell /></ProtectedRoute>} />
              <Route path="edit-listing/:id" element={<ProtectedRoute><Sell edit /></ProtectedRoute>} />
              <Route path="profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
              <Route path="admin" element={<ProtectedRoute admin><Admin /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
