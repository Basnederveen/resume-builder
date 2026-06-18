import { useQuery } from '@tanstack/react-query'
import { Alert, Card, CardContent, Chip, Stack, Typography } from '@mui/material'
import { apiGet } from '../lib/api'

interface PingResponse {
  message: string
  service: string
}

export default function Dashboard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['ping'],
    queryFn: () => apiGet<PingResponse>('/api/v1/ping'),
  })

  return (
    <Stack spacing={3}>
      <Typography variant="h4" fontWeight={700}>
        Dashboard
      </Typography>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" gutterBottom>
            API connectivity
          </Typography>
          {isLoading && <Typography color="text.secondary">Checking…</Typography>}
          {isError && <Alert severity="error">Could not reach the API.</Alert>}
          {data && (
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip label={data.message} color="success" />
              <Typography color="text.secondary">{data.service}</Typography>
            </Stack>
          )}
        </CardContent>
      </Card>
    </Stack>
  )
}
