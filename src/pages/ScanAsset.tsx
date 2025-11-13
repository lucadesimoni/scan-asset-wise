import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { QrCode, Search, ArrowLeft } from 'lucide-react';

const ScanAsset = () => {
  const [uid, setUid] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (uid.trim()) {
      navigate(`/asset/${uid.trim()}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-subtle p-4">
      <div className="container mx-auto max-w-2xl">
        <Button
          variant="outline"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card className="shadow-elevated">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 bg-accent rounded-lg">
                <QrCode className="h-12 w-12 text-accent-foreground" />
              </div>
            </div>
            <CardTitle className="text-2xl">View Asset Information</CardTitle>
            <CardDescription>
              Enter an asset UID to view its details and available services
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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

            <div className="mt-8 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold mb-2 text-sm">How to use QR codes</h3>
              <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Scan the QR code on the asset using your phone camera</li>
                <li>Or manually enter the UID shown on the label</li>
                <li>View asset details, location, and available services</li>
                <li>Access maintenance portals and documentation</li>
              </ol>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ScanAsset;
