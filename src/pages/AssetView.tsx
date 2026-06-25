import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, ExternalLink, MapPin, Package, MessageSquare, AlertCircle, Star, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ServiceFeedbackDialog } from '@/components/ServiceFeedbackDialog';
import { ServiceDefectDialog } from '@/components/ServiceDefectDialog';

interface Asset {
  id: string;
  uid: string;
  guid: string;
  name: string;
  description: string;
  asset_classes: { name: string };
  asset_subclasses: { name: string } | null;
  areas: {
    name: string;
    floors: {
      name: string;
      buildings: {
        name: string;
        sites: {
          name: string;
          address: string;
        };
      };
    };
  } | null;
}

interface Service {
  id: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  type: 'link' | 'feedback' | 'defect';
}

interface Defect {
  id: string;
  title: string;
  severity: string;
  status: string;
}

interface FeedbackAverage {
  serviceId: string;
  average: number;
  count: number;
}

const AssetView = () => {
  const { uid } = useParams<{ uid: string }>();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [feedbackDialogOpen, setFeedbackDialogOpen] = useState(false);
  const [defectDialogOpen, setDefectDialogOpen] = useState(false);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [feedbackAverages, setFeedbackAverages] = useState<FeedbackAverage[]>([]);
  const [openDefects, setOpenDefects] = useState<Defect[]>([]);
  const [userRole, setUserRole] = useState<string | null>(null);

  // Check authentication - redirect to login if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      // Save the current path to redirect back after login
      const returnUrl = encodeURIComponent(routerLocation.pathname);
      navigate(`/auth?returnTo=${returnUrl}`);
    }
  }, [user, authLoading, navigate, routerLocation.pathname]);

  useEffect(() => {
    if (uid && user) {
      fetchAsset();
      fetchUserRole();
    }
  }, [uid, user]);

  const fetchUserRole = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle();
    
    setUserRole(data?.role || null);
  };

  const fetchAsset = async () => {
    try {
      // Fetch asset with full location hierarchy
      const { data: assetData, error: assetError } = await supabase
        .from('assets')
        .select(`
          id,
          uid,
          guid,
          name,
          description,
          asset_classes!inner(name),
          asset_subclasses(name),
          areas(
            name,
            floors(
              name,
              buildings(
                name,
                sites(name, address)
              )
            )
          )
        `)
        .eq('uid', uid)
        .maybeSingle();

      if (assetError) throw assetError;

      if (!assetData) {
        toast({
          title: "Asset not found",
          description: "The asset you're looking for doesn't exist.",
          variant: "destructive",
        });
        return;
      }

      setAsset(assetData as unknown as Asset);

      // Fetch services for this asset
      await fetchServices(assetData.id, assetData.asset_classes?.name);
      
      // Fetch feedback and defects
      await fetchFeedbackAverages(assetData.id);
      await fetchOpenDefects(assetData.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async (assetId: string, className: string) => {
    try {
      // Fetch asset-specific services
      const { data: assetServices } = await supabase
        .from('asset_services')
        .select(`
          services(id, name, description, url, icon, type)
        `)
        .eq('asset_id', assetId);

      // Fetch class default services
      const { data: classData } = await supabase
        .from('asset_classes')
        .select('id')
        .eq('name', className)
        .single();

      let classServices: any[] = [];
      if (classData) {
        const { data } = await supabase
          .from('class_services')
          .select(`
            services(id, name, description, url, icon, type)
          `)
          .eq('asset_class_id', classData.id);
        
        classServices = data || [];
      }

      // Combine and deduplicate services
      const allServices = [
        ...(assetServices?.map(s => s.services) || []),
        ...(classServices?.map(s => s.services) || [])
      ].filter(Boolean);

      const uniqueServices = Array.from(
        new Map(allServices.map(s => [s.id, s])).values()
      );

      setServices(uniqueServices as Service[]);
    } catch (error: any) {
      console.error('Error fetching services:', error);
    }
  };

  const fetchFeedbackAverages = async (assetId: string) => {
    try {
      const { data } = await supabase
        .from('service_feedback')
        .select('service_id, rating')
        .eq('asset_id', assetId);

      if (!data) return;

      // Calculate averages per service
      const serviceMap = new Map<string, { total: number; count: number }>();
      
      data.forEach(feedback => {
        const current = serviceMap.get(feedback.service_id) || { total: 0, count: 0 };
        serviceMap.set(feedback.service_id, {
          total: current.total + feedback.rating,
          count: current.count + 1
        });
      });

      const averages: FeedbackAverage[] = Array.from(serviceMap.entries()).map(([serviceId, stats]) => ({
        serviceId,
        average: stats.total / stats.count,
        count: stats.count
      }));

      setFeedbackAverages(averages);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    }
  };

  const fetchOpenDefects = async (assetId: string) => {
    try {
      const { data } = await supabase
        .from('service_defects')
        .select('id, title, severity, status')
        .eq('asset_id', assetId)
        .eq('status', 'open');

      setOpenDefects(data || []);
    } catch (error) {
      console.error('Error fetching defects:', error);
    }
  };

  const markDefectAsFixed = async (defectId: string) => {
    try {
      const { error } = await supabase
        .from('service_defects')
        .update({ status: 'resolved' })
        .eq('id', defectId);

      if (error) throw error;

      toast({
        title: "Defect resolved",
        description: "The defect has been marked as fixed.",
      });

      // Refresh defects
      if (asset) {
        await fetchOpenDefects(asset.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const getFeedbackAverage = (serviceId: string) => {
    return feedbackAverages.find(fa => fa.serviceId === serviceId);
  };

  const isConfiguratorOrAdmin = userRole === 'admin' || userRole === 'configurator';

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect in useEffect
  }

  if (!asset) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle>Asset Not Found</CardTitle>
            <CardDescription>The asset you're looking for doesn't exist.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/')}>Go to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const location = asset.areas;
  const site = location?.floors?.buildings?.sites;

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

        <Card className="shadow-elevated rounded-none border-x-0 mb-0">
          <CardHeader>
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <Package className="h-6 w-6 text-primary" />
                  <Badge variant="secondary">{asset.uid}</Badge>
                  {openDefects.length > 0 && (
                    <Badge variant="destructive" className="flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {openDefects.length} Open Defect{openDefects.length > 1 ? 's' : ''}
                    </Badge>
                  )}
                  {feedbackAverages.length > 0 && (() => {
                    const totalRating = feedbackAverages.reduce((sum, fa) => sum + (fa.average * fa.count), 0);
                    const totalCount = feedbackAverages.reduce((sum, fa) => sum + fa.count, 0);
                    const overallAverage = totalRating / totalCount;
                    return (
                      <Badge variant="outline" className="flex items-center gap-1">
                        <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                        <span className="text-yellow-700 dark:text-yellow-400">
                          {overallAverage.toFixed(1)} ({totalCount})
                        </span>
                      </Badge>
                    );
                  })()}
                </div>
                <CardTitle className="text-3xl mb-2">{asset.name}</CardTitle>
                <p className="text-xs font-mono text-muted-foreground mb-2 break-all">
                  GUID: {asset.guid}
                </p>
                {asset.description && (
                  <CardDescription className="text-base">
                    {asset.description}
                  </CardDescription>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Asset Type</h3>
              <div className="flex gap-2">
                <Badge className="bg-primary">{asset.asset_classes.name}</Badge>
                {asset.asset_subclasses && (
                  <Badge variant="outline">{asset.asset_subclasses.name}</Badge>
                )}
              </div>
            </div>

            {location && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                  <MapPin className="h-4 w-4" />
                  Location
                </h3>
                <div className="text-sm space-y-1">
                  {site && (
                    <>
                      <p><span className="text-muted-foreground">Site:</span> {site.name}</p>
                      {site.address && (
                        <p><span className="text-muted-foreground">Address:</span> {site.address}</p>
                      )}
                    </>
                  )}
                  {location.floors?.buildings && (
                    <p><span className="text-muted-foreground">Building:</span> {location.floors.buildings.name}</p>
                  )}
                  {location.floors && (
                    <p><span className="text-muted-foreground">Floor:</span> {location.floors.name}</p>
                  )}
                  <p><span className="text-muted-foreground">Area:</span> {location.name}</p>
                </div>
              </div>
            )}

            {openDefects.length > 0 && (
              <div>
                <h3 className="font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Open Defects
                </h3>
                <div className="space-y-2">
                  {openDefects.map((defect) => (
                    <div key={defect.id} className="flex items-center justify-between p-2 bg-destructive/10 rounded-md">
                      <div className="flex-1">
                        <p className="text-sm font-medium">{defect.title}</p>
                        <Badge variant="outline" className="text-xs mt-1">
                          {defect.severity}
                        </Badge>
                      </div>
                      {isConfiguratorOrAdmin && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => markDefectAsFixed(defect.id)}
                          className="ml-2"
                        >
                          <X className="h-4 w-4" />
                          Mark Fixed
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {services.length > 0 && (
          <Card className="shadow-elevated rounded-none border-x-0">
            <CardHeader>
              <CardTitle>Available Services</CardTitle>
              <CardDescription>
                Access documentation, provide feedback, or report issues
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 md:grid-cols-2">
                {services.map((service) => (
                  <Button
                    key={service.id}
                    variant="outline"
                    className="justify-start h-auto py-3 px-4 whitespace-normal"
                    onClick={() => {
                      if (service.type === 'link' && service.url) {
                        window.open(service.url, '_blank');
                      } else if (service.type === 'feedback') {
                        setSelectedService(service);
                        setFeedbackDialogOpen(true);
                      } else if (service.type === 'defect') {
                        setSelectedService(service);
                        setDefectDialogOpen(true);
                      }
                    }}
                  >
                    <div className="flex items-start gap-3 w-full text-left">
                      {service.type === 'link' && <ExternalLink className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />}
                      {service.type === 'feedback' && <MessageSquare className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />}
                      {service.type === 'defect' && <AlertCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />}
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-sm break-words flex items-center gap-2">
                          {service.name}
                          {service.type === 'feedback' && (() => {
                            const avg = getFeedbackAverage(service.id);
                            if (avg) {
                              return (
                                <span className="inline-flex items-center gap-1 text-xs font-normal">
                                  <Star className="h-3 w-3 fill-yellow-500 text-yellow-500" />
                                  <span className="text-yellow-700 dark:text-yellow-400">
                                    {avg.average.toFixed(1)} ({avg.count})
                                  </span>
                                </span>
                              );
                            }
                            return null;
                          })()}
                        </div>
                        {service.description && (
                          <div className="text-xs text-muted-foreground mt-0.5 break-words">
                            {service.description}
                          </div>
                        )}
                      </div>
                    </div>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {selectedService && asset && (
        <>
          <ServiceFeedbackDialog
            open={feedbackDialogOpen}
            onOpenChange={setFeedbackDialogOpen}
            serviceId={selectedService.id}
            assetId={asset.id}
            serviceName={selectedService.name}
          />
          <ServiceDefectDialog
            open={defectDialogOpen}
            onOpenChange={setDefectDialogOpen}
            serviceId={selectedService.id}
            assetId={asset.id}
            serviceName={selectedService.name}
          />
        </>
      )}
    </div>
  );
};

export default AssetView;
