"use client";
import React, { useContext } from "react";
import Link from "next/link";
import { AuthContext } from "../context/AuthContext";

export default function NavBar() {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const logout = auth?.logout;

  return (
    <nav className="w-full bg-gradient-to-r from-indigo-700 via-indigo-500 to-indigo-700 text-white shadow-lg mb-4 border-b border-indigo-800">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
        
        {/* LEFT SECTION */}
        <div className="flex items-center gap-8">
          
          {/* LOGO */}
          <Link
            href="/"
            className="font-extrabold text-2xl tracking-wide flex items-center gap-2 hover:text-indigo-200 transition"
          >
            <span className="inline-block w-7 h-7 bg-white rounded-full flex items-center justify-center text-indigo-700 font-bold shadow mr-1">
              🧩
            </span>
            AI Crossword
          </Link>

          {/* ANSWER KEY */}
          <Link
            href="/answer-key"
            className="text-lg font-semibold hover:text-indigo-200 transition"
          >
            Answer Key
          </Link>
        </div>

        {/* RIGHT SECTION */}
        <div className="flex items-center gap-6">
          {/* DATE BOX */}
          <div className="bg-indigo-900 px-3 py-1 rounded text-xs font-mono tracking-wide shadow">
            {new Date().toLocaleDateString()}
          </div>

          {/* AUTH BUTTONS */}
          {!user ? (
            <Link
              href="/auth"
              className="px-4 py-2 rounded-full bg-white text-indigo-700 font-bold shadow hover:bg-indigo-100 transition"
            >
              Login
            </Link>
          ) : (
            <>
              <span className="text-sm font-semibold bg-white/20 px-3 py-1 rounded-full">
                {user.email}
              </span>

              <button
                onClick={logout}
                className="px-4 py-2 rounded-full bg-red-500 text-white font-bold shadow hover:bg-red-600 transition"
              >
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
