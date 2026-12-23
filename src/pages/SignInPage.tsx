import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Card, Container, Flex, Heading, Text, TextField } from "@radix-ui/themes";
import { LockClosedIcon } from "@radix-ui/react-icons";
import { useAuth } from "../providers/AuthProvider";

export function SignInPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await signIn(email.trim(), password);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(from || "/", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally { setBusy(false); }
  }
  return (
    <Flex align="center" justify="center" minHeight="100vh" p="4">
      <Container size="1"><Card size="4"><form onSubmit={submit}><Flex direction="column" gap="4">
        <Flex align="center" gap="2"><LockClosedIcon /><Text size="2" color="gray">PRIVATE WORKSPACE</Text></Flex>
        <Heading size="7" weight="medium">Araha Central</Heading>
        <Text color="gray">Sign in to continue to your personal workspace.</Text>
        <label><Text as="span" size="2" weight="medium">Email</Text><TextField.Root mt="1" type="email" value={email} onChange={event => setEmail(event.target.value)} required autoComplete="username" /></label>
        <label><Text as="span" size="2" weight="medium">Password</Text><TextField.Root mt="1" type="password" value={password} onChange={event => setPassword(event.target.value)} required autoComplete="current-password" /></label>
        {error && <Text color="red" size="2">{error}</Text>}
        <Button type="submit" size="3" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</Button>
      </Flex></form></Card></Container>
    </Flex>
  );
}
