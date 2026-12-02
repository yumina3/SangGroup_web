
"use client";

import { useEffect, useMemo } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Membuat marker dengan angka
function createNumberedIcon(number) {
  return L.divIcon({
    className: "numbered-map-marker",
    html: `
      <div style="
        width: 32px;
        height: 32px;
        background: #0d3b2e;
        color: #ffffff;
        border: 2px solid #c5a869;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        font-weight: 700;
        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
      ">
        ${number}
      </div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    popupAnchor: [0, -18],
  });
}

// Mengatur posisi peta berdasarkan seluruh marker
function MapBoundsController({ markers }) {
  const map = useMap();

  useEffect(() => {
    if (!markers.length) return;

    if (markers.length === 1) {
      map.setView(markers[0].position, 15);
      return;
    }

    const bounds = L.latLngBounds(
      markers.map((marker) => marker.position)
    );

    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 15,
    });
  }, [markers, map]);

  return null;
}

export default function SangGroupMap({
  properties = [],
  selectedId = "all",
  onSelect,
}) {
  // Mengubah setiap properti menjadi marker
  const markers = useMemo(() => {
    if (!Array.isArray(properties)) return [];

    return properties
      .filter((property) => {
        const latitude = Number(property.latitude);
        const longitude = Number(property.longitude);

        return (
          property.latitude != null &&
          property.longitude != null &&
          Number.isFinite(latitude) &&
          Number.isFinite(longitude) &&
          latitude >= -90 &&
          latitude <= 90 &&
          longitude >= -180 &&
          longitude <= 180
        );
      })
      .map((property) => ({
        id: property.id,
        title:
          property.title ||
          property.name ||
          property.slug ||
          "Properti",
        slug: property.slug,
        address: property.address,
        projectName: property.project?.name,
        position: [
          Number(property.latitude),
          Number(property.longitude),
        ],
      }));
  }, [properties]);

  // Menentukan titik tengah peta
  const center = useMemo(() => {
    return markers.length > 0
      ? markers[0].position
      : [-7.047, 110.461];
  }, [markers]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl">

      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={true}
        className="z-0 h-[450px] w-full"
        style={{ minHeight: "450px" }}
      >
        {/* OpenStreetMap */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {/* Mengatur zoom agar seluruh marker terlihat */}
        <MapBoundsController markers={markers} />

        {/* Marker bernomor untuk setiap properti */}
        {markers.map((marker, index) => (
          <Marker
            key={marker.id}
            position={marker.position}
            icon={createNumberedIcon(index + 1)}
            eventHandlers={{
              click: () => {
                onSelect?.(marker);
              },
            }}
          >
            <Popup>
              <div className="min-w-[180px]">

                <h3 className="text-sm font-semibold">
                  {index + 1}. {marker.title}
                </h3>

                {marker.projectName && (
                  <p className="mt-1 text-xs text-gray-600">
                    {marker.projectName}
                  </p>
                )}

                {marker.address && (
                  <p className="mt-1 text-xs text-gray-600">
                    {marker.address}
                  </p>
                )}

                {marker.slug && (
                  <a
                    href={`/properti/${marker.slug}`}
                    className="mt-2 inline-block text-xs font-medium text-blue-600"
                  >
                    Lihat detail properti
                  </a>
                )}

              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Pesan jika tidak ada koordinat */}
      {markers.length === 0 && (
        <div className="absolute inset-0 z-[1000] flex items-center justify-center bg-gray-100/80">
          <p className="rounded-lg bg-white px-4 py-2 text-sm text-gray-600 shadow">
            Tidak ada lokasi yang dapat ditampilkan.
          </p>
        </div>
      )}

    </div>
  );
}
