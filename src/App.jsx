import React, { Suspense, lazy } from 'react'
import { Routes, Route, Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './context/AuthContext'
import BottomNav from './components/navigation/BottomNav'

const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const SignupPage = lazy(() => import('./pages/auth/SignupPage'))
const CustomerDashboard = lazy(() => import('./pages/customer/CustomerDashboard'))
const TripsPage = lazy(() => import('./pages/customer/TripsPage'))
const TripDetailPage = lazy(() => import('./pages/customer/TripDetailPage'))
const BookDeliveryPage = lazy(() => import('./pages/customer/BookDeliveryPage'))
const MyBookingsPage = lazy(() => import('./pages/customer/MyBookingsPage'))
const BookingDetailPage = lazy(() => import('./pages/customer/BookingDetailPage'))
const CustomerMessagesPage = lazy(() => import('./pages/customer/CustomerMessagesPage'))
const ChatPage = lazy(() => import('./pages/customer/ChatPage'))
const CustomerProfilePage = lazy(() => import('./pages/customer/CustomerProfilePage'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const TripManagementPage = lazy(() => import('./pages/admin/TripManagementPage'))
const AdminTripDetailPage = lazy(() => import('./pages/admin/AdminTripDetailPage'))
const BookingManagementPage = lazy(() => import('./pages/admin/BookingManagementPage'))
const AdminBookingDetailPage = lazy(() => import('./pages/admin/AdminBookingDetailPage'))
const CustomerListPage = lazy(() => import('./pages/admin/CustomerListPage'))
const AnnouncementPage = lazy(() => import('./pages/admin/AnnouncementPage'))
const AdminMessagesPage = lazy(() => import('./pages/admin/AdminMessagesPage'))
const AdminChatPage = lazy(() => import('./pages/admin/AdminChatPage'))
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'))

function LoadingScreen() {
  return (
    <div style={{display:'flex',alignItems:'center',justifyContent:'center',minHeight:'100dvh',background:'var(--bg)'}}>
      <div style={{textAlign:'center'}}>
        <div className="loading-spinner" style={{margin:'0 auto 12px'}}></div>
        <p style={{fontSize:'0.8125rem',color:'var(--text-tertiary)'}}>Loading...</p>
      </div>
    </div>
  )
}

function ProtectedRoute({ allowedRole }) {
  const { user, profile, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  // If profile hasn't loaded yet, still show the page (profile will load async)
  if (allowedRole && profile && profile.role !== allowedRole) {
    return <Navigate to={profile.role === 'admin' ? '/admin' : '/home'} replace />
  }
  return <Outlet />
}

function AppLayout() {
  const { isAdmin } = useAuth()
  return (
    <div className="app-layout">
      <Outlet />
      <BottomNav isAdmin={isAdmin} />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        {/* Customer Routes */}
        <Route element={<ProtectedRoute allowedRole="customer" />}>
          <Route element={<AppLayout />}>
            <Route path="/home" element={<CustomerDashboard />} />
            <Route path="/trips" element={<TripsPage />} />
            <Route path="/trips/:id" element={<TripDetailPage />} />
            <Route path="/book/:tripId" element={<BookDeliveryPage />} />
            <Route path="/bookings" element={<MyBookingsPage />} />
            <Route path="/bookings/:id" element={<BookingDetailPage />} />
            <Route path="/messages" element={<CustomerMessagesPage />} />
            <Route path="/messages/:id" element={<ChatPage />} />
            <Route path="/profile" element={<CustomerProfilePage />} />
          </Route>
        </Route>

        {/* Admin Routes */}
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route element={<AppLayout />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/trips" element={<TripManagementPage />} />
            <Route path="/admin/trips/:id" element={<AdminTripDetailPage />} />
            <Route path="/admin/bookings" element={<BookingManagementPage />} />
            <Route path="/admin/bookings/:id" element={<AdminBookingDetailPage />} />
            <Route path="/admin/customers" element={<CustomerListPage />} />
            <Route path="/admin/announcements" element={<AnnouncementPage />} />
            <Route path="/admin/messages" element={<AdminMessagesPage />} />
            <Route path="/admin/messages/:id" element={<AdminChatPage />} />
            <Route path="/admin/profile" element={<AdminProfilePage />} />
          </Route>
        </Route>

        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </Suspense>
  )
}

function RootRedirect() {
  const { user, profile, loading } = useAuth()
  if (loading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={profile?.role === 'admin' ? '/admin' : '/home'} replace />
}
