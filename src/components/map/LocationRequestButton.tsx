import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Locate, Loader2, MapPin } from "lucide-react";
import { toast } from "sonner";

interface Props {
  onLocated: (lat: number, lng: number, source: "geolocation" | "manual") => void;
}

type Status = "idle" | "requesting" | "denied" | "unavailable" | "error";

export function LocationRequestButton({ onLocated }: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [manualOpen, setManualOpen] = useState(false);
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const request = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatus("unavailable");
      setErrMsg("Geolocation is not supported by this browser.");
      setManualOpen(true);
      return;
    }
    setStatus("requesting");
    setErrMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setStatus("idle");
        onLocated(pos.coords.latitude, pos.coords.longitude, "geolocation");
        toast.success("Centered on your current location");
      },
      (err) => {
        let msg = "Could not determine your location.";
        let next: Status = "error";
        if (err.code === err.PERMISSION_DENIED) {
          msg = "Location permission was denied. Enter coordinates manually.";
          next = "denied";
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          msg = "Your position is currently unavailable. Enter coordinates manually.";
          next = "unavailable";
        } else if (err.code === err.TIMEOUT) {
          msg = "Location request timed out. Enter coordinates manually.";
        }
        setStatus(next);
        setErrMsg(msg);
        setManualOpen(true);
        toast.error(msg);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const submitManual = () => {
    const la = Number(lat);
    const ln = Number(lng);
    if (!Number.isFinite(la) || la < -90 || la > 90) {
      toast.error("Latitude must be between -90 and 90");
      return;
    }
    if (!Number.isFinite(ln) || ln < -180 || ln > 180) {
      toast.error("Longitude must be between -180 and 180");
      return;
    }
    onLocated(la, ln, "manual");
    setManualOpen(false);
    setLat("");
    setLng("");
  };

  return (
    <>
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={request}
          disabled={status === "requesting"}
        >
          {status === "requesting" ? (
            <Loader2 className="h-4 w-4 mr-1 animate-spin" aria-hidden="true" />
          ) : (
            <Locate className="h-4 w-4 mr-1" aria-hidden="true" />
          )}
          {status === "requesting" ? "Locating…" : "Use my location"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            setErrMsg(null);
            setManualOpen(true);
          }}
        >
          <MapPin className="h-4 w-4 mr-1" aria-hidden="true" />
          Set location manually
        </Button>
      </div>

      <Dialog open={manualOpen} onOpenChange={setManualOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Set location manually</DialogTitle>
            <DialogDescription>
              {errMsg ?? "Enter latitude and longitude to center the map."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="manual-lat">Latitude</Label>
              <Input
                id="manual-lat"
                inputMode="decimal"
                placeholder="e.g. 52.5200"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="manual-lng">Longitude</Label>
              <Input
                id="manual-lng"
                inputMode="decimal"
                placeholder="e.g. 13.4050"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setManualOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitManual}>Center map</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
