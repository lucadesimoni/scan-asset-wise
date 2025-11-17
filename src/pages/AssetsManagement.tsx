import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, Download } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { AssetEditDialog } from '@/components/AssetEditDialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { generateQRCode, generateAssetUrl } from '@/lib/qrcode';
import { assetSchema } from '@/lib/validation';
import { z } from 'zod';

const AssetsManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [editingAsset, setEditingAsset] = useState<any>(null);
  const [selectedAssets, setSelectedAssets] = useState<any[]>([]);

  if (!hasRole('admin') && !hasRole('configurator')) {
    navigate('/');
    return null;
  }

  const { data: assets = [] } = useQuery({
    queryKey: ['assets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('assets')
        .select('*, asset_classes(name), areas(name)')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const { data: assetClasses = [] } = useQuery({
    queryKey: ['asset-classes'],
    queryFn: async () => {
      const { data, error } = await supabase.from('asset_classes').select('*');
      if (error) throw error;
      return data;
    },
  });

  const { data: assetSubclasses = [] } = useQuery({
    queryKey: ['asset-subclasses'],
    queryFn: async () => {
      const { data, error } = await supabase.from('asset_subclasses').select('*');
      if (error) throw error;
      return data;
    },
  });

  const { data: areas = [] } = useQuery({
    queryKey: ['areas'],
    queryFn: async () => {
      const { data, error } = await supabase.from('areas').select('*');
      if (error) throw error;
      return data;
    },
  });

  const createAsset = useMutation({
    mutationFn: async (data: any) => {
      const validated = assetSchema.parse(data) as { name: string; asset_class_id: string; description?: string | null; asset_subclass_id?: string | null; area_id?: string | null };
      const uid = `AST-${Date.now()}`;
      const url = generateAssetUrl(uid);
      const qrCode = await generateQRCode(url);
      
      const { error } = await supabase.from('assets').insert([{
        ...validated,
        uid,
        qr_code_data: qrCode,
      }]);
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
          title: 'Error creating asset', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      toast({ title: 'Asset created successfully' });
      setOpenDialog(false);
    },
  });

  const updateAsset = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const validated = assetSchema.parse(data) as { name: string; asset_class_id: string; description?: string | null; asset_subclass_id?: string | null; area_id?: string | null };
      const { error } = await supabase.from('assets').update(validated).eq('id', id);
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
          title: 'Error updating asset', 
          description: error.message,
          variant: 'destructive' 
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      toast({ title: 'Asset updated successfully' });
      setEditingAsset(null);
    },
  });

  const deleteAsset = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('assets').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      toast({ title: 'Asset deleted successfully' });
    },
  });

  const handleSaveAsset = (data: any) => {
    if (editingAsset) {
      updateAsset.mutate({ id: editingAsset.id, data });
    } else {
      createAsset.mutate(data);
    }
  };

  const downloadQRCode = (qrCodeData: string, assetName: string) => {
    if (!qrCodeData) {
      toast({ 
        title: 'QR Code not available',
        description: 'This asset does not have a QR code generated yet.',
        variant: 'destructive'
      });
      return;
    }
    const link = document.createElement('a');
    link.href = qrCodeData;
    link.download = `${assetName.replace(/\s+/g, '-')}-QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: 'QR Code downloaded' });
  };

  const downloadMultipleQRCodes = () => {
    if (selectedAssets.length === 0) return;
    
    selectedAssets.forEach((asset, index) => {
      if (asset.qr_code_data) {
        setTimeout(() => {
          downloadQRCode(asset.qr_code_data, asset.name);
        }, index * 300); // Stagger downloads to avoid browser blocking
      }
    });
    
    toast({ 
      title: `Downloading ${selectedAssets.length} QR codes`,
      description: 'QR codes will be downloaded sequentially'
    });
    setSelectedAssets([]);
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
          <h1 className="text-3xl font-bold text-foreground mb-2">Asset Management</h1>
          <p className="text-muted-foreground">
            Create and manage your assets with QR codes
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Assets</CardTitle>
            <Button onClick={() => { setEditingAsset(null); setOpenDialog(true); }}>
              <Plus className="mr-2 h-4 w-4" />
              Create Asset
            </Button>
          </CardHeader>
          <CardContent>
            <DataTable
              data={assets}
              columns={[
                { key: 'uid', label: 'UID' },
                { key: 'name', label: 'Name' },
                { 
                  key: 'asset_classes', 
                  label: 'Class',
                  render: (item) => item.asset_classes?.name || '-'
                },
                { 
                  key: 'areas', 
                  label: 'Area',
                  render: (item) => item.areas?.name || '-'
                },
              ]}
              searchKeys={['name', 'uid']}
              onEdit={(item) => { setEditingAsset(item); setOpenDialog(true); }}
              onDelete={(item) => deleteAsset.mutate(item.id)}
              selectable={true}
              selectedItems={selectedAssets}
              onSelectionChange={setSelectedAssets}
              bulkActions={
                <Button onClick={downloadMultipleQRCodes} size="sm">
                  <Download className="mr-2 h-4 w-4" />
                  Download Selected QR Codes
                </Button>
              }
              actions={(item) => (
                item.qr_code_data && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => downloadQRCode(item.qr_code_data, item.name)}
                    title="Download QR Code"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                )
              )}
            />
          </CardContent>
        </Card>

        <AssetEditDialog
          open={openDialog}
          onOpenChange={setOpenDialog}
          asset={editingAsset}
          assetClasses={assetClasses}
          assetSubclasses={assetSubclasses}
          areas={areas}
          onSave={handleSaveAsset}
        />
      </main>
    </div>
  );
};

export default AssetsManagement;
