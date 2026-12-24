import { useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Button, Card, Center, PasswordInput, Stack, Text, TextInput, ThemeIcon, Title } from "@mantine/core";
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
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signIn(email.trim(), password);
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      navigate(from || "/", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Center mih="100vh" p="md">
      <Card withBorder radius="md" padding="xl" w="100%" maw={420}>
        <form onSubmit={submit}>
          <Stack gap="lg">
            <Stack gap="xs">
              <ThemeIcon color="olive" variant="light" radius="md" size="lg"><LockClosedIcon /></ThemeIcon>
              <Text c="dimmed" size="xs" fw={600} tt="uppercase">Private workspace</Text>
              <Title order={1}>Araha Central</Title>
              <Text c="dimmed" size="sm">Sign in to continue to your personal workspace.</Text>
            </Stack>
            <TextInput label="Email" type="email" value={email} onChange={(event) => setEmail(event.currentTarget.value)} required autoComplete="username" />
            <PasswordInput label="Password" value={password} onChange={(event) => setPassword(event.currentTarget.value)} required autoComplete="current-password" />
            {error && <Text c="red" size="sm">{error}</Text>}
            <Button type="submit" color="olive" loading={busy} fullWidth>Sign in</Button>
          </Stack>
        </form>
      </Card>
    </Center>
  );
}

