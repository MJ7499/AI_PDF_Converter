"use client";
import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";

export default function LoginModal({ show, onClose }: { show: boolean; onClose: () => void }) {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthContext missing");

  const { setToken, setUser } = auth;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!show) return null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/auth/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email, password }),
      });
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Login failed");
      }
      const data = await res.json();
      setToken(data.access_token);
      setUser({ email });
      onClose();
    } catch (error: any) {
      setErr(error?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-80">
        <h3 className="text-xl font-semibold mb-4">Sign In</h3>
        <form onSubmit={handleLogin} className="space-y-3">
          <input className="w-full border rounded px-3 py-2" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className="w-full border rounded px-3 py-2" type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
          {err && <p className="text-red-500 text-sm">{err}</p>}
          <div className="flex gap-2">
            <button disabled={loading} type="submit" className="flex-1 bg-indigo-600 text-white rounded px-3 py-2">
              {loading ? "Signing in..." : "Sign in"}
            </button>
            <button type="button" onClick={onClose} className="px-3 py-2 rounded border">Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}
