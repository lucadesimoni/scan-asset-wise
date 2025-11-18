import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, Link as LinkIcon } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { AssetClassEditDialog } from '@/components/AssetClassEditDialog';
import { ServiceLinkDialog } from '@/components/ServiceLinkDialog';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { assetClassSchema, assetSubclassSchema } from '@/lib/validation';
import { z } from 'zod';

const AssetClassesManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openClassDialog, setOpenClassDialog] = useState(false);
  const [openSubclassDialog, setOpenSubclassDialog] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [editingSubclass, setEditingSubclass] = useState<any>(null);
  const [subclassFormData, setSubclassFormData] = useState<any>({});
  const [serviceLinkDialog, setServiceLinkDialog] = useState<{
    open: boolean;
    type: 'class' | 'subclass';
    id: string;
    title: string;
  }>({ open: false, type: 'class', id: '', title: '' });

  if (!hasRole('admin')) {
    navigate('/');
    return null;
  }

  const { data: assetClasses = [] } = useQuery({
    queryKey: ['asset-classes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('asset_classes').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: assetSubclasses = [] } = useQuery({
    queryKey: ['asset-subclasses'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('asset_subclasses')
        .select('*, asset_classes(name)')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: classServices = [] } = useQuery({
    queryKey: ['class-services'],
    queryFn: async () => {
      const { data, error } = await supabase.from('class_services').select('*');
      if (error) throw error;
      return data;
    },
  });

  const createAssetClass = useMutation({
    mutationFn: async (data: any) => {
      const validated = assetClassSchema.parse(data) as { name: string; code: string; description?: string | null };
      const { error } = await supabase.from('asset_classes').insert([validated]);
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
          title: 'Error creating asset class', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-classes'] });
      toast({ title: 'Asset class created successfully' });
      setOpenClassDialog(false);
    },
  });

  const updateAssetClass = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = assetClassSchema.parse(data) as { name: string; code: string; description?: string | null };
      const { error } = await supabase.from('asset_classes').update(validated).eq('id', id);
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
          title: 'Error updating asset class', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-classes'] });
      toast({ title: 'Asset class updated successfully' });
      setEditingClass(null);
    },
  });

  const deleteAssetClass = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('asset_classes').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-classes'] });
      toast({ title: 'Asset class deleted successfully' });
    },
  });

  const createSubclass = useMutation({
    mutationFn: async (data: any) => {
      const { error } = await supabase.from('asset_subclasses').insert(data);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-subclasses'] });
      toast({ title: 'Subclass created successfully' });
      setOpenSubclassDialog(false);
      setSubclassFormData({});
    },
  });

  const updateSubclass = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const { error } = await supabase.from('asset_subclasses').update(data).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-subclasses'] });
      toast({ title: 'Subclass updated successfully' });
      setEditingSubclass(null);
      setOpenSubclassDialog(false);
    },
  });

  const deleteSubclass = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('asset_subclasses').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['asset-subclasses'] });
      toast({ title: 'Subclass deleted successfully' });
    },
  });

  const updateClassServices = useMutation({
    mutationFn: async ({ classId, subclassId, serviceIds }: { classId?: string; subclassId?: string; serviceIds: string[] }) => {
      // First delete existing services
      if (classId) {
        await supabase.from('class_services').delete().eq('asset_class_id', classId).is('asset_subclass_id', null);
      }
      if (subclassId) {
        await supabase.from('class_services').delete().eq('asset_subclass_id', subclassId);
      }

      // Then insert new services
      const inserts = serviceIds.map(serviceId => ({
        service_id: serviceId,
        asset_class_id: classId || null,
        asset_subclass_id: subclassId || null,
      }));

      if (inserts.length > 0) {
        const { error } = await supabase.from('class_services').insert(inserts);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['class-services'] });
      toast({ title: 'Services updated successfully' });
      setServiceLinkDialog({ open: false, type: 'class', id: '', title: '' });
    },
  });

  const handleSaveClass = (data: any) => {
    if (editingClass) {
      updateAssetClass.mutate({ id: editingClass.id, data });
    } else {
      createAssetClass.mutate(data);
    }
  };

  const handleSaveSubclass = () => {
    if (editingSubclass) {
      updateSubclass.mutate({ id: editingSubclass.id, data: subclassFormData });
    } else {
      createSubclass.mutate(subclassFormData);
    }
  };

  const getLinkedServices = (classId?: string, subclassId?: string) => {
    return classServices
      .filter(cs => {
        if (subclassId) return cs.asset_subclass_id === subclassId;
        if (classId) return cs.asset_class_id === classId && !cs.asset_subclass_id;
        return false;
      })
      .map(cs => cs.service_id);
  };

  const openServiceDialog = (type: 'class' | 'subclass', id: string, name: string) => {
    setServiceLinkDialog({
      open: true,
      type,
      id,
      title: `Link Services to ${name}`,
    });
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Asset Classes Management</h1>
          <p className="text-muted-foreground">
            Define asset types, subclasses, and their services
          </p>
        </div>

        <Tabs defaultValue="classes" className="space-y-6">
          <TabsList>
            <TabsTrigger value="classes">Asset Classes</TabsTrigger>
            <TabsTrigger value="subclasses">Asset Subclasses</TabsTrigger>
          </TabsList>

          <TabsContent value="classes">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Asset Classes</CardTitle>
                <Button onClick={() => { setEditingClass(null); setOpenClassDialog(true); }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Asset Class
                </Button>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={assetClasses}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    { key: 'description', label: 'Description' },
                    {
                      key: 'services',
                      label: 'Services',
                      render: (item) => (
                        <Badge variant="secondary">
                          {getLinkedServices(item.id).length} linked
                        </Badge>
                      ),
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onEdit={(item) => { setEditingClass(item); setOpenClassDialog(true); }}
                  onDelete={(item) => deleteAssetClass.mutate(item.id)}
                  actions={(item) => (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openServiceDialog('class', item.id, item.name)}
                      title="Link Services"
                    >
                      <LinkIcon className="h-4 w-4" />
                    </Button>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="subclasses">
            <Card className="shadow-card">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Asset Subclasses</CardTitle>
                <Dialog open={openSubclassDialog} onOpenChange={setOpenSubclassDialog}>
                  <DialogTrigger asChild>
                    <Button onClick={() => { setEditingSubclass(null); setSubclassFormData({}); }}>
                      <Plus className="mr-2 h-4 w-4" />
                      Create Subclass
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingSubclass ? 'Edit Subclass' : 'Create Subclass'}</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="asset_class_id">Asset Class</Label>
                        <Select
                          value={subclassFormData.asset_class_id || ''}
                          onValueChange={(value) =>
                            setSubclassFormData({ ...subclassFormData, asset_class_id: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select asset class" />
                          </SelectTrigger>
                          <SelectContent>
                            {assetClasses.map((ac) => (
                              <SelectItem key={ac.id} value={ac.id}>
                                {ac.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="name">Name</Label>
                        <Input
                          id="name"
                          value={subclassFormData.name || ''}
                          onChange={(e) =>
                            setSubclassFormData({ ...subclassFormData, name: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="code">Code</Label>
                        <Input
                          id="code"
                          value={subclassFormData.code || ''}
                          onChange={(e) =>
                            setSubclassFormData({ ...subclassFormData, code: e.target.value })
                          }
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={subclassFormData.description || ''}
                          onChange={(e) =>
                            setSubclassFormData({ ...subclassFormData, description: e.target.value })
                          }
                        />
                      </div>
                      <Button onClick={handleSaveSubclass} className="w-full">
                        {editingSubclass ? 'Save Changes' : 'Create Subclass'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <DataTable
                  data={assetSubclasses}
                  columns={[
                    { key: 'code', label: 'Code', sortable: true },
                    { key: 'name', label: 'Name', sortable: true },
                    {
                      key: 'asset_class_id',
                      label: 'Parent Class',
                      sortable: true,
                      filterable: true,
                      filterOptions: assetClasses.map(ac => ({ label: ac.name, value: ac.id })),
                      render: (item) => item.asset_classes?.name || '-',
                    },
                    { key: 'description', label: 'Description' },
                    {
                      key: 'services',
                      label: 'Services',
                      render: (item) => (
                        <Badge variant="secondary">
                          {getLinkedServices(undefined, item.id).length} linked
                        </Badge>
                      ),
                    },
                  ]}
                  searchKeys={['name', 'code']}
                  onEdit={(item) => {
                    setEditingSubclass(item);
                    setSubclassFormData({
                      asset_class_id: item.asset_class_id,
                      name: item.name,
                      code: item.code,
                      description: item.description,
                    });
                    setOpenSubclassDialog(true);
                  }}
                  onDelete={(item) => deleteSubclass.mutate(item.id)}
                  actions={(item) => (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => openServiceDialog('subclass', item.id, item.name)}
                      title="Link Services"
                    >
                      <LinkIcon className="h-4 w-4" />
                    </Button>
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <AssetClassEditDialog
          open={openClassDialog}
          onOpenChange={setOpenClassDialog}
          assetClass={editingClass}
          onSave={handleSaveClass}
        />

        <ServiceLinkDialog
          open={serviceLinkDialog.open}
          onOpenChange={(open) => setServiceLinkDialog(prev => ({ ...prev, open }))}
          title={serviceLinkDialog.title}
          services={services}
          linkedServiceIds={getLinkedServices(
            serviceLinkDialog.type === 'class' ? serviceLinkDialog.id : undefined,
            serviceLinkDialog.type === 'subclass' ? serviceLinkDialog.id : undefined
          )}
          onSave={(serviceIds) => {
            updateClassServices.mutate({
              classId: serviceLinkDialog.type === 'class' ? serviceLinkDialog.id : undefined,
              subclassId: serviceLinkDialog.type === 'subclass' ? serviceLinkDialog.id : undefined,
              serviceIds,
            });
          }}
        />
      </main>
    </div>
  );
};

export default AssetClassesManagement;
