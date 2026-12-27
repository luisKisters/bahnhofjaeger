import { getDB, Station, CollectionEntry } from "./db";

/** Does nothing if the station is already collected. */
export async function addStationToCollection(station: Station): Promise<void> {
  const db = await getDB();
  const tx = db.transaction("collection", "readwrite");
  if (await tx.store.get(station.id)) return;
  await Promise.all([
    tx.store.add({ stationId: station.id, timestamp: Date.now(), station }),
    tx.done,
  ]);
}

export async function removeStationFromCollection(stationId: string): Promise<void> {
  const db = await getDB();
  await db.delete("collection", stationId);
}

/** The collection, newest station first. */
export async function getSortedCollection(): Promise<CollectionEntry[]> {
  const db = await getDB();
  const collection = await db.getAll("collection");
  return collection.sort((a, b) => b.timestamp - a.timestamp);
}
