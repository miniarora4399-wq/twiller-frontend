"use client";

import { useState } from "react";
import Link from "next/link";
import axios from "axios";
import { generateRecoveryPassword } from "@/lib/passwordGenerator";
import { ShieldCheck } from "lucide-react";
import styles from "./recovery.module.css";

export default function ForgotPassword() {
  const [value, setValue] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      if (!challenge) {
        const result = await axios.post("/api/backend/forgot-password", { email: value });
        setChallenge(result.data.challenge);
        setMessage(result.data.message);
      } else if (!resetToken) {
        const result = await axios.post("/api/backend/forgot-password/verify", { challenge, code });
        setResetToken(result.data.resetToken);
        setCode("");
        setMessage("Verification complete. Choose a new password.");
      } else {
        const result = await axios.post("/api/backend/forgot-password/complete", { resetToken, password });
        setDone(true);
        setPassword("");
        setResetToken("");
        setChallenge("");
        setMessage(result.data.message);
      }
    } catch (error) {
      setMessage(axios.isAxiosError(error) && typeof error.response?.data?.message === "string"
        ? error.response.data.message : "Password recovery is temporarily unavailable.");
    } finally {
      setBusy(false);
    }
  }

  const fieldStyle = "w-full rounded border border-gray-500 bg-gray-700 px-3 py-2 text-white";
  return (
    <main className={styles.scene}>
      <div className={styles.orbOne} aria-hidden="true" />
      <div className={styles.orbTwo} aria-hidden="true" />
      <section className={styles.card}>
        <div className={styles.emblem} aria-hidden="true"><ShieldCheck size={34} /></div>
        <h1 className="mb-4 text-2xl font-bold">Forgot Password</h1>
        {!done && <form onSubmit={submit} className="space-y-4">
          {!challenge && <>
            <label className="block">Registered email address
              <input required className={fieldStyle} type="email"
                autoComplete="email" placeholder="you@example.com"
                value={value} onChange={e => setValue(e.target.value)} />
            </label>
          </>}
          {challenge && !resetToken && <label className="block">Verification code
            <input required className={fieldStyle} inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
          </label>}
          {resetToken && <>
            <label className="block">New password
              <input required className={fieldStyle} type="password" autoComplete="new-password"
                minLength={12} maxLength={128} value={password} onChange={e => setPassword(e.target.value)} />
            </label>
            <button type="button" className="text-blue-300 underline"
              onClick={() => setPassword(generateRecoveryPassword())}>Generate password</button>
            <p className="text-sm text-gray-300">Save the generated password in your password manager before continuing.</p>
            {password && <button type="button" className="text-blue-300 underline"
              onClick={() => { void navigator.clipboard.writeText(password).then(
                () => setMessage("Password copied."),
                () => setMessage("Unable to copy. Enter your own password instead.")
              ); }}>Copy password</button>}
          </>}
          <button disabled={busy} className="rounded bg-blue-600 px-4 py-2 font-semibold disabled:opacity-50" type="submit">
            {busy ? "Please wait…" : !challenge ? "Send code" : !resetToken ? "Verify code" : "Update password"}
          </button>
        </form>}
        {message && <p role="status" className="mt-4 text-sm text-gray-200">{message}</p>}
        {challenge && !done && <button type="button" className="mt-4 block text-blue-300 underline"
          onClick={() => { setChallenge(""); setResetToken(""); setCode(""); setPassword(""); setMessage(""); }}>
          Start over
        </button>}
        <Link href="/login" className="mt-4 block text-blue-300 underline">Back to login</Link>
      </section>
    </main>
  );
}
