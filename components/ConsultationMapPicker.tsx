"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type * as maplibregl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";

import { STUDIO_CONTACT } from "@/lib/studio-data";

export interface LatLng {
  lat: number;
  lng: number;
}

export const STUDIO_COORDS: LatLng = {
  lat: 3.1057164,
  lng: 101.5923302
};

export const STUDIO_LABEL = STUDIO_CONTACT.address;

const FAST_RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    "osm-raster": {
      type: "raster",
      tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
      tileSize: 256,
      attribution: "&copy; OpenStreetMap contributors"
    }
  },
  layers: [
    {
      id: "osm-raster-layer",
      type: "raster",
      source: "osm-raster",
      minzoom: 0,
      maxzoom: 19
    }
  ]
};

interface PhotonProperties {
  osm_id?: number;
  name?: string;
  housenumber?: string;
  street?: string;
  district?: string;
  locality?: string;
  city?: string;
  county?: string;
  state?: string;
  postcode?: string;
  country?: string;
  countrycode?: string;
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number]; // [lng, lat]
  };
  properties: PhotonProperties;
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

interface AddressSuggestion {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

interface ConsultationMapPickerProps {
  mode: "studio" | "custom";
  address: string;
  coords: LatLng | null;
  onAddressChange: (value: string) => void;
  onCoordsChange: (coords: LatLng | null) => void;
}

function formatPhotonAddress(p: PhotonProperties): string {
  const streetLine = [p.housenumber, p.street].filter(Boolean).join(" ").trim();
  const area = p.district || p.locality;
  const cityLine = [p.postcode, p.city || p.county].filter(Boolean).join(" ").trim();
  const rawParts = [p.name, streetLine, area, cityLine, p.state];

  const unique: string[] = [];
  for (const part of rawParts) {
    if (!part) continue;
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (!unique.some((existing) => existing.toLowerCase() === trimmed.toLowerCase())) {
      unique.push(trimmed);
    }
  }
  return unique.join(", ");
}

function createPinElement(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = "28px";
  el.style.height = "38px";
  el.style.cursor = "pointer";
  el.innerHTML = `<svg width="28" height="38" viewBox="0 0 28 38" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M14 0C6.268 0 0 6.268 0 14C0 24.5 14 38 14 38C14 38 28 24.5 28 14C28 6.268 21.732 0 14 0Z" fill="#18181B"/>
    <circle cx="14" cy="14" r="5.5" fill="#FFFFFF"/>
  </svg>`;
  return el;
}

export function ConsultationMapPicker({
  mode,
  address,
  coords,
  onAddressChange,
  onCoordsChange
}: ConsultationMapPickerProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const popupRef = useRef<maplibregl.Popup | null>(null);

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const onAddressChangeRef = useRef(onAddressChange);
  const onCoordsChangeRef = useRef(onCoordsChange);
  onAddressChangeRef.current = onAddressChange;
  onCoordsChangeRef.current = onCoordsChange;

  const [mapReady, setMapReady] = useState(false);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [locating, setLocating] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [pinLockedForAddressEdit, setPinLockedForAddressEdit] = useState(false);
  const skipNextSearchRef = useRef(false);

  async function reverseGeocode(pos: LatLng) {
    onCoordsChangeRef.current(pos);

    // 1. Try Photon reverse geocoding
    try {
      const photonRes = await fetch(
        `https://photon.komoot.io/reverse?lat=${pos.lat}&lon=${pos.lng}&lang=en`
      );
      if (photonRes.ok) {
        const photonData = (await photonRes.json()) as PhotonResponse;
        const first = photonData.features?.[0];
        if (first) {
          const formatted = formatPhotonAddress(first.properties);
          if (formatted) {
            skipNextSearchRef.current = true;
            onAddressChangeRef.current(formatted);
            return;
          }
        }
      }
    } catch {
      // Continue to fallback providers
    }

    // 2. Try Nominatim reverse geocoding
    try {
      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${pos.lat}&lon=${pos.lng}&addressdetails=1`,
        { headers: { "Accept-Language": "en" } }
      );
      if (nomRes.ok) {
        const nomData = (await nomRes.json()) as { display_name?: string };
        if (nomData.display_name) {
          skipNextSearchRef.current = true;
          onAddressChangeRef.current(nomData.display_name);
          return;
        }
      }
    } catch {
      // Continue to BigDataCloud fallback
    }

    // 3. Try BigDataCloud CORS-friendly client reverse geocoding
    try {
      const bdcRes = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.lat}&longitude=${pos.lng}&localityLanguage=en`
      );
      if (bdcRes.ok) {
        const bdcData = (await bdcRes.json()) as {
          locality?: string;
          city?: string;
          principalSubdivision?: string;
          countryName?: string;
        };
        const parts: string[] = [];
        for (const p of [
          bdcData.locality,
          bdcData.city,
          bdcData.principalSubdivision,
          bdcData.countryName
        ]) {
          const trimmed = p?.trim();
          if (trimmed && !parts.some((x) => x.toLowerCase() === trimmed.toLowerCase())) {
            parts.push(trimmed);
          }
        }
        if (parts.length > 0) {
          skipNextSearchRef.current = true;
          onAddressChangeRef.current(parts.join(", "));
          return;
        }
      }
    } catch {
      // Fall back to coordinates below
    }

    skipNextSearchRef.current = true;
    onAddressChangeRef.current(`${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}`);
  }

