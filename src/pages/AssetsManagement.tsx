import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Plus, Download } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { generateQRCode, generateAssetUrl } from '@/lib/qrcode';

const AssetsManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [formData, setFormData] = useState<any>({});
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
      const uid = `AST-${Date.now()}`;
      const url = generateAssetUrl(uid);
      const qrCode = await generateQRCode(url);
      
      const { error } = await supabase.from('assets').insert({
        ...data,
        uid,
        qr_code_data: qrCode,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      toast({ title: 'Asset created successfully' });
      setOpenDialog(false);
      setFormData({});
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

  const downloadQRCode = (qrCodeData: string, assetName: string) => {
    const link = document.createElement('a');
    link.href = qrCodeData;
    link.download = `${assetName.replace(/\s+/g, '-')}-QR.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
            <Dialog open={openDialog} onOpenChange={setOpenDialog}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Asset
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New Asset</DialogTitle>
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
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="asset_class_id">Asset Class</Label>
                    <Select
                      value={formData.asset_class_id || ''}
                      onValueChange={(value) => setFormData({ ...formData, asset_class_id: value })}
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
                    <Label htmlFor="area_id">Area (Optional)</Label>
                    <Select
                      value={formData.area_id || ''}
                      onValueChange={(value) => setFormData({ ...formData, area_id: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select area" />
                      </SelectTrigger>
                      <SelectContent>
                        {areas.map((area) => (
                          <SelectItem key={area.id} value={area.id}>
                            {area.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={() => createAsset.mutate(formData)} className="w-full">
                    Create Asset
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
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
      </main>
    </div>
  );
};

export default AssetsManagement;
