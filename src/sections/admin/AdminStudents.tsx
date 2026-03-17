import React, { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Users,
  Search,
  Plus,
  Edit,
  Trash2,
  GraduationCap,
  Building,
  Phone,
  Mail,
  Filter,
  Package
} from 'lucide-react';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/utils';
import type { Student } from '@/types';

export function AdminStudents() {
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDept, setFilterDept] = useState('all');
  const [filterYear, setFilterYear] = useState('all');
  const [filterCollege, setFilterCollege] = useState('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  // Food box edit states
  const [boxEditStudent, setBoxEditStudent] = useState<Student | null>(null);
  const [boxEditDate, setBoxEditDate] = useState(new Date().toISOString().split('T')[0]);
  const [boxEditCount, setBoxEditCount] = useState(1);
  const [isBoxEditOpen, setIsBoxEditOpen] = useState(false);
  const [isSavingBoxes, setIsSavingBoxes] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    student_id: '',
    name: '',
    email: '',
    phone: '',
    gender: 'male',
    course: '',
    department: '',
    year: 1,
    college: 'SSN',
    hostel: '',
  });

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    let filtered = students;

    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.student_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.phone.includes(searchQuery)
      );
    }

    if (filterDept !== 'all') {
      filtered = filtered.filter(s => s.department === filterDept);
    }

    if (filterYear !== 'all') {
      filtered = filtered.filter(s => s.year === parseInt(filterYear));
    }

    if (filterCollege !== 'all') {
      filtered = filtered.filter(s => s.college === filterCollege);
    }

    setFilteredStudents(filtered);
  }, [searchQuery, filterDept, filterYear, filterCollege, students]);

  const fetchStudents = async () => {
    const { data } = await supabase
      .from('students')
      .select('*')
      .order('name');

    if (data) {
      setStudents(data as Student[]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (editingStudent) {
        const { error } = await supabase
          .from('students')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingStudent.id);

        if (error) throw error;
        toast.success('Student updated successfully!');
      } else {
        const { error } = await supabase
          .from('students')
          .insert({
            ...formData,
            password: '12345',
            is_first_login: true,
          });

        if (error) throw error;
        toast.success('Student added successfully!');
      }

      setIsAddDialogOpen(false);
      setEditingStudent(null);
      resetForm();
      fetchStudents();
    } catch (error: unknown) {
      toast.error('Failed: ' + getErrorMessage(error));
    }
  };

  const handleDelete = async (studentId: string) => {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentId);

      if (error) throw error;
      toast.success('Student deleted successfully!');
      fetchStudents();
    } catch (error: unknown) {
      toast.error('Failed to delete student: ' + getErrorMessage(error));
    }
  };

  const openBoxEdit = async (student: Student) => {
    setBoxEditStudent(student);
    setBoxEditDate(new Date().toISOString().split('T')[0]);
    setBoxEditCount(1);
    setIsBoxEditOpen(true);

    // Check if there's already an order for today
    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
      .from('food_orders')
      .select('box_count')
      .eq('student_id', student.id)
      .eq('order_date', today)
      .single();

    if (data) setBoxEditCount(data.box_count || 1);
  };

  const handleDateChange = async (date: string) => {
    setBoxEditDate(date);
    if (!boxEditStudent) return;

    const { data } = await supabase
      .from('food_orders')
      .select('box_count')
      .eq('student_id', boxEditStudent.id)
      .eq('order_date', date)
      .single();

    setBoxEditCount(data?.box_count || 1);
  };

  const saveBoxCount = async () => {
    if (!boxEditStudent) return;
    setIsSavingBoxes(true);

    try {
      const { error } = await supabase
        .from('food_orders')
        .upsert({
          id: crypto.randomUUID(),
          student_id: boxEditStudent.id,
          order_date: boxEditDate,
          box_count: boxEditCount,
          updated_at: new Date().toISOString()
        }, { onConflict: 'student_id,order_date', ignoreDuplicates: false });

      if (error) throw error;
      toast.success(`Updated ${boxEditStudent.name}'s boxes for ${boxEditDate} to ${boxEditCount}`);
      setIsBoxEditOpen(false);
    } catch (error: unknown) {
      toast.error('Failed to update box count: ' + getErrorMessage(error));
    } finally {
      setIsSavingBoxes(false);
    }
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    setFormData({
      student_id: student.student_id,
      name: student.name,
      email: student.email || '',
      phone: student.phone,
      gender: student.gender,
      course: student.course,
      department: student.department,
      year: student.year,
      college: student.college,
      hostel: student.hostel,
    });
    setIsAddDialogOpen(true);
  };

  const resetForm = () => {
    setFormData({
      student_id: '',
      name: '',
      email: '',
      phone: '',
      gender: 'male',
      course: '',
      department: '',
      year: 1,
      college: 'SSN',
      hostel: '',
    });
  };

  // Get unique departments and years for filters
  const departments = [...new Set(students.map(s => s.department))].filter(Boolean);
  const years = [...new Set(students.map(s => s.year))].sort();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Students</h2>
          <p className="text-gray-500">Manage student information</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingStudent(null); resetForm(); }}>
              <Plus className="h-4 w-4 mr-2" />
              Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingStudent ? 'Edit Student' : 'Add New Student'}</DialogTitle>
              <DialogDescription>
                {editingStudent ? 'Update student information' : 'Add a new student to the system'}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="student_id">Student ID *</Label>
                  <Input
                    id="student_id"
                    value={formData.student_id}
                    onChange={(e) => setFormData({ ...formData, student_id: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select
                    value={formData.gender}
                    onValueChange={(v) => setFormData({ ...formData, gender: v as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="college">College</Label>
                  <Select
                    value={formData.college}
                    onValueChange={(v) => setFormData({ ...formData, college: v as any })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SSN">SSN</SelectItem>
                      <SelectItem value="SNU">SNU</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="course">Course</Label>
                  <Input
                    id="course"
                    value={formData.course}
                    onChange={(e) => setFormData({ ...formData, course: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">Year</Label>
                  <Select
                    value={formData.year.toString()}
                    onValueChange={(v) => setFormData({ ...formData, year: parseInt(v) })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">1st Year</SelectItem>
                      <SelectItem value="2">2nd Year</SelectItem>
                      <SelectItem value="3">3rd Year</SelectItem>
                      <SelectItem value="4">4th Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="hostel">Hostel</Label>
                  <Input
                    id="hostel"
                    value={formData.hostel}
                    onChange={(e) => setFormData({ ...formData, hostel: e.target.value })}
                    placeholder="e.g., GH-5"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  {editingStudent ? 'Update' : 'Add'} Student
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterDept} onValueChange={setFilterDept}>
              <SelectTrigger>
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterYear} onValueChange={setFilterYear}>
              <SelectTrigger>
                <GraduationCap className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Year" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Years</SelectItem>
                {years.map(year => (
                  <SelectItem key={year} value={year.toString()}>{year}nd Year</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterCollege} onValueChange={setFilterCollege}>
              <SelectTrigger>
                <Building className="h-4 w-4 mr-2" />
                <SelectValue placeholder="College" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Colleges</SelectItem>
                <SelectItem value="SSN">SSN</SelectItem>
                <SelectItem value="SNU">SNU</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Student List
            <Badge variant="secondary">{filteredStudents.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Name</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">ID</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Contact</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Department</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Hostel</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="border-b hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                          <span className="text-sm font-semibold text-emerald-700">
                            {student.name.charAt(0)}
                          </span>
                        </div>
                        <span className="font-medium">{student.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">{student.student_id}</td>
                    <td className="py-3 px-4">
                      <div className="text-sm">
                        <div className="flex items-center gap-1">
                          <Phone className="h-3 w-3 text-gray-400" />
                          {student.phone}
                        </div>
                        {student.email && (
                          <div className="flex items-center gap-1 text-gray-500">
                            <Mail className="h-3 w-3" />
                            {student.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-sm">
                      <Badge variant="outline">{student.department || 'N/A'}</Badge>
                      <span className="text-gray-500 ml-1">Year {student.year}</span>
                    </td>
                    <td className="py-3 px-4 text-sm">{student.hostel || 'N/A'}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1">
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(student)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openBoxEdit(student)} title="Edit food box count">
                          <Package className="h-4 w-4 text-blue-500" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(student.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Food Box Count Edit Dialog */}
      <Dialog open={isBoxEditOpen} onOpenChange={setIsBoxEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Food Box Count</DialogTitle>
            <DialogDescription>
              Change {boxEditStudent?.name}'s box count for a specific date.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input
                type="date"
                value={boxEditDate}
                onChange={(e) => handleDateChange(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Box Count</Label>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setBoxEditCount(Math.max(0, boxEditCount - 1))}>-</Button>
                <Input
                  type="number"
                  min={0}
                  value={boxEditCount}
                  onChange={(e) => setBoxEditCount(parseInt(e.target.value) || 0)}
                  className="text-center w-20"
                />
                <Button variant="outline" size="sm" onClick={() => setBoxEditCount(boxEditCount + 1)}>+</Button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsBoxEditOpen(false)}>Cancel</Button>
              <Button onClick={saveBoxCount} disabled={isSavingBoxes}>
                {isSavingBoxes ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
