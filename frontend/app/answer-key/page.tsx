'use client';

import React, { useState, useEffect, useContext } from 'react';
import AnswerGrid from '../components/AnswerGrid';
import SpinnerOverlay from '../components/SpinnerOverlay';
import LoginModal from '../components/LoginModal';
import PuzzleHistory from '../components/PuzzleHistory';
import { AuthContext } from '../context/AuthContext';

type Grid = (string | '')[][];

export default function AnswerKeyPage() {
  const [solutionGrid, setSolutionGrid] = useState<Grid | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // UI state for auth/history modals
  const [showLogin, setShowLogin] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Auth context (token/user)
  const auth = useContext(AuthContext);

  useEffect(() => {
    // This code runs when the page loads
    // It retrieves the grid data that we saved from the main page
    const savedGrid = sessionStorage.getItem('crosswordSolution');
    if (savedGrid) {
      try {
        setSolutionGrid(JSON.parse(savedGrid));
      } catch {
        setSolutionGrid(null);
      }
    } else {
      setSolutionGrid(null);
    }
  }, []);

  // Handler called when user loads a puzzle from PuzzleHistory
  // It will store the puzzle into sessionStorage so your existing AnswerGrid logic remains intact.
  function handleLoadFromHistory(puzzle: {
    grid: Grid;
    placed_words?: any;
    clues?: any;
    title?: string;
    original_pdf_name?: string;
  }) {
    // Save grid to sessionStorage in the same shape your existing code expects
    try {
      sessionStorage.setItem('crosswordSolution', JSON.stringify(puzzle.grid));
      setSolutionGrid(puzzle.grid);
      setShowHistory(false);
      // Optionally notify user
      // (Replace with your toast if you have one)
      // alert('Puzzle loaded into answer key');
    } catch (e) {
      console.error('Failed to load puzzle from history', e);
    }
  }

  return (
    <main className="min-h-screen p-6">
      <SpinnerOverlay show={isLoading} message="Loading…" />

      <div className="flex items-center justify-between mb-6">
        <div className="title-section">
          <h1 className="text-2xl font-bold">Crossword Answer Key</h1>
        </div>

        <div className="flex items-center gap-3">
          {auth?.user ? (
            <>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                className="px-3 py-1 border rounded hover:bg-gray-100"
              >
                History
              </button>
              <button
                type="button"
                onClick={() => {
                  auth.logout();
                  // optional: clear UI state
                }}
                className="px-3 py-1 bg-red-500 text-white rounded hover:opacity-95"
              >
                Logout
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setShowLogin(true)}
              className="px-3 py-1 bg-indigo-600 text-white rounded hover:opacity-95"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {solutionGrid ? (
        <div className="grid-and-actions">
          <AnswerGrid grid={solutionGrid} />
        </div>
      ) : (
        <div className="text-gray-600">
          <p>No answer key found. Please generate a puzzle first.</p>
          <p className="mt-3 text-sm">
            Tip: If you have puzzles saved to your account, sign in and open History to load one.
          </p>
        </div>
      )}

      {/* Modals */}
      <LoginModal show={showLogin} onClose={() => setShowLogin(false)} />

      <PuzzleHistory
        show={showHistory}
        onClose={() => setShowHistory(false)}
        onLoad={(p) => handleLoadFromHistory(p)}
      />
    </main>
  );
}
