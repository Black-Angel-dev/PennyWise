import { Routes, Route, Navigate } from 'react-router-dom'
import Landing from './pages/Landing.jsx'
import Login from './pages/auth/Login.jsx'
import Register from './pages/auth/Register.jsx'
import VerifyEmail from './pages/auth/VerifyEmail.jsx'
import ForgotPassword from './pages/auth/ForgotPassword.jsx'
import ResetPassword from './pages/auth/ResetPassword.jsx'
import Overview from './pages/dashboard/Overview.jsx'
import Entries from './pages/dashboard/Entries.jsx'
import Budgets from './pages/dashboard/Budgets.jsx'
import Categories from './pages/dashboard/Categories.jsx'
import Contacts from './pages/dashboard/Contacts.jsx'
import Billing from './pages/dashboard/Billing.jsx'
import Reports from './pages/dashboard/Reports.jsx'
import Import from './pages/dashboard/Import.jsx'
import AiChat from './pages/dashboard/AiChat.jsx'
import Profile from './pages/dashboard/Profile.jsx'
import ProtectedRoute from './components/auth/ProtectedRoute.jsx'
import SetupBanner from './components/ui/SetupBanner.jsx'

export default function App() {
  return (
    <>
      <SetupBanner />
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      <Route path="/dashboard" element={<ProtectedRoute><Overview /></ProtectedRoute>} />
      <Route path="/entries" element={<ProtectedRoute><Entries /></ProtectedRoute>} />
      <Route path="/expenses" element={<Navigate to="/entries" replace />} />
      <Route path="/income" element={<Navigate to="/entries" replace />} />
      <Route path="/budgets" element={<ProtectedRoute><Budgets /></ProtectedRoute>} />
      <Route path="/categories" element={<ProtectedRoute><Categories /></ProtectedRoute>} />
      <Route path="/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />
      <Route path="/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
      <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
      <Route path="/import" element={<ProtectedRoute><Import /></ProtectedRoute>} />
      <Route path="/receipts" element={<Navigate to="/import" replace />} />
      <Route path="/connect-bank" element={<Navigate to="/import" replace />} />
      <Route path="/import-alert" element={<Navigate to="/import" replace />} />
      <Route path="/import-statement" element={<Navigate to="/import" replace />} />
      <Route path="/ai-chat" element={<ProtectedRoute><AiChat /></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
      {/* /settings is merged into /profile per your spec */}

      <Route path="*" element={<Landing />} />
    </Routes>
    </>
  )
}
