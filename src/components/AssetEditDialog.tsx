import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const assetFormSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  description: z.string().optional(),
  asset_class_id: z.string().min(1, "Asset class is required"),
  asset_subclass_id: z.string().optional(),
  area_id: z.string().optional(),
});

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
  const form = useForm<z.infer<typeof assetFormSchema>>({
    resolver: zodResolver(assetFormSchema),
    defaultValues: {
      name: '',
      description: '',
      asset_class_id: '',
      asset_subclass_id: '',
      area_id: '',
    },
  });

  useEffect(() => {
    if (asset) {
      form.reset({
        name: asset.name || '',
        description: asset.description || '',
        asset_class_id: asset.asset_class_id || '',
        asset_subclass_id: asset.asset_subclass_id || '',
        area_id: asset.area_id || '',
      });
    } else {
      form.reset({
        name: '',
        description: '',
        asset_class_id: '',
        asset_subclass_id: '',
        area_id: '',
      });
    }
  }, [asset, form]);

  const selectedClassId = form.watch('asset_class_id');
  const filteredSubclasses = assetSubclasses.filter(
    (sc) => sc.asset_class_id === selectedClassId
  );

  const handleSubmit = (data: z.infer<typeof assetFormSchema>) => {
    onSave(data);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{asset ? 'Edit Asset' : 'Create Asset'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="asset_class_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Asset Class <span className="text-destructive">*</span></FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      form.setValue('asset_subclass_id', '');
                    }} 
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select asset class" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {assetClasses.map((ac) => (
                        <SelectItem key={ac.id} value={ac.id}>
                          {ac.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="asset_subclass_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Asset Subclass</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} disabled={!selectedClassId}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select asset subclass" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {filteredSubclasses.map((sc) => (
                        <SelectItem key={sc.id} value={sc.id}>
                          {sc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="area_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Area</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select area" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {areas.map((area) => (
                        <SelectItem key={area.id} value={area.id}>
                          {area.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full">
              {asset ? 'Save Changes' : 'Create'}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
