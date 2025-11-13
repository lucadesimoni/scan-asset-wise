import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Building, MapPin, Building2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const HierarchyManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole('admin') && !hasRole('configurator')) {
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b border-border shadow-card">
        <div className="container mx-auto px-4 py-4">
          <Button variant="outline" onClick={() => navigate('/')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Company Hierarchy</h1>
          <p className="text-muted-foreground">
            Manage your organizational structure from enterprises down to specific areas
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="shadow-card">
            <CardHeader>
              <Building2 className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Enterprises</CardTitle>
              <CardDescription>Manage top-level enterprise organizations</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Manage Enterprises</Button>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <Building className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Sites & Buildings</CardTitle>
              <CardDescription>Add and organize physical locations</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Manage Sites</Button>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <MapPin className="h-10 w-10 text-primary mb-2" />
              <CardTitle>Floors & Areas</CardTitle>
              <CardDescription>Define detailed location breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full">Manage Areas</Button>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-8 shadow-card">
          <CardHeader>
            <CardTitle>Quick Start Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                1
              </div>
              <div>
                <h3 className="font-semibold mb-1">Create Enterprise</h3>
                <p className="text-sm text-muted-foreground">
                  Start by creating your main enterprise or organization
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                2
              </div>
              <div>
                <h3 className="font-semibold mb-1">Add Sites & Buildings</h3>
                <p className="text-sm text-muted-foreground">
                  Define your physical locations with addresses and details
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                3
              </div>
              <div>
                <h3 className="font-semibold mb-1">Organize Floors & Areas</h3>
                <p className="text-sm text-muted-foreground">
                  Break down buildings into floors and specific areas for precise asset placement
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default HierarchyManagement;
