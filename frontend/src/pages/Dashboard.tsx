import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';
import { PhoneCall, Calendar, Filter, RefreshCw, ChevronDown, TrendingUp } from 'lucide-react';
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

const COLORS = ['#4f6d8f', '#6f9e85', '#d3a04d', '#b86b55', '#7d6f99', '#5b9aa0', '#a3a062', '#8c8c8c'];

const CARD = 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6';
const CARD_TITLE = 'text-base font-semibold text-slate-800 dark:text-slate-100';
const FIELD = 'w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50';

const Empty: React.FC<{ text: string }> = ({ text }) => (
  <div className="h-full flex items-center justify-center text-sm text-slate-400 text-center">{text}</div>
);

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { theme } = useTheme();

  // States for filters
  const [filtersOpen, setFiltersOpen] = useState(false);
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

  const activeFilters = [filterRegion, filterCommercial, filterService, startDate, endDate].filter(Boolean).length;

  const topService = useMemo(() => {
    if (serviceData.length === 0) return null;
    return [...serviceData].sort((a, b) => b.sales - a.sales)[0];
  }, [serviceData]);

  const topRegion = useMemo(() => {
    if (regionData.length === 0) return null;
    return [...regionData].sort((a, b) => b.value - a.value)[0];
  }, [regionData]);

  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff',
    border: '1px solid rgba(148, 163, 184, 0.3)',
    borderRadius: '12px',
    color: theme === 'dark' ? '#f8fafc' : '#0f172a',
  };

  const secondaryStats = [
    { label: 'Contacts', value: summary.total_contacts, Icon: PhoneCall },
    { label: 'Rendez-vous', value: summary.total_appointments, Icon: Calendar },
    { label: 'Conversion', value: `${summary.conversion_rate}%`, Icon: TrendingUp },
  ];

  const servicesCard = (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>Les services les plus vendus</h3>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
        {topService && topService.sales > 0
          ? `En tête : ${topService.name} (ventes : ${topService.sales}).`
          : 'Rendez-vous et ventes par service.'}
      </p>
      <div className="h-80 w-full text-xs">
        {serviceData.length === 0 ? (
          <Empty text="Pas encore de vente à afficher." />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={serviceData}>
              <CartesianGrid vertical={false} stroke="#94a3b8" opacity={0.2} />
              <XAxis dataKey="name" stroke="#94a3b8" />
              <YAxis stroke="#94a3b8" allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="appointments" name="RDV planifiés" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
              <Bar dataKey="sales" name="Ventes validées" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Title section */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            {user?.role === 'admin' ? "Vue d'ensemble" : 'Mon espace'}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'admin'
              ? "Voici où en est l'équipe."
              : 'Bonjour ! Voici où vous en êtes.'}
          </p>
        </div>
        <button
          onClick={fetchStats}
          className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors cursor-pointer"
          title="Actualiser"
          aria-label="Actualiser"
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* FILTERS PANEL (foldable) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setFiltersOpen((open) => !open)}
          aria-expanded={filtersOpen}
          aria-controls="dashboard-filters"
          className="w-full flex items-center justify-between gap-2 p-4 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-500" />
            Filtrer les résultats
            {activeFilters > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ({activeFilters} actif{activeFilters > 1 ? 's' : ''})
              </span>
            )}
          </span>
          <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${filtersOpen ? 'rotate-180' : ''}`} />
        </button>

        {filtersOpen && (
          <div id="dashboard-filters" className="px-4 pb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <select aria-label="Région" value={filterRegion} onChange={(e) => setFilterRegion(e.target.value)} className={FIELD}>
              <option value="">Toutes les régions</option>
              {regions.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            <select aria-label="Service" value={filterService} onChange={(e) => setFilterService(e.target.value)} className={FIELD}>
              <option value="">Tous les services</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>

            {user?.role === 'admin' && (
              <select aria-label="Commercial" value={filterCommercial} onChange={(e) => setFilterCommercial(e.target.value)} className={FIELD}>
                <option value="">Tous les commerciaux</option>
                {commerciaux.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}

            <label className="text-xs text-slate-500 dark:text-slate-400">
              Du
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={FIELD} />
            </label>

            <label className="text-xs text-slate-500 dark:text-slate-400">
              Au
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={FIELD} />
            </label>

            {activeFilters > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="self-end justify-self-start py-2.5 text-sm text-slate-600 dark:text-slate-300 underline cursor-pointer"
              >
                Tout effacer
              </button>
            )}
          </div>
        )}
      </div>

      {/* KPI CARDS: sales is the main one */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className={`${CARD} sm:col-span-3 lg:col-span-2 flex items-center gap-5`}>
          <div className="w-20 h-20 shrink-0 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-2xl font-bold">
            TND
          </div>
          <div>
            <span className="text-base text-slate-600 dark:text-slate-300">Ventes validées</span>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {isLoading ? '…' : summary.validated_sales}
            </p>
          </div>
        </div>

        {secondaryStats.map(({ label, value, Icon }) => (
          <div key={label} className={CARD}>
            <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
              <Icon className="w-4 h-4 text-slate-500" />
              {label}
            </div>
            <p className="text-2xl font-semibold text-slate-900 dark:text-white mt-2">
              {isLoading ? '…' : value}
            </p>
          </div>
        ))}
      </div>

      {/* CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className={`${CARD} lg:col-span-2`}>
          <h3 className={`${CARD_TITLE} mb-4`}>L'activité au fil du temps</h3>
          <div className="h-80 w-full text-xs">
            {periodData.length === 0 ? (
              <Empty text="Rien à afficher sur cette période." />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={periodData}>
                  <CartesianGrid vertical={false} stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="period" stroke="#94a3b8" />
                  <YAxis stroke="#94a3b8" allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend />
                  <Line type="monotone" dataKey="contacts" name="Contacts" stroke={COLORS[0]} strokeWidth={2.5} />
                  <Line type="monotone" dataKey="appointments" name="Rendez-vous" stroke={COLORS[2]} strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className={CARD}>
          <h3 className={CARD_TITLE}>Les rendez-vous par région</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
            {topRegion ? `En tête : ${topRegion.name}.` : 'Répartition géographique.'}
          </p>
          <div className="h-80 w-full text-xs">
            {regionData.length === 0 ? (
              <Empty text="Pas encore de données par région." />
            ) : (
              <>
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={regionData} cx="50%" cy="50%" innerRadius={58} outerRadius={78} paddingAngle={2} dataKey="value">
                        {regionData.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2 justify-center max-h-20 overflow-y-auto">
                  {regionData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                      <span className="text-slate-500 dark:text-slate-400">{entry.name} ({entry.value})</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM SECTIONS */}
      {user?.role === 'admin' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className={CARD}>
            <h3 className={CARD_TITLE}>L'équipe commerciale</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">Contacts, rendez-vous et ventes par personne.</p>
            <div className="h-80 w-full text-xs">
              {commercialData.length === 0 ? (
                <Empty text="Aucun commercial pour le moment." />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={commercialData}>
                    <CartesianGrid vertical={false} stroke="#94a3b8" opacity={0.2} />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" allowDecimals={false} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend />
                    <Bar dataKey="contacts" name="Contacts" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="appointments" name="Rendez-vous" fill={COLORS[2]} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="validated" name="Ventes" fill={COLORS[1]} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
          {servicesCard}
        </div>
      ) : (
        <div className="space-y-6">
          {/* What to do today comes first */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className={CARD}>
              <h3 className={`${CARD_TITLE} mb-4`}>Vos rendez-vous du jour</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {todayAppointments.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">Aucun rendez-vous aujourd'hui.</p>
                ) : (
                  todayAppointments.map((rdv) => (
                    <div key={rdv.id} className="flex items-center gap-4 py-3">
                      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{rdv.heure.substring(0, 5)}</span>
                      <div>
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {rdv.client.nom} {rdv.client.prenom}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {rdv.client.entreprise} · {rdv.service.name}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className={CARD}>
              <h3 className={`${CARD_TITLE} mb-4`}>À relancer</h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {pendingReminders.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4">Aucun rappel en attente.</p>
                ) : (
                  pendingReminders.map((r) => {
                    const client = r.contact?.client ?? r.client;
                    const clientName = client ? `${client.nom} ${client.prenom}`.trim() : 'Client inconnu';

                    return (
                      <div key={r.id} className="py-3">
                        <h4 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{clientName}</h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Prévu le {new Date(r.date_rappel).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          {servicesCard}
        </div>
      )}
    </div>
  );
};

export default Dashboard;