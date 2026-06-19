import { useState } from 'react'
import {
  Alert, Box, Button, Card, CardContent, Stack, TextField, Typography,
} from '@mui/material'
import { accountApi } from '../../lib/account'
import { useAuth } from '../../auth/authStore'

type Banner = { kind: 'success' | 'error'; text: string } | null

export default function AccountProfile() {
  const { user, refreshMe } = useAuth()

  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [profileBusy, setProfileBusy] = useState(false)
  const [profileBanner, setProfileBanner] = useState<Banner>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)
  const [pwBanner, setPwBanner] = useState<Banner>(null)

  async function saveProfile() {
    setProfileBusy(true)
    setProfileBanner(null)
    try {
      await accountApi.updateProfile(fullName.trim())
      await refreshMe()
      setProfileBanner({ kind: 'success', text: 'Profile updated.' })
    } catch (e: unknown) {
      setProfileBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not update profile.' })
    } finally {
      setProfileBusy(false)
    }
  }

  async function changePassword() {
    setPwBanner(null)
    if (newPassword !== confirmPassword) {
      setPwBanner({ kind: 'error', text: 'New passwords do not match.' })
      return
    }
    setPwBusy(true)
    try {
      await accountApi.changePassword(currentPassword, newPassword)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPwBanner({ kind: 'success', text: 'Password changed.' })
    } catch (e: unknown) {
      setPwBanner({ kind: 'error', text: e instanceof Error ? e.message : 'Could not change password.' })
    } finally {
      setPwBusy(false)
    }
  }

  return (
    <Stack spacing={3} sx={{ maxWidth: 520 }}>
      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Profile</Typography>
          {profileBanner && (
            <Alert severity={profileBanner.kind} sx={{ mb: 2 }} onClose={() => setProfileBanner(null)}>
              {profileBanner.text}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              fullWidth
            />
            <TextField label="Email" value={user?.email ?? ''} disabled fullWidth helperText="Email cannot be changed." />
            <Box>
              <Button
                variant="contained"
                onClick={saveProfile}
                disabled={profileBusy || !fullName.trim() || fullName.trim() === (user?.fullName ?? '')}
              >
                Save changes
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      <Card variant="outlined">
        <CardContent>
          <Typography variant="h6" fontWeight={700} gutterBottom>Change password</Typography>
          {pwBanner && (
            <Alert severity={pwBanner.kind} sx={{ mb: 2 }} onClose={() => setPwBanner(null)}>
              {pwBanner.text}
            </Alert>
          )}
          <Stack spacing={2}>
            <TextField
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              fullWidth
            />
            <TextField
              label="New password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              fullWidth
            />
            <TextField
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              fullWidth
            />
            <Box>
              <Button
                variant="contained"
                onClick={changePassword}
                disabled={pwBusy || !currentPassword || !newPassword}
              >
                Change password
              </Button>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Stack>
  )
}
