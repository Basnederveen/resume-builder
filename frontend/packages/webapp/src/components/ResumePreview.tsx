import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Box, CircularProgress, IconButton, Paper, Tooltip, Typography } from '@mui/material'
import { FitScreen, ZoomIn, ZoomOut } from '@mui/icons-material'
import { tokens } from '../theme'

// A4 at 96dpi: 210mm × 297mm. We render the document at a fixed logical width
// and CSS-scale it so the page never distorts, regardless of pane size.
const A4_WIDTH = 794
const A4_MIN_HEIGHT = 1122
const PADDING = 24 // backdrop padding around the page (px)
const MIN_ZOOM = 0.25
const MAX_ZOOM = 2

interface Props {
  /** Rendered resume HTML (used as the iframe srcDoc). */
  html?: string
  /** Show a spinner instead of the page (e.g. while the first render is loading). */
  loading?: boolean
  /**
   * Optional interactive layer drawn over the sheet at the same scale as the iframe. It is placed in
   * the same scaled footprint (logical px, `transform: scale(scale)`), so children positioned in
   * logical px (mm × PX_PER_MM) sit pixel-exactly over the rendered blocks. Receives the current fit
   * `scale` so it can convert screen-space drag deltas back into logical px / mm.
   */
  overlay?: (ctx: { scale: number; docHeight: number }) => React.ReactNode
}

/**
 * Shared CV viewer: a centered A4 "sheet" on a soft grey backdrop, scaled to fit
 * the available width with a small zoom control. Used by the resume editor
 * (VariantWorkspace) and Template Studio (PresetEditor).
 */
export default function ResumePreview({ html, loading, overlay }: Props) {
  const backdropRef = useRef<HTMLDivElement>(null)
  const [availWidth, setAvailWidth] = useState(A4_WIDTH)
  const [docHeight, setDocHeight] = useState(A4_MIN_HEIGHT)
  // null = "fit to width"; a number is an explicit zoom factor.
  const [zoom, setZoom] = useState<number | null>(null)

  // Track the backdrop's inner width so "fit" always fills it.
  useLayoutEffect(() => {
    const el = backdropRef.current
    if (!el) return
    const update = () => setAvailWidth(el.clientWidth - PADDING * 2)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const fitScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, availWidth / A4_WIDTH))
  const scale = zoom ?? fitScale

  // Measure the rendered document so the sheet grows to fit multi-page resumes.
  const handleLoad = useCallback((e: React.SyntheticEvent<HTMLIFrameElement>) => {
    const doc = e.currentTarget.contentDocument
    if (doc?.body) setDocHeight(Math.max(doc.body.scrollHeight, A4_MIN_HEIGHT))
  }, [])

  // Reset the measured height when the source changes so a shorter doc shrinks back.
  useEffect(() => { setDocHeight(A4_MIN_HEIGHT) }, [html])

  const zoomOut = () => setZoom(Math.max(MIN_ZOOM, Math.round((scale - 0.1) * 100) / 100))
  const zoomIn = () => setZoom(Math.min(MAX_ZOOM, Math.round((scale + 0.1) * 100) / 100))

  return (
    <Box
      ref={backdropRef}
      sx={{
        position: 'relative',
        height: '100%',
        overflow: 'auto',
        bgcolor: 'grey.100',
        borderRadius: 1,
      }}
    >
      {loading || !html ? (
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
          <CircularProgress />
        </Box>
      ) : (
        <Box sx={{ display: 'flex', justifyContent: 'center', p: `${PADDING}px` }}>
          {/* Sized wrapper occupies the scaled footprint; the iframe (and optional overlay) is scaled inside it. */}
          <Box
            sx={{
              position: 'relative',
              width: A4_WIDTH * scale,
              height: docHeight * scale,
              flexShrink: 0,
              boxShadow: tokens.shadowMd,
              borderRadius: 1,
              overflow: 'hidden',
              bgcolor: '#fff',
            }}
          >
            <iframe
              title="preview"
              srcDoc={html}
              onLoad={handleLoad}
              style={{
                width: A4_WIDTH,
                height: docHeight,
                border: 'none',
                background: '#fff',
                transform: `scale(${scale})`,
                transformOrigin: 'top left',
              }}
            />
            {overlay && (
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: A4_WIDTH,
                  height: docHeight,
                  transform: `scale(${scale})`,
                  transformOrigin: 'top left',
                }}
              >
                {overlay({ scale, docHeight })}
              </div>
            )}
          </Box>
        </Box>
      )}

      {/* Zoom controls */}
      {!loading && html && (
        <Paper
          elevation={0}
          sx={{
            position: 'sticky',
            bottom: 12,
            ml: 'auto',
            mr: 1.5,
            width: 'fit-content',
            display: 'flex',
            alignItems: 'center',
            gap: 0.5,
            px: 0.5,
            py: 0.25,
            border: `1px solid ${tokens.border}`,
            boxShadow: tokens.shadowSm,
          }}
        >
          <Tooltip title="Zoom out">
            <span>
              <IconButton size="small" onClick={zoomOut} disabled={scale <= MIN_ZOOM}>
                <ZoomOut fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Typography variant="caption" sx={{ minWidth: 38, textAlign: 'center', color: 'text.secondary' }}>
            {Math.round(scale * 100)}%
          </Typography>
          <Tooltip title="Zoom in">
            <span>
              <IconButton size="small" onClick={zoomIn} disabled={scale >= MAX_ZOOM}>
                <ZoomIn fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title="Fit to width">
            <IconButton size="small" onClick={() => setZoom(null)} color={zoom === null ? 'primary' : 'default'}>
              <FitScreen fontSize="small" />
            </IconButton>
          </Tooltip>
        </Paper>
      )}
    </Box>
  )
}
