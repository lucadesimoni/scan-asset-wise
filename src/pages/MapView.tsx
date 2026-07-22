import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Building2, MapPin, Loader2, Pencil, X, Crosshair } from "lucide-react";
import { OsmMap, type OsmMarker } from "@/components/map/OsmMap";
import { FloorSchematic, type FloorArea, type FloorAsset } from "@/components/map/FloorSchematic";
import { LocationRequestButton } from "@/components/map/LocationRequestButton";
import { toast } from "sonner";

type View = "sites" | "buildings" | "floor";

const MapView = () => {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const qc = useQueryClient();
  const canEdit = hasRole("admin") || hasRole("configurator");

  const [view, setView] = useState<View>("sites");
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);

  const [pickerMode, setPickerMode] = useState<null | "site" | "building" | "asset">(null);
  const [pickerTargetId, setPickerTargetId] = useState<string | null>(null);
  const [mapFocus, setMapFocus] = useState<{ lat: number; lng: number; zoom?: number; nonce: number } | null>(null);

  // ---- Sites ----
  const sitesQ = useQuery({
    queryKey: ["map-sites"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sites")
        .select("id, name, address, latitude, longitude")
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // ---- Buildings for site ----
  const buildingsQ = useQuery({
    queryKey: ["map-buildings", selectedSiteId],
    enabled: !!selectedSiteId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("buildings")
        .select("id, name, latitude, longitude, site_id")
        .eq("site_id", selectedSiteId!)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // ---- Floors for building ----
  const floorsQ = useQuery({
    queryKey: ["map-floors", selectedBuildingId],
    enabled: !!selectedBuildingId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("floors")
        .select("id, name, building_id, width_m, height_m")
        .eq("building_id", selectedBuildingId!)
        .order("name");
      if (error) throw error;
      return data;
    },
  });

  // ---- Floor detail (areas + assets + defects) ----
  const floorDetailQ = useQuery({
    queryKey: ["map-floor-detail", selectedFloorId],
    enabled: !!selectedFloorId,
    queryFn: async () => {
      const [areasRes, assetsRes] = await Promise.all([
        supabase
          .from("areas")
          .select("id, name, x, y, width, height")
          .eq("floor_id", selectedFloorId!),
        supabase
          .from("assets")
          .select("id, uid, name, floor_x, floor_y, area_id, areas!inner(floor_id)")
          .eq("areas.floor_id", selectedFloorId!),
      ]);
      if (areasRes.error) throw areasRes.error;
      if (assetsRes.error) throw assetsRes.error;

      const assetIds = (assetsRes.data || []).map((a: any) => a.id);
      let defectCounts = new Map<string, number>();
      let ratingMap = new Map<string, number>();
      if (assetIds.length > 0) {
        const [defectsRes, ratingsRes] = await Promise.all([
          supabase
            .from("service_defects")
            .select("asset_id")
            .in("asset_id", assetIds)
            .eq("status", "open"),
          supabase.from("service_feedback").select("asset_id, rating").in("asset_id", assetIds),
        ]);
        (defectsRes.data || []).forEach((d: any) => {
          defectCounts.set(d.asset_id, (defectCounts.get(d.asset_id) || 0) + 1);
        });
        const ratingAgg = new Map<string, { total: number; count: number }>();
        (ratingsRes.data || []).forEach((r: any) => {
          const cur = ratingAgg.get(r.asset_id) || { total: 0, count: 0 };
          ratingAgg.set(r.asset_id, { total: cur.total + r.rating, count: cur.count + 1 });
        });
        ratingAgg.forEach((v, k) => ratingMap.set(k, v.total / v.count));
      }

      return {
        areas: areasRes.data || [],
        assets: (assetsRes.data || []).map((a: any) => ({
          id: a.id,
          uid: a.uid,
          name: a.name,
          floor_x: a.floor_x,
          floor_y: a.floor_y,
          hasDefects: (defectCounts.get(a.id) || 0) > 0,
          rating: ratingMap.get(a.id) ?? null,
        })) as FloorAsset[],
      };
    },
  });

  // ---- Mutations ----
  const updateSiteCoords = useMutation({
    mutationFn: async (v: { id: string; lat: number; lng: number }) => {
      const { error } = await supabase
        .from("sites")
        .update({ latitude: v.lat, longitude: v.lng })
        .eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Site location updated");
      qc.invalidateQueries({ queryKey: ["map-sites"] });
      setPickerMode(null);
      setPickerTargetId(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateBuildingCoords = useMutation({
    mutationFn: async (v: { id: string; lat: number; lng: number }) => {
      const { error } = await supabase
        .from("buildings")
        .update({ latitude: v.lat, longitude: v.lng })
        .eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Building location updated");
      qc.invalidateQueries({ queryKey: ["map-buildings", selectedSiteId] });
      setPickerMode(null);
      setPickerTargetId(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const updateAssetCoords = useMutation({
    mutationFn: async (v: { id: string; x: number; y: number }) => {
      const { error } = await supabase
        .from("assets")
        .update({ floor_x: v.x, floor_y: v.y })
        .eq("id", v.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Asset placed");
      qc.invalidateQueries({ queryKey: ["map-floor-detail", selectedFloorId] });
      setPickerMode(null);
      setPickerTargetId(null);
    },
    onError: (e: any) => toast.error(e.message),
  });

  // ---- Derived data ----
  const siteMarkers: OsmMarker[] = useMemo(() => {
    if (!sitesQ.data) return [];
    return sitesQ.data
      .filter((s: any) => s.latitude != null && s.longitude != null)
      .map((s: any) => ({
        id: s.id,
        lat: Number(s.latitude),
        lng: Number(s.longitude),
        label: s.name,
        description: s.address,
        color: "primary" as const,
        onClick: () => {
          setSelectedSiteId(s.id);
          setView("buildings");
        },
      }));
  }, [sitesQ.data]);

  const unplacedSites = useMemo(
    () => (sitesQ.data || []).filter((s: any) => s.latitude == null || s.longitude == null),
    [sitesQ.data]
  );

  const buildingMarkers: OsmMarker[] = useMemo(() => {
    if (!buildingsQ.data) return [];
    return buildingsQ.data
      .filter((b: any) => b.latitude != null && b.longitude != null)
      .map((b: any) => ({
        id: b.id,
        lat: Number(b.latitude),
        lng: Number(b.longitude),
        label: b.name,
        color: "accent" as const,
        onClick: () => {
          setSelectedBuildingId(b.id);
          setSelectedFloorId(null);
        },
      }));
  }, [buildingsQ.data]);

  const unplacedBuildings = useMemo(
    () => (buildingsQ.data || []).filter((b: any) => b.latitude == null || b.longitude == null),
    [buildingsQ.data]
  );

  const selectedSite = sitesQ.data?.find((s: any) => s.id === selectedSiteId);
  const selectedBuilding = buildingsQ.data?.find((b: any) => b.id === selectedBuildingId);

  // Auto-select first floor when building changes
  useEffect(() => {
    if (floorsQ.data && floorsQ.data.length > 0 && !selectedFloorId) {
      setSelectedFloorId(floorsQ.data[0].id);
    }
  }, [floorsQ.data, selectedFloorId]);

  // ---- Handlers ----
  const handleMapClick = (lat: number, lng: number) => {
    if (!pickerMode || !pickerTargetId) return;
    if (pickerMode === "site") updateSiteCoords.mutate({ id: pickerTargetId, lat, lng });
    if (pickerMode === "building") updateBuildingCoords.mutate({ id: pickerTargetId, lat, lng });
  };

  const handleFloorClick = (x: number, y: number) => {
    if (pickerMode === "asset" && pickerTargetId) {
      updateAssetCoords.mutate({ id: pickerTargetId, x, y });
    }
  };

  const startPick = (mode: "site" | "building" | "asset", id: string) => {
    setPickerMode(mode);
    setPickerTargetId(id);
    toast.info(mode === "asset" ? "Click on the floor to place" : "Click on the map to set location");
  };

  const cancelPick = () => {
    setPickerMode(null);
    setPickerTargetId(null);
  };

  // ---- Render ----
  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b border-border shadow-card sticky top-0 z-20">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
              <ArrowLeft className="h-4 w-4 mr-1" />
              Dashboard
            </Button>
            <div className="flex items-center gap-2 text-sm">
              <button
                className={`hover:underline ${view === "sites" ? "font-semibold text-primary" : "text-muted-foreground"}`}
                onClick={() => {
                  setView("sites");
                  setSelectedSiteId(null);
                  setSelectedBuildingId(null);
                  setSelectedFloorId(null);
                  cancelPick();
                }}
              >
                Sites
              </button>
              {selectedSite && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <button
                    className={`hover:underline ${view === "buildings" ? "font-semibold text-primary" : "text-muted-foreground"}`}
                    onClick={() => {
                      setView("buildings");
                      setSelectedBuildingId(null);
                      setSelectedFloorId(null);
                      cancelPick();
                    }}
                  >
                    {(selectedSite as any).name}
                  </button>
                </>
              )}
              {selectedBuilding && (
                <>
                  <span className="text-muted-foreground">/</span>
                  <button
                    className={`hover:underline ${view === "floor" ? "font-semibold text-primary" : "text-muted-foreground"}`}
                    onClick={() => setView("floor")}
                  >
                    {(selectedBuilding as any).name}
                  </button>
                </>
              )}
            </div>
          </div>

          {pickerMode && (
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="flex items-center gap-1">
                <Crosshair className="h-3 w-3" />
                Picker active: {pickerMode}
              </Badge>
              <Button size="sm" variant="ghost" onClick={cancelPick}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-4">
        {/* SITES VIEW */}
        {view === "sites" && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  Sites
                </CardTitle>
                <CardDescription>
                  {sitesQ.isLoading
                    ? "Loading…"
                    : siteMarkers.length === 0
                      ? "No sites on the map yet. Add coordinates below."
                      : `Click a marker to drill into its buildings. ${siteMarkers.length} placed.`}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <LocationRequestButton
                  onLocated={(lat, lng) =>
                    setMapFocus({ lat, lng, zoom: 13, nonce: Date.now() })
                  }
                />
                <OsmMap
                  markers={siteMarkers}
                  onMapClick={pickerMode === "site" ? handleMapClick : undefined}
                  pickerMode={pickerMode === "site"}
                  focus={mapFocus}
                />
              </CardContent>
            </Card>

            {canEdit && unplacedSites.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Sites without a location</CardTitle>
                  <CardDescription>Click "Pick on map" then click the map.</CardDescription>
                </CardHeader>
                <CardContent>
                  <UnplacedList
                    items={unplacedSites.map((s: any) => ({
                      id: s.id,
                      name: s.name,
                      subtitle: s.address,
                    }))}
                    onPick={(id) => startPick("site", id)}
                    onManual={(id, lat, lng) =>
                      updateSiteCoords.mutate({ id, lat, lng })
                    }
                    isPickingId={pickerMode === "site" ? pickerTargetId : null}
                  />
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* BUILDINGS VIEW */}
        {view === "buildings" && selectedSite && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5" />
                  Buildings of {(selectedSite as any).name}
                </CardTitle>
                <CardDescription>
                  {buildingsQ.isLoading
                    ? "Loading…"
                    : buildingMarkers.length === 0
                      ? "No buildings placed yet."
                      : "Click a marker to view its floors."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <OsmMap
                  markers={[
                    ...((selectedSite as any).latitude != null
                      ? [
                          {
                            id: `site-${(selectedSite as any).id}`,
                            lat: Number((selectedSite as any).latitude),
                            lng: Number((selectedSite as any).longitude),
                            label: (selectedSite as any).name,
                            color: "primary" as const,
                          },
                        ]
                      : []),
                    ...buildingMarkers,
                  ]}
                  onMapClick={pickerMode === "building" ? handleMapClick : undefined}
                  pickerMode={pickerMode === "building"}
                />
              </CardContent>
            </Card>

            {selectedBuildingId && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    {(buildingsQ.data?.find((b: any) => b.id === selectedBuildingId) as any)?.name}
                  </CardTitle>
                  <CardDescription>Choose a floor to inspect its layout.</CardDescription>
                </CardHeader>
                <CardContent>
                  {floorsQ.data && floorsQ.data.length > 0 ? (
                    <div className="flex items-center gap-3">
                      <Select
                        value={selectedFloorId ?? undefined}
                        onValueChange={(v) => setSelectedFloorId(v)}
                      >
                        <SelectTrigger className="w-[260px]">
                          <SelectValue placeholder="Pick a floor" />
                        </SelectTrigger>
                        <SelectContent>
                          {floorsQ.data.map((f: any) => (
                            <SelectItem key={f.id} value={f.id}>
                              {f.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button onClick={() => setView("floor")} disabled={!selectedFloorId}>
                        Open floor view
                      </Button>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">No floors defined for this building.</p>
                  )}
                </CardContent>
              </Card>
            )}

            {canEdit && unplacedBuildings.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Buildings without a location</CardTitle>
                </CardHeader>
                <CardContent>
                  <UnplacedList
                    items={unplacedBuildings.map((b: any) => ({ id: b.id, name: b.name }))}
                    onPick={(id) => startPick("building", id)}
                    onManual={(id, lat, lng) =>
                      updateBuildingCoords.mutate({ id, lat, lng })
                    }
                    isPickingId={pickerMode === "building" ? pickerTargetId : null}
                  />
                </CardContent>
              </Card>
            )}
          </>
        )}

        {/* FLOOR VIEW */}
        {view === "floor" && selectedFloorId && (
          <FloorPanel
            floorId={selectedFloorId}
            floors={floorsQ.data || []}
            onFloorChange={setSelectedFloorId}
            detail={floorDetailQ.data}
            isLoading={floorDetailQ.isLoading}
            onAssetClick={(a) => navigate(`/asset/${a.uid}`)}
            onCanvasClick={handleFloorClick}
            pickerMode={pickerMode === "asset"}
            pickerTargetId={pickerMode === "asset" ? pickerTargetId : null}
            canEdit={canEdit}
            onStartAssetPick={(id) => startPick("asset", id)}
            onCancelPick={cancelPick}
          />
        )}
      </main>
    </div>
  );
};

// ---- Sub-components ----

function UnplacedList({
  items,
  onPick,
  onManual,
  isPickingId,
}: {
  items: { id: string; name: string; subtitle?: string }[];
  onPick: (id: string) => void;
  onManual: (id: string, lat: number, lng: number) => void;
  isPickingId: string | null;
}) {
  return (
    <div className="space-y-2">
      {items.map((it) => (
        <ManualRow
          key={it.id}
          item={it}
          onPick={() => onPick(it.id)}
          onManual={(lat, lng) => onManual(it.id, lat, lng)}
          isPicking={isPickingId === it.id}
        />
      ))}
    </div>
  );
}

function ManualRow({
  item,
  onPick,
  onManual,
  isPicking,
}: {
  item: { id: string; name: string; subtitle?: string };
  onPick: () => void;
  onManual: (lat: number, lng: number) => void;
  isPicking: boolean;
}) {
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const save = () => {
    const la = parseFloat(lat),
      ln = parseFloat(lng);
    if (Number.isNaN(la) || Number.isNaN(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) {
      toast.error("Invalid coordinates");
      return;
    }
    onManual(la, ln);
    setLat("");
    setLng("");
  };
  return (
    <div className="flex items-center gap-2 flex-wrap p-2 rounded-md border border-border bg-background">
      <div className="flex-1 min-w-[160px]">
        <div className="font-medium text-sm">{item.name}</div>
        {item.subtitle && <div className="text-xs text-muted-foreground">{item.subtitle}</div>}
      </div>
      <Input
        type="number"
        step="0.000001"
        placeholder="Lat"
        value={lat}
        onChange={(e) => setLat(e.target.value)}
        className="w-28 h-8"
      />
      <Input
        type="number"
        step="0.000001"
        placeholder="Lng"
        value={lng}
        onChange={(e) => setLng(e.target.value)}
        className="w-28 h-8"
      />
      <Button size="sm" variant="outline" onClick={save} disabled={!lat || !lng}>
        Save
      </Button>
      <Button size="sm" variant={isPicking ? "default" : "secondary"} onClick={onPick}>
        <Crosshair className="h-3 w-3 mr-1" />
        {isPicking ? "Picking…" : "Pick on map"}
      </Button>
    </div>
  );
}

function FloorPanel({
  floorId,
  floors,
  onFloorChange,
  detail,
  isLoading,
  onAssetClick,
  onCanvasClick,
  pickerMode,
  pickerTargetId,
  canEdit,
  onStartAssetPick,
  onCancelPick,
}: {
  floorId: string;
  floors: any[];
  onFloorChange: (id: string) => void;
  detail?: { areas: FloorArea[]; assets: FloorAsset[] };
  isLoading: boolean;
  onAssetClick: (a: FloorAsset) => void;
  onCanvasClick: (x: number, y: number) => void;
  pickerMode: boolean;
  pickerTargetId: string | null;
  canEdit: boolean;
  onStartAssetPick: (id: string) => void;
  onCancelPick: () => void;
}) {
  const currentFloor = floors.find((f) => f.id === floorId);
  const placedAssets = (detail?.assets || []).filter((a) => a.floor_x !== null && a.floor_y !== null);
  const unplacedAssets = (detail?.assets || []).filter((a) => a.floor_x === null || a.floor_y === null);

  return (
    <div className="grid lg:grid-cols-[1fr,320px] gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">{currentFloor?.name ?? "Floor"}</CardTitle>
            <CardDescription>
              {placedAssets.length} placed · {unplacedAssets.length} unplaced
            </CardDescription>
          </div>
          {floors.length > 1 && (
            <Select value={floorId} onValueChange={onFloorChange}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {floors.map((f) => (
                  <SelectItem key={f.id} value={f.id}>
                    {f.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="h-[600px] flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <FloorSchematic
              areas={detail?.areas || []}
              assets={detail?.assets || []}
              onAssetClick={pickerMode ? undefined : onAssetClick}
              onCanvasClick={pickerMode ? onCanvasClick : undefined}
              pickerMode={pickerMode}
              highlightAssetId={pickerTargetId ?? undefined}
            />
          )}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Legend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <LegendDot color="hsl(var(--primary))" label="Asset (normal)" />
            <LegendDot color="hsl(45 93% 47%)" label="Asset with feedback" />
            <LegendDot color="hsl(var(--destructive))" label="Asset with open defects" />
            <div className="flex items-center gap-2 mt-2">
              <div className="w-4 h-3 border border-primary/50 bg-primary/10" />
              <span>Area</span>
            </div>
          </CardContent>
        </Card>

        {canEdit && unplacedAssets.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Unplaced assets ({unplacedAssets.length})</CardTitle>
              <CardDescription className="text-xs">
                Click "Place", then tap the floor to set the spot.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[400px] overflow-y-auto">
              {unplacedAssets.map((a) => {
                const picking = pickerTargetId === a.id && pickerMode;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 p-2 rounded border border-border bg-background"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{a.name}</div>
                      <div className="text-xs text-muted-foreground truncate">{a.uid}</div>
                    </div>
                    <Button
                      size="sm"
                      variant={picking ? "default" : "secondary"}
                      onClick={() => (picking ? onCancelPick() : onStartAssetPick(a.id))}
                    >
                      {picking ? "Cancel" : "Place"}
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}

        {canEdit && placedAssets.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Placed assets</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-[300px] overflow-y-auto">
              {placedAssets.map((a) => {
                const picking = pickerTargetId === a.id && pickerMode;
                return (
                  <div
                    key={a.id}
                    className="flex items-center justify-between gap-2 p-2 rounded border border-border bg-background"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{a.name}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {a.floor_x?.toFixed(2)}, {a.floor_y?.toFixed(2)}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant={picking ? "default" : "ghost"}
                      onClick={() => (picking ? onCancelPick() : onStartAssetPick(a.id))}
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-3 h-3 rounded-full border border-white" style={{ background: color }} />
      <span>{label}</span>
    </div>
  );
}

export default MapView;
