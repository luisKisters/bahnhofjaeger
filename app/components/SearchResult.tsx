"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "./ui/button";
import { Station } from "../lib/db";
import { useCollection } from "../lib/CollectionContext";

export const SAVE_FAILED_MESSAGE =
  "Speichern hat nicht geklappt. Versuch es noch einmal.";

export default function SearchResult({
  station,
  collected,
}: {
  station: Station;
  collected: boolean;
}) {
  const { addStation, removeStation } = useCollection();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handleClick() {
    // Collected by mistake? Tapping the check mark takes the station out again.
    if (collected && !window.confirm(`${station.name} aus deiner Sammlung entfernen?`)) return;
    setSaving(true);
    setFailed(false);
    try {
      await (collected ? removeStation(station.id) : addStation(station));
    } catch (error) {
      console.error("Error saving station:", error);
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-background-element mx-3 my-1 p-3 rounded-lg shadow-2xl mb-3.5">
      <div className="flex justify-between items-center gap-x-3">
        <div className="min-w-0">
          <p className="text-xl">{station.name}</p>
          <p className="text-sm text-secondary -mt-1">
            Preisklasse {station.priceClass} • {station.state}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-x-3">
          <p className="text-secondary">{station.pointValue} Punkte</p>
          <Button
            className={collected ? "shadow-lg opacity-50" : "shadow-lg"}
            onClick={handleClick}
            disabled={saving}
            aria-label={collected ? `${station.name} ist gesammelt, entfernen` : `${station.name} sammeln`}
          >
            {collected ? (
              <Check strokeWidth={3} size={30} />
            ) : (
              <Plus strokeWidth={3} size={30} />
            )}
          </Button>
        </div>
      </div>
      {failed && (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {SAVE_FAILED_MESSAGE}
        </p>
      )}
    </div>
  );
}
