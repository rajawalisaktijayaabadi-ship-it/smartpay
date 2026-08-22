import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Plane, Train, Calendar, Users, ArrowRight, ShieldCheck } from 'lucide-react';
import { formatRupiah } from '../../utils/formatting/currency';

export function TravelView() {
  const [activeTab, setActiveTab] = useState<'FLIGHT' | 'TRAIN'>('FLIGHT');
  const [origin, setOrigin] = useState('CGK (Jakarta)');
  const [destination, setDestination] = useState('DPS (Bali)');

  const mockSchedules = [
    {
      id: 'TRV-01',
      carrier: activeTab === 'FLIGHT' ? 'Garuda Indonesia (GA 401)' : 'Argo Bromo Anggrek',
      route: `${origin} → ${destination}`,
      time: '08:30 WIB - 11:15 WITA',
      duration: activeTab === 'FLIGHT' ? '1j 45m (Langsung)' : '8j 10m',
      price: activeTab === 'FLIGHT' ? 1420000 : 650000,
      seats: 9,
    },
    {
      id: 'TRV-02',
      carrier: activeTab === 'FLIGHT' ? 'Citilink Indonesia (QG 682)' : 'Taksaka Malam',
      route: `${origin} → ${destination}`,
      time: '13:00 WIB - 15:45 WITA',
      duration: activeTab === 'FLIGHT' ? '1j 45m (Langsung)' : '7j 30m',
      price: activeTab === 'FLIGHT' ? 980000 : 540000,
      seats: 15,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Pemesanan Tiket Travel & Transportasi</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Tiket resmi Pesawat Domestik & Kereta Api PT KAI terbit instan (E-Ticket PDF & QR).
        </p>
      </div>

      {/* Tab Selector */}
      <div className="flex items-center gap-3">
        <Button
          variant={activeTab === 'FLIGHT' ? 'primary' : 'outline'}
          leftIcon={<Plane className="w-4 h-4" />}
          onClick={() => {
            setActiveTab('FLIGHT');
            setOrigin('CGK (Jakarta)');
            setDestination('DPS (Bali)');
          }}
        >
          Tiket Pesawat
        </Button>
        <Button
          variant={activeTab === 'TRAIN' ? 'primary' : 'outline'}
          leftIcon={<Train className="w-4 h-4" />}
          onClick={() => {
            setActiveTab('TRAIN');
            setOrigin('GMR (Gambir, Jakarta)');
            setDestination('SGU (Surabaya Gubeng)');
          }}
        >
          Tiket Kereta Api
        </Button>
      </div>

      {/* Search Filter Box */}
      <Card>
        <CardContent className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Kota Asal"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
            />
            <Input
              label="Kota Tujuan"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            <Input
              label="Tanggal Keberangkatan"
              type="date"
              defaultValue="2026-08-25"
            />
            <div className="flex flex-col justify-end">
              <Button className="w-full" leftIcon={<ShieldCheck className="w-4 h-4" />}>
                Cari Jadwal Resmi
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search Results */}
      <div className="space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
          Jadwal Keberangkatan Tersedia
        </div>

        <div className="space-y-3">
          {mockSchedules.map((item) => (
            <Card key={item.id} className="hover:border-emerald-500/50 transition-all">
              <div className="p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{item.carrier}</span>
                    <span className="text-[11px] px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 font-semibold border border-emerald-200">
                      Sisa {item.seats} Kursi
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                    {item.route} • <span className="font-semibold text-slate-900 dark:text-slate-100">{item.time}</span> ({item.duration})
                  </div>
                </div>

                <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 uppercase">Tarif per Pax</div>
                    <div className="text-base font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
                      {formatRupiah(item.price)}
                    </div>
                  </div>
                  <Button size="sm" rightIcon={<ArrowRight className="w-4 h-4" />}>
                    Pilih Kursi
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
