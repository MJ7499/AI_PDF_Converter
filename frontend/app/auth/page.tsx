"use client";

import React, { useState, useContext } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "../context/AuthContext";

export default function AuthPage() {
  const router = useRouter();
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthContext not found. Make sure AuthProvider is wrapping the app.");

  const { setToken, setUser } = auth;

  const [tab, setTab] = useState<"login" | "register">("login");

  // login form
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // register form
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regPassword2, setRegPassword2] = useState("");
  const [regLoading, setRegLoading] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [regSuccess, setRegSuccess] = useState<string | null>(null);

  const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);

    try {
      const res = await fetch(`${API_BASE}/auth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: loginEmail, password: loginPassword }),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Login failed");
      }

      const data = await res.json();
      if (!data?.access_token) throw new Error("No token returned");

      setToken(data.access_token);
      setUser({ email: loginEmail });
      // redirect to home or answer-key
      router.push("/");
    } catch (err: any) {
      setLoginError(err?.message || "Login failed");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setRegError(null);
    setRegSuccess(null);

    if (regPassword !== regPassword2) {
      setRegError("Passwords do not match");
      return;
    }
    if (!regEmail || !regPassword) {
      setRegError("Email and password are required");
      return;
    }

    setRegLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: regEmail, password: regPassword }),
      });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Registration failed");
      }

      const data = await res.json();
      // On success, backend returns access_token and user
      if (data?.access_token) {
        setToken(data.access_token);
        setUser({ email: regEmail });
        setRegSuccess("Account created and signed in");
        // optional: navigate to home
        router.push("/");
      } else {
        setRegSuccess("Registration successful — please sign in");
        setTab("login");
      }
    } catch (err: any) {
      setRegError(err?.message || "Registration failed");
    } finally {
      setRegLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md p-6">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-lg font-bold">Sign in to AI Crossword</h1>
          <div className="text-sm text-gray-500">Secure student accounts</div>
        </div>

        <div className="mb-4 flex space-x-2">
          <button
            onClick={() => setTab("login")}
            className={`flex-1 py-2 rounded-md ${tab === "login" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            Login
          </button>
          <button
            onClick={() => setTab("register")}
            className={`flex-1 py-2 rounded-md ${tab === "register" ? "bg-indigo-600 text-white" : "bg-gray-100 text-gray-700"}`}
          >
            Register
          </button>
        </div>

        {tab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Email</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Password</label>
              <input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {loginError && <div className="text-red-500 text-sm">{loginError}</div>}

            <div className="flex justify-between items-center">
              <button
                type="submit"
                disabled={loginLoading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md"
              >
                {loginLoading ? "Signing in..." : "Sign in"}
              </button>
              <button
                type="button"
                onClick={() => { setLoginEmail(""); setLoginPassword(""); }}
                className="text-sm text-gray-500 hover:underline"
              >
                Clear
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="text-sm text-gray-600">Email</label>
              <input
                type="email"
                required
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Password</label>
              <input
                type="password"
                required
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            <div>
              <label className="text-sm text-gray-600">Confirm Password</label>
              <input
                type="password"
                required
                value={regPassword2}
                onChange={(e) => setRegPassword2(e.target.value)}
                className="w-full mt-1 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-200"
              />
            </div>

            {regError && <div className="text-red-500 text-sm">{regError}</div>}
            {regSuccess && <div className="text-green-600 text-sm">{regSuccess}</div>}

            <div className="flex justify-between items-center">
              <button
                type="submit"
                disabled={regLoading}
                className="px-4 py-2 bg-indigo-600 text-white rounded-md"
              >
                {regLoading ? "Creating..." : "Create account"}
              </button>
              <button
                type="button"
                onClick={() => { setRegEmail(""); setRegPassword(""); setRegPassword2(""); }}
                className="text-sm text-gray-500 hover:underline"
              >
                Clear
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 text-sm text-gray-500">
          By continuing you agree to the project's guidelines.
        </div>
      </div>
    </div>
  );
}
