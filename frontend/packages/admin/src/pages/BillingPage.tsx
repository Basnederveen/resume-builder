import { useQuery } from '@tanstack/react-query'
import {
  Box, Grid, Card, CardContent, Typography, CircularProgress, Alert,
  Table, TableBody, TableCell, TableHead, TableRow,
} from '@mui/material'
import { adminApi, type UsageByKey } from '../services/adminApi'

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card><CardContent>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="h4" sx={{ mt: 0.5 }}>{value}</Typography>
      {sub && <Typography variant="caption" color="text.secondary">{sub}</Typography>}
    </CardContent></Card>
  )
}

function UsageTable({ title, rows, keyLabel }: { title: string; rows: UsageByKey[]; keyLabel: string }) {
  return (
    <Card><CardContent>
      <Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography>
      <Table size="small">
        <TableHead><TableRow><TableCell>{keyLabel}</TableCell><TableCell align="right">Calls</TableCell><TableCell align="right">In</TableCell><TableCell align="right">Out</TableCell></TableRow></TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.key}><TableCell>{r.key}</TableCell><TableCell align="right">{r.calls}</TableCell><TableCell align="right">{r.inputTokens.toLocaleString()}</TableCell><TableCell align="right">{r.outputTokens.toLocaleString()}</TableCell></TableRow>
          ))}
          {rows.length === 0 && <TableRow><TableCell colSpan={4}><Typography variant="body2" color="text.secondary">No usage yet.</Typography></TableCell></TableRow>}
        </TableBody>
      </Table>
    </CardContent></Card>
  )
}

const money = (n: number) => `€${n.toFixed(2)}`

export default function BillingPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ['billing'], queryFn: adminApi.getBilling })

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  if (error || !data) return <Alert severity="error">{error instanceof Error ? error.message : 'Failed to load billing'}</Alert>

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>Billing & AI</Typography>

      <Grid container spacing={2} sx={{ mb: 1 }}>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Active subscriptions" value={data.activeSubscriptions} sub={`${data.pastDueSubscriptions} past due · ${data.canceledSubscriptions} canceled`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Revenue this month" value={money(data.revenueThisMonth)} sub={`${money(data.revenueTotal)} all time`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="Credit packs sold (mo)" value={data.creditPurchasesThisMonth} sub={`${data.creditsSoldThisMonth} credits`} /></Grid>
        <Grid item xs={12} sm={6} md={3}><StatCard label="AI calls this month" value={data.aiCallsThisMonth} sub={`${data.inputTokensThisMonth.toLocaleString()} in / ${data.outputTokensThisMonth.toLocaleString()} out`} /></Grid>
      </Grid>

      <Grid container spacing={2} sx={{ mt: 0 }}>
        <Grid item xs={12} md={6}><UsageTable title="AI usage by feature" rows={data.usageByFeature} keyLabel="Feature" /></Grid>
        <Grid item xs={12} md={6}><UsageTable title="AI usage by model" rows={data.usageByModel} keyLabel="Model" /></Grid>

        <Grid item xs={12}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Recent payments</Typography>
            <Table size="small">
              <TableHead><TableRow><TableCell>Type</TableCell><TableCell align="right">Amount</TableCell><TableCell>Status</TableCell><TableCell>Created</TableCell><TableCell>Processed</TableCell></TableRow></TableHead>
              <TableBody>
                {data.recentPayments.map((p, i) => (
                  <TableRow key={i}><TableCell>{p.eventType}</TableCell><TableCell align="right">{money(p.amount)}</TableCell><TableCell>{p.status}</TableCell><TableCell>{new Date(p.createdAt).toLocaleString()}</TableCell><TableCell>{p.processedAt ? new Date(p.processedAt).toLocaleString() : '—'}</TableCell></TableRow>
                ))}
                {data.recentPayments.length === 0 && <TableRow><TableCell colSpan={5}><Typography variant="body2" color="text.secondary">No payments yet.</Typography></TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </Grid>
      </Grid>
    </Box>
  )
}
