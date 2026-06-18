import { Box, Stack, Typography } from '@mui/material'
import type { SvgIconComponent } from '@mui/icons-material'

interface Props {
  icon?: SvgIconComponent
  title: string
  description?: string
  action?: React.ReactNode
}

/** Friendly placeholder for empty lists. */
export default function EmptyState({ icon: Icon, title, description, action }: Props) {
  return (
    <Stack alignItems="center" textAlign="center" spacing={2} sx={{ py: 8, px: 2 }}>
      {Icon && (
        <Box
          sx={{
            width: 56, height: 56, borderRadius: 3, display: 'grid', placeItems: 'center',
            color: 'primary.main', bgcolor: 'rgba(79,70,229,0.1)',
          }}
        >
          <Icon fontSize="medium" />
        </Box>
      )}
      <Box>
        <Typography variant="h6">{title}</Typography>
        {description && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 420 }}>
            {description}
          </Typography>
        )}
      </Box>
      {action}
    </Stack>
  )
}
