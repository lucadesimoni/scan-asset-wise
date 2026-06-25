import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Plus, ExternalLink } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  enterpriseSchema, 
  siteSchema, 
  buildingSchema, 
  floorSchema, 
  areaSchema 
} from '@/lib/validation';
import { z } from 'zod';
import {
  generateEnterpriseRdsCode,
  generateSiteRdsCode,
  generateBuildingRdsCode,
  generateFloorRdsCode,
  generateAreaRdsCode,
  sanitizeRdsSegment,
} from '@/lib/rds';

const HierarchyManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState<string | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [localCode, setLocalCode] = useState<string>('');
  const [activeFilters, setActiveFilters] = useState<Record<string, Record<string, string[]>>>({});

  const allowed = hasRole('admin') || hasRole('configurator');
  useEffect(() => {
    if (!allowed) navigate('/');
  }, [allowed, navigate]);

  // Helper to get parent hierarchy codes for RDS generation
  const getParentCodes = useCallback((type: string, parentId: string) => {
    switch (type) {
      case 'site': {
        const enterprise = enterprises.find(e => e.id === parentId);
        return { enterpriseCode: enterprise?.code || '' };
      }
      case 'building': {
        const site = sites.find(s => s.id === parentId);
        const enterprise = enterprises.find(e => e.id === site?.enterprise_id);
        return { 
          enterpriseCode: enterprise?.code || '',
          siteCode: site?.code || ''
        };
      }
      case 'floor': {
        const building = buildings.find(b => b.id === parentId);
        const site = sites.find(s => s.id === building?.site_id);
        const enterprise = enterprises.find(e => e.id === site?.enterprise_id);
        return {
          enterpriseCode: enterprise?.code || '',
          siteCode: site?.code || '',
          buildingCode: building?.code || ''
        };
      }
      case 'area': {
        const floor = floors.find(f => f.id === parentId);
        const building = buildings.find(b => b.id === floor?.building_id);
        const site = sites.find(s => s.id === building?.site_id);
        const enterprise = enterprises.find(e => e.id === site?.enterprise_id);
        return {
          enterpriseCode: enterprise?.code || '',
          siteCode: site?.code || '',
          buildingCode: building?.code || '',
          floorCode: floor?.code || ''
        };
      }
      default:
        return {};
    }
  }, []);

  // Generate RDS code based on type and local code
  const generateRdsCode = useCallback((type: string, lCode: string, parentId?: string): string => {
    const sanitized = sanitizeRdsSegment(lCode);
    if (!sanitized) return '';
    
    switch (type) {
      case 'enterprise':
        return generateEnterpriseRdsCode(sanitized);
      case 'site': {
        if (!parentId) return '';
        const { enterpriseCode } = getParentCodes('site', parentId);
        return generateSiteRdsCode(enterpriseCode, sanitized);
      }
      case 'building': {
        if (!parentId) return '';
        const { enterpriseCode, siteCode } = getParentCodes('building', parentId);
        return generateBuildingRdsCode(enterpriseCode, siteCode || '', sanitized);
      }
      case 'floor': {
        if (!parentId) return '';
        const { enterpriseCode, siteCode, buildingCode } = getParentCodes('floor', parentId);
        return generateFloorRdsCode(enterpriseCode, siteCode || '', buildingCode || '', sanitized);
      }
      case 'area': {
        if (!parentId) return '';
        const { enterpriseCode, siteCode, buildingCode, floorCode } = getParentCodes('area', parentId);
        return generateAreaRdsCode(enterpriseCode, siteCode || '', buildingCode || '', floorCode || '', sanitized);
      }
      default:
        return '';
    }
  }, [getParentCodes]);

  // Handle local code change and update RDS code
  const handleLocalCodeChange = useCallback((type: string, value: string, parentId?: string) => {
    setLocalCode(value);
    const rdsCode = generateRdsCode(type, value, parentId);
    setFormData((prev: any) => ({ ...prev, code: rdsCode }));
  }, [generateRdsCode]);

  // Handle parent selection change and regenerate RDS code
  const handleParentChange = useCallback((type: string, parentKey: string, parentId: string) => {
    setFormData((prev: any) => ({ ...prev, [parentKey]: parentId }));
    if (localCode) {
      const rdsCode = generateRdsCode(type, localCode, parentId);
      setFormData((prev: any) => ({ ...prev, code: rdsCode }));
    }
  }, [localCode, generateRdsCode]);

  // Fetch all hierarchy data
  const { data: enterprises = [] } = useQuery({
    queryKey: ['enterprises'],
    queryFn: async () => {
      const { data, error } = await supabase.from('enterprises').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: sites = [] } = useQuery({
    queryKey: ['sites'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sites')
        .select('*, enterprises(name)')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: buildings = [] } = useQuery({
    queryKey: ['buildings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buildings')
        .select('*, sites(name, enterprise_id, enterprises(name))')
        .order('name');
      if (error) throw error;
      // Flatten parent IDs for filtering
      return data.map((building: any) => ({
        ...building,
        enterprise_id: building.sites?.enterprise_id || null,
      }));
    },
  });

  const { data: floors = [] } = useQuery({
    queryKey: ['floors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('floors')
        .select('*, buildings(name, site_id, sites(name, enterprise_id, enterprises(name)))')
        .order('level');
      if (error) throw error;
      // Flatten parent IDs for filtering
      return data.map((floor: any) => ({
        ...floor,
        enterprise_id: floor.buildings?.sites?.enterprise_id || null,
        site_id: floor.buildings?.site_id || null,
      }));
    },
  });

  const { data: areas = [] } = useQuery({
    queryKey: ['areas'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('areas')
        .select('*, floors(name, building_id, buildings(name, site_id, sites(name, enterprise_id, enterprises(name))))')
        .order('name');
      if (error) throw error;
      // Flatten parent IDs for filtering
      return data.map((area: any) => ({
        ...area,
        enterprise_id: area.floors?.buildings?.sites?.enterprise_id || null,
        site_id: area.floors?.buildings?.site_id || null,
        building_id: area.floors?.building_id || null,
      }));
    },
  });

  // Create mutations for each level
  const createEnterprise = useMutation({
    mutationFn: async (data: any) => {
      const validated = enterpriseSchema.parse(data) as { name: string; code: string; description?: string | null; google_position_link?: string | null };
      const { error } = await supabase.from('enterprises').insert([validated]);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ 
          title: 'Validation Error', 
          description: error.errors[0].message,
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Error creating enterprise', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprises'] });
      toast({ title: 'Enterprise created successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const createSite = useMutation({
    mutationFn: async (data: any) => {
      const validated = siteSchema.parse(data) as { name: string; code: string; enterprise_id: string; address?: string | null; google_position_link?: string | null };
      const { error} = await supabase.from('sites').insert([validated]);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ 
          title: 'Validation Error', 
          description: error.errors[0].message,
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Error creating site', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      toast({ title: 'Site created successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const createBuilding = useMutation({
    mutationFn: async (data: any) => {
      const validated = buildingSchema.parse(data) as { name: string; code: string; site_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('buildings').insert([validated]);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ 
          title: 'Validation Error', 
          description: error.errors[0].message,
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Error creating building', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buildings'] });
      toast({ title: 'Building created successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const createFloor = useMutation({
    mutationFn: async (data: any) => {
      const validated = floorSchema.parse(data) as { name: string; code: string; building_id: string; level?: number | null; google_position_link?: string | null };
      const { error } = await supabase.from('floors').insert([validated]);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ 
          title: 'Validation Error', 
          description: error.errors[0].message,
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Error creating floor', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['floors'] });
      toast({ title: 'Floor created successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const createArea = useMutation({
    mutationFn: async (data: any) => {
      const validated = areaSchema.parse(data) as { name: string; code: string; floor_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('areas').insert([validated]);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ 
          title: 'Validation Error', 
          description: error.errors[0].message,
          variant: 'destructive' 
        });
      } else {
        toast({ 
          title: 'Error creating area', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['areas'] });
      toast({ title: 'Area created successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  // Delete mutations
  const deleteEnterprise = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('enterprises').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprises'] });
      toast({ title: 'Enterprise deleted successfully' });
    },
  });

  // Update mutations
  const updateEnterprise = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = enterpriseSchema.parse(data) as { name: string; code: string; description?: string | null; google_position_link?: string | null };
      const { error } = await supabase.from('enterprises').update(validated).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: error.errors[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error updating enterprise', description: error.message, variant: 'destructive' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['enterprises'] });
      toast({ title: 'Enterprise updated successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const updateSite = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = siteSchema.parse(data) as { name: string; code: string; address?: string | null; enterprise_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('sites').update(validated).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: error.errors[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error updating site', description: error.message, variant: 'destructive' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      toast({ title: 'Site updated successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const updateBuilding = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = buildingSchema.parse(data) as { name: string; code: string; site_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('buildings').update(validated).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: error.errors[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error updating building', description: error.message, variant: 'destructive' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buildings'] });
      toast({ title: 'Building updated successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const updateFloor = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = floorSchema.parse(data) as { name: string; code: string; level?: number | null; building_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('floors').update(validated).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: error.errors[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error updating floor', description: error.message, variant: 'destructive' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['floors'] });
      toast({ title: 'Floor updated successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const updateArea = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = areaSchema.parse(data) as { name: string; code: string; floor_id: string; google_position_link?: string | null };
      const { error } = await supabase.from('areas').update(validated).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      if (error instanceof z.ZodError) {
        toast({ title: 'Validation Error', description: error.errors[0].message, variant: 'destructive' });
      } else {
        toast({ title: 'Error updating area', description: error.message, variant: 'destructive' });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['areas'] });
      toast({ title: 'Area updated successfully' });
      setOpenDialog(null);
      setFormData({});
    },
  });

  const deleteSite = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('sites').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sites'] });
      toast({ title: 'Site deleted successfully' });
    },
  });

  const deleteBuilding = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('buildings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['buildings'] });
      toast({ title: 'Building deleted successfully' });
    },
  });

  const deleteFloor = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('floors').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['floors'] });
      toast({ title: 'Floor deleted successfully' });
    },
  });

  const deleteArea = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('areas').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['areas'] });
      toast({ title: 'Area deleted successfully' });
    },
  });

  const handleSubmit = (type: string) => {
    const isEdit = !!formData.id;
    const { id, ...dataWithoutId } = formData;
    
    switch (type) {
      case 'enterprise':
        if (isEdit) {
          updateEnterprise.mutate({ id, data: dataWithoutId });
        } else {
          createEnterprise.mutate(formData);
        }
        break;
      case 'site':
        if (isEdit) {
          updateSite.mutate({ id, data: dataWithoutId });
        } else {
          createSite.mutate(formData);
        }
        break;
      case 'building':
        if (isEdit) {
          updateBuilding.mutate({ id, data: dataWithoutId });
        } else {
          createBuilding.mutate(formData);
        }
        break;
      case 'floor':
        if (isEdit) {
          updateFloor.mutate({ id, data: dataWithoutId });
        } else {
          createFloor.mutate(formData);
        }
        break;
      case 'area':
        if (isEdit) {
          updateArea.mutate({ id, data: dataWithoutId });
        } else {
          createArea.mutate(formData);
        }
        break;
    }
  };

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
            Manage your organizational structure from enterprises to areas
          </p>
        </div>

        <Tabs defaultValue="enterprises" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="enterprises">Enterprises</TabsTrigger>
            <TabsTrigger value="sites">Sites</TabsTrigger>
            <TabsTrigger value="buildings">Buildings</TabsTrigger>
            <TabsTrigger value="floors">Floors</TabsTrigger>
            <TabsTrigger value="areas">Areas</TabsTrigger>
          </TabsList>

          {/* Enterprises Tab */}
          <TabsContent value="enterprises">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Enterprises</CardTitle>
                <Dialog open={openDialog === 'enterprise'} onOpenChange={(open) => {
                  setOpenDialog(open ? 'enterprise' : null);
                  if (!open) {
                    setFormData({});
                    setLocalCode('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setFormData({}); setLocalCode(''); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Enterprise
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{formData.id ? 'Edit Enterprise' : 'Create New Enterprise'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={formData.name || ''}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="localCode">Local Code</Label>
                        <Input
                          id="localCode"
                          value={localCode}
                          onChange={(e) => handleLocalCodeChange('enterprise', e.target.value)}
                          placeholder="e.g., ACME"
                          className="uppercase"
                        />
                        <p className="text-xs text-muted-foreground">Enter the local identifier (alphanumeric, max 10 chars)</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">RDS Code (Auto-generated)</Label>
                        <Input
                          id="code"
                          value={formData.code || ''}
                          readOnly
                          className="bg-muted font-mono"
                          placeholder="=ACME"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={formData.description || ''}
                          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="google_position_link">Google Position Link</Label>
                        <Input
                          id="google_position_link"
                          value={formData.google_position_link || ''}
                          onChange={(e) => setFormData({ ...formData, google_position_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                      <Button onClick={() => handleSubmit('enterprise')} className="w-full" disabled={!formData.code}>
                        {formData.id ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={enterprises}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { key: 'description', label: 'Description' },
                    { 
                      key: 'google_position_link', 
                      label: 'Location',
                      render: (item) => item.google_position_link ? (
                        <a 
                          href={item.google_position_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View
                        </a>
                      ) : '-'
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onEdit={(item) => {
                    setFormData(item);
                    setOpenDialog('enterprise');
                  }}
                  onDelete={(item) => deleteEnterprise.mutate(item.id)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Sites Tab */}
          <TabsContent value="sites">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Sites</CardTitle>
                <Dialog open={openDialog === 'site'} onOpenChange={(open) => {
                  setOpenDialog(open ? 'site' : null);
                  if (!open) {
                    setFormData({});
                    setLocalCode('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setFormData({}); setLocalCode(''); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Site
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{formData.id ? 'Edit Site' : 'Create New Site'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="enterprise_id">Enterprise</Label>
                        <Select
                          value={formData.enterprise_id || ''}
                          onValueChange={(value) => handleParentChange('site', 'enterprise_id', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select enterprise" />
                          </SelectTrigger>
                          <SelectContent>
                            {enterprises
                              .filter(ent => {
                                const filters = activeFilters['sites']?.['enterprise_id'];
                                return !filters?.length || filters.includes(ent.id);
                              })
                              .map((ent) => (
                                <SelectItem key={ent.id} value={ent.id}>
                                  {ent.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={formData.name || ''}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="localCode">Local Code</Label>
                        <Input
                          id="localCode"
                          value={localCode}
                          onChange={(e) => handleLocalCodeChange('site', e.target.value, formData.enterprise_id)}
                          placeholder="e.g., NYC"
                          className="uppercase"
                        />
                        <p className="text-xs text-muted-foreground">Enter the local identifier (alphanumeric, max 10 chars)</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">RDS Code (Auto-generated)</Label>
                        <Input
                          id="code"
                          value={formData.code || ''}
                          readOnly
                          className="bg-muted font-mono"
                          placeholder="=ENT-SITE"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="address">Address</Label>
                        <Textarea
                          id="address"
                          value={formData.address || ''}
                          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="google_position_link">Google Position Link</Label>
                        <Input
                          id="google_position_link"
                          value={formData.google_position_link || ''}
                          onChange={(e) => setFormData({ ...formData, google_position_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                      <Button onClick={() => handleSubmit('site')} className="w-full" disabled={!formData.code || !formData.enterprise_id}>
                        {formData.id ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={sites}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { 
                      key: 'enterprise_id', 
                      label: 'Enterprise',
                      sortable: true,
                      filterable: true,
                      filterOptions: enterprises.map(e => ({ label: e.name, value: e.id })),
                      render: (item) => item.enterprises?.name || '-'
                    },
                    { key: 'address', label: 'Address' },
                    { 
                      key: 'google_position_link', 
                      label: 'Location',
                      render: (item) => item.google_position_link ? (
                        <a 
                          href={item.google_position_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View
                        </a>
                      ) : '-'
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onFiltersChange={(filters) => setActiveFilters(prev => ({ ...prev, sites: filters }))}
                  onEdit={(item) => {
                    setFormData({
                      ...item,
                      enterprise_id: item.enterprise_id
                    });
                    setOpenDialog('site');
                  }}
                  onDelete={(item) => deleteSite.mutate(item.id)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Buildings Tab */}
          <TabsContent value="buildings">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Buildings</CardTitle>
                <Dialog open={openDialog === 'building'} onOpenChange={(open) => {
                  setOpenDialog(open ? 'building' : null);
                  if (!open) {
                    setFormData({});
                    setLocalCode('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setFormData({}); setLocalCode(''); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Building
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{formData.id ? 'Edit Building' : 'Create New Building'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="site_id">Site</Label>
                        <Select
                          value={formData.site_id || ''}
                          onValueChange={(value) => handleParentChange('building', 'site_id', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select site" />
                          </SelectTrigger>
                          <SelectContent>
                            {sites
                              .filter(site => {
                                const enterpriseFilters = activeFilters['buildings']?.['enterprise_id'];
                                const siteFilters = activeFilters['buildings']?.['site_id'];
                                const matchesEnterprise = !enterpriseFilters?.length || enterpriseFilters.includes(site.enterprise_id);
                                const matchesSite = !siteFilters?.length || siteFilters.includes(site.id);
                                return matchesEnterprise && matchesSite;
                              })
                              .map((site) => (
                                <SelectItem key={site.id} value={site.id}>
                                  {site.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={formData.name || ''}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="localCode">Local Code</Label>
                        <Input
                          id="localCode"
                          value={localCode}
                          onChange={(e) => handleLocalCodeChange('building', e.target.value, formData.site_id)}
                          placeholder="e.g., B1"
                          className="uppercase"
                        />
                        <p className="text-xs text-muted-foreground">Enter the local identifier (alphanumeric, max 10 chars)</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">RDS Code (Auto-generated)</Label>
                        <Input
                          id="code"
                          value={formData.code || ''}
                          readOnly
                          className="bg-muted font-mono"
                          placeholder="=ENT-SITE-BLDG"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="google_position_link">Google Position Link</Label>
                        <Input
                          id="google_position_link"
                          value={formData.google_position_link || ''}
                          onChange={(e) => setFormData({ ...formData, google_position_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                      <Button onClick={() => handleSubmit('building')} className="w-full" disabled={!formData.code || !formData.site_id}>
                        {formData.id ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={buildings}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { 
                      key: 'enterprise_id', 
                      label: 'Enterprise',
                      sortable: true,
                      filterable: true,
                      filterOptions: enterprises.map(e => ({ label: e.name, value: e.id })),
                      render: (item: any) => item.sites?.enterprises?.name || '-'
                    },
                    { 
                      key: 'site_id', 
                      label: 'Site',
                      sortable: true,
                      filterable: true,
                      filterOptions: sites.map(s => ({ label: s.name, value: s.id })),
                      render: (item: any) => item.sites?.name || '-'
                    },
                    { 
                      key: 'google_position_link', 
                      label: 'Location',
                      render: (item) => item.google_position_link ? (
                        <a 
                          href={item.google_position_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View
                        </a>
                      ) : '-'
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onFiltersChange={(filters) => setActiveFilters(prev => ({ ...prev, buildings: filters }))}
                  onEdit={(item) => {
                    setFormData({
                      ...item,
                      site_id: item.site_id
                    });
                    setOpenDialog('building');
                  }}
                  onDelete={(item) => deleteBuilding.mutate(item.id)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Floors Tab */}
          <TabsContent value="floors">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Floors</CardTitle>
                <Dialog open={openDialog === 'floor'} onOpenChange={(open) => {
                  setOpenDialog(open ? 'floor' : null);
                  if (!open) {
                    setFormData({});
                    setLocalCode('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setFormData({}); setLocalCode(''); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Floor
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{formData.id ? 'Edit Floor' : 'Create New Floor'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="building_id">Building</Label>
                        <Select
                          value={formData.building_id || ''}
                          onValueChange={(value) => handleParentChange('floor', 'building_id', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select building" />
                          </SelectTrigger>
                          <SelectContent>
                            {buildings
                              .filter(building => {
                                const enterpriseFilters = activeFilters['floors']?.['enterprise_id'];
                                const siteFilters = activeFilters['floors']?.['site_id'];
                                const buildingFilters = activeFilters['floors']?.['building_id'];
                                const matchesEnterprise = !enterpriseFilters?.length || enterpriseFilters.includes(building.enterprise_id);
                                const matchesSite = !siteFilters?.length || siteFilters.includes(building.site_id);
                                const matchesBuilding = !buildingFilters?.length || buildingFilters.includes(building.id);
                                return matchesEnterprise && matchesSite && matchesBuilding;
                              })
                              .map((building) => (
                                <SelectItem key={building.id} value={building.id}>
                                  {building.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={formData.name || ''}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="localCode">Local Code</Label>
                        <Input
                          id="localCode"
                          value={localCode}
                          onChange={(e) => handleLocalCodeChange('floor', e.target.value, formData.building_id)}
                          placeholder="e.g., F2"
                          className="uppercase"
                        />
                        <p className="text-xs text-muted-foreground">Enter the local identifier (alphanumeric, max 10 chars)</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">RDS Code (Auto-generated)</Label>
                        <Input
                          id="code"
                          value={formData.code || ''}
                          readOnly
                          className="bg-muted font-mono"
                          placeholder="=ENT-SITE-BLDG-FLR"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="level">Level</Label>
                        <Input
                          id="level"
                          type="number"
                          value={formData.level || ''}
                          onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="google_position_link">Google Position Link</Label>
                        <Input
                          id="google_position_link"
                          value={formData.google_position_link || ''}
                          onChange={(e) => setFormData({ ...formData, google_position_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                      <Button onClick={() => handleSubmit('floor')} className="w-full" disabled={!formData.code || !formData.building_id}>
                        {formData.id ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={floors}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { key: 'level', label: 'Level', sortable: true },
                    { 
                      key: 'enterprise_id', 
                      label: 'Enterprise',
                      sortable: true,
                      filterable: true,
                      filterOptions: enterprises.map(e => ({ label: e.name, value: e.id })),
                      render: (item: any) => item.buildings?.sites?.enterprises?.name || '-'
                    },
                    { 
                      key: 'site_id', 
                      label: 'Site',
                      sortable: true,
                      filterable: true,
                      filterOptions: sites.map(s => ({ label: s.name, value: s.id })),
                      render: (item: any) => item.buildings?.sites?.name || '-'
                    },
                    { 
                      key: 'building_id', 
                      label: 'Building',
                      sortable: true,
                      filterable: true,
                      filterOptions: buildings.map(b => ({ label: b.name, value: b.id })),
                      render: (item: any) => item.buildings?.name || '-'
                    },
                    { 
                      key: 'google_position_link', 
                      label: 'Location',
                      render: (item) => item.google_position_link ? (
                        <a 
                          href={item.google_position_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View
                        </a>
                      ) : '-'
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onFiltersChange={(filters) => setActiveFilters(prev => ({ ...prev, floors: filters }))}
                  onEdit={(item) => {
                    setFormData({
                      ...item,
                      building_id: item.building_id
                    });
                    setOpenDialog('floor');
                  }}
                  onDelete={(item) => deleteFloor.mutate(item.id)}
                />
              </CardContent>
            </Card>
          </TabsContent>

          {/* Areas Tab */}
          <TabsContent value="areas">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Areas</CardTitle>
                <Dialog open={openDialog === 'area'} onOpenChange={(open) => {
                  setOpenDialog(open ? 'area' : null);
                  if (!open) {
                    setFormData({});
                    setLocalCode('');
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setFormData({}); setLocalCode(''); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Area
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{formData.id ? 'Edit Area' : 'Create New Area'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="floor_id">Floor</Label>
                        <Select
                          value={formData.floor_id || ''}
                          onValueChange={(value) => handleParentChange('area', 'floor_id', value)}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select floor" />
                          </SelectTrigger>
                          <SelectContent>
                            {floors
                              .filter(floor => {
                                const enterpriseFilters = activeFilters['areas']?.['enterprise_id'];
                                const siteFilters = activeFilters['areas']?.['site_id'];
                                const buildingFilters = activeFilters['areas']?.['building_id'];
                                const floorFilters = activeFilters['areas']?.['floor_id'];
                                const matchesEnterprise = !enterpriseFilters?.length || enterpriseFilters.includes(floor.enterprise_id);
                                const matchesSite = !siteFilters?.length || siteFilters.includes(floor.site_id);
                                const matchesBuilding = !buildingFilters?.length || buildingFilters.includes(floor.building_id);
                                const matchesFloor = !floorFilters?.length || floorFilters.includes(floor.id);
                                return matchesEnterprise && matchesSite && matchesBuilding && matchesFloor;
                              })
                              .map((floor) => (
                                <SelectItem key={floor.id} value={floor.id}>
                                  {floor.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={formData.name || ''}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="localCode">Local Code</Label>
                        <Input
                          id="localCode"
                          value={localCode}
                          onChange={(e) => handleLocalCodeChange('area', e.target.value, formData.floor_id)}
                          placeholder="e.g., A1"
                          className="uppercase"
                        />
                        <p className="text-xs text-muted-foreground">Enter the local identifier (alphanumeric, max 10 chars)</p>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">RDS Code (Auto-generated)</Label>
                        <Input
                          id="code"
                          value={formData.code || ''}
                          readOnly
                          className="bg-muted font-mono"
                          placeholder="=ENT-SITE-BLDG-FLR-AREA"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="google_position_link">Google Position Link</Label>
                        <Input
                          id="google_position_link"
                          value={formData.google_position_link || ''}
                          onChange={(e) => setFormData({ ...formData, google_position_link: e.target.value })}
                          placeholder="https://maps.google.com/..."
                        />
                      </div>
                      <Button onClick={() => handleSubmit('area')} className="w-full" disabled={!formData.code || !formData.floor_id}>
                        {formData.id ? 'Update' : 'Create'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={areas}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { 
                      key: 'enterprise_id', 
                      label: 'Enterprise',
                      sortable: true,
                      filterable: true,
                      filterOptions: enterprises.map(e => ({ label: e.name, value: e.id })),
                      render: (item: any) => item.floors?.buildings?.sites?.enterprises?.name || '-'
                    },
                    { 
                      key: 'site_id', 
                      label: 'Site',
                      sortable: true,
                      filterable: true,
                      filterOptions: sites.map(s => ({ label: s.name, value: s.id })),
                      render: (item: any) => item.floors?.buildings?.sites?.name || '-'
                    },
                    { 
                      key: 'building_id', 
                      label: 'Building',
                      sortable: true,
                      filterable: true,
                      filterOptions: buildings.map(b => ({ label: b.name, value: b.id })),
                      render: (item: any) => item.floors?.buildings?.name || '-'
                    },
                    { 
                      key: 'floor_id', 
                      label: 'Floor',
                      sortable: true,
                      filterable: true,
                      filterOptions: floors.map(f => ({ label: f.name, value: f.id })),
                      render: (item: any) => item.floors?.name || '-'
                    },
                    { 
                      key: 'google_position_link', 
                      label: 'Location',
                      render: (item) => item.google_position_link ? (
                        <a 
                          href={item.google_position_link} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <ExternalLink className="h-4 w-4" />
                          View
                        </a>
                      ) : '-'
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onFiltersChange={(filters) => setActiveFilters(prev => ({ ...prev, areas: filters }))}
                  onEdit={(item) => {
                    setFormData({
                      ...item,
                      floor_id: item.floor_id
                    });
                    setOpenDialog('area');
                  }}
                  onDelete={(item) => deleteArea.mutate(item.id)}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default HierarchyManagement;
