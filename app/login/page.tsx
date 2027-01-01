"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { sessionRequest } from "@/lib/loginSession";

export default function LoginPage() {
  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const { setUser, logout } = useAuth();
  async function verify(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    try {
      const { data } = await sessionRequest("/auth/login-verify", { otp });
      if (!data.user?._id) throw new Error("Login could not be completed.");
      setUser(data.user);
      localStorage.setItem("twitter-user", JSON.stringify(data.user));
      sessionStorage.removeItem("pendingLoginOtp");
      window.location.replace("/");
    } catch (error) {
      const e = error as { response?: { data?: { message?: string } }; message?: string };
      setMessage(e.response?.data?.message || e.message || "Verification failed.");
    } finally { setLoading(false); }
  }
  return (
    <div className="min-h-screen flex items-center justify-center bg-black">
      <form onSubmit={verify} className="bg-white p-8 rounded-xl w-80">
        <h1 className="text-2xl font-bold mb-4 text-black">Email OTP Verification</h1>
        <input type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}"
          required maxLength={6} placeholder="Enter OTP" value={otp}
          onChange={e => setOtp(e.target.value.replace(/\D/g, ""))}
          className="border p-3 w-full text-black mb-4" />
        <button disabled={loading} className="bg-blue-500 text-white p-3 w-full rounded">
          {loading ? "Verifying..." : "Verify OTP"}
        </button>
        <p role="status" className="text-black mt-3">{message}</p>
        <button type="button" className="text-blue-700 mt-2" onClick={async () => {
          await logout(); window.location.replace("/");
        }}>Back to login</button>
      </form>
    </div>
  );
}
