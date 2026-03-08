import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Package } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Asset {
  id: string;
  uid: string;
  name: string;
  description: string | null;
  asset_classes: {
    name: string;
    code: string;
  };
  asset_subclasses: {
    name: string;
    code: string;
  } | null;
}

interface AreaInfo {
  name: string;
  code: string;
  floor_name: string;
  building_name: string;
  site_name: string;
  enterprise_name: string;
}

const AreaAssets = () => {
  const { areaId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [areaInfo, setAreaInfo] = useState<AreaInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!areaId) return;

      try {
        // Fetch area info with hierarchy
        const { data: areaData, error: areaError } = await supabase
          .from('areas')
          .select(`
            name,
            code,
            floors!inner(
              name,
              buildings!inner(
                name,
                sites!inner(
                  name,
                  enterprises!inner(
                    name
                  )
                )
              )
            )
          `)
          .eq('id', areaId)
          .single();

        if (areaError) throw areaError;

        setAreaInfo({
          name: areaData.name,
          code: areaData.code,
          floor_name: areaData.floors.name,
          building_name: areaData.floors.buildings.name,
          site_name: areaData.floors.buildings.sites.name,
          enterprise_name: areaData.floors.buildings.sites.enterprises.name,
        });

        // Fetch assets in this area
        const { data: assetsData, error: assetsError } = await supabase
          .from('assets')
          .select(`
            id,
            uid,
            name,
            description,
            asset_classes!inner(
              name,
              code
            ),
            asset_subclasses(
              name,
              code
            )
          `)
          .eq('area_id', areaId)
          .order('name');

        if (assetsError) throw assetsError;

        setAssets(assetsData || []);
      } catch (error: any) {
        console.error('Error fetching data:', error);
        toast({
          title: 'Error loading data',
          description: error.message,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [areaId, toast]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-subtle flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading assets...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-6">
        <Button
          variant="outline"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        {areaInfo && (
          <Card className="mb-6 shadow-card">
            <CardHeader>
              <CardTitle>Assets in {areaInfo.name}</CardTitle>
              <CardDescription asChild>
                <div className="space-y-1">
                  <p>Area Code: {areaInfo.code}</p>
                  <p className="text-xs">
                    {areaInfo.enterprise_name} → {areaInfo.site_name} → {areaInfo.building_name} → {areaInfo.floor_name}
                  </p>
                </div>
              </CardDescription>
            </CardHeader>
          </Card>
        )}

        {assets.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Assets Found</h3>
              <p className="text-muted-foreground">
                There are no assets in this area yet.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {assets.map((asset) => (
              <Card
                key={asset.id}
                className="cursor-pointer hover:shadow-elevated transition-shadow"
                onClick={() => navigate(`/asset/${asset.uid}`)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <Package className="h-8 w-8 text-primary" />
                    <div className="text-xs font-mono bg-muted px-2 py-1 rounded">
                      {asset.uid}
                    </div>
                  </div>
                  <CardTitle className="text-lg">{asset.name}</CardTitle>
                  <CardDescription>
                    {asset.asset_classes.name}
                    {asset.asset_subclasses && ` - ${asset.asset_subclasses.name}`}
                  </CardDescription>
                </CardHeader>
                {asset.description && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {asset.description}
                    </p>
                  </CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AreaAssets;
