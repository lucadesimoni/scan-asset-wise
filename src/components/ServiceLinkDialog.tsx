import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ServiceLinkDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  services: any[];
  linkedServiceIds: string[];
  onSave: (serviceIds: string[]) => void;
}

export function ServiceLinkDialog({
  open,
  onOpenChange,
  title,
  services,
  linkedServiceIds,
  onSave,
}: ServiceLinkDialogProps) {
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  useEffect(() => {
    setSelectedServices(linkedServiceIds);
  }, [linkedServiceIds, open]);

  const toggleService = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleSave = () => {
    onSave(selectedServices);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ScrollArea className="max-h-96 py-4">
          <div className="space-y-4">
            {services.map((service) => (
              <div key={service.id} className="flex items-center space-x-2">
                <Checkbox
                  id={service.id}
                  checked={selectedServices.includes(service.id)}
                  onCheckedChange={() => toggleService(service.id)}
                />
                <Label
                  htmlFor={service.id}
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  {service.name}
                  {service.description && (
                    <span className="block text-xs text-muted-foreground mt-1">
                      {service.description}
                    </span>
                  )}
                </Label>
              </div>
            ))}
            {services.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">
                No services available
              </p>
            )}
          </div>
        </ScrollArea>
        <Button onClick={handleSave} className="w-full">
          Save Services
        </Button>
      </DialogContent>
    </Dialog>
  );
}
