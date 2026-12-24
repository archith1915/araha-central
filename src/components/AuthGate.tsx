import { Center, Loader, Stack, Text } from "@mantine/core";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../providers/AuthProvider";

export function AuthGate() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) {
    return (
      <Center mih="100vh">
        <Stack align="center" gap="sm">
          <Loader color="olive" />
          <Text c="dimmed" size="sm">Loading Araha Central…</Text>
        </Stack>
      </Center>
    );
  }
  if (!user) return <Navigate to="/signin" replace state={{ from: location }} />;
  return <Outlet />;
}
