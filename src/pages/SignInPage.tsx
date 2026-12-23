import { useState, type FormEvent } from "react";
import { LockKeyhole } from "lucide-react";
import { useAuth } from "../providers/AuthProvider";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export function SignInPage() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try { await signIn(email.trim(), password); }
    catch { setError("Sign-in failed. Check your email and password, and confirm Email/Password is enabled in Firebase Authentication."); }
    finally { setBusy(false); }
  }
  return <main className="flex min-h-svh items-center justify-center p-4">
    <Card className="w-full max-w-sm">
      <CardHeader className="space-y-2">
        <div className="flex items-center gap-2"><div className="flex size-9 items-center justify-center rounded-md bg-primary text-primary-foreground font-semibold">A</div><span className="font-semibold tracking-tight">araha.central</span></div>
        <LockKeyhole className="size-5 text-muted-foreground"/>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to your private workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit}>
          {error && <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive" role="alert">{error}</div>}
          <div className="space-y-2"><Label htmlFor="email">Email address</Label><Input id="email" type="email" autoComplete="username" required value={email} onChange={(event)=>setEmail(event.target.value)}/></div>
          <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete="current-password" required value={password} onChange={(event)=>setPassword(event.target.value)}/></div>
          <Button className="w-full" type="submit" disabled={busy}>{busy?"Signing in…":"Sign in"}</Button>
          <p className="text-xs text-muted-foreground">Access is invitation-only. Account creation is disabled.</p>
        </form>
      </CardContent>
    </Card>
  </main>;
}