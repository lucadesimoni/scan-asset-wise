import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, Package, QrCode } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AssetsManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole('admin') && !hasRole('configurator')) {
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b border-border shadow-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Button variant="outline" onClick={() => navigate('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <Button className="bg-gradient-primary">
            <Plus className="mr-2 h-4 w-4" />
            Create Asset
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Asset Management</h1>
          <p className="text-muted-foreground">
            Create, manage, and generate QR codes for your assets
          </p>
        </div>

        <div className="grid gap-6">
          <Card className="shadow-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Asset Creation Workflow</CardTitle>
                  <CardDescription>
                    Follow these steps to create and label your assets
                  </CardDescription>
                </div>
                <Package className="h-10 w-10 text-primary" />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Select Location</h3>
                  <p className="text-sm text-muted-foreground">
                    Choose the enterprise, site, building, floor, and area where the asset is located
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Define Asset Type</h3>
                  <p className="text-sm text-muted-foreground">
                    Select the asset class and subclass to inherit default services
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Enter Details</h3>
                  <p className="text-sm text-muted-foreground">
                    Provide asset name, description, and any custom metadata
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  4
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Generate QR Code</h3>
                  <p className="text-sm text-muted-foreground">
                    Automatically generate a unique QR code linking to the asset's information page
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  5
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Print & Apply</h3>
                  <p className="text-sm text-muted-foreground">
                    Print the QR code label and affix it to the physical asset
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>QR Code Features</CardTitle>
                  <CardDescription>What happens when someone scans an asset QR code</CardDescription>
                </div>
                <QrCode className="h-10 w-10 text-accent" />
              </div>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span>Instant access to asset details including name, type, and location</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span>View all inherited and custom services for the asset</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span>One-click access to maintenance portals and documentation</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span>Mobile-optimized interface for on-site access</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span>No authentication required for viewing basic asset information</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AssetsManagement;
