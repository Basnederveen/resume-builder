import { useQuery } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import {
  Box, Grid, Card, CardContent, Typography, CircularProgress, Alert, Chip,
  Table, TableBody, TableCell, TableHead, TableRow, Link,
} from '@mui/material'
import { adminApi } from '../services/adminApi'

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h4" sx={{ mt: 0.5 }}>{value}</Typography>
        {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
      </CardContent>
    </Card>
  )
}

const money = (n: number) => `€${n.toFixed(2)}`

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ['dashboard'], queryFn: adminApi.getDashboard })

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  if (error || !data) return <Alert severity="error">{error instanceof Error ? error.message : 'Failed to load dashboard'}</Alert>

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Dashboard</Typography>
        <Typography variant="body2" color="text.secondary">{data.environment} · up {data.uptime}</Typography>
      </Box>

      <Grid container spacing={2} sx={{ mb: 1 }}>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Total users" value={data.totalUsers} sub={`+${data.newUsersThisMonth} this month`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Active subscriptions" value={data.activeSubscriptions} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Resume variants" value={data.totalVariants} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Templates" value={data.totalTemplates} sub={`${data.systemTemplates} system`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="AI calls today" value={data.aiCallsToday} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="AI calls this month" value={data.aiCallsThisMonth} sub={`${data.inputTokensThisMonth.toLocaleString()} in / ${data.outputTokensThisMonth.toLocaleString()} out`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Revenue this month" value={money(data.revenueThisMonth)} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Revenue total" value={money(data.revenueTotal)} /></Grid>
      </Grid>

      <Card sx={{ mt: 2 }}>
        <CardContent>
          <Typography variant="h6" sx={{ mb: 1 }}>Recent signups</Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Email</TableCell>
                <TableCell>Joined</TableCell>
                <TableCell align="right">Credits</TableCell>
                <TableCell align="right">Plan</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.recentUsers.map((u) => (
                <TableRow key={u.id} hover>
                  <TableCell><Link component={RouterLink} to={`/users/${u.id}`}>{u.email}</Link></TableCell>
                  <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell align="right">{u.aiCreditsBalance}</TableCell>
                  <TableCell align="right">{u.isPaid ? <Chip size="small" color="success" label="Paid" /> : <Chip size="small" label="Free" />}</TableCell>
                </TableRow>
              ))}
              {data.recentUsers.length === 0 && (
                <TableRow><TableCell colSpan={4}><Typography variant="body2" color="text.secondary">No users yet.</Typography></TableCell></TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Box>
  )
}
