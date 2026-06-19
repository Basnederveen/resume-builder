import { useQuery } from '@tanstack/react-query'
import {
  Button, Card, CardContent, Chip, CircularProgress, Table, TableBody, TableCell,
  TableHead, TableRow, Typography,
} from '@mui/material'
import { accountApi, type Order } from '../../lib/account'
import { useAuth } from '../../auth/authStore'
import EmptyState from '../../components/EmptyState'

function fmtAmount(amount: number) {
  return `€${amount.toFixed(2)}`
}

function statusColor(status: string): 'success' | 'warning' | 'error' | 'default' {
  switch (status) {
    case 'Completed': return 'success'
    case 'Failed': return 'error'
    case 'Pending':
    case 'Processing': return 'warning'
    default: return 'default'
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

/** Open a minimal printable receipt in a new window and trigger the browser print dialog. */
function printReceipt(order: Order, email: string) {
  const w = window.open('', '_blank', 'width=720,height=900')
  if (!w) return
  const rows: [string, string][] = [
    ['Receipt #', order.id],
    ['Date', new Date(order.date).toLocaleString()],
    ['Description', order.description],
    ['Status', order.status],
    ['Payment reference', order.providerPaymentId || '—'],
    ['Billed to', email],
  ]
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${escapeHtml(order.id)}</title>
    <style>
      body { font-family: Inter, Arial, sans-serif; color: #1f2937; max-width: 640px; margin: 40px auto; padding: 0 24px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .muted { color: #6b7280; font-size: 13px; }
      table { width: 100%; border-collapse: collapse; margin: 24px 0; }
      td { padding: 8px 0; border-bottom: 1px solid #e5e7eb; vertical-align: top; font-size: 14px; }
      td.label { color: #6b7280; width: 40%; }
      .total { display: flex; justify-content: space-between; font-size: 18px; font-weight: 700; margin-top: 16px; }
    </style></head><body>
    <h1>Resume Builder</h1>
    <div class="muted">Payment receipt</div>
    <table>${rows.map(([l, v]) => `<tr><td class="label">${escapeHtml(l)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>
    <div class="total"><span>Total paid</span><span>${fmtAmount(order.amount)}</span></div>
    <script>window.onload = function () { window.print(); }</script>
  </body></html>`)
  w.document.close()
}

export default function AccountOrders() {
  const { user } = useAuth()
  const ordersQ = useQuery({ queryKey: ['billing-orders'], queryFn: accountApi.orders })

  if (ordersQ.isLoading) return <CircularProgress />
  if (ordersQ.isError || !ordersQ.data) return <Typography color="error">Could not load orders.</Typography>

  if (ordersQ.data.length === 0) {
    return <EmptyState title="No orders yet" description="Your subscription and credit-pack purchases will appear here." />
  }

  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="h6" fontWeight={700} gutterBottom>Order history</Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Description</TableCell>
              <TableCell align="right">Amount</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Receipt</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ordersQ.data.map((o) => (
              <TableRow key={o.id}>
                <TableCell>{new Date(o.date).toLocaleDateString()}</TableCell>
                <TableCell>{o.description}</TableCell>
                <TableCell align="right">{fmtAmount(o.amount)}</TableCell>
                <TableCell><Chip size="small" color={statusColor(o.status)} label={o.status} /></TableCell>
                <TableCell align="right">
                  <Button
                    size="small"
                    disabled={o.status !== 'Completed'}
                    onClick={() => printReceipt(o, user?.email ?? '')}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
