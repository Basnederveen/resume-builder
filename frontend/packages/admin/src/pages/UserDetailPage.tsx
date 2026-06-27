import { useParams, Link as RouterLink } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Box, Card, CardContent, Grid, Typography, CircularProgress, Alert, Chip,
  Table, TableBody, TableCell, TableHead, TableRow, Link,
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

  const { data, isLoading, error } = useQuery({ queryKey: ['user', userId], queryFn: () => adminApi.getUser(userId) })

  if (isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  if (error || !data) return <Alert severity="error">{error instanceof Error ? error.message : 'Failed to load user'}</Alert>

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
            <Field label="Profiles / Variants / Templates" value={`${data.profileCount} / ${data.variantCount} / ${data.templateCount}`} />
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
              <Typography variant="h6">AI</Typography>
              <Chip
                size="small"
                color={data.hasAiKey ? 'success' : 'default'}
                variant={data.hasAiKey ? 'filled' : 'outlined'}
                label={data.hasAiKey ? 'API key set' : 'No API key'}
              />
            </Box>
            <Typography variant="body2">AI calls (all time): <strong>{data.aiCallsTotal}</strong></Typography>
            <Typography variant="body2" color="text.secondary">
              {data.inputTokensTotal.toLocaleString()} input / {data.outputTokensTotal.toLocaleString()} output tokens
            </Typography>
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
