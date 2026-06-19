import { Box, Tab, Tabs } from '@mui/material'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import PageHeader from '../../components/PageHeader'

const tabs = [
  { label: 'Overview', value: 'overview', to: '/account' },
  { label: 'Billing', value: 'billing', to: '/account/billing' },
  { label: 'Usage', value: 'usage', to: '/account/usage' },
  { label: 'Orders', value: 'orders', to: '/account/orders' },
  { label: 'Profile', value: 'profile', to: '/account/profile' },
]

export default function Account() {
  const location = useLocation()
  const navigate = useNavigate()

  // Derive the active tab from the path; the bare /account route is the Overview tab.
  const segment = location.pathname.replace(/^\/account\/?/, '').split('/')[0]
  const current = tabs.find((t) => t.value === segment)?.value ?? 'overview'

  return (
    <Box>
      <PageHeader title="Account" subtitle="Manage your billing, usage and profile." />
      <Tabs
        value={current}
        onChange={(_, value) => navigate(tabs.find((t) => t.value === value)!.to)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 3, borderBottom: 1, borderColor: 'divider' }}
      >
        {tabs.map((t) => (
          <Tab key={t.value} label={t.label} value={t.value} />
        ))}
      </Tabs>
      <Outlet />
    </Box>
  )
}
