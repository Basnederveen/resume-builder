import { Routes, Route, Navigate } from 'react-router-dom'
import AdminLayout from './components/AdminLayout'
import AdminRoute from './components/AdminRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import UserDetailPage from './pages/UserDetailPage'
import TemplatesPage from './pages/TemplatesPage'
import TemplateEditPage from './pages/TemplateEditPage'
import BillingPage from './pages/BillingPage'

function guarded(element: React.ReactNode) {
  return (
    <AdminRoute>
      <AdminLayout>{element}</AdminLayout>
    </AdminRoute>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={guarded(<DashboardPage />)} />
      <Route path="/users" element={guarded(<UsersPage />)} />
      <Route path="/users/:userId" element={guarded(<UserDetailPage />)} />
      <Route path="/templates" element={guarded(<TemplatesPage />)} />
      <Route path="/templates/new" element={guarded(<TemplateEditPage />)} />
      <Route path="/templates/:id" element={guarded(<TemplateEditPage />)} />
      <Route path="/billing" element={guarded(<BillingPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
