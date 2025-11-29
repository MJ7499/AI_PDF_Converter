// frontend/app/page.tsx - FINAL VERIFIED VERSION
"use client";
import React, { useState, useMemo, useEffect, useRef } from 'react';
import axios from 'axios';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import CrosswordGrid from './components/CrosswordGrid';

type Grid = (string | '')[][];
interface Word { word: string; number: number; orientation: 'across' | 'down'; start_row: number; start_col: number; clue?: string; }

export default function HomePage() {
  const [file, setFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [grid, setGrid] = useState<Grid | null>(null);
  const [clues, setClues] = useState<Record<string, string> | null>(null);
  const [placedWords, setPlacedWords] = useState<Word[] | null>(null);
  const [userAnswers, setUserAnswers] = useState<Grid | null>(null);
  const [results, setResults] = useState<Grid | null>(null);
  const [activeClue, setActiveClue] = useState<Word | null>(null);
  const [summary, setSummary] = useState<string>('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => { if (e.target.files) setFile(e.target.files[0]); };

  const handleGeneratePuzzle = async () => {
    if (!file) { setError('Please select a file first.'); return; }
    setIsLoading(true); setError(''); setGrid(null); setSummary('');
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await axios.post('http://localhost:8000/upload-pdf/', formData);
      const data = response.data;
      setGrid(data.grid); setClues(data.clues); setPlacedWords(data.placed_words);
      setUserAnswers(data.grid.map((row: string[]) => row.map(() => '')));
      setResults(data.grid.map((row: string[]) => row.map(() => '')));
      setActiveClue(null);
    } catch (err) { setError('Failed to generate puzzle. Please check the backend server.');
    } finally { setIsLoading(false); }
  };

  const handleInputChange = (row: number, col: number, value: string) => {
    if (!userAnswers) return;
    const newUserAnswers = userAnswers.map(r => [...r]);
    newUserAnswers[row][col] = value.slice(-1).toUpperCase();
    setUserAnswers(newUserAnswers);
  };

  // --- NEW WORD-BASED CHECKING LOGIC ---
  const handleCheckAnswers = () => {
    if (!placedWords || !userAnswers) return;

    let correctWordCount = 0;
    let incorrectWordCount = 0;
    const newResults = grid ? grid.map(row => row.map(() => '')) : [];

    placedWords.forEach(word => {
      let userWord = '';
      let isAttempted = false;

      // Extract the user's word from the grid
      for (let i = 0; i < word.word.length; i++) {
        let r = word.start_row;
        let c = word.start_col;
        if (word.orientation === 'across') {
          c += i;
        } else {
          r += i;
        }
        const char = userAnswers[r][c] || ' ';
        userWord += char;
        if (char !== ' ') {
          isAttempted = true; // The user has typed at least one letter for this word
        }
      }

      if (isAttempted) {
        const wordStatus = userWord.trim().toUpperCase() === word.word.toUpperCase() ? 'correct' : 'incorrect';
        
        if (wordStatus === 'correct') {
          correctWordCount++;
        } else {
          incorrectWordCount++;
        }
        
        // Apply the status to all cells for this word
        for (let i = 0; i < word.word.length; i++) {
          let r = word.start_row;
          let c = word.start_col;
          if (word.orientation === 'across') {
            c += i;
          } else {
            r += i;
          }
          newResults[r][c] = wordStatus;
        }
      }
    });

    setResults(newResults);
    setSummary(`Correct Words: ${correctWordCount}, Incorrect Words: ${incorrectWordCount}`);
  };

  const handleReset = () => { 
    if (grid) { 
      setUserAnswers(grid.map(row => row.map(() => ''))); 
      setResults(grid.map(row => row.map(() => ''))); 
      setSummary('');
    } 
  };

  // Function to handle clicking the Sign In button
  const handleSignInClick = () => {
    // This is a simple browser command that sends the user to the /auth page
    window.location.href = '/auth'; 
  };

  const handleShowAnswers = () => {
    if (!placedWords || !grid) return;
    const answers = grid.map(row => [...row]);
    setUserAnswers(answers);
    const newResults = grid.map(row => row.map(() => 'correct'));
    setResults(newResults);
  };

  const printableRef = useRef<HTMLDivElement | null>(null);

  const handleDownloadPDF = async (invert: boolean = false) => {
    if (!printableRef.current) {
      console.error("Nothing to print");
      return;
    }

    // Clone the printable area into an off-screen container so we capture full styles
    const original = printableRef.current as HTMLElement;
    const clone = original.cloneNode(true) as HTMLElement;

    // Position the clone off-screen
    clone.style.position = "absolute";
    clone.style.left = "-9999px";
    clone.style.top = "0";
    clone.style.padding = "16px";
    clone.style.width = "1200px";
    clone.style.boxSizing = "border-box";

    // Force maximum text and grid visibility for clues and crossword
    try {
      const textEls = clone.querySelectorAll(".clue-list, .clue-list *, h2, h1, label, textarea, .cell-number");
      textEls.forEach((el) => {
        (el as HTMLElement).style.color = "#000000ff";
        (el as HTMLElement).style.opacity = "1";
        (el as HTMLElement).style.fontWeight = "900";
        (el as HTMLElement).style.textShadow = "none";
        (el as HTMLElement).style.background = "#fff";
      });
      // Make grid cells and inputs fully visible
      const cellEls = clone.querySelectorAll(".cell, .cell-container, input.cell");
      cellEls.forEach((el) => {
        (el as HTMLElement).style.border = "2px solid #000000ff";
        (el as HTMLElement).style.background = "#fff";
        (el as HTMLElement).style.color = "#000000ff";
        (el as HTMLElement).style.opacity = "1";
        (el as HTMLElement).style.fontWeight = "900";
      });
    } catch (e) {}

    document.body.appendChild(clone);

    try {
      // Give the browser a moment to layout fonts/images
      await new Promise((res) => setTimeout(res, 250));

      const canvas = await html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
      const imgData = canvas.toDataURL("image/png");

      const pdf = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      const imgProps = (pdf as any).getImageProperties(imgData);
      const imgWidthPx = imgProps.width;
      const imgHeightPx = imgProps.height;
      const pxToMm = (v: number) => v * 0.264583;

      const imgWidthMm = pxToMm(imgWidthPx);
      const imgHeightMm = pxToMm(imgHeightPx);

      let renderWidth = pageWidth;
      let renderHeight = (imgHeightMm * pageWidth) / imgWidthMm;
      if (renderHeight > pageHeight) {
        renderHeight = pageHeight;
        renderWidth = (imgWidthMm * pageHeight) / imgHeightMm;
      }

      const x = (pageWidth - renderWidth) / 2;
      const y = (pageHeight - renderHeight) / 2;

      pdf.addImage(imgData, "PNG", x, y, renderWidth, renderHeight);
      pdf.save("crossword.pdf");
    } catch (err) {
      console.error("Failed to create PDF", err);
    } finally {
      // Clean up the clone from the DOM
      try {
        document.body.removeChild(clone);
      } catch (e) {
        /* ignore */
      }
    }
  };
  
  const { acrossClues, downClues } = useMemo(() => {
    const across: Word[] = [], down: Word[] = [];
    if (placedWords && clues) {
      placedWords.forEach(word => {
        if (word.number > 0) {
          const clueText = clues[word.word];
          if (clueText) { word.orientation === 'across' ? across.push({ ...word, clue: clueText }) : down.push({ ...word, clue: clueText }); }
        }
      });
    }
    return { acrossClues: across.sort((a, b) => a.number - b.number), downClues: down.sort((a, b) => a.number - b.number) };
  }, [clues, placedWords]);


  return (
    <div className="min-h-screen bg-gray-50 font-inter">
      {/* ---------- 1. SIGN IN BAR (semantic nav) ---------- */}
      <nav className="w-full bg-white shadow-sm border-b border-gray-200" aria-label="Top bar">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-end">
          <button
            type="button"
            onClick={handleSignInClick}
            className="px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 transition duration-150 ease-in-out shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-400"
            aria-label="Sign in"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* ---------- Essential local CSS (kept minimal; prefer external file in prod) ---------- */}
      <style jsx global>{`
        .crossword-grid {
          max-width: 500px;
          margin: 0 auto;
          aspect-ratio: 1 / 1;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
          border-radius: 8px;
          overflow: hidden;
          background: white;
        }
        .cell {
          min-width: 30px;
          min-height: 30px;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0;
          margin: 0;
          user-select: none;
          transition: background-color 0.12s ease;
        }
        .cell input {
          text-align: center;
          padding: 0;
          margin: 0;
          width: 100%;
          height: 100%;
          border: none;
          outline: none;
          font-weight: 600;
          text-transform: uppercase;
          background: transparent;
          caret-color: auto;
        }
        .active-cell {
          z-index: 10;
          background: rgba(99,102,241,0.06);
        }
        .clue-list button {
          width: 100%;
          text-align: left;
        }
      `}</style>

      {/* ---------- 2. MAIN PUZZLE CONTENT ---------- */}
      <main className="max-w-7xl mx-auto p-4 md:p-8" role="main">
        <div className="title-section text-center mb-8 pt-4">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-2">
            AI-Based PDF to Crossword Converter
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Upload a PDF to automatically generate a playable crossword puzzle.
          </p>

          <div className="flex flex-col items-center justify-center space-y-4">
            <label htmlFor="file-upload" className="sr-only">Upload PDF</label>
            <input
              id="file-upload"
              type="file"
              onChange={handleFileChange}
              accept="application/pdf"
              aria-describedby="file-help file-error"
              className="block w-full max-w-sm text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 transition"
            />
            <button
              type="button"
              onClick={handleGeneratePuzzle}
              disabled={isLoading}
              className="w-full max-w-sm px-6 py-3 rounded-xl text-white font-semibold shadow-lg bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 transition duration-150 ease-in-out focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              {isLoading ? 'Generating...' : 'Generate Puzzle'}
            </button>
          </div>

          {/* error and status messages: announced to screen readers */}
          {error && (
            <p id="file-error" className="text-red-500 mt-4 font-medium" role="alert" aria-live="polite">
              {error}
            </p>
          )}
          <div aria-live="polite" className="summary-display text-indigo-600 mt-4 font-medium">
            {isLoading ? 'Processing request...' : null}
          </div>
        </div>

        {/* Render puzzle only when available */}
        {grid && userAnswers && results && (
          <div ref={printableRef} className="puzzle-container flex flex-col lg:flex-row justify-center lg:space-x-8 mt-10">
            {/* left column - grid & actions */}
            <div className="grid-and-actions w-full lg:w-1/3 mb-8 lg:mb-0">
              {/* Placeholder for your CrosswordGrid component; passes expected props */}
              <CrosswordGrid
                grid={grid}
                placedWords={placedWords}
                userAnswers={userAnswers}
                results={results}
                onInputChange={handleInputChange}
                activeClue={activeClue}
                setActiveClue={setActiveClue}
              />

              {/* If you render the grid manually instead of a component, remember: inputs need maxlength=1 and aria-label */}
              {/* Example single-cell input markup (if ever needed):
                <div className="cell">
                  <input
                    type="text"
                    maxLength={1}
                    inputMode="text"
                    aria-label="Row 1 Column 1"
                    onChange={(e) => handleInputChange(r,c,e.target.value)}
                    value={userAnswers?.[r]?.[c] ?? ''}
                  />
                </div>
              */}

              <div className="summary-display text-center text-lg font-semibold mt-4 text-gray-800" aria-live="polite">
                {summary}
              </div>

              <div className="action-buttons flex flex-wrap justify-center gap-2 mt-4">
                <button
                  type="button"
                  onClick={handleCheckAnswers}
                  className="bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded-lg shadow-md transition focus:outline-none focus:ring-2 focus:ring-green-300"
                >
                  Check Answers
                </button>

                <button
                  type="button"
                  onClick={handleReset}
                  className="bg-gray-500 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg shadow-md transition focus:outline-none focus:ring-2 focus:ring-gray-300"
                >
                  Reset
                </button>

                <button
                  type="button"
                  onClick={handleShowAnswers}
                  className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg shadow-md transition focus:outline-none focus:ring-2 focus:ring-blue-300"
                >
                  Show Answers
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadPDF(true)}
                  disabled={isLoading}
                  className="bg-purple-500 hover:bg-purple-600 disabled:bg-purple-300 text-white font-medium py-2 px-4 rounded-lg shadow-md transition focus:outline-none focus:ring-2 focus:ring-purple-300"
                >
                  {isLoading ? 'Downloading...' : 'Download PDF'}
                </button>
              </div>
            </div>

            {/* right column - clues */}
            <aside className="clues-container w-full lg:w-1/3 p-6 bg-white rounded-xl shadow-lg" aria-label="Puzzle clues">
              <div className="space-y-6">
                <section>
                  <h2 className="text-xl font-bold text-gray-900 mb-3 border-b pb-1">Across Clues</h2>
                  <ul className="clue-list text-sm text-gray-700 space-y-1" role="list">
                    {acrossClues.map((w) => (
                      <li key={`a-${w.number}`}>
                        <button
                          type="button"
                          onClick={() => setActiveClue({ ...w, orientation: 'across' })}
                          className={`px-2 py-1 rounded-md ${activeClue?.number === w.number && activeClue?.orientation === 'across' ? 'bg-indigo-50 border border-indigo-200 font-semibold' : 'hover:bg-indigo-50'} focus:outline-none`}
                          aria-pressed={activeClue?.number === w.number && activeClue?.orientation === 'across'}
                        >
                          <strong className="mr-1">{w.number}.</strong> {w.clue}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>

                <section>
                  <h2 className="text-xl font-bold text-gray-900 mb-3 border-b pb-1">Down Clues</h2>
                  <ul className="clue-list text-sm text-gray-700 space-y-1" role="list">
                    {downClues.map((w) => (
                      <li key={`d-${w.number}`}>
                        <button
                          type="button"
                          onClick={() => setActiveClue({ ...w, orientation: 'down' })}
                          className={`px-2 py-1 rounded-md ${activeClue?.number === w.number && activeClue?.orientation === 'down' ? 'bg-indigo-50 border border-indigo-200 font-semibold' : 'hover:bg-indigo-50'} focus:outline-none`}
                          aria-pressed={activeClue?.number === w.number && activeClue?.orientation === 'down'}
                        >
                          <strong className="mr-1">{w.number}.</strong> {w.clue}
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
