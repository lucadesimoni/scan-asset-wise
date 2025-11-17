import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';

interface AssetEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset: any | null;
  assetClasses: any[];
  assetSubclasses: any[];
  areas: any[];
  onSave: (data: any) => void;
}

export function AssetEditDialog({
  open,
  onOpenChange,
  asset,
  assetClasses,
  assetSubclasses,
  areas,
  onSave,
}: AssetEditDialogProps) {
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (asset) {
      setFormData({
        name: asset.name || '',
        description: asset.description || '',
        asset_class_id: asset.asset_class_id || '',
        asset_subclass_id: asset.asset_subclass_id || '',
        area_id: asset.area_id || '',
      });
    } else {
      setFormData({});
    }
  }, [asset]);

  const filteredSubclasses = assetSubclasses.filter(
    (sc) => sc.asset_class_id === formData.asset_class_id
  );

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asset ? 'Edit Asset' : 'Create Asset'}</DialogTitle>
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
              onValueChange={(value) =>
                setFormData({ ...formData, asset_class_id: value, asset_subclass_id: '' })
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
            <Label htmlFor="asset_subclass_id">Asset Subclass (Optional)</Label>
            <Select
              value={formData.asset_subclass_id || ''}
              onValueChange={(value) => setFormData({ ...formData, asset_subclass_id: value })}
              disabled={!formData.asset_class_id}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select asset subclass" />
              </SelectTrigger>
              <SelectContent>
                {filteredSubclasses.map((sc) => (
                  <SelectItem key={sc.id} value={sc.id}>
                    {sc.name}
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
          <Button onClick={handleSave} className="w-full">
            {asset ? 'Save Changes' : 'Create Asset'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
