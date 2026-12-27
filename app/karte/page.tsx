"use client";

import React from "react";
import StationMap from "../components/StationMap";

export default function MapPage() {
  return (
    // 64px = navbar height
    <div className="w-full h-[calc(100vh-64px)]">
      <StationMap />
    </div>
  );
}
