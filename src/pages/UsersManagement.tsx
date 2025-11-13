import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Users, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const UsersManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();

  if (!hasRole('admin')) {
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
          <h1 className="text-3xl font-bold text-foreground mb-2">User Management</h1>
          <p className="text-muted-foreground">
            Assign roles and manage user permissions
          </p>
        </div>

        <Card className="shadow-card mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Role-Based Access Control</CardTitle>
                <CardDescription>Understanding user roles in SmartAsset Manager</CardDescription>
              </div>
              <Shield className="h-10 w-10 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Badge className="bg-primary">Admin</Badge>
                  <span className="text-sm font-semibold">Full System Access</span>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1 pl-4">
                  <li>• Manage company hierarchy (enterprises, sites, buildings, floors, areas)</li>
                  <li>• Create and manage asset classes and subclasses</li>
                  <li>• Define and assign services</li>
                  <li>• Create, edit, and delete assets</li>
                  <li>• Generate QR codes</li>
                  <li>• Assign user roles and permissions</li>
                  <li>• Access all system features</li>
                </ul>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="secondary">Configurator</Badge>
                  <span className="text-sm font-semibold">Asset Management Access</span>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1 pl-4">
                  <li>• Create and manage assets on-site</li>
                  <li>• Generate and print QR codes</li>
                  <li>• Assign assets to locations</li>
                  <li>• View company hierarchy</li>
                  <li>• Add custom services to assets</li>
                  <li>• Cannot modify asset classes or system configuration</li>
                </ul>
              </div>

              <div className="p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline">Viewer</Badge>
                  <span className="text-sm font-semibold">Read-Only Access</span>
                </div>
                <ul className="text-sm text-muted-foreground space-y-1 pl-4">
                  <li>• Scan QR codes to view asset information</li>
                  <li>• Access asset details and location</li>
                  <li>• View available services for assets</li>
                  <li>• Cannot create or modify any data</li>
                  <li>• Ideal for end-users and customers</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Assigning Roles</CardTitle>
                <CardDescription>How to manage user permissions</CardDescription>
              </div>
              <Users className="h-10 w-10 text-primary" />
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  1
                </div>
                <div>
                  <h3 className="font-semibold mb-1">User Registration</h3>
                  <p className="text-sm text-muted-foreground">
                    Users create their own accounts through the signup page
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  2
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Role Assignment</h3>
                  <p className="text-sm text-muted-foreground">
                    Admins assign appropriate roles based on user responsibilities
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold flex-shrink-0">
                  3
                </div>
                <div>
                  <h3 className="font-semibold mb-1">Access Granted</h3>
                  <p className="text-sm text-muted-foreground">
                    Users gain access to features based on their assigned role(s)
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 p-3 bg-accent/10 border border-accent rounded-lg">
              <p className="text-sm">
                <strong>Note:</strong> Users can have multiple roles. For example, a user could be both
                a Configurator and a Viewer, giving them asset management capabilities plus viewing access.
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default UsersManagement;
