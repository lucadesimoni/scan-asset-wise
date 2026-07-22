import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Loader2 } from "lucide-react";
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

// Fix default marker icons (Vite bundling)
const DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});
L.Marker.prototype.options.icon = DefaultIcon;

export interface OsmMarker {
  id: string;
  lat: number;
  lng: number;
  label: string;
  description?: string;
  color?: "primary" | "accent" | "destructive";
  onClick?: () => void;
}

interface OsmMapProps {
  markers: OsmMarker[];
  center?: [number, number];
  zoom?: number;
  height?: string;
  onMapClick?: (lat: number, lng: number) => void;
  fitToMarkers?: boolean;
  pickerMode?: boolean;
  focus?: { lat: number; lng: number; zoom?: number; nonce?: number } | null;
}

function FitBounds({ markers }: { markers: OsmMarker[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length === 0) return;
    if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], Math.max(map.getZoom(), 15));
      return;
    }
    const bounds = L.latLngBounds(markers.map((m) => [m.lat, m.lng] as [number, number]));
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
  }, [markers, map]);
  return null;
}

function FocusOn({ focus }: { focus: NonNullable<OsmMapProps["focus"]> }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([focus.lat, focus.lng], focus.zoom ?? 15, { duration: 0.8 });
  }, [focus?.lat, focus?.lng, focus?.zoom, focus?.nonce, map]);
  return null;
}

function ClickHandler({ onMapClick }: { onMapClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onMapClick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

const colorMap = {
  primary: "hsl(217 91% 60%)",
  accent: "hsl(142 71% 45%)",
  destructive: "hsl(0 84% 60%)",
};

function coloredIcon(color: "primary" | "accent" | "destructive") {
  const c = colorMap[color];
  return L.divIcon({
    className: "osm-color-marker",
    html: `<div style="width:22px;height:22px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:${c};border:2px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4);"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -20],
  });
}

export function OsmMap({
  markers,
  center = [20, 0],
  zoom = 2,
  height = "500px",
  onMapClick,
  fitToMarkers = true,
  pickerMode = false,
  focus = null,
}: OsmMapProps) {
  const [tilesLoaded, setTilesLoaded] = useState(false);
  return (
    <div style={{ height }} className="relative rounded-md overflow-hidden border border-border">
      {!tilesLoaded && (
        <div className="absolute inset-0 z-[500] flex flex-col items-center justify-center gap-3 bg-muted/60 backdrop-blur-sm">
          <Skeleton className="absolute inset-0 rounded-none" />
          <div className="relative flex flex-col items-center gap-2 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
            <span className="text-sm">Loading map…</span>
          </div>
        </div>
      )}
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ height: "100%", width: "100%", cursor: pickerMode ? "crosshair" : undefined }}
        scrollWheelZoom
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          eventHandlers={{ load: () => setTilesLoaded(true) }}
        />
        {fitToMarkers && !focus && <FitBounds markers={markers} />}
        {focus && <FocusOn focus={focus} />}
        {onMapClick && <ClickHandler onMapClick={onMapClick} />}
        {markers.map((m) => (
          <Marker
            key={m.id}
            position={[m.lat, m.lng]}
            icon={m.color ? coloredIcon(m.color) : DefaultIcon}
            eventHandlers={m.onClick ? { click: m.onClick } : undefined}
          >
            <Popup>
              <div className="font-semibold">{m.label}</div>
              {m.description && <div className="text-xs text-muted-foreground">{m.description}</div>}
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
