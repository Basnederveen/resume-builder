import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link as RouterLink } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useSnackbar } from 'notistack'
import {
  Box, Card, CardContent, Grid, Typography, TextField, Button, Alert, CircularProgress, Link, Stack,
} from '@mui/material'
import { adminApi, type TemplateInput } from '../services/adminApi'

export default function TemplateEditPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { enqueueSnackbar } = useSnackbar()

  const [form, setForm] = useState<TemplateInput>({ name: '', html: '', css: '' })
  const [readOnly, setReadOnly] = useState(false)
  const [previewHtml, setPreviewHtml] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  const { data, isLoading, error } = useQuery({
    queryKey: ['template', id],
    queryFn: () => adminApi.getTemplate(id!),
    enabled: !isNew,
  })

  useEffect(() => {
    if (data) {
      setForm({ name: data.name, html: data.html, css: data.css })
      setReadOnly(data.isBuiltIn)
    }
  }, [data])

  const preview = useMutation({
    mutationFn: () => adminApi.previewTemplate(form),
    onSuccess: (res) => {
      if (res.ok && res.html) {
        setPreviewHtml(res.html)
        setValidationError(null)
      } else {
        setValidationError(res.error || 'Unknown render error')
      }
    },
    onError: (e) => setValidationError(e instanceof Error ? e.message : 'Preview failed'),
  })

  const validate = useMutation({
    mutationFn: () => adminApi.validateTemplate(form),
    onSuccess: (res) => {
      setValidationError(res.ok ? null : res.error || 'Invalid template')
      enqueueSnackbar(res.ok ? 'Template is valid' : 'Template has errors', { variant: res.ok ? 'success' : 'error' })
    },
  })

  const save = useMutation({
    mutationFn: () => (isNew ? adminApi.createTemplate(form) : adminApi.updateTemplate(id!, form)),
    onSuccess: (saved) => {
      enqueueSnackbar('Template saved', { variant: 'success' })
      qc.invalidateQueries({ queryKey: ['templates'] })
      navigate(`/templates/${saved.id}`, { replace: true })
    },
    onError: (e) => enqueueSnackbar(e instanceof Error ? e.message : 'Save failed', { variant: 'error' }),
  })

  if (!isNew && isLoading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>
  if (!isNew && error) return <Alert severity="error">{error instanceof Error ? error.message : 'Failed to load template'}</Alert>

  const set = (patch: Partial<TemplateInput>) => setForm((f) => ({ ...f, ...patch }))

  return (
    <Box>
      <Link component={RouterLink} to="/templates" sx={{ display: 'inline-block', mb: 1 }}>← Back to templates</Link>
      <Typography variant="h4" sx={{ mb: 1 }}>{isNew ? 'New template' : form.name || 'Template'}</Typography>
      {readOnly && <Alert severity="info" sx={{ mb: 2 }}>This is a built-in template managed in code. It is read-only here (the seeder would overwrite edits on restart).</Alert>}
      {validationError && <Alert severity="error" sx={{ mb: 2 }}>{validationError}</Alert>}

      <Grid container spacing={2}>
        <Grid item xs={12} md={6}>
          <Card><CardContent>
            <TextField fullWidth label="Name" value={form.name} disabled={readOnly}
              onChange={(e) => set({ name: e.target.value })} sx={{ mb: 2 }} />
            <TextField fullWidth label="HTML (Fluid/Liquid)" value={form.html} disabled={readOnly}
              onChange={(e) => set({ html: e.target.value })} multiline minRows={14}
              InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }} sx={{ mb: 2 }} />
            <TextField fullWidth label="CSS" value={form.css} disabled={readOnly}
              onChange={(e) => set({ css: e.target.value })} multiline minRows={10}
              InputProps={{ sx: { fontFamily: 'monospace', fontSize: 13 } }} />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
              <Button variant="outlined" onClick={() => validate.mutate()} disabled={validate.isPending}>Validate</Button>
              <Button variant="outlined" onClick={() => preview.mutate()} disabled={preview.isPending}>Preview</Button>
              <Box sx={{ flexGrow: 1 }} />
              <Button variant="contained" onClick={() => save.mutate()} disabled={readOnly || save.isPending || !form.name.trim()}>
                {isNew ? 'Create' : 'Save'}
              </Button>
            </Stack>
          </CardContent></Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card sx={{ height: '100%' }}><CardContent sx={{ height: '100%' }}>
            <Typography variant="h6" sx={{ mb: 1 }}>Preview</Typography>
            {previewHtml ? (
              <Box component="iframe" title="preview" srcDoc={previewHtml}
                sx={{ width: '100%', height: 680, border: '1px solid', borderColor: 'divider', borderRadius: 1, background: '#fff' }} />
            ) : (
              <Typography variant="body2" color="text.secondary">Click “Preview” to render this template against sample resume data.</Typography>
            )}
          </CardContent></Card>
        </Grid>
      </Grid>
    </Box>
  )
}
