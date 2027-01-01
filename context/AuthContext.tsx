"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type Dispatch, type SetStateAction } from "react";
import { createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword,
  signInWithPopup, signOut, type User as FirebaseUser } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "./firebase";
import axiosInstance from "@/lib/axiosInstance";
import { sessionRequest } from "@/lib/loginSession";

interface User {
  _id: string; username: string; displayName: string; avatar: string; bio?: string;
  joinedDate: string; email: string; website: string; location: string;
}
type Profile = Pick<User, "displayName" | "bio" | "location" | "website" | "avatar">;
type AuthContextType = {
  user: User | null; setUser: Dispatch<SetStateAction<User | null>>;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, username: string, displayName: string) => Promise<void>;
  updateProfile: (profile: Profile) => Promise<void>;
  logout: () => Promise<void>; isLoading: boolean; googleSignIn: () => Promise<void>;
  completePendingLogin: () => void;
};
const AuthContext = createContext<AuthContextType | undefined>(undefined);
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
}
const defaultAvatar = "https://images.pexels.com/photos/1139743/pexels-photo-1139743.jpeg?auto=compress&cs=tinysrgb&w=400";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const inProgress = useRef(false);
  const router = useRouter();
  const saveUser = (account: User) => {
    setUser(account);
    localStorage.setItem("twitter-user", JSON.stringify(account));
    sessionStorage.removeItem("pendingLoginOtp");
  };

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async firebaseUser => {
      if (inProgress.current) return;
      if (!firebaseUser) {
        setUser(null);
        localStorage.removeItem("twitter-user");
        if (active) setIsLoading(false);
        return;
      }
      try {
        const response = await sessionRequest("/auth/session", {}, "get");
        if (active && !inProgress.current) saveUser(response.data.user);
      } catch {
        if (active && !inProgress.current) {
          setUser(null);
          localStorage.removeItem("twitter-user");
          // Keep the Firebase identity while an email challenge is pending.
          if (!sessionStorage.getItem("pendingLoginOtp")) await signOut(auth);
        }
      } finally {
        if (active && !inProgress.current) setIsLoading(false);
      }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  async function startSession() {
    const { data } = await sessionRequest("/auth/login-session");
    if (data.otpRequired) {
      setUser(null);
      localStorage.removeItem("twitter-user");
      sessionStorage.setItem("pendingLoginOtp", "true");
      router.push("/login");
      return;
    }
    if (!data.user?._id) throw new Error("Unable to start login session.");
    saveUser(data.user);
    router.push("/");
  }
  async function runLogin(action: () => Promise<void>) {
    inProgress.current = true;
    setIsLoading(true);
    try { await action(); }
    catch (error) {
      sessionStorage.removeItem("pendingLoginOtp");
      await signOut(auth);
      setUser(null);
      localStorage.removeItem("twitter-user");
      throw error;
    } finally { inProgress.current = false; setIsLoading(false); }
  }
  const login = (email: string, password: string) => runLogin(async () => {
    await signInWithEmailAndPassword(auth, email, password);
    await startSession();
  });
  const signup = (email: string, password: string, username: string, displayName: string) => runLogin(async () => {
    const { user: firebaseUser } = await createUserWithEmailAndPassword(auth, email, password);
    await sessionRequest("/auth/register", { username, displayName,
      avatar: firebaseUser.photoURL || defaultAvatar });
    await startSession();
  });
  const googleSignIn = async () => {
    try {
      await runLogin(async () => {
        const { user: firebaseUser } = await signInWithPopup(auth, new GoogleAuthProvider());
        if (!firebaseUser.email) throw new Error("Email is required.");
        await sessionRequest("/auth/register", {
          username: firebaseUser.email.split("@")[0], displayName: firebaseUser.displayName || "User",
          avatar: firebaseUser.photoURL || defaultAvatar,
        });
        await startSession();
      });
    } catch (error) {
      const e = error as { response?: { data?: { message?: string } }; message?: string };
      alert(e.response?.data?.message || e.message || "Login failed.");
    }
  };
  const logout = async () => {
    try { await axiosInstance.post("/auth/logout"); } finally {
      setUser(null);
      localStorage.removeItem("twitter-user");
      sessionStorage.removeItem("pendingLoginOtp");
      await signOut(auth);
    }
  };
  const updateProfile = async (profile: Profile) => {
    if (!user) return;
    const updated = { ...user, ...profile };
    const response = await axiosInstance.patch(`/userupdate/${user.email}`, updated);
    if (response.data) saveUser(updated);
  };
  return <AuthContext.Provider value={{ user, setUser, login, signup, updateProfile, logout, isLoading,
    googleSignIn, completePendingLogin: () => {} }}>{children}</AuthContext.Provider>;
}
