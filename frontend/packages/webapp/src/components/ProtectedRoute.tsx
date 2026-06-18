import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/authStore'

export default function ProtectedRoute() {
  const user = useAuth((s) => s.user)
  return user ? <Outlet /> : <Navigate to="/login" replace />
}
