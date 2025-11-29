"use client";
import React, { useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext";

type Puzzle = {
  id: number;
  title?: string;
  original_pdf_name?: string;
  created_at: string;
  grid: any;
  placed_words: any;
  clues: any;
};

export default function PuzzleHistory({ show, onClose, onLoad }: { show: boolean; onClose: () => void; onLoad: (p: Puzzle) => void }) {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("AuthContext missing");
  const { token } = auth;
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!show) return;
    if (!token) return;
    setLoading(true);
    fetch("http://127.0.0.1:8000/puzzles/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (r) => {
        if (!r.ok) throw new Error(await r.text());
        return r.json();
      })
      .then((data) => setPuzzles(data.puzzles || []))
      .catch(() => setPuzzles([]))
      .finally(() => setLoading(false));
  }, [show, token]);

  if (!show) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-lg p-6 w-[720px] max-h-[80vh] overflow-auto">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Your Puzzles</h3>
          <button onClick={onClose} className="text-gray-600">Close</button>
        </div>

        {loading && <p>Loading...</p>}
        {!loading && puzzles.length === 0 && <p className="text-gray-500">No saved puzzles.</p>}

        <ul className="space-y-3">
          {puzzles.map((p) => (
            <li key={p.id} className="border p-3 rounded flex justify-between items-center">
              <div>
                <div className="font-semibold">{p.title || "Untitled"}</div>
                <div className="text-sm text-gray-500">{p.original_pdf_name} • {new Date(p.created_at).toLocaleString()}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => onLoad(p)} className="bg-blue-600 text-white px-3 py-1 rounded">Load</button>
                <a
                  className="px-3 py-1 border rounded cursor-pointer"
                  onClick={() => {
                    const blob = new Blob([JSON.stringify({ grid: p.grid, placed_words: p.placed_words, clues: p.clues }, null, 2)], { type: "application/json" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${(p.title || "puzzle").replace(/\s+/g, "_")}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                  }}
                >
                  Download
                </a>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
