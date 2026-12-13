"use client";

import "leaflet/dist/leaflet.css";
import type * as LeafletNS from "leaflet";
import { useEffect, useRef, useState } from "react";

export interface LatLng {
  lat: number;
  lng: number;
}

export const STUDIO_COORDS: LatLng = {
  lat: 3.139,
  lng: 101.6869
};

export const STUDIO_LABEL = "Robeen Design Studio, KL";

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

interface ConsultationMapPickerProps {
  mode: "studio" | "custom";
  address: string;
  coords: LatLng | null;
  onAddressChange: (value: string) => void;
  onCoordsChange: (coords: LatLng | null) => void;
}

function createPinIcon(L: typeof LeafletNS) {
  return L.divIcon({
    className: "",
    iconSize: [28, 38],
    iconAnchor: [14, 38],
    popupAnchor: [0, -34],
    html: `<svg width="28" height="38" viewBox="0 0 28 38" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 38 14 38C14 38 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="#18181B"/>
      <circle cx="14" cy="14" r="5.5" fill="#FFFFFF"/>
    </svg>`
  });
}

export function ConsultationMapPicker({
  mode,
  address,
  coords,
  onAddressChange,
  onCoordsChange
}: ConsultationMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletNS.Map | null>(null);
  const markerRef = useRef<LeafletNS.Marker | null>(null);

  const onAddressChangeRef = useRef(onAddressChange);
  const onCoordsChangeRef = useRef(onCoordsChange);
  onAddressChangeRef.current = onAddressChange;
  onCoordsChangeRef.current = onCoordsChange;

  const [mapReady, setMapReady] = useState(false);
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const skipNextSearchRef = useRef(false);

  async function reverseGeocode(pos: LatLng) {
    onCoordsChangeRef.current(pos);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.lat}&lon=${pos.lng}&zoom=18&addressdetails=1`,
        { headers: { "Accept-Language": "en" } }
      );
      if (!res.ok) throw new Error("Reverse geocode failed");
      const data = (await res.json()) as { display_name?: string };
      skipNextSearchRef.current = true;
      onAddressChangeRef.current(
        data.display_name || `${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`
      );
    } catch {
      skipNextSearchRef.current = true;
      onAddressChangeRef.current(`${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`);
    }
  }

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let cancelled = false;
    let mapInstance: LeafletNS.Map | null = null;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (cancelled || !mapContainerRef.current) return;

      const initialPos = mode === "studio" ? STUDIO_COORDS : coords || STUDIO_COORDS;
      const initialZoom = mode === "studio" ? 15 : coords ? 16 : 12;

      mapInstance = L.map(mapContainerRef.current, {
        center: [initialPos.lat, initialPos.lng],
        zoom: initialZoom
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19
      }).addTo(mapInstance);

      const marker = L.marker([initialPos.lat, initialPos.lng], {
        draggable: mode === "custom",
        icon: createPinIcon(L),
        title: mode === "studio" ? STUDIO_LABEL : "Selected Consultation Location"
      }).addTo(mapInstance);

      if (mode === "studio") {
        marker.bindPopup(STUDIO_LABEL);
      } else {
        mapInstance.on("click", (e: LeafletNS.LeafletMouseEvent) => {
          const pos = { lat: e.latlng.lat, lng: e.latlng.lng };
          marker.setLatLng([pos.lat, pos.lng]);
          mapInstance?.panTo([pos.lat, pos.lng]);
          setShowDropdown(false);
          setStatusNote("");
          void reverseGeocode(pos);
        });

        marker.on("dragend", () => {
          const ll = marker.getLatLng();
          const pos = { lat: ll.lat, lng: ll.lng };
          mapInstance?.panTo([pos.lat, pos.lng]);
          setShowDropdown(false);
          setStatusNote("");
          void reverseGeocode(pos);
        });
      }

      mapRef.current = mapInstance;
      markerRef.current = marker;
      setMapReady(true);
    }

    void initMap();

    return () => {
      cancelled = true;
      if (mapInstance) {
        mapInstance.remove();
      }
      mapRef.current = null;
      markerRef.current = null;
      setMapReady(false);
    };
    // Re-initialize when switching between studio and custom mode
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Debounced Nominatim address search in custom mode
  useEffect(() => {
    if (mode !== "custom") return;

    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    const query = address.trim();
    if (query.length < 3) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=my&limit=5&q=${encodeURIComponent(
            query
          )}`,
          {
            signal: controller.signal,
            headers: { "Accept-Language": "en" }
          }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as NominatimResult[];
        setSuggestions(data);
        setShowDropdown(data.length > 0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setSearching(false);
      }
    }, 450);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [address, mode]);

  function handleSelectSuggestion(item: NominatimResult) {
    const pos = { lat: Number(item.lat), lng: Number(item.lon) };
    skipNextSearchRef.current = true;
    onAddressChange(item.display_name);
    onCoordsChange(pos);
    setSuggestions([]);
    setShowDropdown(false);
    setStatusNote("");

    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([pos.lat, pos.lng]);
      mapRef.current.setView([pos.lat, pos.lng], 16);
    }
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setStatusNote("Geolocation is not supported by your browser.");
      return;
    }
    setLocating(true);
    setStatusNote("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const pos = {
          lat: position.coords.latitude,
          lng: position.coords.longitude
        };
        if (mapRef.current && markerRef.current) {
          markerRef.current.setLatLng([pos.lat, pos.lng]);
          mapRef.current.setView([pos.lat, pos.lng], 16);
        }
        setLocating(false);
        void reverseGeocode(pos);
      },
      () => {
        setLocating(false);
        setStatusNote("Could not access your location. Please search or click on the map.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  const mapsSearchQuery =
    mode === "studio"
      ? `${STUDIO_COORDS.lat},${STUDIO_COORDS.lng}`
      : coords
        ? `${coords.lat},${coords.lng}`
        : address.trim() || "Kuala Lumpur";

  const googleMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    mapsSearchQuery
  )}`;

  return (
    <div style={{ marginTop: 4 }}>
      {mode === "custom" && (
        <div className="form-group" style={{ position: "relative" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              marginBottom: 6
            }}
          >
            <label htmlFor="custom_location" style={{ marginBottom: 0 }}>
              Address / Meeting Point
            </label>
            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="btn btn-secondary"
              style={{ padding: "4px 10px", fontSize: 11.5 }}
            >
              {locating ? "Locating..." : "Use My Location"}
            </button>
          </div>
          <input
            id="custom_location"
            type="text"
            placeholder="Search Malaysian address or click on the map..."
            value={address}
            onChange={(e) => {
              onAddressChange(e.target.value);
              setStatusNote("");
            }}
            onFocus={() => {
              if (suggestions.length > 0) setShowDropdown(true);
            }}
            autoComplete="off"
          />

          {showDropdown && suggestions.length > 0 && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: "100%",
                zIndex: 1000,
                marginTop: 4,
                background: "var(--surface)",
                border: "1px solid var(--line-strong)",
                borderRadius: 8,
                boxShadow: "0 10px 24px rgba(0,0,0,0.12)",
                maxHeight: 210,
                overflowY: "auto"
              }}
            >
              {suggestions.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectSuggestion(item)}
                  style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    padding: "9px 12px",
                    fontSize: 12.5,
                    background: "transparent",
                    border: "none",
                    borderBottom: "1px solid var(--line)",
                    color: "var(--ink)",
                    cursor: "pointer"
                  }}
                >
                  {item.display_name}
                </button>
              ))}
            </div>
          )}

          <p className="field-hint" style={{ marginTop: 6 }}>
            {searching
              ? "Searching addresses..."
              : "Type to search address, or click / drag the pin on the map."}
          </p>
        </div>
      )}

      {statusNote && (
        <div
          className="notice notice-crimson"
          style={{ marginBottom: 10, padding: "8px 12px", fontSize: 12 }}
        >
          {statusNote}
        </div>
      )}

      <div style={{ marginBottom: 14 }}>
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 210,
            borderRadius: 10,
            overflow: "hidden",
            border: "1px solid var(--line)",
            background: "var(--surface)"
          }}
        >
          <div ref={mapContainerRef} style={{ width: "100%", height: "100%" }} />
          {!mapReady && (
            <div
              style={{
                position: "absolute",
                inset: 0,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 12.5,
                color: "var(--ink-muted)",
                background: "var(--surface)"
              }}
            >
              Loading map...
            </div>
          )}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginTop: 6,
            fontSize: 11.5,
            color: "var(--ink-muted)"
          }}
        >
          <span>
            {mode === "studio"
              ? STUDIO_LABEL
              : coords
                ? `Pinned: ${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`
                : "Click map or search above to pin location"}
          </span>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ fontWeight: 600, textDecoration: "underline", whiteSpace: "nowrap" }}
          >
            Open in Google Maps &rarr;
          </a>
        </div>
      </div>
    </div>
  );
}
