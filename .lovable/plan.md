## Goal

A new **Map** section that lets users:
1. See all sites and buildings on a Google Map (outdoor).
2. Drill into a building → floor → schematic floor view showing area boundaries and asset pins.
3. Tap an asset pin to open its existing asset detail page.

Admins and Configurators can place / move pins; Viewers can only browse.

## Prerequisites (user action)

Link the **Google Maps Platform** connector (managed connection is fine on `*.lovable.app`). I'll request this via the connector flow before building the outdoor map.

## Data model changes

Add coordinates to existing hierarchy tables — additive, nullable, no breaking change:

- `sites`: `latitude numeric`, `longitude numeric`
- `buildings`: `latitude numeric`, `longitude numeric`
- `floors`: `width_m numeric`, `height_m numeric` (logical canvas size for the schematic)
- `areas`: `x numeric`, `y numeric`, `width numeric`, `height numeric` (rectangle on the floor canvas, 0–1 normalized)
- `assets`: `floor_x numeric`, `floor_y numeric` (point on the floor canvas, 0–1 normalized), plus existing `area_id` already present

All nullable so legacy rows stay valid. RLS unchanged (policies already cover these tables).

## UI

### New route `/map`
Added to the dashboard tile grid and the nav.

Three stacked views (state-driven, no nested routes needed):

1. **Sites view** — Google Map centered on enterprise. Markers for every site with `latitude/longitude`. Click → Buildings view.
2. **Buildings view** — Google Map zoomed to site. Markers for site's buildings. Click a building → Floors list (dropdown of floors for that building). Pick floor → Floor view.
3. **Floor view** — schematic SVG canvas (no Google Maps here, since the user picked "outdoor only"):
   - Renders area rectangles from `areas.x/y/width/height` with labels.
   - Renders asset dots from `assets.floor_x/floor_y`, colored red if open defects exist, gold-bordered if rated.
   - Click an asset → navigates to `/asset/:uid`.
   - Hover shows asset name + UID tooltip.

### Edit affordances (Admin + Configurator only)

- **Site / Building edit dialogs**: add `Latitude` and `Longitude` numeric fields. Plus a "Pick on map" button that opens a small Google Map; click sets the coords.
- **Asset edit dialog**: add `Floor X (0–1)` and `Floor Y (0–1)` numeric fields. Plus a "Place on floor" button — opens the floor schematic, click sets coords.
- **Area edit dialog** (in Hierarchy management): add `X`, `Y`, `Width`, `Height` numeric fields (0–1) plus drag-to-draw on the schematic.

Click-to-place is the primary path; the numeric fields are the fallback the user asked for.

### Empty / partial states

- Site without coords → listed below the map with a "Set location" CTA.
- Floor without `width_m/height_m` → defaults to a 20m × 20m canvas, with a one-time inline notice for editors.
- Asset without `floor_x/floor_y` → shown in a side panel "Unplaced assets" list on the floor view with a "Place" button.

## Technical notes

- Google Maps JS loaded via `@vis.gl/react-google-maps` with `VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY` and `loading=async`, no `mapId`, classic `google.maps.Marker`.
- All Geocoding / address → coords lookups go through the gateway (`/maps/api/geocode/json`) from a small `geocode` edge function — never from the browser (browser key is referrer-restricted to Maps JS + Places New only).
- Floor schematic is plain SVG (`<svg viewBox="0 0 1 1">`) so coords stay resolution-independent; click handlers convert pointer → normalized (0–1) coords.
- New file layout:
  - `src/pages/MapView.tsx` (route container, view state machine)
  - `src/components/map/SitesMap.tsx`, `BuildingsMap.tsx`, `FloorSchematic.tsx`, `LocationPickerDialog.tsx`
  - `src/hooks/useGoogleMaps.ts` (script loader)
  - `supabase/functions/geocode/index.ts`
- Coordinate edit fields validated with Zod (lat −90…90, lng −180…180, normalized 0…1).
- React Query keys: `["sites-map"]`, `["buildings-map", siteId]`, `["floor-schematic", floorId]` — invalidated on edit dialogs save.

## Out of scope (per your answers)

- Real indoor routing / pathfinding.
- Uploaded floor plan images (chose Google Maps + schematic instead).
- Per-user permissions beyond existing Admin / Configurator / Viewer roles.

## Build order

1. Migration: add coordinate columns.
2. Link Google Maps connector + add script loader.
3. `MapView` page + Sites map.
4. Edit dialog coordinate fields + "Pick on map" picker.
5. Buildings map + floor schematic.
6. Asset placement on floor + unplaced-assets panel.
7. Dashboard tile + nav entry.
8. End-to-end smoke test against a seeded site/building/floor.
