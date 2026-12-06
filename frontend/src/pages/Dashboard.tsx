import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';
import {
  TrendingUp,
  PhoneCall,
  Calendar,
  Filter,
  RefreshCw,
  Clock,
  Briefcase
} from 'lucide-react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

interface StatsSummary {
  total_contacts: number;
  total_appointments: number;
  validated_sales: number;
  conversion_rate: number;
}

interface PeriodData {
  period: string;
  contacts: number;
  appointments: number;
}

interface RegionData {
  name: string;
  value: number;
}

interface CommercialData {
  name: string;
  contacts: number;
  appointments: number;
  validated: number;
}

interface ServiceData {
  name: string;
  appointments: number;
  sales: number;
}

const COLORS = ['#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#0088fe', '#00c49f', '#ffbb28', '#ff8042'];

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();
  
  // States for filters
  const [regions, setRegions] = useState<string[]>([]);
  const [commerciaux, setCommerciaux] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  
  const [filterRegion, setFilterRegion] = useState('');
  const [filterCommercial, setFilterCommercial] = useState('');
  const [filterService, setFilterService] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // States for statistics
  const [summary, setSummary] = useState<StatsSummary>({
    total_contacts: 0,
    total_appointments: 0,
    validated_sales: 0,
    conversion_rate: 0,
  });
  const [periodData, setPeriodData] = useState<PeriodData[]>([]);
  const [regionData, setRegionData] = useState<RegionData[]>([]);
  const [commercialData, setCommercialData] = useState<CommercialData[]>([]);
  const [serviceData, setServiceData] = useState<ServiceData[]>([]);
  
  // Dashboard specific logs/actions (Commercial)
  const [todayAppointments, setTodayAppointments] = useState<any[]>([]);
  const [pendingReminders, setPendingReminders] = useState<any[]>([]);

  const [isLoading, setIsLoading] = useState(true);

  // Load dropdown values in parallel
  const loadFiltersData = async () => {
    try {
      const [resServices, resRegions, resComm] = await Promise.all([
        api.get('/services'),
        api.get('/clients/regions'),
        user?.role === 'admin' ? api.get('/users') : Promise.resolve(null),
      ]);

      setServices(resServices.data);
      setRegions(resRegions.data);
      if (resComm) {
        setCommerciaux(resComm.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const fetchStats = async () => {
    setIsLoading(true);
    try {
      const params: any = {};
      if (filterRegion) params.region = filterRegion;
      if (filterCommercial) params.commercial_id = filterCommercial;
      if (filterService) params.service_id = filterService;
      if (startDate) params.start_date = startDate;
      if (endDate) params.end_date = endDate;

      const isCommercial = user?.role === 'commercial';
      const [response, resRdv, resRappels] = await Promise.all([
        api.get('/statistics', { params }),
        isCommercial ? api.get('/rendez-vous') : Promise.resolve(null),
        isCommercial ? api.get('/rappels') : Promise.resolve(null),
      ]);

      setSummary(response.data.summary);
      setPeriodData(response.data.period_data);
      setRegionData(response.data.region_data);
      setCommercialData(response.data.commercial_data);
      setServiceData(response.data.service_data || []);

      if (resRdv) {
        const todayStr = new Date().toISOString().split('T')[0];
        const todayRdvs = resRdv.data.filter((r: any) => r.date_rdv === todayStr && r.etat === 'Planifié');
        setTodayAppointments(todayRdvs);
      }

      if (resRappels) {
        const pending = resRappels.data.filter((r: any) => r.etat === 'En attente').slice(0, 5);
        setPendingReminders(pending);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFiltersData();
  }, [user]);

  useEffect(() => {
    fetchStats();
  }, [filterRegion, filterCommercial, filterService, startDate, endDate]);

  const clearFilters = () => {
    setFilterRegion('');
    setFilterCommercial('');
    setFilterService('');
    setStartDate('');
    setEndDate('');
  };

  const topService = useMemo(() => {
    if (serviceData.length === 0) return null;
    return [...serviceData].sort((a, b) => b.sales - a.sales)[0];
  }, [serviceData]);

  const topRegion = useMemo(() => {
    if (regionData.length === 0) return null;
    return [...regionData].sort((a, b) => b.value - a.value)[0];
  }, [regionData]);

  return (
    <div className="space-y-6">
      
      {/* Title section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            {user?.role === 'admin' ? 'Dashboard Global' : 'Mon Espace Commercial'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Suivi des performances et rendez-vous commerciaux
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchStats}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-all cursor-pointer"
            title="Rafraîchir"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* FILTERS PANEL */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-4 transition-all duration-300">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-slate-900 dark:text-white">
          <Filter className="w-4 h-4 text-primary" />
          <span>Filtres</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          
          {/* Region */}
          <div>
            <select
              value={filterRegion}
              onChange={(e) => setFilterRegion(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-slate-700 dark:text-slate-300"
            >
              <option value="">Toutes les régions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {/* Service */}
          <div>
            <select
              value={filterService}
              onChange={(e) => setFilterService(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-slate-700 dark:text-slate-300"
            >
              <option value="">Tous les services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>

          {/* Commercial (Admin only) */}
          {user?.role === 'admin' ? (
            <div>
              <select
                value={filterCommercial}
                onChange={(e) => setFilterCommercial(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-slate-700 dark:text-slate-300"
              >
                <option value="">Tous les commerciaux</option>
                {commerciaux.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
          ) : (
            <div className="hidden lg:block"></div>
          )}

          {/* Start Date */}
          <div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-slate-700 dark:text-slate-300"
            />
          </div>

          {/* End Date */}
          <div className="flex gap-2">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-xs focus:outline-none focus:ring-2 focus:ring-primary/50 text-slate-700 dark:text-slate-300"
            />
            <button
              onClick={clearFilters}
              className="px-3 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-750 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
            >
              Effacer
            </button>
          </div>

        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Contacts */}
        <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Interactions Contacts
            </span>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {isLoading ? '...' : summary.total_contacts}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
            <PhoneCall className="w-6 h-6" />
          </div>
        </div>

        {/* Total Appointments */}
        <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Rendez-vous Fixés
            </span>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {isLoading ? '...' : summary.total_appointments}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center">
            <Calendar className="w-6 h-6" />
          </div>
        </div>

        {/* Validated Sales */}
        <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Ventes Validées
            </span>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {isLoading ? '...' : summary.validated_sales}
            </h3>
          </div>
<div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold text-lg">
  TND
</div>
        </div>

        {/* Conversion Rate */}
        <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 flex items-center justify-between">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Taux de Conversion
            </span>
            <h3 className="text-3xl font-bold text-slate-900 dark:text-white mt-1">
              {isLoading ? '...' : `${summary.conversion_rate}%`}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

      </div>

      {/* CHARTS CONTAINER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Line Chart - Trends over time */}
        <div className="lg:col-span-2 glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 shadow-md">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <span>Évolution de l'activité commerciale</span>
          </h3>
          <div className="h-80 w-full text-xs">
            {periodData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                Aucune donnée à afficher pour cette période
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={periodData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.06} />
                  <XAxis dataKey="period" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                      border: '1px solid rgba(226, 232, 240, 0.1)',
                      borderRadius: '16px',
                      boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                      backdropFilter: 'blur(12px)',
                      color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="contacts" name="Contacts" stroke="#8884d8" strokeWidth={3.5} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="appointments" name="Rendez-vous" stroke="#aa3bff" strokeWidth={3.5} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Pie Chart - Regional distribution */}
        <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 shadow-md">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center justify-between">
            <span>Distribution Géographique (RDV)</span>
            {topRegion && (
              <span className="text-[10px] bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-lg">
                Top: {topRegion.name}
              </span>
            )}
          </h3>
          <div className="h-80 w-full flex flex-col justify-between items-center text-xs">
            {regionData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400">
                Aucune donnée géographique
              </div>
            ) : (
              <>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={regionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={58}
                        outerRadius={78}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {regionData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                          border: '1px solid rgba(226, 232, 240, 0.1)',
                          borderRadius: '16px',
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                          backdropFilter: 'blur(12px)',
                          color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 justify-center max-h-20 overflow-y-auto w-full">
                  {regionData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }}></span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">{entry.name} ({entry.value})</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

      </div>

      {/* BOTTOM SECTIONS: COMPARATIVE AND DETAIL GRIDS */}
      {user?.role === 'admin' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Comparative Commercials performance */}
          <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 shadow-md">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
              Performance comparative des commerciaux
            </h3>
            <div className="h-80 w-full text-xs">
              {commercialData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400">
                  Aucun commercial disponible
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={commercialData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.06} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid rgba(226, 232, 240, 0.1)',
                        borderRadius: '16px',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        backdropFilter: 'blur(12px)',
                        color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="contacts" name="Contacts" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="appointments" name="Rendez-vous" fill="#8884d8" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="validated" name="Ventes" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Most Sold Services */}
          <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 shadow-md">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center justify-between">
              <span>Prestations et services les plus vendus</span>
              {topService && topService.sales > 0 && (
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-lg">
                  Top: {topService.name} ({topService.sales} ventes)
                </span>
              )}
            </h3>
            <div className="h-80 w-full text-xs">
              {serviceData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400">
                  Aucune vente enregistrée pour le moment
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.06} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid rgba(226, 232, 240, 0.1)',
                        borderRadius: '16px',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        backdropFilter: 'blur(12px)',
                        color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="appointments" name="RDV Planifiés" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="sales" name="Ventes Validées" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Service Sold Chart for Commercial */}
          <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6 shadow-md">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center justify-between">
              <span>Prestations et services les plus vendus</span>
              {topService && topService.sales > 0 && (
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-lg">
                  Top: {topService.name} ({topService.sales} ventes)
                </span>
              )}
            </h3>
            <div className="h-80 w-full text-xs">
              {serviceData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400">
                  Aucune vente enregistrée pour le moment
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={serviceData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.06} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: theme === 'dark' ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
                        border: '1px solid rgba(226, 232, 240, 0.1)',
                        borderRadius: '16px',
                        boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                        backdropFilter: 'blur(12px)',
                        color: theme === 'dark' ? '#f8fafc' : '#0f172a',
                      }}
                    />
                    <Legend />
                    <Bar dataKey="appointments" name="RDV Planifiés" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="sales" name="Ventes Validées" fill="#10b981" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Appointments */}
            <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Clock className="w-4.5 h-4.5 text-primary" />
                <span>Mes Rendez-vous d'aujourd'hui</span>
              </h3>
              <div className="space-y-3">
                {todayAppointments.length === 0 ? (
                  <p className="text-xs text-slate-450 dark:text-slate-500 text-center py-6">
                    Aucun rendez-vous planifié aujourd'hui.
                  </p>
                ) : (
                  todayAppointments.map((rdv) => (
                    <div key={rdv.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-100/50 dark:bg-slate-950/30 border border-slate-200/60 dark:border-slate-850/50">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {rdv.client.nom} {rdv.client.prenom}
                        </h4>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {rdv.client.entreprise} — Service : {rdv.service.name}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[10px] font-bold">
                          {rdv.heure.substring(0, 5)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Upcoming urgent reminders */}
            <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-6">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <Briefcase className="w-4.5 h-4.5 text-primary" />
                <span>Rappels urgents en attente</span>
              </h3>
              <div className="space-y-3">
                {pendingReminders.length === 0 ? (
                  <p className="text-xs text-slate-455 dark:text-slate-500 text-center py-6">
                    Aucun rappel urgent en attente.
                  </p>
                ) : (
                  pendingReminders.map((r) => {
                    const client = r.contact?.client ?? r.client;
                    const clientName = client ? `${client.nom} ${client.prenom}`.trim() : 'Client inconnu';

                    return (
                      <div key={r.id} className="flex items-center justify-between p-3.5 rounded-xl bg-slate-100/50 dark:bg-slate-950/30 border border-slate-200/60 dark:border-slate-850/50">
                        <div>
                          <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {clientName}
                          </h4>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Relance : {new Date(r.date_rappel).toLocaleString('fr-FR')}
                          </p>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-amber-500/10 text-amber-500 text-[9px] font-bold">
                          {r.etat}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;
