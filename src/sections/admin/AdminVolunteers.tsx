import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Users,
  Plus,
  Edit,
  Trash2,
  Phone,
  MessageCircle,
  User
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { Volunteer } from '@/types';

export function AdminVolunteers() {
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingVolunteer, setEditingVolunteer] = useState<Volunteer | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('');

  useEffect(() => {
    fetchVolunteers();
  }, []);

  const fetchVolunteers = async () => {
    const { data } = await supabase
      .from('volunteers')
      .select('*')
      .order('name');

    if (data) {
      setVolunteers(data as Volunteer[]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingVolunteer) {
        const { error } = await supabase
          .from('volunteers')
          .update({ name, whatsapp, phone, role })
          .eq('id', editingVolunteer.id);

        if (error) throw error;
        toast.success('Volunteer updated successfully!');
      } else {
        const { error } = await supabase
          .from('volunteers')
          .insert({ name, whatsapp, phone, role });

        if (error) throw error;
        toast.success('Volunteer added successfully!');
      }

      setIsDialogOpen(false);
      setEditingVolunteer(null);
      resetForm();
      fetchVolunteers();
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
    }
  };

  const handleDelete = async (volunteerId: string) => {
    if (!confirm('Are you sure you want to remove this volunteer?')) return;

    try {
      const { error } = await supabase
        .from('volunteers')
        .delete()
        .eq('id', volunteerId);

      if (error) throw error;
      toast.success('Volunteer removed successfully!');
      fetchVolunteers();
    } catch (error: unknown) {
      toast.error('Failed to remove volunteer: ' + getErrorMessage(error));
    }
  };

  const handleEdit = (volunteer: Volunteer) => {
    setEditingVolunteer(volunteer);
    setName(volunteer.name);
    setWhatsapp(volunteer.whatsapp);
    setPhone(volunteer.phone);
    setRole(volunteer.role);
    setIsDialogOpen(true);
  };

  const resetForm = () => {
    setName('');
    setWhatsapp('');
    setPhone('');
    setRole('');
  };

  const openWhatsApp = (number: string) => {
    window.open(`https://wa.me/${number.replace(/\D/g, '')}`, '_blank');
  };

  const openPhone = (number: string) => {
    window.open(`tel:${number}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Volunteers</h2>
          <p className="text-gray-500">Manage volunteer information</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingVolunteer(null); resetForm(); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Volunteer
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingVolunteer ? 'Edit Volunteer' : 'Add Volunteer'}</DialogTitle>
              <DialogDescription>
                {editingVolunteer ? 'Update volunteer information' : 'Add a new volunteer to the team'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="role">Role *</Label>
                <Input
                  id="role"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g., Food Distribution, Coordination"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="whatsapp">WhatsApp Number *</Label>
                <Input
                  id="whatsapp"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="e.g., +91 9876543210"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g., +91 9876543210"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingVolunteer ? 'Update' : 'Add'} Volunteer
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Volunteers Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {volunteers.length === 0 ? (
          <Card className="col-span-full">
            <CardContent className="py-12 text-center">
              <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">No volunteers added yet</p>
            </CardContent>
          </Card>
        ) : (
          volunteers.map((volunteer) => (
            <Card key={volunteer.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                      <span className="text-lg font-semibold text-emerald-700">
                        {volunteer.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <CardTitle className="text-lg">{volunteer.name}</CardTitle>
                      <Badge variant="outline" className="mt-1">
                        {volunteer.role}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" onClick={() => handleEdit(volunteer)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(volunteer.id)}>
                      <Trash2 className="h-4 w-4 text-red-500" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <MessageCircle className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">{volunteer.whatsapp}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2"
                      onClick={() => openWhatsApp(volunteer.whatsapp)}
                    >
                      <MessageCircle className="h-4 w-4 text-emerald-600" />
                    </Button>
                  </div>
                  {volunteer.phone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">{volunteer.phone}</span>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 px-2"
                        onClick={() => openPhone(volunteer.phone)}
                      >
                        <Phone className="h-4 w-4 text-blue-600" />
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
