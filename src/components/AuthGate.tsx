import type { ReactNode } from "react";
import { useAuth } from "../providers/AuthProvider";
import { SignInPage } from "../pages/SignInPage";
import { isFirebaseConfigured } from "../lib/firebase";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (!isFirebaseConfigured) return <div className="auth-screen"><section className="auth-card"><h1>Firebase setup required</h1><p>Firebase configuration is missing from this deployment.</p></section></div>;
  if (loading) return <div className="auth-screen"><div className="auth-loading">Loading your private workspace…</div></div>;
  if (!user) return <SignInPage />;
  return <>{children}</>;
}
