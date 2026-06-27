import { useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { useAuth } from './auth/authStore'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import Library from './pages/Library'
import OwnerDetailPage from './pages/OwnerDetailPage'
import Variants from './pages/Variants'
import VariantWorkspace from './pages/VariantWorkspace'
import Account from './pages/account/Account'
import AccountOverview from './pages/account/AccountOverview'
import AccountAiKey from './pages/account/AccountAiKey'
import AccountUsage from './pages/account/AccountUsage'
import AccountProfile from './pages/account/AccountProfile'
import TemplateStudio from './pages/TemplateStudio'
import PresetEditor from './pages/PresetEditor'

export default function App() {
  const { initialized, loadMe } = useAuth()

  useEffect(() => {
    void loadMe()
  }, [loadMe])

  if (!initialized) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/library" element={<Library />} />
          <Route path="/library/:type/:id" element={<OwnerDetailPage />} />
          <Route path="/variants" element={<Variants />} />
          <Route path="/variants/:id" element={<VariantWorkspace />} />
          <Route path="/account" element={<Account />}>
            <Route index element={<AccountOverview />} />
            <Route path="ai-key" element={<AccountAiKey />} />
            <Route path="usage" element={<AccountUsage />} />
            <Route path="profile" element={<AccountProfile />} />
          </Route>
          {/* Backward-compat: old billing/orders links now land on the account page. */}
          <Route path="/billing" element={<Navigate to="/account" replace />} />
          <Route path="/templates" element={<TemplateStudio />} />
          <Route path="/templates/new" element={<PresetEditor />} />
          <Route path="/templates/:id" element={<PresetEditor />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
