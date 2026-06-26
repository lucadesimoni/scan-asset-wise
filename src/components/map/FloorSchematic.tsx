import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

export interface FloorArea {
  id: string;
  name: string;
  x: number | null;
  y: number | null;
  width: number | null;
  height: number | null;
}

export interface FloorAsset {
  id: string;
  uid: string;
  name: string;
  floor_x: number | null;
  floor_y: number | null;
  hasDefects?: boolean;
  rating?: number | null;
}

interface FloorSchematicProps {
  areas: FloorArea[];
  assets: FloorAsset[];
  onAssetClick?: (asset: FloorAsset) => void;
  onCanvasClick?: (x: number, y: number) => void;
  pickerMode?: boolean;
  highlightAssetId?: string;
  height?: string;
}

export function FloorSchematic({
  areas,
  assets,
  onAssetClick,
  onCanvasClick,
  pickerMode = false,
  highlightAssetId,
  height = "600px",
}: FloorSchematicProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverAsset, setHoverAsset] = useState<FloorAsset | null>(null);

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onCanvasClick || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onCanvasClick(Math.max(0, Math.min(1, x)), Math.max(0, Math.min(1, y)));
  };

  const placedAreas = areas.filter(
    (a) => a.x !== null && a.y !== null && a.width !== null && a.height !== null
  );
  const placedAssets = assets.filter((a) => a.floor_x !== null && a.floor_y !== null);

  return (
    <div
      className="relative bg-muted/30 rounded-md border border-border overflow-hidden"
      style={{ height }}
    >
      <svg
        ref={svgRef}
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        className={cn("w-full h-full", pickerMode && "cursor-crosshair")}
        onClick={handleClick}
      >
        {/* Grid background */}
        <defs>
          <pattern id="grid" width="0.05" height="0.05" patternUnits="userSpaceOnUse">
            <path d="M 0.05 0 L 0 0 0 0.05" fill="none" stroke="hsl(var(--border))" strokeWidth="0.001" />
          </pattern>
        </defs>
        <rect width="1" height="1" fill="url(#grid)" />

        {/* Areas */}
        {placedAreas.map((area) => (
          <g key={area.id}>
            <rect
              x={area.x!}
              y={area.y!}
              width={area.width!}
              height={area.height!}
              fill="hsl(var(--primary) / 0.08)"
              stroke="hsl(var(--primary) / 0.5)"
              strokeWidth="0.002"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}

        {/* Asset pins */}
        {placedAssets.map((asset) => {
          const color = asset.hasDefects
            ? "hsl(var(--destructive))"
            : asset.rating
              ? "hsl(45 93% 47%)"
              : "hsl(var(--primary))";
          const isHighlight = asset.id === highlightAssetId;
          return (
            <g
              key={asset.id}
              transform={`translate(${asset.floor_x}, ${asset.floor_y})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onAssetClick?.(asset);
              }}
              onMouseEnter={() => setHoverAsset(asset)}
              onMouseLeave={() => setHoverAsset(null)}
            >
              <circle
                r="0.012"
                fill={color}
                stroke="white"
                strokeWidth="0.003"
                vectorEffect="non-scaling-stroke"
              />
              {isHighlight && (
                <circle
                  r="0.022"
                  fill="none"
                  stroke={color}
                  strokeWidth="0.004"
                  vectorEffect="non-scaling-stroke"
                  opacity="0.6"
                >
                  <animate attributeName="r" values="0.012;0.03;0.012" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {/* Area labels (HTML overlay so text stays readable) */}
      {placedAreas.map((area) => (
        <div
          key={`label-${area.id}`}
          className="absolute text-xs font-medium text-foreground/70 pointer-events-none"
          style={{
            left: `${(area.x! + area.width! / 2) * 100}%`,
            top: `${(area.y! + area.height! / 2) * 100}%`,
            transform: "translate(-50%, -50%)",
          }}
        >
          {area.name}
        </div>
      ))}

      {/* Hover tooltip */}
      {hoverAsset && hoverAsset.floor_x !== null && hoverAsset.floor_y !== null && (
        <div
          className="absolute bg-popover text-popover-foreground border border-border rounded-md shadow-lg px-3 py-2 text-xs pointer-events-none z-10"
          style={{
            left: `${hoverAsset.floor_x * 100}%`,
            top: `${hoverAsset.floor_y * 100}%`,
            transform: "translate(-50%, calc(-100% - 12px))",
          }}
        >
          <div className="font-semibold">{hoverAsset.name}</div>
          <div className="text-muted-foreground">{hoverAsset.uid}</div>
        </div>
      )}
    </div>
  );
}
