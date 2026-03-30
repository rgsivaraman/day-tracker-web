"use client";

import { useState } from "react";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

interface AuthScreenProps {
  onAuth: (user: { id: number; email: string; name: string }) => void;
}

export default function AuthScreen({ onAuth }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body = mode === "login"
        ? { email, password }
        : { email, password, name };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      onAuth(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleAuth = async (credentialResponse: any) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialResponse.credential }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Google login failed");
        return;
      }
      onAuth(data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 items-center justify-center px-6 animate-fade-in">
      {/* Branding */}
      <div className="text-center mb-8">
        <span className="text-5xl mb-3 block">📋</span>
        <h1 className="text-3xl font-extrabold tracking-tight">Day Tracker</h1>
        <p className="text-gray-500 text-sm mt-1">Track your productive hours</p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-surface border border-border rounded-2xl p-6">
        {/* Tab Toggle */}
        <div className="flex bg-[#0a0a1a] rounded-xl p-1 mb-6">
          <button
            onClick={() => { setMode("login"); setError(""); }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer
              ${mode === "login" ? "bg-primary text-white shadow-md" : "text-gray-500 hover:text-gray-300"}`}
          >
            Login
          </button>
          <button
            onClick={() => { setMode("register"); setError(""); }}
            className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all cursor-pointer
              ${mode === "register" ? "bg-primary text-white shadow-md" : "text-gray-500 hover:text-gray-300"}`}
          >
            Register
          </button>
        </div>

        <GoogleOAuthProvider clientId={process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""}>
          <div className="mb-4 w-full flex justify-center">
            <GoogleLogin
              onSuccess={handleGoogleAuth}
              onError={() => setError("Google login was unsuccessful")}
              theme="filled_black"
              shape="pill"
            />
          </div>

          <div className="flex items-center gap-2 mb-4">
            <div className="h-px bg-border flex-1" />
            <span className="text-gray-500 text-xs font-semibold">OR EMAIL</span>
            <div className="h-px bg-border flex-1" />
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          {mode === "register" && (
            <input
              type="text"
              placeholder="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-[#0a0a1a] border border-border rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-primary transition-colors"
            />
          )}

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(""); }}
            required
            autoComplete="email"
            className="w-full bg-[#0a0a1a] border border-border rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-primary transition-colors"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
            required
            minLength={6}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            className="w-full bg-[#0a0a1a] border border-border rounded-xl px-4 py-3 text-white text-sm outline-none focus:border-primary transition-colors"
          />

          {error && (
            <p className="text-danger text-sm text-center animate-fade-in">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary/80 transition-colors shadow-lg shadow-primary/30 mt-1 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                {mode === "login" ? "Logging in..." : "Creating account..."}
              </span>
            ) : (
              mode === "login" ? "Login" : "Create Account"
            )}
          </button>
        </form>

        <p className="text-center text-gray-600 text-xs mt-4">
          {mode === "login" ? "Don't have an account? " : "Already have an account? "}
          <button
            onClick={() => { setMode(mode === "login" ? "register" : "login"); setError(""); }}
            className="text-primary-light hover:text-primary transition-colors cursor-pointer"
          >
            {mode === "login" ? "Register" : "Login"}
          </button>
        </p>
        </GoogleOAuthProvider>
      </div>
    </div>
  );
}
