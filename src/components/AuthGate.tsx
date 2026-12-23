import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Card, Flex, Spinner, Text } from "@radix-ui/themes";
import { useAuth } from "../providers/AuthProvider";

export function AuthGate() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Flex align="center" justify="center" minHeight="100vh"><Card><Flex align="center" gap="3"><Spinner /><Text>Loading Araha Central…</Text></Flex></Card></Flex>;
  if (!user) return <Navigate to="/signin" replace state={{ from: location }} />;
  return <Outlet />;
}
