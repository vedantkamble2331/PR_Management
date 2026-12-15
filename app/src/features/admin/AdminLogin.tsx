import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, API_MODE } from '@/api'
import { ADMIN_PASSWORD } from '@/api/mock-data'
import { Logo } from '@/components/ui/Logo'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { getAdminSession, saveAdminSession } from './adminAuth'

export function AdminLogin() {
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (getAdminSession()) navigate('/admin/events', { replace: true })
  }, [navigate])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.adminLogin(password)
      saveAdminSession(res)
      navigate('/admin/events', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center overflow-hidden px-6 py-10">
      <div className="mb-8 text-center">
        <Logo className="text-xl" />
        <h1 className="mt-6 font-display text-3xl font-bold text-afterglow">Club admin</h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter the admin password to continue.</p>
      </div>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Admin password" htmlFor="pw" error={error}>
            <Input
              id="pw"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              invalid={!!error}
              autoFocus
            />
          </Field>
          <Button type="submit" fullWidth loading={busy} disabled={!password}>
            Log in
          </Button>
        </form>
      </Card>

      {API_MODE === 'mock' && (
        <p className="mt-4 text-center text-xs text-muted-foreground/70">Demo password: {ADMIN_PASSWORD}</p>
      )}

      <Button variant="ghost" className="mt-4" onClick={() => navigate('/')}>
        ← Back to hub
      </Button>
    </div>
  )
}
