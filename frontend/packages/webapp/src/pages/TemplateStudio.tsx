import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box, Button, Card, CardActionArea, CardContent, IconButton, Stack, Typography,
} from '@mui/material'
import { Add, Delete, Palette } from '@mui/icons-material'
import { stylesApi } from '../lib/styles'
import { templatesApi } from '../lib/variants'
import PageHeader from '../components/PageHeader'
import EmptyState from '../components/EmptyState'

export default function TemplateStudio() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { data = [], isLoading } = useQuery({ queryKey: ['styles'], queryFn: stylesApi.list })
  const templatesQ = useQuery({ queryKey: ['templates'], queryFn: templatesApi.list })

  const remove = useMutation({
    mutationFn: (id: string) => stylesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['styles'] }),
  })

  const layoutName = (templateId: string) =>
    templatesQ.data?.find((t) => t.id === templateId)?.name ?? 'Layout'

  return (
    <Box>
      <PageHeader
        title="Template Studio"
        subtitle="Create reusable styles — a layout plus colors, fonts and spacing — and apply them to any resume."
        actions={
          <Button startIcon={<Add />} variant="contained" onClick={() => navigate('/templates/new')}>
            New style
          </Button>
        }
      />

      {isLoading ? (
        <Typography color="text.secondary">Loading…</Typography>
      ) : data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Palette}
            title="No styles yet"
            description="Create your first style to customize how your resumes look. Apply it to any variant from its workspace."
            action={
              <Button startIcon={<Add />} variant="contained" onClick={() => navigate('/templates/new')}>
                New style
              </Button>
            }
          />
        </Card>
      ) : (
        <Box display="grid" gridTemplateColumns="repeat(auto-fill, minmax(260px, 1fr))" gap={2.5}>
          {data.map((s) => (
            <Card
              key={s.id}
              sx={{ display: 'flex', flexDirection: 'column', transition: 'box-shadow .2s, transform .2s', '&:hover': { boxShadow: 6, transform: 'translateY(-2px)' } }}
            >
              <CardActionArea onClick={() => navigate(`/templates/${s.id}`)} sx={{ flexGrow: 1 }}>
                <CardContent>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Box sx={{ width: 36, height: 36, borderRadius: 1.5, display: 'grid', placeItems: 'center', color: 'primary.main', bgcolor: 'rgba(79,70,229,0.1)' }}>
                      <Palette fontSize="small" />
                    </Box>
                    <Box>
                      <Typography variant="h6" noWrap>{s.name}</Typography>
                      <Typography variant="body2" color="text.secondary" noWrap>{layoutName(s.baseTemplateId)}</Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </CardActionArea>
              <Stack direction="row" justifyContent="flex-end" px={1} pb={1}>
                <IconButton size="small" onClick={() => remove.mutate(s.id)}><Delete fontSize="small" /></IconButton>
              </Stack>
            </Card>
          ))}
        </Box>
      )}
    </Box>
  )
}
