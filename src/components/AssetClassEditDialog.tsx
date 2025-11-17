import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface AssetClassEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assetClass: any | null;
  onSave: (data: any) => void;
}

export function AssetClassEditDialog({
  open,
  onOpenChange,
  assetClass,
  onSave,
}: AssetClassEditDialogProps) {
  const [formData, setFormData] = useState<any>({});

  useEffect(() => {
    if (assetClass) {
      setFormData({
        name: assetClass.name || '',
        code: assetClass.code || '',
        description: assetClass.description || '',
      });
    } else {
      setFormData({});
    }
  }, [assetClass]);

  const handleSave = () => {
    onSave(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{assetClass ? 'Edit Asset Class' : 'Create Asset Class'}</DialogTitle>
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
            <Label htmlFor="code">Code</Label>
            <Input
              id="code"
              value={formData.code || ''}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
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
          <Button onClick={handleSave} className="w-full">
            {assetClass ? 'Save Changes' : 'Create'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
