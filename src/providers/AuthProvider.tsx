import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";

type AuthContextValue = { user: User | null; loading: boolean; signIn: (email: string, password: string) => Promise<void>; signOutUser: () => Promise<void> };
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,setUser] = useState<User | null>(null);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    if (!auth) { setLoading(false); return; }
    return onAuthStateChanged(auth,(next) => { setUser(next); setLoading(false); });
  },[]);
  const value = useMemo<AuthContextValue>(() => ({
    user, loading,
    signIn: async (email,password) => { if (!auth || !isFirebaseConfigured) throw new Error("Firebase is not configured."); await signInWithEmailAndPassword(auth,email,password); },
    signOutUser: async () => { if (auth) await signOut(auth); }
  }),[user,loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() { const value=useContext(AuthContext); if(!value) throw new Error("useAuth must be used inside AuthProvider."); return value; }
