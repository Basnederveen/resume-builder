import { useState } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { Link as RouterLink } from 'react-router-dom'
import {
  Box, Card, Typography, TextField, Table, TableBody, TableCell, TableHead, TableRow,
  TablePagination, CircularProgress, Alert, Chip, Link,
} from '@mui/material'
import { adminApi } from '../services/adminApi'

export default function UsersPage() {
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0) // zero-based for MUI
  const [pageSize, setPageSize] = useState(25)

  const { data, isLoading, error, isFetching } = useQuery({
    queryKey: ['users', search, page, pageSize],
    queryFn: () => adminApi.getUsers({ search: search || undefined, page: page + 1, pageSize }),
    placeholderData: keepPreviousData,
  })

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3 }}>Users</Typography>

      <Card sx={{ p: 2, mb: 2 }}>
        <TextField
          fullWidth size="small" label="Search by email"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0) }}
        />
      </Card>

      <Card>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : error ? (
          <Alert severity="error" sx={{ m: 2 }}>{error instanceof Error ? error.message : 'Failed to load users'}</Alert>
        ) : (
          <>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Email</TableCell>
                  <TableCell>Joined</TableCell>
                  <TableCell align="right">Credits</TableCell>
                  <TableCell align="right">AI / mo</TableCell>
                  <TableCell align="right">Subscription</TableCell>
                </TableRow>
              </TableHead>
              <TableBody sx={{ opacity: isFetching ? 0.6 : 1 }}>
                {data!.items.map((u) => (
                  <TableRow key={u.id} hover>
                    <TableCell><Link component={RouterLink} to={`/users/${u.id}`}>{u.email}</Link></TableCell>
                    <TableCell>{new Date(u.createdAt).toLocaleDateString()}</TableCell>
                    <TableCell align="right">{u.aiCreditsBalance}</TableCell>
                    <TableCell align="right">{u.aiCallsThisMonth}</TableCell>
                    <TableCell align="right">
                      {u.subscriptionStatus
                        ? <Chip size="small" color={u.subscriptionStatus === 'Active' ? 'success' : 'default'} label={u.subscriptionStatus} />
                        : <Chip size="small" label="Free" />}
                    </TableCell>
                  </TableRow>
                ))}
                {data!.items.length === 0 && (
                  <TableRow><TableCell colSpan={5}><Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>No users found.</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={data!.total}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={pageSize}
              onRowsPerPageChange={(e) => { setPageSize(parseInt(e.target.value, 10)); setPage(0) }}
              rowsPerPageOptions={[10, 25, 50, 100]}
            />
          </>
        )}
      </Card>
    </Box>
  )
}
