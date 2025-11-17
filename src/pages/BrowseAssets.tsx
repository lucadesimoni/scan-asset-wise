import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Search, Package, MapPin } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface Asset {
  id: string;
  uid: string;
  name: string;
  description: string;
  asset_classes: { name: string };
  asset_subclasses: { name: string } | null;
  areas: {
    id: string;
    name: string;
    floors: {
      id: string;
      name: string;
      buildings: {
        id: string;
        name: string;
        sites: {
          id: string;
          name: string;
        };
      };
    };
  } | null;
}

interface LocationHierarchy {
  sites: Array<{
    id: string;
    name: string;
    buildings: Array<{
      id: string;
      name: string;
      floors: Array<{
        id: string;
        name: string;
        areas: Array<{
          id: string;
          name: string;
        }>;
      }>;
    }>;
  }>;
}

const BrowseAssets = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<Asset[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSite, setSelectedSite] = useState<string>('all');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedFloor, setSelectedFloor] = useState<string>('all');
  const [selectedArea, setSelectedArea] = useState<string>('all');
  const [hierarchy, setHierarchy] = useState<LocationHierarchy>({ sites: [] });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user) {
      fetchHierarchy();
      fetchAssets();
    }
  }, [user]);

  useEffect(() => {
    filterAssets();
  }, [searchQuery, selectedSite, selectedBuilding, selectedFloor, selectedArea, assets]);

  const fetchHierarchy = async () => {
    try {
      const { data: sites, error } = await supabase
        .from('sites')
        .select(`
          id,
          name,
          buildings(
            id,
            name,
            floors(
              id,
              name,
              areas(id, name)
            )
          )
        `)
        .order('name');

      if (error) throw error;
      setHierarchy({ sites: sites || [] });
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const fetchAssets = async () => {
    try {
      const { data, error } = await supabase
        .from('assets')
        .select(`
          id,
          uid,
          name,
          description,
          asset_classes!inner(name),
          asset_subclasses(name),
          areas(
            id,
            name,
            floors(
              id,
              name,
              buildings(
                id,
                name,
                sites(id, name)
              )
            )
          )
        `)
        .order('name');

      if (error) throw error;
      setAssets((data as unknown as Asset[]) || []);
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const filterAssets = () => {
    let filtered = [...assets];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (asset) =>
          asset.name.toLowerCase().includes(query) ||
          asset.uid.toLowerCase().includes(query) ||
          asset.description?.toLowerCase().includes(query)
      );
    }

    if (selectedSite !== 'all') {
      filtered = filtered.filter(
        (asset) => asset.areas?.floors?.buildings?.sites?.id === selectedSite
      );
    }

    if (selectedBuilding !== 'all') {
      filtered = filtered.filter(
        (asset) => asset.areas?.floors?.buildings?.id === selectedBuilding
      );
    }

    if (selectedFloor !== 'all') {
      filtered = filtered.filter((asset) => asset.areas?.floors?.id === selectedFloor);
    }

    if (selectedArea !== 'all') {
      filtered = filtered.filter((asset) => asset.areas?.id === selectedArea);
    }

    setFilteredAssets(filtered);
  };

  const getAvailableBuildings = () => {
    if (selectedSite === 'all') return [];
    const site = hierarchy.sites.find((s) => s.id === selectedSite);
    return site?.buildings || [];
  };

  const getAvailableFloors = () => {
    if (selectedBuilding === 'all') return [];
    const buildings = getAvailableBuildings();
    const building = buildings.find((b) => b.id === selectedBuilding);
    return building?.floors || [];
  };

  const getAvailableAreas = () => {
    if (selectedFloor === 'all') return [];
    const floors = getAvailableFloors();
    const floor = floors.find((f) => f.id === selectedFloor);
    return floor?.areas || [];
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-subtle">
      <div className="container mx-auto px-4 py-6 max-w-6xl">
        <Button
          variant="outline"
          onClick={() => navigate('/')}
          className="mb-6"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back
        </Button>

        <div className="mb-6">
          <h1 className="text-3xl font-bold mb-2">Browse Assets</h1>
          <p className="text-muted-foreground">Search and filter assets by location</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-lg">Search & Filter</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, UID, or description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select value={selectedSite} onValueChange={(val) => {
                setSelectedSite(val);
                setSelectedBuilding('all');
                setSelectedFloor('all');
                setSelectedArea('all');
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="All Sites" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sites</SelectItem>
                  {hierarchy.sites.map((site) => (
                    <SelectItem key={site.id} value={site.id}>
                      {site.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select 
                value={selectedBuilding} 
                onValueChange={(val) => {
                  setSelectedBuilding(val);
                  setSelectedFloor('all');
                  setSelectedArea('all');
                }}
                disabled={selectedSite === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Buildings" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Buildings</SelectItem>
                  {getAvailableBuildings().map((building) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select 
                value={selectedFloor} 
                onValueChange={(val) => {
                  setSelectedFloor(val);
                  setSelectedArea('all');
                }}
                disabled={selectedBuilding === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Floors" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Floors</SelectItem>
                  {getAvailableFloors().map((floor) => (
                    <SelectItem key={floor.id} value={floor.id}>
                      {floor.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select 
                value={selectedArea} 
                onValueChange={setSelectedArea}
                disabled={selectedFloor === 'all'}
              >
                <SelectTrigger>
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Areas</SelectItem>
                  {getAvailableAreas().map((area) => (
                    <SelectItem key={area.id} value={area.id}>
                      {area.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        <div className="mb-4">
          <p className="text-sm text-muted-foreground">
            Showing {filteredAssets.length} of {assets.length} assets
          </p>
        </div>

        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssets.map((asset) => (
            <Card
              key={asset.id}
              className="cursor-pointer hover:shadow-lg transition-shadow"
              onClick={() => navigate(`/asset/${asset.uid}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Package className="h-4 w-4 text-primary flex-shrink-0" />
                    <Badge variant="secondary" className="text-xs truncate">
                      {asset.uid}
                    </Badge>
                  </div>
                </div>
                <CardTitle className="text-lg line-clamp-1">{asset.name}</CardTitle>
                {asset.description && (
                  <CardDescription className="line-clamp-2 text-xs">
                    {asset.description}
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Type</p>
                  <div className="flex gap-1 flex-wrap">
                    <Badge className="text-xs">{asset.asset_classes.name}</Badge>
                    {asset.asset_subclasses && (
                      <Badge variant="outline" className="text-xs">
                        {asset.asset_subclasses.name}
                      </Badge>
                    )}
                  </div>
                </div>

                {asset.areas && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      Location
                    </p>
                    <div className="text-xs space-y-0.5">
                      <p className="truncate">
                        {asset.areas.floors?.buildings?.sites?.name}
                      </p>
                      <p className="text-muted-foreground truncate">
                        {asset.areas.floors?.buildings?.name} • {asset.areas.floors?.name} • {asset.areas.name}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredAssets.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No assets found matching your filters</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default BrowseAssets;
