import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, Layers } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AssetClassesManagement = () => {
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
            Create Asset Class
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Asset Classes</h1>
          <p className="text-muted-foreground">
            Define asset types and their default services
          </p>
        </div>

        <Card className="shadow-card mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>About Asset Classes</CardTitle>
                <CardDescription>How asset classification works in SmartAsset Manager</CardDescription>
              </div>
              <Layers className="h-10 w-10 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Asset Class Hierarchy</h3>
              <p className="text-sm text-muted-foreground mb-3">
                Asset classes allow you to organize assets into categories and define default services
                that automatically apply to all assets of that type.
              </p>
              <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
                <p><strong>Asset Class</strong> (e.g., "HVAC Equipment")</p>
                <p className="pl-4">└─ <strong>Subclass</strong> (e.g., "Air Conditioning Unit")</p>
                <p className="pl-8">└─ <strong>Individual Assets</strong> inherit services from both</p>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Service Inheritance</h3>
              <p className="text-sm text-muted-foreground">
                When you assign services to an asset class or subclass, all assets of that type
                automatically inherit those services. This ensures consistency and reduces manual work.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-2">Example Structure</h3>
              <div className="bg-muted p-4 rounded-lg text-sm space-y-2">
                <p><strong>Class:</strong> HVAC Equipment</p>
                <p className="text-muted-foreground pl-4">Default Services: General HVAC Manual, Maintenance Schedule</p>
                <p className="mt-2"><strong>Subclass:</strong> Air Conditioning Unit</p>
                <p className="text-muted-foreground pl-4">Additional Services: AC Troubleshooting Guide, Refrigerant Specs</p>
                <p className="mt-2"><strong>Asset:</strong> AC-101 (Unit in Building A)</p>
                <p className="text-muted-foreground pl-4">Has all services from both class and subclass</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Getting Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                1
              </div>
              <div>
                <h3 className="font-semibold mb-1">Create Asset Classes</h3>
                <p className="text-sm text-muted-foreground">
                  Define broad categories like "HVAC", "Electrical", "Plumbing", etc.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                2
              </div>
              <div>
                <h3 className="font-semibold mb-1">Add Subclasses</h3>
                <p className="text-sm text-muted-foreground">
                  Break down classes into more specific types
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                3
              </div>
              <div>
                <h3 className="font-semibold mb-1">Assign Default Services</h3>
                <p className="text-sm text-muted-foreground">
                  Link relevant documentation and portals to each class/subclass
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default AssetClassesManagement;
