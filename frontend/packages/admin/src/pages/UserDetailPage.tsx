import { useState } from 'react'
import { useParams, Link as RouterLink } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import {
  Box, Card, CardContent, Grid, Typography, CircularProgress, Alert, Button, TextField,
  Table, TableBody, TableCell, TableHead, TableRow, Chip, Divider, Link,
} from '@mui/material'
import { adminApi } from '../services/adminApi'

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Box sx={{ mb: 1 }}>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2">{value ?? '—'}</Typography>
    </Box>
  )
}

export default function UserDetailPage() {
  const { userId = '' } = useParams()
  const qc = useQueryClient()
  const { enqueueSnackbar } = useSnackbar()
  const [delta, setDelta] = useState('10')

  const { data, isLoading, error } = useQuery({ queryKey: ['user', userId], queryFn: () => adminApi.getUser(userId) })

  const adjust = useMutation({
    mutationFn: (d: number) => adminApi.adjustCredits(userId, d),
    onSuccess: (res) => {
      enqueueSnackbar(`Credits updated to ${res.aiCreditsBalance}`, { variant: 'success' })
      qc.invalidateQueries({ queryKey: ['user', userId] })
    },
    onError: (e) => enqueueSnackbar(e instanceof Error ? e.message : 'Failed', { variant: 'error' }),
  })

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  if (error || !data) return <Alert severity="error">{error instanceof Error ? error.message : 'Failed to load user'}</Alert>

  const parsedDelta = parseInt(delta, 10)

  return (
    <Box>
      <Link component={RouterLink} to="/users" sx={{ display: 'inline-block', mb: 1 }}>← Back to users</Link>
      <Typography variant="h4" sx={{ mb: 3 }}>{data.email}</Typography>

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Account</Typography>
            <Field label="User ID" value={data.id} />
            <Field label="Joined" value={new Date(data.createdAt).toLocaleString()} />
            <Field label="Payment customer" value={data.paymentCustomerId} />
            <Field label="Profiles / Variants / Templates" value={`${data.profileCount} / ${data.variantCount} / ${data.templateCount}`} />
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>Subscription</Typography>
            <Field label="Status" value={data.subscriptionStatus
              ? <Chip size="small" color={data.subscriptionStatus === 'Active' ? 'success' : 'default'} label={data.subscriptionStatus} />
              : 'Free'} />
            <Field label="Current period" value={data.currentPeriodStart
              ? `${new Date(data.currentPeriodStart).toLocaleDateString()} → ${data.currentPeriodEnd ? new Date(data.currentPeriodEnd).toLocaleDateString() : '—'}`
              : null} />
            <Field label="Canceled at" value={data.canceledAt ? new Date(data.canceledAt).toLocaleString() : null} />
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>AI credits</Typography>
            <Typography variant="h3" sx={{ mb: 2 }}>{data.aiCreditsBalance}</Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <TextField size="small" type="number" label="Delta" value={delta} onChange={(e) => setDelta(e.target.value)} sx={{ width: 120 }} />
              <Button variant="contained" disabled={adjust.isPending || Number.isNaN(parsedDelta) || parsedDelta === 0}
                onClick={() => adjust.mutate(parsedDelta)}>
                Apply
              </Button>
            </Box>
            <Typography variant="caption" color="text.secondary">Use a negative delta to deduct. Balance is clamped at 0.</Typography>
            <Divider sx={{ my: 2 }} />
            <Typography variant="body2">AI calls (all time): <strong>{data.aiCallsTotal}</strong></Typography>
            <Typography variant="body2" color="text.secondary">
              {data.inputTokensTotal.toLocaleString()} input / {data.outputTokensTotal.toLocaleString()} output tokens
            </Typography>
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Recent credit purchases</Typography>
            <Table size="small">
              <TableHead><TableRow><TableCell>Pack</TableCell><TableCell align="right">Qty</TableCell><TableCell align="right">Amount</TableCell><TableCell>Status</TableCell></TableRow></TableHead>
              <TableBody>
                {data.recentPurchases.map((p, i) => (
                  <TableRow key={i}><TableCell>{p.packId}</TableCell><TableCell align="right">{p.quantity}</TableCell><TableCell align="right">€{p.totalAmount.toFixed(2)}</TableCell><TableCell>{p.status}</TableCell></TableRow>
                ))}
                {data.recentPurchases.length === 0 && <TableRow><TableCell colSpan={4}><Typography variant="body2" color="text.secondary">None.</Typography></TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </Grid>

        <Grid item xs={12}>
          <Card><CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>Recent AI usage</Typography>
            <Table size="small">
              <TableHead><TableRow><TableCell>Feature</TableCell><TableCell>Model</TableCell><TableCell align="right">In</TableCell><TableCell align="right">Out</TableCell><TableCell>When</TableCell></TableRow></TableHead>
              <TableBody>
                {data.recentAiUsage.map((a, i) => (
                  <TableRow key={i}><TableCell>{a.feature}</TableCell><TableCell>{a.model}</TableCell><TableCell align="right">{a.inputTokens}</TableCell><TableCell align="right">{a.outputTokens}</TableCell><TableCell>{new Date(a.createdAt).toLocaleString()}</TableCell></TableRow>
                ))}
                {data.recentAiUsage.length === 0 && <TableRow><TableCell colSpan={5}><Typography variant="body2" color="text.secondary">No AI usage yet.</Typography></TableCell></TableRow>}
              </TableBody>
            </Table>
          </CardContent></Card>
        </Grid>
      </Grid>
    </Box>
  )
}
