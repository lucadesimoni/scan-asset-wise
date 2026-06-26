import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Building2, Package, Settings, QrCode, LogOut, Search, Map } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AreaSearch } from '@/components/AreaSearch';

const Dashboard = () => {
  const { user, roles, signOut, hasRole } = useAuth();
  const navigate = useNavigate();

  const isAdmin = hasRole('admin');
  const isConfigurator = hasRole('configurator');
  const isViewer = hasRole('viewer') && !isAdmin && !isConfigurator;

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <header className="bg-card border-b border-border shadow-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary rounded-lg">
              <Building2 className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">SmartAsset Manager</h1>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>
          <Button variant="outline" onClick={signOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-foreground mb-2">Welcome back</h2>
          <p className="text-muted-foreground">
            {isAdmin && 'You have full administrative access'}
            {isConfigurator && !isAdmin && 'You can configure assets and generate QR codes'}
            {isViewer && 'Scan QR codes or search for assets by area'}
          </p>
        </div>

        {isViewer ? (
          <div className="space-y-6">
            <div className="grid md:grid-cols-2 gap-6">
              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/scan')}>
                <CardHeader>
                  <QrCode className="h-10 w-10 text-primary mb-2" />
                  <CardTitle>Scan QR Code</CardTitle>
                  <CardDescription>
                    Use your camera to scan asset QR codes
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/search-by-area')}>
                <CardHeader>
                  <Search className="h-10 w-10 text-accent mb-2" />
                  <CardTitle>Search by Area</CardTitle>
                  <CardDescription>
                    Find assets by searching for areas
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/map')}>
                <CardHeader>
                  <Map className="h-10 w-10 text-primary mb-2" />
                  <CardTitle>Map</CardTitle>
                  <CardDescription>
                    Browse sites, buildings and locate assets on floor plans
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(isAdmin || isConfigurator) && (
            <>
              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/hierarchy')}>
                <CardHeader>
                  <Building2 className="h-10 w-10 text-primary mb-2" />
                  <CardTitle>Company Hierarchy</CardTitle>
                  <CardDescription>
                    Manage enterprises, sites, buildings, floors, and areas
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/assets')}>
                <CardHeader>
                  <Package className="h-10 w-10 text-primary mb-2" />
                  <CardTitle>Assets</CardTitle>
                  <CardDescription>
                    Create and manage assets with QR code generation
                  </CardDescription>
                </CardHeader>
              </Card>
            </>
          )}

          {isAdmin && (
            <>
              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/asset-classes')}>
                <CardHeader>
                  <Settings className="h-10 w-10 text-primary mb-2" />
                  <CardTitle>Asset Classes</CardTitle>
                  <CardDescription>
                    Define asset types and default services
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/services')}>
                <CardHeader>
                  <Settings className="h-10 w-10 text-accent mb-2" />
                  <CardTitle>Services</CardTitle>
                  <CardDescription>
                    Manage available services and URLs
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/users')}>
                <CardHeader>
                  <Settings className="h-10 w-10 text-accent mb-2" />
                  <CardTitle>User Management</CardTitle>
                  <CardDescription>
                    Assign roles and manage user permissions
                  </CardDescription>
                </CardHeader>
              </Card>
            </>
          )}

            <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/scan')}>
              <CardHeader>
                <QrCode className="h-10 w-10 text-accent mb-2" />
                <CardTitle>Scan QR Code</CardTitle>
                <CardDescription>
                  Scan or enter asset UID to view details
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="shadow-card hover:shadow-elevated transition-shadow cursor-pointer" onClick={() => navigate('/map')}>
              <CardHeader>
                <Map className="h-10 w-10 text-primary mb-2" />
                <CardTitle>Map</CardTitle>
                <CardDescription>
                  Browse sites, buildings and locate assets on floor plans
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        )}

        {roles.length === 0 && (
          <Card className="mt-8 border-muted-foreground/20">
            <CardHeader>
              <CardTitle>No Roles Assigned</CardTitle>
              <CardDescription>
                Please contact your administrator to get assigned a role (admin, configurator, or viewer).
              </CardDescription>
            </CardHeader>
          </Card>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
