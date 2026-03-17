import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Users, Phone, MessageCircle } from 'lucide-react';
import type { Volunteer } from '@/types';

export function StudentVolunteers() {
    const [volunteers, setVolunteers] = useState<Volunteer[]>([]);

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

    const openWhatsApp = (number: string) => {
        window.open(`https://wa.me/${number.replace(/\D/g, '')}`, '_blank');
    };

    const openPhone = (number: string) => {
        window.open(`tel:${number}`, '_blank');
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl font-bold">Volunteers</h2>
                <p className="text-gray-500">Contact our volunteers for help</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {volunteers.length === 0 ? (
                    <Card className="col-span-full">
                        <CardContent className="py-12 text-center">
                            <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">No volunteers available</p>
                        </CardContent>
                    </Card>
                ) : (
                    volunteers.map((volunteer) => (
                        <Card key={volunteer.id} className="hover:shadow-md transition-shadow">
                            <CardHeader className="pb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                        <span className="text-lg font-semibold text-emerald-700">
                                            {volunteer.name.charAt(0)}
                                        </span>
                                    </div>
                                    <div className="min-w-0">
                                        <CardTitle className="text-lg truncate">{volunteer.name}</CardTitle>
                                        <Badge variant="outline" className="mt-1">
                                            {volunteer.role}
                                        </Badge>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm">
                                        <MessageCircle className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                        <span className="text-gray-600 truncate">{volunteer.whatsapp}</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="h-7 px-2 ml-auto flex-shrink-0"
                                            onClick={() => openWhatsApp(volunteer.whatsapp)}
                                        >
                                            <MessageCircle className="h-4 w-4 text-emerald-600" />
                                        </Button>
                                    </div>
                                    {volunteer.phone && (
                                        <div className="flex items-center gap-2 text-sm">
                                            <Phone className="h-4 w-4 text-gray-400 flex-shrink-0" />
                                            <span className="text-gray-600 truncate">{volunteer.phone}</span>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="h-7 px-2 ml-auto flex-shrink-0"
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
