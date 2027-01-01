import { useState, useEffect, useCallback } from "react";
import { isFirstLaunch, completeFirstLaunch, getDB, Station } from "./db";
import { fetchAndProcessStations, getAllStations } from "./stations";

/** Imports the stations on the first launch. `stations` is null until they are ready. */
export function useInitialization() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function initialize() {
      if ((await isFirstLaunch()) || (await getAllStations()).length === 0) {
        await fetchAndProcessStations();
        await completeFirstLaunch();
      }
      setStations(await getAllStations());
    }

    initialize().catch((err) => {
      console.error("Initialization error:", err);
      setError(
        err instanceof Error
          ? err
          : new Error("Unknown error during initialization")
      );
    });
  }, []);

  // Deletes the stations and the collection. Only offered on the error screen.
  const resetDatabase = useCallback(async () => {
    if (!window.confirm("Das löscht auch deine Sammlung. Wirklich alles löschen?")) return;
    const db = await getDB();
    db.close();
    window.indexedDB.deleteDatabase("bahnhofjaeger-db");
    window.location.reload();
  }, []);

  return { stations, error, resetDatabase };
}
