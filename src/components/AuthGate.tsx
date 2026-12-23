import { Spin, Result, Button } from "antd";
import { useAuth } from "../providers/AuthProvider";
import { isFirebaseConfigured } from "../lib/firebase";
import { SignInPage } from "../pages/SignInPage";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (!isFirebaseConfigured) return <Result status="error" title="Firebase setup required" subTitle="Firebase configuration is missing from this deployment." />;
  if (loading) return <Spin fullscreen tip="Loading your private workspace" />;
  if (!user) return <SignInPage />;
  return <>{children}</>;
}