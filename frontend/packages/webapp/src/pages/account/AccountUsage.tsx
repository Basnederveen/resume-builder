import { useQuery } from '@tanstack/react-query'
import {
  Box, Card, CardContent, CircularProgress, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, Typography,
} from '@mui/material'
import { accountApi, type AiUsageByKey } from '../../lib/account'

const FEATURE_LABELS: Record<string, string> = {
  'tailor-line': 'Tailor line',
  'tailor-variant': 'Tailor variant',
  chat: 'Assistant chat',
  'from-job': 'Create from job',
}

function nfmt(n: number) {
  return n.toLocaleString()
}

function BreakdownTable({ title, rows, labels }: { title: string; rows: AiUsageByKey[]; labels?: Record<string, string> }) {
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>{title}</Typography>
        {rows.length === 0 ? (
          <Typography color="text.secondary" variant="body2">No usage yet.</Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>{title.includes('feature') ? 'Feature' : 'Model'}</TableCell>
                <TableCell align="right">Calls</TableCell>
                <TableCell align="right">Input tokens</TableCell>
                <TableCell align="right">Output tokens</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.key}>
                  <TableCell>{labels?.[r.key] ?? r.key}</TableCell>
                  <TableCell align="right">{nfmt(r.calls)}</TableCell>
                  <TableCell align="right">{nfmt(r.inputTokens)}</TableCell>
                  <TableCell align="right">{nfmt(r.outputTokens)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

export default function AccountUsage() {
  const usageQ = useQuery({ queryKey: ['ai-usage-detail'], queryFn: accountApi.usageDetail })

  if (usageQ.isLoading) return <CircularProgress />
  if (usageQ.isError || !usageQ.data) return <Typography color="error">Could not load usage.</Typography>

  const { summary, byFeature, byModel, recent } = usageQ.data

  return (
    <Stack spacing={3}>
      <Box display="grid" gridTemplateColumns={{ xs: '1fr', sm: 'repeat(3, 1fr)' }} gap={3}>
        <Card variant="outlined"><CardContent>
          <Typography variant="overline" color="text.secondary">Total AI calls</Typography>
          <Typography variant="h4" fontWeight={700}>{nfmt(summary.callCount)}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="overline" color="text.secondary">Input tokens</Typography>
          <Typography variant="h4" fontWeight={700}>{nfmt(summary.totalInputTokens)}</Typography>
        </CardContent></Card>
        <Card variant="outlined"><CardContent>
          <Typography variant="overline" color="text.secondary">Output tokens</Typography>
          <Typography variant="h4" fontWeight={700}>{nfmt(summary.totalOutputTokens)}</Typography>
        </CardContent></Card>
      </Box>

      <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '1fr 1fr' }} gap={3}>
        <BreakdownTable title="Usage by feature" rows={byFeature} labels={FEATURE_LABELS} />
        <BreakdownTable title="Usage by model" rows={byModel} />
      </Box>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Recent activity</Typography>
          {recent.length === 0 ? (
            <Typography color="text.secondary" variant="body2">No AI calls yet.</Typography>
          ) : (
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Feature</TableCell>
                  <TableCell>Model</TableCell>
                  <TableCell align="right">Input</TableCell>
                  <TableCell align="right">Output</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {recent.map((c, i) => (
                  <TableRow key={i}>
                    <TableCell>{new Date(c.date).toLocaleString()}</TableCell>
                    <TableCell>{FEATURE_LABELS[c.feature] ?? c.feature}</TableCell>
                    <TableCell>{c.model}</TableCell>
                    <TableCell align="right">{nfmt(c.inputTokens)}</TableCell>
                    <TableCell align="right">{nfmt(c.outputTokens)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </Stack>
  )
}
