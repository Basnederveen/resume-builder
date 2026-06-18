import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardContent, IconButton, List, ListItem, ListItemButton,
  ListItemText, Stack, Typography,
} from '@mui/material'
import { Add, ChevronRight, Delete } from '@mui/icons-material'
import type { OwnerConfig } from '../lib/ownerConfig'

// Summary list for "detailed" entities (experience/project/education): each row links to a
// detail page; editing happens there, not inline.
export default function OwnerListSection({ config }: { config: OwnerConfig }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const listQ = useQuery({ queryKey: [config.key], queryFn: config.api.list })

  const create = useMutation({
    mutationFn: () => {
      const input: Record<string, unknown> = {}
      for (const f of config.fields) input[f.name] = f.type === 'date' ? null : ''
      return config.api.create(input)
    },
    onSuccess: (item: { id: string }) => {
      qc.invalidateQueries({ queryKey: [config.key] })
      navigate(`/library/${config.key}/${item.id}`)
    },
  })
  const remove = useMutation({
    mutationFn: (id: string) => config.api.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: [config.key] }),
  })

  const items = listQ.data ?? []

  return (
    <Card variant="outlined">
      <CardContent>
        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
          <Typography variant="h6">{config.title}</Typography>
          <Button startIcon={<Add />} variant="contained" size="small"
            disabled={create.isPending} onClick={() => create.mutate()}>Add</Button>
        </Stack>

        {listQ.isLoading ? (
          <Typography color="text.secondary">Loading…</Typography>
        ) : items.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography color="text.secondary" gutterBottom>Nothing here yet.</Typography>
            <Button startIcon={<Add />} variant="outlined" size="small" onClick={() => create.mutate()}>
              Add {config.title.toLowerCase()}
            </Button>
          </Box>
        ) : (
          <List>
            {items.map((item: { id: string }) => (
              <ListItem
                key={item.id} disablePadding
                secondaryAction={
                  <IconButton edge="end" onClick={() => remove.mutate(item.id)}>
                    <Delete fontSize="small" />
                  </IconButton>
                }
              >
                <ListItemButton onClick={() => navigate(`/library/${config.key}/${item.id}`)}>
                  <ListItemText primary={config.primary(item)} secondary={config.secondary?.(item)} />
                  <ChevronRight color="disabled" />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </CardContent>
    </Card>
  )
}
