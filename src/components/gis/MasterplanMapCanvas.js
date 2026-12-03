"use client";

import { useEffect, useMemo, useRef } from "react";
import {
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [-7.0481, 110.4332];
const DEFAULT_ZOOM = 13;
const MAX_ZOOM = 18;

/** Ubah titik data menjadi `[lat, lng]` Leaflet yang valid. */
function toPosition(point) {
  const latitude = Number(point?.latitude);
  const longitude = Number(point?.longitude);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90) return null;
  if (longitude < -180 || longitude > 180) return null;

  return [latitude, longitude];
}

/** Marka bulat berwarna status; garis putus-putus menandai posisi perkiraan. */
function createPinIcon({ color, ring, active, approximate }) {
  const size = active ? 34 : 26;
  const spread = active ? 5 : 3;
  const ringShadow = ring
    ? `0 0 0 ${spread}px ${ring}${active ? "66" : "33"}, 0 3px 10px rgba(15,23,42,0.35)`
    : "0 3px 10px rgba(15,23,42,0.35)";
  const borderStyle = approximate
    ? "border-style:dashed;border-color:rgba(255,255,255,0.95);"
    : "border-style:solid;border-color:#ffffff;";
  const dot = Math.max(5, Math.round(size / 4));

  return L.divIcon({
    className: "sang-masterplan-marker",
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${color};
        border-width:2px;
        ${borderStyle}
        box-sizing:border-box;
        box-shadow:${ringShadow};
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        <span style="
          width:${dot}px;
          height:${dot}px;
          border-radius:9999px;
          background:rgba(255,255,255,0.92);
          display:block;
        "></span>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2 - 2],
  });
}

/** Paskan tampilan ke seluruh titik hasil filter. */
function FitBoundsController({ positions }) {
  const map = useMap();

  useEffect(() => {
    if (!positions.length) return;

    if (positions.length === 1) {
      map.setView(positions[0], 16);
      return;
    }

    map.fitBounds(L.latLngBounds(positions), {
      padding: [48, 48],
      maxZoom: 16,
    });
  }, [positions, map]);

  return null;
}

/**
 * Sinkronkan pilihan dari daftar unit ke peta: geser peta dan buka popup
 * marker yang sesuai.
 */
function SelectionController({ selectedId, markerRefs }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;

    const marker = markerRefs.current.get(selectedId);
    if (!marker) return;

    map.panTo(marker.getLatLng(), { animate: true });
    marker.openPopup();
  }, [selectedId, markerRefs, map]);

  return null;
}

/** Leaflet tidak tahu container berubah ukuran (mis. sidebar/grid), jadi pantau. */
function ResizeController() {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    if (typeof ResizeObserver === "undefined") return undefined;

    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(container);

    return () => observer.disconnect();
  }, [map]);

  return null;
}

/**
 * Kanvas peta Masterplan GIS.
 *
 * - `pinColor` / `ringColor` menentukan warna marka tiap titik.
 * - `renderPopup` merender isi popup sesuai role (admin/agen).
 * - Pilihan dari daftar unit disinkronkan lewat `selectedId`.
 */
export default function MasterplanMapCanvas({
  points = [],
  selectedId = null,
  onSelect,
  pinColor,
  ringColor,
  renderPopup,
}) {
  const markerRefs = useRef(new Map());

  const markers = useMemo(() => {
    return points
      .map((point) => {
        const position = toPosition(point);
        if (!position) return null;
        return { point, position };
      })
      .filter(Boolean);
  }, [points]);

  const positions = useMemo(
    () => markers.map((marker) => marker.position),
    [markers],
  );

  return (
    <div
      role="region"
      aria-label="Peta sebaran properti"
      className="relative z-0 h-[480px] w-full sm:h-[560px] lg:h-[640px]"
    >
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        maxZoom={MAX_ZOOM}
        zoomControl={false}
        scrollWheelZoom
        className="h-full w-full"
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={MAX_ZOOM}
        />

        <ZoomControl position="topright" />
        <FitBoundsController positions={positions} />
        <SelectionController selectedId={selectedId} markerRefs={markerRefs} />
        <ResizeController />

        {markers.map(({ point, position }) => {
          const active = point.id === selectedId;

          return (
            <Marker
              key={point.id}
              position={position}
              title={point.title}
              icon={createPinIcon({
                color: pinColor?.(point) ?? "#0d3b2e",
                ring: ringColor?.(point) ?? null,
                active,
                approximate: Boolean(point.approximate),
              })}
              ref={(marker) => {
                if (marker) markerRefs.current.set(point.id, marker);
                else markerRefs.current.delete(point.id);
              }}
              eventHandlers={{
                click: () => onSelect?.(point.id),
              }}
            >
              <Popup maxWidth={320} className="sang-masterplan-popup">
                {renderPopup ? (
                  renderPopup(point)
                ) : (
                  <div className="min-w-[180px]">
                    <p className="text-[13px] font-semibold text-ag-slate">
                      {point.title}
                    </p>
                    {point.cluster ? (
                      <p className="mt-0.5 text-[11.5px] text-ag-slate-secondary">
                        {point.cluster}
                      </p>
                    ) : null}
                  </div>
                )}
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
