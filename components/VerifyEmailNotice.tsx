"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, sendEmailVerification } from "firebase/auth";
import { auth } from "@/context/firebase";

export default function VerifyEmailNotice() {
  const [needsVerification, setNeedsVerification] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => onAuthStateChanged(auth, user => setNeedsVerification(!!user && !user.emailVerified)), []);
  if (!needsVerification) return null;
  async function send() {
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await sendEmailVerification(auth.currentUser);
      setMessage("Verification email sent. Open the link in your inbox, then check verification.");
    } catch {
      setMessage("Unable to send verification email. Please try again later.");
    } finally { setBusy(false); }
  }
  async function refresh() {
    if (!auth.currentUser) return;
    setBusy(true);
    try {
      await auth.currentUser.reload();
      await auth.currentUser.getIdToken(true);
      setNeedsVerification(!auth.currentUser.emailVerified);
      setMessage(auth.currentUser.emailVerified ? "Email verified." : "Email is not verified yet.");
    } catch { setMessage("Unable to check verification."); }
    finally { setBusy(false); }
  }
  return <aside className="m-3 rounded-lg border border-amber-500 p-3 text-sm">
    <p>Verify your email to post tweets and purchase plans.</p>
    <button type="button" disabled={busy} onClick={send} className="mr-3 underline">Send verification email</button>
    <button type="button" disabled={busy} onClick={refresh} className="underline">Check verification</button>
    {message && <p role="status">{message}</p>}
  </aside>;
}
