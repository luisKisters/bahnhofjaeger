import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { Station, CollectionEntry } from "./db";
import {
  addStationToCollection,
  getSortedCollection,
  removeStationFromCollection,
} from "./collection";
import { useInitialization } from "./useInitialization";

interface CollectionContextValue {
  /** True until the stations and the collection have been read for the first time. */
  isLoading: boolean;
  error: Error | null;
  /** Deletes everything. Null if only reading failed, because the collection may be intact. */
  resetDatabase: (() => Promise<void>) | null;
  stations: Station[];
  entries: CollectionEntry[];
  collectedIds: Set<string>;
  /** Rejects if the station could not be saved. */
  addStation: (station: Station) => Promise<void>;
  /** Rejects if the station could not be removed. */
  removeStation: (stationId: string) => Promise<void>;
}

const CollectionContext = createContext<CollectionContextValue | undefined>(
  undefined
);

export const CollectionProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { stations, error: initError, resetDatabase } = useInitialization();
  const [entries, setEntries] = useState<CollectionEntry[] | null>(null);
  const [loadError, setLoadError] = useState<Error | null>(null);

  const loadCollection = useCallback(async () => {
    try {
      setEntries(await getSortedCollection());
      setLoadError(null);
    } catch (err) {
      console.error("Error loading collection:", err);
      setLoadError(err instanceof Error ? err : new Error("Failed to load collection"));
    }
  }, []);

  useEffect(() => {
    loadCollection();
  }, [loadCollection]);

  const addStation = useCallback(
    async (station: Station) => {
      await addStationToCollection(station);
      await loadCollection();
      // The collection only exists here. Ask the browser not to clean it up.
      navigator.storage?.persist?.().catch(() => {});
    },
    [loadCollection]
  );

  const removeStation = useCallback(
    async (stationId: string) => {
      await removeStationFromCollection(stationId);
      await loadCollection();
    },
    [loadCollection]
  );

  const value = useMemo(
    () => ({
      isLoading: stations === null || entries === null,
      error: initError ?? loadError,
      resetDatabase: initError && !loadError ? resetDatabase : null,
      stations: stations ?? [],
      entries: entries ?? [],
      collectedIds: new Set(entries?.map((entry) => entry.stationId)),
      addStation,
      removeStation,
    }),
    [stations, entries, initError, loadError, resetDatabase, addStation, removeStation]
  );

  return (
    <CollectionContext.Provider value={value}>
      {children}
    </CollectionContext.Provider>
  );
};

export function useCollection() {
  const ctx = useContext(CollectionContext);
  if (!ctx)
    throw new Error("useCollection must be used within a CollectionProvider");
  return ctx;
}
