import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { api, API_MODE } from '@/api'
import { Logo } from '@/components/ui/Logo'
import { Button } from '@/components/ui/Button'
import { Input, Field } from '@/components/ui/Input'
import { Card } from '@/components/ui/Card'
import { getPrSession, savePrSession } from './prAuth'

export function PrLogin() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (getPrSession()) navigate('/pr/links', { replace: true })
  }, [navigate])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await api.prLogin(code)
      savePrSession(res)
      navigate('/pr/links', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not log in.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative mx-auto flex min-h-[100dvh] max-w-sm flex-col justify-center overflow-hidden px-6 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="mb-8 text-center">
        <Logo className="text-xl" />
        <h1 className="mt-6 font-display text-3xl font-bold text-afterglow">PR portal</h1>
        <p className="mt-1 text-sm text-muted-foreground">Sign in with your PR code to see your links, guests and earnings.</p>
      </motion.div>

      <Card className="p-6">
        <form onSubmit={submit} className="space-y-4">
          <Field label="Your PR code" htmlFor="code" error={error}>
            <Input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              invalid={!!error}
              placeholder="e.g. NAME01"
              autoCapitalize="characters"
              autoFocus
              className="uppercase tracking-wide"
            />
          </Field>
          <Button type="submit" fullWidth loading={busy} disabled={!code.trim()}>
            Enter portal
          </Button>
        </form>
      </Card>

      {API_MODE === 'mock' && (
        <p className="mt-4 text-center text-xs text-muted-foreground/70">Demo codes: RAHUL · ANJALI · KABIR · MEHAK · DEV</p>
      )}

      <Button variant="ghost" className="mt-4" onClick={() => navigate('/')}>
        ← Back to hub
      </Button>
    </div>
  )
}
