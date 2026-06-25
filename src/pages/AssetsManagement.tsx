import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Plus, Download, Eye, Printer } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DataTable } from '@/components/DataTable';
import { AssetEditDialog } from '@/components/AssetEditDialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { generateQRCode, generateAssetUrl } from '@/lib/qrcode';
import { assetSchema } from '@/lib/validation';
import { z } from 'zod';

// Generate 8-character unique alphanumeric string
const generateUniqueId = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

const AssetsManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [editingAsset, setEditingAsset] = useState<any>(null);
  const [selectedAssets, setSelectedAssets] = useState<any[]>([]);
  const [viewingQRCode, setViewingQRCode] = useState<{ open: boolean; asset: any | null }>({ 
    open: false, 
    asset: null 
  });
  const [printDialog, setPrintDialog] = useState<{ open: boolean; assets: any[] }>({ 
    open: false, 
    assets: [] 
  });
  const [printSize, setPrintSize] = useState<string>('medium');

  const allowed = hasRole('admin') || hasRole('configurator');
  useEffect(() => {
    if (!allowed) navigate('/');
  }, [allowed, navigate]);
  if (!allowed) return null;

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
      const { data, error } = await supabase
        .from('areas')
        .select('*, floors(*, buildings(*, sites(*)))');
      if (error) throw error;
      return data;
    },
  });

  const createAsset = useMutation({
    mutationFn: async (data: any) => {
      const validated = assetSchema.parse(data) as { name: string; asset_class_id: string; description?: string | null; asset_subclass_id?: string | null; area_id?: string | null };

      // Resolve site/building codes once for UID prefix
      let prefix = 'AST';
      if (validated.area_id) {
        const { data: areaData, error: areaError } = await supabase
          .from('areas')
          .select('floors(buildings(code, sites(code)))')
          .eq('id', validated.area_id)
          .single();
        if (!areaError && areaData?.floors?.buildings) {
          const siteCode = areaData.floors.buildings.sites?.code || 'UNKNOWN';
          const buildingCode = areaData.floors.buildings.code || 'UNKNOWN';
          prefix = `${siteCode}-${buildingCode}`;
        }
      }

      // Retry on unique-constraint collision (23505 on assets_uid_unique)
      let lastError: any = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const uid = `${prefix}-${generateUniqueId()}`;
        const url = generateAssetUrl(uid);
        const qrCode = await generateQRCode(url);
        const { error } = await supabase.from('assets').insert([{
          ...validated,
          uid,
          qr_code_data: qrCode,
        }]);
        if (!error) return;
        if (error.code !== '23505') throw error;
        lastError = error;
      }
      throw lastError ?? new Error('Could not generate a unique asset UID');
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
      
      // Get the current asset to retrieve its UID
      const { data: currentAsset } = await supabase
        .from('assets')
        .select('uid')
        .eq('id', id)
        .single();
      
      if (currentAsset) {
        // Regenerate QR code with current data
        const url = generateAssetUrl(currentAsset.uid);
        const qrCode = await generateQRCode(url);
        
        const { error } = await supabase.from('assets').update({
          ...validated,
          qr_code_data: qrCode
        }).eq('id', id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('assets').update(validated).eq('id', id);
        if (error) throw error;
      }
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
    
    try {
      const link = document.createElement('a');
      link.href = qrCodeData;
      link.download = `${assetName.replace(/[^a-zA-Z0-9]/g, '-')}-QR.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast({ title: 'QR Code downloaded successfully' });
    } catch (error) {
      toast({ 
        title: 'Download failed',
        description: 'Failed to download QR code. Please try again.',
        variant: 'destructive'
      });
    }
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

  const regenerateQRCodes = useMutation({
    mutationFn: async (assets: any[]) => {
      const updates = assets.map(async (asset) => {
        const url = generateAssetUrl(asset.uid);
        const qrCode = await generateQRCode(url);
        
        const { error } = await supabase
          .from('assets')
          .update({ qr_code_data: qrCode })
          .eq('id', asset.id);
        
        if (error) throw error;
      });
      
      await Promise.all(updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] });
      toast({ 
        title: 'QR codes regenerated successfully',
        description: `Updated ${selectedAssets.length} asset(s)`
      });
      setSelectedAssets([]);
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error regenerating QR codes', 
        description: error.message,
        variant: 'destructive' 
      });
    },
  });

  const handleRegenerateQRCodes = () => {
    if (selectedAssets.length === 0) return;
    regenerateQRCodes.mutate(selectedAssets);
  };

  const getSizeInPixels = (size: string): number => {
    switch (size) {
      case 'small': return 200;
      case 'medium': return 400;
      case 'large': return 600;
      case 'xlarge': return 800;
      default: return 400;
    }
  };

  // HTML escape utility to prevent XSS attacks
  const escapeHtml = (str: string): string => {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  const handlePrint = async (assets: any[]) => {
    const size = getSizeInPixels(printSize);
    
    // Create a hidden container for printing
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast({ 
        title: 'Print blocked',
        description: 'Please allow pop-ups to print QR codes',
        variant: 'destructive'
      });
      return;
    }

    // Generate QR codes at the selected size
    const qrCodesHtml = await Promise.all(
      assets.map(async (asset) => {
        const url = generateAssetUrl(asset.uid);
        const qrCode = await generateQRCode(url, size);
        
        // Sanitize user-controlled values to prevent XSS
        const safeName = escapeHtml(asset.name);
        const safeUid = escapeHtml(asset.uid);
        
        return `
          <div style="page-break-inside: avoid; margin-bottom: 40px; text-align: center;">
            <img src="${qrCode}" alt="QR Code for ${safeName}" style="display: block; margin: 0 auto;" />
            <div style="margin-top: 16px; font-size: 14px; font-weight: 600;">${safeName}</div>
            <div style="margin-top: 8px; font-size: 12px; font-family: monospace; color: #666;">${safeUid}</div>
          </div>
        `;
      })
    );

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print QR Codes</title>
          <style>
            @media print {
              @page { margin: 1cm; }
              body { margin: 0; padding: 20px; }
            }
            body {
              font-family: system-ui, -apple-system, sans-serif;
              padding: 20px;
            }
          </style>
        </head>
        <body>
          ${qrCodesHtml.join('')}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => window.close(), 100);
            };
          </script>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    setPrintDialog({ open: false, assets: [] });
    setSelectedAssets([]);
    
    toast({ 
      title: 'Print dialog opened',
      description: `Printing ${assets.length} QR code(s)`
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
                { key: 'uid', label: 'UID', sortable: true },
                { 
                  key: 'guid', 
                  label: 'GUID',
                  sortable: true,
                  render: (item) => (
                    <span className="font-mono text-xs text-muted-foreground" title={item.guid}>
                      {item.guid ? item.guid.slice(0, 8) + '…' : '-'}
                    </span>
                  )
                },
                { key: 'name', label: 'Name', sortable: true },
                { 
                  key: 'asset_class_id', 
                  label: 'Class',
                  sortable: true,
                  filterable: true,
                  filterOptions: assetClasses.map(ac => ({ label: ac.name, value: ac.id })),
                  render: (item) => item.asset_classes?.name || '-'
                },
                { 
                  key: 'area_id', 
                  label: 'Area',
                  sortable: true,
                  filterable: true,
                  filterOptions: areas.map(a => ({ label: a.name, value: a.id })),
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
                <div className="flex gap-2 flex-wrap">
                  <Button 
                    onClick={handleRegenerateQRCodes} 
                    size="sm"
                    variant="outline"
                    disabled={regenerateQRCodes.isPending}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    {regenerateQRCodes.isPending ? 'Regenerating...' : 'Regenerate QR Codes'}
                  </Button>
                  <Button 
                    onClick={() => setPrintDialog({ open: true, assets: selectedAssets })} 
                    size="sm"
                    variant="outline"
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print Selected QR Codes
                  </Button>
                  <Button onClick={downloadMultipleQRCodes} size="sm">
                    <Download className="mr-2 h-4 w-4" />
                    Download Selected QR Codes
                  </Button>
                </div>
              }
              actions={(item) => (
                item.qr_code_data && (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setViewingQRCode({ open: true, asset: item })}
                      title="View QR Code"
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setPrintDialog({ open: true, assets: [item] })}
                      title="Print QR Code"
                    >
                      <Printer className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => downloadQRCode(item.qr_code_data, item.name)}
                      title="Download QR Code"
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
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

        <Dialog open={viewingQRCode.open} onOpenChange={(open) => setViewingQRCode({ open, asset: null })}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>QR Code - {viewingQRCode.asset?.name}</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center gap-4 py-4">
              {viewingQRCode.asset?.qr_code_data && (
                <>
                  <img 
                    src={viewingQRCode.asset.qr_code_data} 
                    alt={`QR Code for ${viewingQRCode.asset.name}`}
                    className="w-64 h-64 border-2 border-border rounded-lg"
                  />
                  <div className="flex flex-col gap-2 w-full">
                    <p className="text-sm text-muted-foreground text-center">
                      UID: <span className="font-mono font-semibold text-foreground">{viewingQRCode.asset.uid}</span>
                    </p>
                    <Button 
                      onClick={() => downloadQRCode(viewingQRCode.asset.qr_code_data, viewingQRCode.asset.name)}
                      className="w-full"
                    >
                      <Download className="mr-2 h-4 w-4" />
                      Download QR Code
                    </Button>
                  </div>
                </>
              )}
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={printDialog.open} onOpenChange={(open) => setPrintDialog({ open, assets: [] })}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Print QR Codes</DialogTitle>
            </DialogHeader>
            <div className="flex flex-col gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="print-size">QR Code Size</Label>
                <Select value={printSize} onValueChange={setPrintSize}>
                  <SelectTrigger id="print-size">
                    <SelectValue placeholder="Select size" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small (200px)</SelectItem>
                    <SelectItem value="medium">Medium (400px)</SelectItem>
                    <SelectItem value="large">Large (600px)</SelectItem>
                    <SelectItem value="xlarge">Extra Large (800px)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="text-sm text-muted-foreground">
                {printDialog.assets.length === 1 
                  ? `Printing QR code for: ${printDialog.assets[0]?.name}`
                  : `Printing ${printDialog.assets.length} QR codes`
                }
              </div>
              <Button onClick={() => handlePrint(printDialog.assets)} className="w-full">
                <Printer className="mr-2 h-4 w-4" />
                Print
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default AssetsManagement;
