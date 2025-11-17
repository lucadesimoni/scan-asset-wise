import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Search, MapPin, Building2, Home, Layers } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AreaResult {
  id: string;
  name: string;
  code: string;
  floor_name: string;
  floor_code: string;
  building_name: string;
  building_code: string;
  site_name: string;
  site_code: string;
  enterprise_name: string;
  enterprise_code: string;
  asset_count: number;
}

export const AreaSearch = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [results, setResults] = useState<AreaResult[]>([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    const searchAreas = async () => {
      if (!searchTerm.trim()) {
        setResults([]);
        return;
      }

      setLoading(true);
      try {
        // Search across all hierarchy levels
        const { data: areas, error } = await supabase
          .from('areas')
          .select(`
            id,
            name,
            code,
            floors!inner(
              id,
              name,
              code,
              buildings!inner(
                id,
                name,
                code,
                sites!inner(
                  id,
                  name,
                  code,
                  enterprises!inner(
                    id,
                    name,
                    code
                  )
                )
              )
            )
          `)
          .or(`name.ilike.%${searchTerm}%,code.ilike.%${searchTerm}%`);

        if (error) throw error;

        // Get asset counts for each area
        const areasWithCounts = await Promise.all(
          (areas || []).map(async (area: any) => {
            const { count } = await supabase
              .from('assets')
              .select('*', { count: 'exact', head: true })
              .eq('area_id', area.id);

            return {
              id: area.id,
              name: area.name,
              code: area.code,
              floor_name: area.floors.name,
              floor_code: area.floors.code,
              building_name: area.floors.buildings.name,
              building_code: area.floors.buildings.code,
              site_name: area.floors.buildings.sites.name,
              site_code: area.floors.buildings.sites.code,
              enterprise_name: area.floors.buildings.sites.enterprises.name,
              enterprise_code: area.floors.buildings.sites.enterprises.code,
              asset_count: count || 0,
            };
          })
        );

        setResults(areasWithCounts);
      } catch (error: any) {
        console.error('Search error:', error);
        toast({
          title: 'Search failed',
          description: error.message,
          variant: 'destructive',
        });
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchAreas, 300);
    return () => clearTimeout(debounce);
  }, [searchTerm, toast]);

  const handleAreaClick = (areaId: string) => {
    navigate(`/area/${areaId}/assets`);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search for areas by name or code..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      {loading && (
        <div className="text-center text-sm text-muted-foreground py-4">
          Searching...
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-2">
          {results.map((area) => (
            <Card
              key={area.id}
              className="cursor-pointer hover:shadow-elevated transition-shadow"
              onClick={() => handleAreaClick(area.id)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-primary" />
                      <span className="font-semibold text-foreground">
                        {area.name} ({area.code})
                      </span>
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5 ml-6">
                      <div className="flex items-center gap-1">
                        <Layers className="h-3 w-3" />
                        <span>{area.floor_name} ({area.floor_code})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        <span>{area.building_name} ({area.building_code})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Home className="h-3 w-3" />
                        <span>{area.site_name} ({area.site_code})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Building2 className="h-3 w-3" />
                        <span>{area.enterprise_name} ({area.enterprise_code})</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-medium text-primary">
                      {area.asset_count}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {area.asset_count === 1 ? 'asset' : 'assets'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!loading && searchTerm && results.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <MapPin className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              No areas found matching "{searchTerm}"
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
