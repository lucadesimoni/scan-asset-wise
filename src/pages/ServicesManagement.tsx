import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Plus } from 'lucide-react';
import { DataTable } from '@/components/DataTable';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { serviceSchema } from '@/lib/validation';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';

const ServicesManagement = () => {
  const { hasRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDialog, setOpenDialog] = useState(false);
  const [editingService, setEditingService] = useState<any>(null);
  
  const form = useForm<z.infer<typeof serviceSchema>>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: '',
      type: 'link',
      url: '',
      description: '',
      icon: 'link',
    },
  });

  useEffect(() => {
    if (editingService) {
      form.reset({
        name: editingService.name || '',
        type: editingService.type || 'link',
        url: editingService.url || '',
        description: editingService.description || '',
        icon: editingService.icon || 'link',
      });
    } else {
      form.reset({
        name: '',
        type: 'link',
        url: '',
        description: '',
        icon: 'link',
      });
    }
  }, [editingService, form]);

  if (!hasRole('admin')) {
    navigate('/');
    return null;
  }

  const { data: services = [] } = useQuery({
    queryKey: ['services'],
    queryFn: async () => {
      const { data, error } = await supabase.from('services').select('*').order('name');
      if (error) throw error;
      return data;
    },
  });

  const createService = useMutation({
    mutationFn: async (data: z.infer<typeof serviceSchema>) => {
      const insertData = {
        name: data.name,
        type: data.type,
        url: data.type === 'link' ? data.url : null,
        description: data.description,
        icon: data.icon,
      };
      const { error } = await supabase.from('services').insert([insertData]);
      if (error) throw error;
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error creating service', 
        description: error.message,
        variant: 'destructive' 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({ title: 'Service created successfully' });
      setOpenDialog(false);
      setEditingService(null);
      form.reset();
    },
  });

  const updateService = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: z.infer<typeof serviceSchema> }) => {
      const updateData = {
        name: data.name,
        type: data.type,
        url: data.type === 'link' ? data.url : null,
        description: data.description,
        icon: data.icon,
      };
      const { error } = await supabase.from('services').update(updateData).eq('id', id);
      if (error) throw error;
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error updating service', 
        description: error.message,
        variant: 'destructive' 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({ title: 'Service updated successfully' });
      setOpenDialog(false);
      setEditingService(null);
      form.reset();
    },
  });

  const deleteService = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('services').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      toast({ title: 'Service deleted successfully' });
    },
  });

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
          <h1 className="text-3xl font-bold text-foreground mb-2">Services Management</h1>
          <p className="text-muted-foreground">
            Manage available services and their URLs
          </p>
        </div>

        <Card className="shadow-card">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Services</CardTitle>
            <Dialog open={openDialog} onOpenChange={(open) => {
              setOpenDialog(open);
              if (!open) { 
                setEditingService(null); 
                form.reset();
              }
            }}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Service
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingService ? 'Edit Service' : 'Create New Service'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit((data) => {
                    if (editingService) {
                      updateService.mutate({ id: editingService.id, data });
                    } else {
                      createService.mutate(data);
                    }
                  })} className="space-y-4 py-4">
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
                      name="type"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type <span className="text-destructive">*</span></FormLabel>
                          <FormControl>
                            <select {...field} className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors">
                              <option value="link">External Link (ITSM)</option>
                              <option value="feedback">Feedback</option>
                              <option value="defect">Report Defect</option>
                            </select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {form.watch("type") === "link" && (
                      <FormField
                        control={form.control}
                        name="url"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>URL <span className="text-destructive">*</span></FormLabel>
                            <FormControl>
                              <Input type="url" {...field} value={field.value || ''} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea {...field} value={field.value || ''} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="icon"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Icon</FormLabel>
                          <FormControl>
                            <Input {...field} value={field.value || ''} placeholder="link" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <Button type="submit" className="w-full">
                      {editingService ? 'Update' : 'Create'}
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <DataTable
              data={services}
              columns={[
                { key: 'name', label: 'Name', sortable: true },
                { 
                  key: 'type', 
                  label: 'Type', 
                  sortable: true,
                  render: (item: any) => {
                    const typeLabels = {
                      link: 'External Link',
                      feedback: 'Feedback',
                      defect: 'Report Defect'
                    };
                    return typeLabels[item.type as keyof typeof typeLabels] || item.type;
                  }
                },
                { 
                  key: 'url', 
                  label: 'URL', 
                  sortable: true,
                  render: (item: any) => item.url || '-'
                },
                { key: 'description', label: 'Description' },
              ]}
              searchKeys={['name', 'url']}
              onEdit={(item) => {
                setEditingService(item);
                setOpenDialog(true);
              }}
              onDelete={(item) => deleteService.mutate(item.id)}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
};

export default ServicesManagement;