  useEffect(() => {
    if (!mapContainerRef.current) return;

    let cancelled = false;
    let mapInstance: maplibregl.Map | null = null;

    async function initMap() {
      const maplibreglModule = await import("maplibre-gl");
      if (cancelled || !mapContainerRef.current) return;

      const currentMode = modeRef.current;
      const initialPos = currentMode === "studio" ? STUDIO_COORDS : coords || STUDIO_COORDS;
      const initialZoom = currentMode === "studio" ? 15 : coords ? 16 : 12;

      mapInstance = new maplibreglModule.Map({
        container: mapContainerRef.current,
        style: FAST_RASTER_STYLE,
        center: [initialPos.lng, initialPos.lat],
        zoom: initialZoom,
        attributionControl: { compact: true }
      });

      mapInstance.addControl(
        new maplibreglModule.NavigationControl({ showCompass: false }),
        "top-right"
      );

      const popup = new maplibreglModule.Popup({ offset: 32 }).setText(STUDIO_LABEL);
      popupRef.current = popup;

      const marker = new maplibreglModule.Marker({
        element: createPinElement(),
        draggable: currentMode === "custom",
        anchor: "bottom"
      })
        .setLngLat([initialPos.lng, initialPos.lat])
        .addTo(mapInstance);

      if (currentMode === "studio") {
        marker.setPopup(popup);
      }

      mapInstance.on("click", (e) => {
        if (modeRef.current !== "custom") return;
        const pos = { lat: e.lngLat.lat, lng: e.lngLat.lng };
        marker.setLngLat([pos.lng, pos.lat]);
        mapInstance?.easeTo({ center: [pos.lng, pos.lat], duration: 250 });
        setPinLockedForAddressEdit(true);
        setSuggestions([]);
        setShowDropdown(false);
        setStatusNote("");
        void reverseGeocode(pos);
      });

      marker.on("dragend", () => {
        if (modeRef.current !== "custom") return;
        const ll = marker.getLngLat();
        const pos = { lat: ll.lat, lng: ll.lng };
        mapInstance?.easeTo({ center: [pos.lng, pos.lat], duration: 250 });
        setPinLockedForAddressEdit(true);
        setSuggestions([]);
        setShowDropdown(false);
        setStatusNote("");
        void reverseGeocode(pos);
      });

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
      popupRef.current = null;
      setMapReady(false);
    };
    // Initialize map once and reuse across mode switches
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update marker and camera smoothly when switching between studio and custom mode
  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;

    marker.setDraggable(mode === "custom");

    if (mode === "studio") {
      if (popupRef.current) marker.setPopup(popupRef.current);
      marker.setLngLat([STUDIO_COORDS.lng, STUDIO_COORDS.lat]);
      map.flyTo({ center: [STUDIO_COORDS.lng, STUDIO_COORDS.lat], zoom: 15, duration: 400 });
    } else {
      marker.setPopup(undefined);
      const target = coords || STUDIO_COORDS;
      marker.setLngLat([target.lng, target.lat]);
      map.flyTo({
        center: [target.lng, target.lat],
        zoom: coords ? 16 : 12,
        duration: 400
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Debounced Photon address search biased to Malaysia in custom mode
  useEffect(() => {
    if (mode !== "custom" || pinLockedForAddressEdit) return;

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
          `https://photon.komoot.io/api/?q=${encodeURIComponent(
            query
          )}&lat=${STUDIO_COORDS.lat}&lon=${STUDIO_COORDS.lng}&limit=8&lang=en`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Photon search failed");
        const data = (await res.json()) as PhotonResponse;
        const features = data.features || [];

        const myFeatures = features.filter(
          (f) => f.properties.countrycode?.toUpperCase() === "MY"
        );
        const prioritized = (myFeatures.length > 0 ? myFeatures : features).slice(0, 5);

        const mapped: AddressSuggestion[] = prioritized
          .map((f, idx) => {
            const [lng, lat] = f.geometry.coordinates;
            const label = formatPhotonAddress(f.properties);
            return {
              id: `${f.properties.osm_id || idx}-${lat}-${lng}`,
              label,
              lat,
              lng
            };
          })
          .filter((item) => item.label.length > 0);

        setSuggestions(mapped);
        setShowDropdown(mapped.length > 0);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setSuggestions([]);
        }
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [address, mode, pinLockedForAddressEdit]);

  function handleSelectSuggestion(item: AddressSuggestion) {
    const pos = { lat: item.lat, lng: item.lng };
    skipNextSearchRef.current = true;
    onAddressChange(item.label);
    onCoordsChange(pos);
    setPinLockedForAddressEdit(true);
    setSuggestions([]);
    setShowDropdown(false);
    setStatusNote("");

    if (mapRef.current && markerRef.current) {
      markerRef.current.setLngLat([pos.lng, pos.lat]);
      mapRef.current.flyTo({ center: [pos.lng, pos.lat], zoom: 16, duration: 500 });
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
          markerRef.current.setLngLat([pos.lng, pos.lat]);
          mapRef.current.flyTo({ center: [pos.lng, pos.lat], zoom: 16, duration: 500 });
        }
        setPinLockedForAddressEdit(true);
        setSuggestions([]);
        setShowDropdown(false);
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
                  key={item.id}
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
                  {item.label}
                </button>
              ))}
            </div>
          )}

          <p className="field-hint" style={{ marginTop: 6, display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
            <span>
              {searching
                ? "Searching Malaysian addresses..."
                : pinLockedForAddressEdit && coords
                  ? "Pin locked on map. You can edit the address above without moving the pin."
                  : "Type to search address, or click / drag the pin on the map."}
            </span>
            {pinLockedForAddressEdit && (
              <button
                type="button"
                onClick={() => {
                  setPinLockedForAddressEdit(false);
                  setStatusNote("");
                }}
                style={{
                  background: "none",
                  border: "none",
                  padding: 0,
                  fontSize: "inherit",
                  fontWeight: 600,
                  textDecoration: "underline",
                  color: "var(--ink)",
                  cursor: "pointer"
                }}
              >
                Search another place
              </button>
            )}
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
