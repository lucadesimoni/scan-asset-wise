import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, Link2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ServicesManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole('admin')) {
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
            Add Service
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Services Management</h1>
          <p className="text-muted-foreground">
            Define services and external resources available for assets
          </p>
        </div>

        <Card className="shadow-card mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>About Services</CardTitle>
                <CardDescription>How services work in SmartAsset Manager</CardDescription>
              </div>
              <Link2 className="h-10 w-10 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">What are Services?</h3>
              <p className="text-sm text-muted-foreground">
                Services are external links or resources that can be associated with assets. When someone
                scans an asset's QR code, they'll see buttons to quickly access these services.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Common Service Types</h3>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div className="bg-muted p-3 rounded-lg">
                  <p className="font-semibold mb-1">Documentation</p>
                  <p className="text-muted-foreground text-xs">User manuals, technical specs, installation guides</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="font-semibold mb-1">Maintenance Portals</p>
                  <p className="text-muted-foreground text-xs">Service request forms, work order systems</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="font-semibold mb-1">Vendor Information</p>
                  <p className="text-muted-foreground text-xs">Manufacturer websites, supplier contacts</p>
                </div>
                <div className="bg-muted p-3 rounded-lg">
                  <p className="font-semibold mb-1">Training Resources</p>
                  <p className="text-muted-foreground text-xs">Video tutorials, safety procedures</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Service Assignment</h3>
              <p className="text-sm text-muted-foreground mb-2">Services can be assigned in two ways:</p>
              <ul className="text-sm space-y-1 pl-4">
                <li className="flex items-start gap-2">
                  <span className="text-primary font-bold">•</span>
                  <span><strong>Default Services:</strong> Assigned to asset classes/subclasses and inherited by all assets of that type</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-accent font-bold">•</span>
                  <span><strong>Custom Services:</strong> Assigned directly to individual assets for unique requirements</span>
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Service Properties</CardTitle>
            <CardDescription>Information required for each service</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                <div>
                  <p className="font-semibold">Name</p>
                  <p className="text-muted-foreground">A clear, descriptive name for the service</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                <div>
                  <p className="font-semibold">URL</p>
                  <p className="text-muted-foreground">The web address where users will be directed</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                <div>
                  <p className="font-semibold">Description (Optional)</p>
                  <p className="text-muted-foreground">Additional context about what the service provides</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-2 h-2 rounded-full bg-primary mt-2"></div>
                <div>
                  <p className="font-semibold">Icon (Optional)</p>
                  <p className="text-muted-foreground">Visual indicator to help users quickly identify the service type</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ServicesManagement;
