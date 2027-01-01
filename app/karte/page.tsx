"use client";

import React from "react";
import StationMap from "../components/StationMap";

export default function MapPage() {
  return (
    // 64px = navbar height, plus its padding on phones without a home button
    <div className="w-full h-[calc(100vh-64px-env(safe-area-inset-bottom))]">
      <StationMap />
    </div>
  );
}
