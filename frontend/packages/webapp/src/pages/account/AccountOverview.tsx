import { useQuery } from '@tanstack/react-query'
import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import { Link as RouterLink } from 'react-router-dom'
import { accountApi } from '../../lib/account'
import { useAuth } from '../../auth/authStore'

function StatCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="overline" color="text.secondary">{label}</Typography>
        <Box sx={{ mt: 1 }}>{children}</Box>
      </CardContent>
    </Card>
  )
}

export default function AccountOverview() {
  const { user } = useAuth()
  const hasKey = user?.ai?.hasKey ?? false
  const usageQ = useQuery({ queryKey: ['ai-usage-detail'], queryFn: accountApi.usageDetail })

  return (
    <Stack spacing={3}>
      <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' }} gap={3}>
        <StatCard label="AI key">
          <Typography variant="h4" fontWeight={700} color={hasKey ? 'success.main' : 'text.secondary'}>
            {hasKey ? 'Set' : 'Not set'}
          </Typography>
          <Button component={RouterLink} to="/account/ai-key" size="small" sx={{ mt: 1, px: 0 }}>
            {hasKey ? 'Manage key' : 'Add key'}
          </Button>
        </StatCard>

        <StatCard label="AI calls (all time)">
          <Typography variant="h4" fontWeight={700}>{usageQ.data?.summary.callCount ?? '—'}</Typography>
          <Button component={RouterLink} to="/account/usage" size="small" sx={{ mt: 1, px: 0 }}>
            View usage
          </Button>
        </StatCard>
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Manage your account</Typography>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button component={RouterLink} to="/account/ai-key" variant="outlined">AI key</Button>
            <Button component={RouterLink} to="/account/usage" variant="outlined">AI usage</Button>
            <Button component={RouterLink} to="/account/profile" variant="outlined">Profile &amp; security</Button>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
