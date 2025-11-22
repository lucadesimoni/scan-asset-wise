import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { QrCode, Search, ArrowLeft, Camera, X } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useToast } from '@/hooks/use-toast';

const ScanAsset = () => {
  const [uid, setUid] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scannerError, setScannerError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrReaderRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isScanning) {
      initializeScanner();
    }
  }, [isScanning]);

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  const startScanner = () => {
    setScannerError(null);
    setIsScanning(true);
  };

  const initializeScanner = async () => {
    try {
      // Stop any existing scanner first
      if (scannerRef.current) {
        try {
          if (scannerRef.current.isScanning) {
            await scannerRef.current.stop();
          }
          scannerRef.current.clear();
        } catch (e) {
          console.log('Clearing previous scanner:', e);
        }
      }

      // Wait a bit for DOM to be ready
      await new Promise(resolve => setTimeout(resolve, 100));

      // Create new scanner instance
      scannerRef.current = new Html5Qrcode("qr-reader");

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0,
      };

      // Let the browser ask the user to select which camera to use
      // This prevents the wrong camera from opening on devices like iPhone
      await scannerRef.current.start(
        { facingMode: { ideal: "environment" } },
        config,
        (decodedText) => {
          handleScanSuccess(decodedText);
        },
        () => {
          // Scan error (happens frequently during scanning, ignore)
        }
      );
    } catch (error: any) {
      console.error('Scanner error:', error);
      let errorMessage = 'Failed to start camera. ';
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage += 'Camera permission was denied. Please enable camera access in your browser settings and reload the page.';
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage += 'No camera found on this device.';
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage += 'Camera is already in use. Please close other apps using the camera and try again.';
      } else if (error.message && error.message.includes('OverconstrainedError')) {
        errorMessage += 'Your device camera is not compatible. Try using the manual entry option.';
      } else {
        errorMessage += error.message || 'Please ensure camera permissions are granted and try again.';
      }
      
      setScannerError(errorMessage);
      setIsScanning(false);
      
      // Clean up on error
      if (scannerRef.current) {
        try {
          scannerRef.current.clear();
        } catch (e) {
          console.log('Error clearing scanner:', e);
        }
      }
    }
  };

  const stopScanner = async () => {
    try {
      if (scannerRef.current) {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
        scannerRef.current = null;
      }
      setIsScanning(false);
    } catch (error) {
      console.error('Error stopping scanner:', error);
      setIsScanning(false);
    }
  };

  const handleScanSuccess = async (decodedText: string) => {
    await stopScanner();
    
    // Extract UID from the scanned URL
    const match = decodedText.match(/\/asset\/([^/?]+)/);
    
    if (match && match[1]) {
      const scannedUid = match[1];
      toast({ 
        title: 'QR Code scanned successfully',
        description: `Asset UID: ${scannedUid}`
      });
      navigate(`/asset/${scannedUid}`);
    } else {
      toast({ 
        title: 'QR Code scanned',
        description: 'Navigating to asset...'
      });
      navigate(`/asset/${decodedText}`);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uid.trim()) {
      navigate(`/asset/${uid.trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="w-full">
        <Button
          variant="outline"
          onClick={() => navigate('/')}
          className="m-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card className="shadow-elevated rounded-none border-x-0">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-accent rounded-lg">
                <QrCode className="h-12 w-12 text-accent-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl">Scan Asset QR Code</CardTitle>
            <CardDescription>
              Use your camera to scan or manually enter the asset UID
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="scan" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="scan">
                  <Camera className="mr-2 h-4 w-4" />
                  Camera Scan
                </TabsTrigger>
                <TabsTrigger value="manual">
                  <Search className="mr-2 h-4 w-4" />
                  Manual Entry
                </TabsTrigger>
              </TabsList>

              <TabsContent value="scan" className="space-y-4">
                <div className="space-y-4">
                  {!isScanning ? (
                    <div className="space-y-4">
                      <Button 
                        onClick={startScanner} 
                        className="w-full"
                        size="lg"
                      >
                        <Camera className="mr-2 h-5 w-5" />
                        Start Camera Scanner
                      </Button>
                      
                      {scannerError && (
                        <div className="p-4 bg-destructive/10 text-destructive rounded-lg text-sm">
                          {scannerError}
                        </div>
                      )}
                      
                      <div className="p-4 bg-muted rounded-lg">
                        <h3 className="font-semibold mb-2 text-sm">Camera Permissions</h3>
                        <p className="text-sm text-muted-foreground">
                          You'll be asked to allow camera access. This is required to scan QR codes.
                          Your privacy is protected - no images are stored.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div 
                        id="qr-reader" 
                        ref={qrReaderRef}
                        className="rounded-lg overflow-hidden border-2 border-primary"
                      />
                      
                      <Button 
                        onClick={stopScanner} 
                        variant="destructive"
                        className="w-full"
                      >
                        <X className="mr-2 h-4 w-4" />
                        Stop Scanner
                      </Button>
                      
                      <div className="p-4 bg-primary/10 rounded-lg text-center">
                        <p className="text-sm font-medium">
                          Position the QR code within the frame
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          The scanner will automatically detect and read the code
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="manual" className="space-y-4">
                <form onSubmit={handleManualSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="uid">Asset UID</Label>
                    <Input
                      id="uid"
                      type="text"
                      placeholder="Enter asset UID..."
                      value={uid}
                      onChange={(e) => setUid(e.target.value)}
                      required
                    />
                    <p className="text-xs text-muted-foreground">
                      The UID can be found on the asset's QR code label
                    </p>
                  </div>
                  <Button type="submit" className="w-full">
                    <Search className="mr-2 h-4 w-4" />
                    View Asset
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold mb-2 text-sm">How it works</h3>
              <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Point your camera at the asset's QR code</li>
                <li>The scanner will automatically detect and read it</li>
                <li>You'll be taken to the asset's detail page</li>
                <li>View location, services, and documentation</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ScanAsset;
