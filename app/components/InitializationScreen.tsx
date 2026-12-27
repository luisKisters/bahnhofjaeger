"use client";

import React from "react";
import { useCollection } from "@/app/lib/CollectionContext";

export default function InitializationScreen({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoading, error, resetDatabase } = useCollection();

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-background">
        <div className="bg-background-secondary p-6 rounded-lg shadow-lg w-full max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-4">
            Die App konnte nicht starten
          </h2>
          <p className="text-primary mb-6">
            Beim Laden der Bahnhöfe ist etwas schiefgegangen:
            <span className="block mt-2 text-sm bg-red-50 p-2 rounded border border-red-200">
              {error.message}
            </span>
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full py-2 bg-action text-white rounded-md hover:bg-action focus:outline-none focus:ring-2 focus:ring-action mb-2"
          >
            Noch einmal versuchen
          </button>
          {resetDatabase && (
            <button
              onClick={resetDatabase}
              className="w-full py-2 bg-action text-white rounded-md hover:bg-action/80 focus:outline-none focus:ring-2 focus:ring-action"
            >
              Alles löschen und neu laden
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-background">
        <div className="flex items-center justify-center mb-4">
          <div className="w-12 h-12 border-4 border-secondary border-t-action rounded-full animate-spin"></div>
        </div>
        <h2 className="text-xl font-semibold text-white">
          Bahnhofjaeger lädt...
        </h2>
        <p className="text-secondary mt-2">Dein Zug Abenteuer wird geladen</p>
      </div>
    );
  }

  return <>{children}</>;
}
