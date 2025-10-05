import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { useToast } from '@/hooks/use-toast'
import { Shield, KeyRound } from 'lucide-react'

interface TokenMeta {
  token_last4: string | null
  token_type: 'classic' | 'fine-grained' | null
  created_at: string | null
}

export default function GithubSetup() {
  const { toast } = useToast()
  const [token, setToken] = useState('')
  const [tokenType, setTokenType] = useState<'classic' | 'fine-grained'>('fine-grained')
  const [saving, setSaving] = useState(false)
  const [meta, setMeta] = useState<TokenMeta | null>(null)

  useEffect(() => {
    const load = async () => {
      const { data: userRes } = await supabase.auth.getUser()
      const user = userRes?.user
      if (!user) return
      // Fetch only metadata – never select raw token
      const { data } = await supabase
        .from('user_github_tokens')
        .select('token_last4, token_type, created_at')
        .eq('user_id', user.id)
        .maybeSingle()
      if (data) setMeta({
        token_last4: data.token_last4 ?? null,
        token_type: (data.token_type as any) ?? null,
        created_at: data.created_at ?? null,
      })
    }
    load()
  }, [])

  const validateToken = (value: string) => {
    // Basic shape checks; do not log actual value
    const v = value.trim()
    if (v.length < 20) return 'Token seems too short.'
    // Accept common prefixes but don't require
    if (!(v.startsWith('ghp_') || v.startsWith('github_pat_') || v.length > 35)) {
      return 'Token format looks unusual. Please double-check.'
    }
    return ''
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    const err = validateToken(token)
    if (err) {
      toast({ title: 'Invalid token', description: err, variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const { data: userRes } = await supabase.auth.getUser()
      const user = userRes?.user
      if (!user) throw new Error('Not signed in')

      const last4 = token.slice(-4)
      // Upsert token for this user; RLS ensures only owner can write
      const { error } = await supabase
        .from('user_github_tokens')
        .upsert({
          user_id: user.id,
          token: token, // Sent over TLS directly to Supabase
          token_type: tokenType,
          token_last4: last4,
        }, { onConflict: 'user_id' })

      if (error) throw error

      // Clear sensitive value from memory/UI
      setToken('')
      setMeta({ token_last4: last4, token_type: tokenType, created_at: new Date().toISOString() })

      toast({ title: 'Connected', description: 'GitHub token saved securely.' })
    } catch (e: any) {
      toast({ title: 'Save failed', description: e.message || 'Please try again.', variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-start justify-center p-6">
      <div className="w-full max-w-2xl space-y-6">
        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <KeyRound className="w-6 h-6 text-primary" />
              <div>
                <CardTitle>GitHub Setup</CardTitle>
                <CardDescription>Connect your GitHub account securely using a Personal Access Token (PAT).</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-2">
                <Label>Token type</Label>
                <Select value={tokenType} onValueChange={(v: any) => setTokenType(v)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select token type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fine-grained">Fine-grained (recommended)</SelectItem>
                    <SelectItem value="classic">Classic</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="pat">GitHub Personal Access Token</Label>
                <Input
                  id="pat"
                  type="password"
                  autoComplete="off"
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                  placeholder="Paste your token here"
                />
                <p className="text-xs text-muted-foreground">
                  We never display your token. After saving, only the last 4 characters are shown.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <Button type="submit" disabled={saving || token.trim().length === 0}>
                  {saving ? 'Saving…' : 'Save token'}
                </Button>
                {meta?.token_last4 && (
                  <span className="text-sm text-muted-foreground">
                    Saved: ••••{meta.token_last4} ({meta.token_type})
                  </span>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary" />
              <div>
                <CardTitle>Security & Instructions</CardTitle>
                <CardDescription>Choose the right PAT and required scopes.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              Fine-grained tokens are recommended: scope them to a single repo or org and grant only the permissions you need.
            </p>
            <Separator />
            <ul className="list-disc pl-5 space-y-1">
              <li>Never share your token. Treat it like a password.</li>
              <li>Use read-only scopes when possible (e.g., repo:read).</li>
              <li>You can rotate your token anytime. Just save a new one here.</li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
