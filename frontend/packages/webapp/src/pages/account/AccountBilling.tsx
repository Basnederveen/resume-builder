import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Alert, Box, Button, Card, CardActions, CardContent, Chip, CircularProgress,
  Divider, Stack, Typography,
} from '@mui/material'
import { billingApi } from '../../lib/billing'
import { useAuth } from '../../auth/authStore'

const PENDING_KEY = 'rb.pendingPayment'

export default function AccountBilling() {
  const { user, refreshMe } = useAuth()
  const billing = user?.billing
  const planQ = useQuery({ queryKey: ['billing-plan'], queryFn: billingApi.plan })

  const [busy, setBusy] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  // After returning from Mollie, finalise the stashed payment (webhook fallback for local dev).
  useEffect(() => {
    const pid = localStorage.getItem(PENDING_KEY)
    if (!pid) return
    localStorage.removeItem(PENDING_KEY)
    setVerifying(true)
    billingApi
      .verify(pid)
      .then(async () => {
        await refreshMe()
        setBanner({ kind: 'success', text: 'Payment confirmed. Your AI access is updated.' })
      })
      .catch((e: unknown) => setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Payment could not be verified.' }))
      .finally(() => setVerifying(false))
  }, [refreshMe])

  async function startCheckout(action: () => Promise<{ paymentId: string; checkoutUrl: string }>) {
    setBusy(true)
    setBanner(null)
    try {
      const res = await action()
      localStorage.setItem(PENDING_KEY, res.paymentId)
      window.location.href = res.checkoutUrl
    } catch (e: unknown) {
      setBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not start checkout.' })
      setBusy(false)
    }
  }

  // Return to the billing tab after the Mollie redirect so the verify effect runs.
  const returnUrl = `${window.location.origin}/account/billing`

  return (
    <Box>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Resume building is free. AI features (crafting sections and generating resumes from a job
        description) need an active subscription or AI credits.
      </Typography>

      {verifying && (
        <Alert severity="info" sx={{ mb: 2 }} icon={<CircularProgress size={18} />}>
          Confirming your payment…
        </Alert>
      )}
      {banner && (
        <Alert severity={banner.kind} sx={{ mb: 2 }} onClose={() => setBanner(null)}>
          {banner.text}
        </Alert>
      )}

      {/* Current status */}
      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="overline" color="text.secondary">Your access</Typography>
          <Stack direction="row" spacing={2} alignItems="center" sx={{ mt: 1 }}>
            {billing?.isPaid ? (
              <Chip color="success" label={`Subscribed (${billing.subscriptionStatus})`} />
            ) : (
              <Chip variant="outlined" label="Free plan" />
            )}
            <Chip variant="outlined" label={`${billing?.creditsRemaining ?? 0} AI credits`} />
            {billing?.isPaid && billing.currentPeriodEnd && (
              <Typography variant="body2" color="text.secondary">
                Renews/expires {new Date(billing.currentPeriodEnd).toLocaleDateString()}
              </Typography>
            )}
          </Stack>
        </CardContent>
        {billing?.isPaid && (
          <CardActions>
            <Button
              size="small"
              color="inherit"
              disabled={busy}
              onClick={async () => {
                setBusy(true)
                try { await billingApi.cancelSubscription(); await refreshMe() }
                finally { setBusy(false) }
              }}
            >
              Cancel subscription
            </Button>
          </CardActions>
        )}
      </Card>

      {planQ.isLoading && <CircularProgress />}
      {planQ.data && (
        <Box display="grid" gridTemplateColumns={{ xs: '1fr', md: '1fr 1fr' }} gap={3}>
          {/* Subscription */}
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight={700}>{planQ.data.subscriptionDisplayName}</Typography>
              <Typography variant="h4" sx={{ my: 1 }}>
                €{planQ.data.subscriptionPriceMonthly.toFixed(2)}
                <Typography component="span" variant="body1" color="text.secondary"> / month</Typography>
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Unlimited AI section crafting and resume generation while active. Cancel anytime.
              </Typography>
            </CardContent>
            <CardActions>
              <Button
                variant="contained"
                disabled={busy || billing?.isPaid}
                onClick={() => startCheckout(() => billingApi.subscribe(returnUrl))}
              >
                {billing?.isPaid ? 'Active' : 'Subscribe'}
              </Button>
            </CardActions>
          </Card>

          {/* Credit packs */}
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" fontWeight={700}>AI credit packs</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                Pay as you go — each AI generation uses one credit. No subscription required.
              </Typography>
              <Divider sx={{ my: 1 }} />
              <Stack spacing={1}>
                {planQ.data.creditPacks.map((pack) => (
                  <Stack key={pack.id} direction="row" alignItems="center" spacing={2}>
                    <Typography sx={{ flexGrow: 1 }}>{pack.displayName}</Typography>
                    <Typography color="text.secondary">€{pack.price.toFixed(2)}</Typography>
                    <Button
                      size="small"
                      variant="outlined"
                      disabled={busy}
                      onClick={() => startCheckout(() => billingApi.buyCredits(pack.id, returnUrl))}
                    >
                      Buy
                    </Button>
                  </Stack>
                ))}
              </Stack>
            </CardContent>
          </Card>
        </Box>
      )}
    </Box>
  )
}
