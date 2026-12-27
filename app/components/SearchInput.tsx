"use client";

import React, { useState, useRef, useEffect, useMemo, useDeferredValue } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { searchStations } from "../lib/fuzzySearch";
import { useCollection } from "../lib/CollectionContext";
import SearchResult from "./SearchResult";

export default function SearchInput({
  query,
  onQueryChange,
}: {
  query: string;
  onQueryChange: (query: string) => void;
}) {
  const [state, setState] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { isLoading, error, stations, collectedIds } = useCollection();

  // Typing stays smooth on slow phones, the results follow.
  const deferredQuery = useDeferredValue(query);
  const states = useMemo(
    () => [...new Set(stations.map((station) => station.state))].sort((a, b) => a.localeCompare(b, "de")),
    [stations]
  );
  const results = useMemo(
    () => searchStations(stations, deferredQuery, { state }),
    [stations, state, deferredQuery]
  );

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleClear = () => {
    onQueryChange("");
    setState("");
    inputRef.current?.focus();
  };

  // The error screen with its retry button must stay visible.
  const isOpen = query.trim() !== "" && !error;

  return (
    <div
      className={`absolute top-0 left-0 w-full z-30 ${
        isOpen ? "bg-background h-full overflow-y-auto pb-24" : ""
      }`}
    >
      <div className="p-3">
        <div className="relative flex items-center">
          <div className="absolute inset-y-0 left-0 flex items-center justify-center pl-3 pointer-events-none">
            <Search
              className={
                query ? "w-5 h-5 text-white" : "w-5 h-5 text-secondary"
              }
            />
          </div>

          <input
            ref={inputRef}
            type="text"
            className="block w-full p-3 pl-10 pr-12 text-lg bg-background-secondary outline-none shadow-sm rounded-lg"
            placeholder="Bahnhof eingeben..."
            aria-label="Bahnhof suchen"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            autoComplete="off"
          />
          {query && (
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex items-center justify-center w-12"
              onClick={handleClear}
              aria-label="Suche zurücksetzen"
            >
              <X className="w-4 h-4 text-secondary hover:text-white" />
            </button>
          )}
        </div>
        {isOpen && (
          <div className="relative mt-3">
            <select
              className="block w-full p-3 pr-10 text-base bg-background-secondary outline-none focus-visible:ring-2 focus-visible:ring-white rounded-lg appearance-none"
              aria-label="Bundesland"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">Alle Bundesländer</option>
              {states.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary pointer-events-none" />
          </div>
        )}
      </div>
      {isOpen && isLoading && (
        <div className="flex flex-col items-center pt-24 gap-6" role="status">
          <div className="w-20 h-20 border-8 border-white border-t-action rounded-full animate-spin"></div>
          <p className="text-2xl font-bold">Lädt...</p>
        </div>
      )}
      {isOpen && !isLoading && query === deferredQuery && results.length === 0 && (
        <p className="px-6 pt-12 text-center text-secondary" role="status">
          {state
            ? `Kein Bahnhof im Bundesland ${state} gefunden. Wähle „Alle Bundesländer“.`
            : "Kein Bahnhof gefunden. Prüfe die Schreibweise."}
        </p>
      )}
      {isOpen &&
        results.map((station) => (
          <SearchResult
            key={station.id}
            station={station}
            collected={collectedIds.has(station.id)}
          />
        ))}
    </div>
  );
}
