import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useSnackbar } from 'notistack'
import {
  Box, Card, Typography, Button, Table, TableBody, TableCell, TableHead, TableRow,
  CircularProgress, Alert, Chip, IconButton,
} from '@mui/material'
import { Add, Delete, Edit } from '@mui/icons-material'
import { adminApi } from '../services/adminApi'

export default function TemplatesPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { enqueueSnackbar } = useSnackbar()
  const { data, isLoading, error } = useQuery({ queryKey: ['templates'], queryFn: adminApi.getTemplates })

  const del = useMutation({
    mutationFn: (id: string) => adminApi.deleteTemplate(id),
    onSuccess: () => {
      enqueueSnackbar('Template deleted', { variant: 'success' })
      qc.invalidateQueries({ queryKey: ['templates'] })
    },
    onError: (e) => enqueueSnackbar(e instanceof Error ? e.message : 'Delete failed', { variant: 'error' }),
  })

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Templates</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => navigate('/templates/new')}>New template</Button>
      </Box>

      <Card>
        {isLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
        ) : error ? (
          <Alert severity="error" sx={{ m: 2 }}>{error instanceof Error ? error.message : 'Failed to load templates'}</Alert>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Kind</TableCell>
                <TableCell>Created</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data!.map((t) => (
                <TableRow key={t.id} hover>
                  <TableCell>{t.name}</TableCell>
                  <TableCell>
                    {t.isBuiltIn
                      ? <Chip size="small" label="Built-in (read-only)" />
                      : t.isSystem
                        ? <Chip size="small" color="secondary" label="System" />
                        : <Chip size="small" label="User" />}
                  </TableCell>
                  <TableCell>{new Date(t.createdAt).toLocaleDateString()}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => navigate(`/templates/${t.id}`)} title={t.isBuiltIn ? 'View' : 'Edit'}>
                      <Edit fontSize="small" />
                    </IconButton>
                    <IconButton size="small" disabled={t.isBuiltIn || del.isPending}
                      onClick={() => { if (confirm(`Delete template "${t.name}"?`)) del.mutate(t.id) }} title="Delete">
                      <Delete fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </Box>
  )
}
