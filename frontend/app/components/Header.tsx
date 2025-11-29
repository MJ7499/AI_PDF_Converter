"use client";

import React, { useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthContext } from "../context/AuthContext";
import LoginModal from "./LoginModal";

export default function Header() {
  const auth = useContext(AuthContext);
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);

  if (!auth) return null;

  const { user, logout } = auth;

  return (
    <header className="w-full bg-white shadow-sm border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <a href="/" className="text-lg font-bold text-gray-900">AI Crossword</a>
          <span className="text-sm text-gray-500">PDF → Puzzle</span>
        </div>

        <div className="flex items-center gap-3">
          {!user ? (
            <>
              <button
                onClick={() => setShowLogin(true)}
                className="px-3 py-2 text-sm rounded-md bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Sign In
              </button>
              <button
                onClick={() => router.push("/auth")}
                className="px-3 py-2 text-sm rounded-md border border-gray-200 hover:bg-gray-50"
              >
                Register
              </button>
            </>
          ) : (
            <>
              <div className="text-sm text-gray-700">{user.email}</div>
              <button
                onClick={() => { logout(); router.push('/'); }}
                className="px-3 py-2 text-sm rounded-md bg-red-500 text-white hover:bg-red-600"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>

      <LoginModal show={showLogin} onClose={() => setShowLogin(false)} />
    </header>
  );
}
