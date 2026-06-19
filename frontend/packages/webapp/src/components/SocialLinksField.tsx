import { Box, Button, IconButton, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { Add, Delete } from '@mui/icons-material'
import type { SocialLink } from '../lib/types'
import { SOCIAL_PLATFORMS, SocialIcon } from '../lib/socials'

interface Props {
  label?: string
  value: SocialLink[]
  onChange: (next: SocialLink[]) => void
}

/** Repeatable editor for a profile's social/contact links: platform picker + URL per row. */
export default function SocialLinksField({ label = 'Social links', value, onChange }: Props) {
  const links = value ?? []

  function update(i: number, patch: Partial<SocialLink>) {
    onChange(links.map((l, idx) => (idx === i ? { ...l, ...patch } : l)))
  }
  function add() {
    onChange([...links, { platform: 'linkedin', url: '' }])
  }
  function remove(i: number) {
    onChange(links.filter((_, idx) => idx !== i))
  }

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
        {label}
      </Typography>
      <Stack spacing={1.5}>
        {links.map((link, i) => (
          <Stack key={i} direction="row" spacing={1} alignItems="center">
            <TextField
              select
              size="small"
              label="Platform"
              value={link.platform}
              onChange={(e) => update(i, { platform: e.target.value })}
              sx={{ minWidth: 170 }}
            >
              {SOCIAL_PLATFORMS.map((p) => (
                <MenuItem key={p.id} value={p.id}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <SocialIcon platform={p.id} size={16} />
                    <span>{p.label}</span>
                  </Stack>
                </MenuItem>
              ))}
            </TextField>
            <TextField
              size="small"
              label="URL"
              fullWidth
              placeholder="https://…"
              value={link.url}
              onChange={(e) => update(i, { url: e.target.value })}
            />
            <IconButton aria-label="Remove link" onClick={() => remove(i)}>
              <Delete fontSize="small" />
            </IconButton>
          </Stack>
        ))}
      </Stack>
      <Button startIcon={<Add />} size="small" onClick={add} sx={{ mt: 1 }}>
        Add link
      </Button>
    </Box>
  )
}
