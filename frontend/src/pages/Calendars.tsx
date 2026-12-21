import React, { useMemo, useState, useEffect } from 'react';
import api from '../services/api';
import {
  CalendarDays,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  AlertCircle,
  Clock,
  Filter,
  CheckSquare
} from 'lucide-react';

interface CalendarEvent {
  id: string; // Unified id e.g. "rdv-12" or "rappel-5"
  dbId: number; // Raw database id
  type: 'appointment' | 'reminder';
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  color: string; // Tailwind class
  original: any; // Raw object from backend
}

const dateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

// The API may send "2026-12-25" or a full timestamp such as
// "2026-12-24T23:00:00.000000Z". Always return the local "YYYY-MM-DD".
const toDateKey = (value?: string) => {
  if (!value) return '';
  if (/(Z|[+-]\d{2}:?\d{2})$/.test(value)) return dateKey(new Date(value));
  return value.substring(0, 10);
};

const formatDate = (date: Date) =>
  date.toLocaleDateString('fr-FR', {
    month: 'long',
    year: 'numeric',
  });

const formatTime = (time: string) => {
  if (!time) return '';
  const parts = time.split(':');
  return `${parts[0]}:${parts[1]}`;
};

const calculateEndTime = (startTime: string) => {
  if (!startTime) return '10:00';
  const [h, m] = startTime.split(':').map(Number);
  const endHour = (h + 1) % 24;
  return `${String(endHour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export default function Calendars() {
  const today = new Date();

  // Navigation state
  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(dateKey(today));

  // Data state
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [filterRDV, setFilterRDV] = useState(true);
  const [filterRappel, setFilterRappel] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Form Fields
  const [form, setForm] = useState({
    type: 'appointment', // appointment or reminder
    client_id: '',
    service_id: '',
    date: dateKey(today),
    heure: '09:00',
    etat: 'Planifié',
    resultat: '',
    raison: '',
    remarque: '',
  });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [rdvRes, rappelRes, clientRes, serviceRes] = await Promise.all([
        api.get('/rendez-vous'),
        api.get('/rappels'),
        api.get('/clients'),
        api.get('/services?only_active=true')
      ]);

      setClients(clientRes.data);
      setServices(serviceRes.data);

      const parsedEvents: CalendarEvent[] = [];

      // 1. Parse Appointments (Rendez-vous)
      rdvRes.data.forEach((rdv: any) => {
        const clientName = rdv.client ? `${rdv.client.prenom} ${rdv.client.nom}` : 'Client inconnu';
        const serviceName = rdv.service ? rdv.service.name : 'Service inconnu';
        parsedEvents.push({
          id: `rdv-${rdv.id}`,
          dbId: rdv.id,
          type: 'appointment',
          title: `RDV: ${clientName}`,
          subtitle: serviceName,
          date: toDateKey(rdv.date_rdv),
          startTime: rdv.heure.substring(0, 5),
          endTime: calculateEndTime(rdv.heure.substring(0, 5)),
          color: rdv.etat === 'Réalisé' 
            ? 'bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-600/90' 
            : rdv.etat === 'Annulé' 
              ? 'bg-rose-500 hover:bg-rose-600 dark:bg-rose-600/90' 
              : 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-600/90',
          original: rdv
        });
      });

      // 2. Parse Reminders (Rappels)
      rappelRes.data.forEach((rappel: any) => {
        const clientName = rappel.client ? `${rappel.client.prenom} ${rappel.client.nom}` : 'Client inconnu';
        const serviceName = rappel.service ? rappel.service.name : 'Service inconnu';
        const datePart = rappel.date_rappel.substring(0, 10);
        const timePart = rappel.date_rappel.substring(11, 16) || '09:00';
        parsedEvents.push({
          id: `rappel-${rappel.id}`,
          dbId: rappel.id,
          type: 'reminder',
          title: `Rappel: ${clientName}`,
          subtitle: serviceName,
          date: datePart,
          startTime: timePart,
          endTime: calculateEndTime(timePart),
          color: rappel.etat === 'Traité' 
            ? 'bg-slate-400 hover:bg-slate-500 dark:bg-slate-600/70' 
            : rappel.etat === 'Non traité' 
              ? 'bg-rose-400 hover:bg-rose-500 dark:bg-rose-500/70' 
              : 'bg-amber-500 hover:bg-amber-600 dark:bg-amber-600/90',
          original: rappel
        });
      });

      setEvents(parsedEvents);
    } catch (err) {
      console.error("Error loading calendar data", err);
      setError("Impossible de charger les données du calendrier.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter events based on sidebar checkboxes
  const filteredEvents = useMemo(() => {
    return events.filter(event => {
      if (event.type === 'appointment' && !filterRDV) return false;
      if (event.type === 'reminder' && !filterRappel) return false;
      return true;
    });
  }, [events, filterRDV, filterRappel]);

  // Generate 42 calendar grid cells for current month
  const calendarDays = useMemo(() => {
    const firstDay = new Date(
      currentMonth.getFullYear(),
      currentMonth.getMonth(),
      1
    );

    const startDate = new Date(firstDay);
    // Find previous Sunday
    startDate.setDate(firstDay.getDate() - firstDay.getDay());

    return Array.from({ length: 42 }, (_, index) => {
      const day = new Date(startDate);
      day.setDate(startDate.getDate() + index);
      return day;
    });
  }, [currentMonth]);

  const openCreateModal = (date = selectedDate) => {
    setEditingEvent(null);
    setError(null);
    setForm({
      type: 'appointment',
      client_id: clients[0]?.id?.toString() || '',
      service_id: services[0]?.id?.toString() || '',
      date,
      heure: '09:00',
      etat: 'Planifié',
      resultat: '',
      raison: '',
      remarque: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (event: CalendarEvent) => {
    setEditingEvent(event);
    setError(null);

    const orig = event.original;
    if (event.type === 'appointment') {
      setForm({
        type: 'appointment',
        client_id: orig.client_id?.toString() || '',
        service_id: orig.service_id?.toString() || '',
        date: toDateKey(orig.date_rdv),
        heure: orig.heure.substring(0, 5),
        etat: orig.etat,
        resultat: orig.resultat || '',
        raison: '',
        remarque: orig.remarque || '',
      });
    } else {
      setForm({
        type: 'reminder',
        client_id: orig.client_id?.toString() || '',
        service_id: orig.service_id?.toString() || '',
        date: orig.date_rappel.substring(0, 10),
        heure: orig.date_rappel.substring(11, 16) || '09:00',
        etat: orig.etat,
        resultat: '',
        raison: orig.raison || '',
        remarque: '',
      });
    }

    setIsModalOpen(true);
  };

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);

    try {
      if (editingEvent) {
        if (editingEvent.type === 'appointment') {
          // Update appointment on DB
          const payload = {
            service_id: parseInt(form.service_id),
            date_rdv: form.date,
            heure: form.heure,
            etat: form.etat,
            resultat: form.etat === 'Réalisé' ? form.resultat : null,
            remarque: form.remarque
          };
          await api.put(`/rendez-vous/${editingEvent.dbId}`, payload);
        } else {
          // Update reminder status on DB
          const payload = {
            etat: form.etat,
            raison: form.etat === 'Non traité' ? form.raison : null
          };
          await api.patch(`/rappels/${editingEvent.dbId}/status`, payload);
        }
      } else {
        // Create new on DB
        if (form.type === 'appointment') {
          const payload = {
            client_id: parseInt(form.client_id),
            service_id: parseInt(form.service_id),
            date_rdv: form.date,
            heure: form.heure,
            remarque: form.remarque
          };
          await api.post('/rendez-vous', payload);
        } else {
          const payload = {
            client_id: parseInt(form.client_id),
            service_id: parseInt(form.service_id),
            date_rappel: `${form.date} ${form.heure}:00`
          };
          await api.post('/rappels', payload);
        }
      }

      await fetchData();
      setIsModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Erreur de validation. Veuillez vérifier les champs requis.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const goToMonth = (offset: number) => {
    setCurrentMonth(
      (month) =>
        new Date(month.getFullYear(), month.getMonth() + offset, 1)
    );
  };

  const goToToday = () => {
    setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(dateKey(today));
  };

  return (
    <div className="space-y-6">
      
      {/* Upper header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading flex items-center gap-3">
            <CalendarDays className="text-primary w-7 h-7" />
            <span>Calendrier Commercial</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gérez vos rendez-vous et relances commerciales depuis une vue unifiée.
          </p>
        </div>
        <button
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 active:scale-98 transition-all cursor-pointer text-sm"
        >
          <Plus size={18} />
          <span>Créer un événement</span>
        </button>
      </div>

      {/* Main Layout Grid */}
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">

        {/* SIDEBAR */}
        <aside className="space-y-6">
          
          {/* Quick Create Short Button */}
          <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-4 shadow-md space-y-4">
            <button
              onClick={() => openCreateModal()}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800 dark:hover:bg-slate-700/80 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700/50 active:scale-98 transition-all"
            >
              <Plus size={16} />
              <span>Nouveau Planning</span>
            </button>

            {/* Type Filters Checkboxes */}
            <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/40">
              <h3 className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                <Filter size={12} />
                Filtres d'affichage
              </h3>
              
              <div className="space-y-2.5">
                <label className="flex items-center gap-3 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white">
                  <input
                    type="checkbox"
                    checked={filterRDV}
                    onChange={(e) => setFilterRDV(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 dark:bg-slate-950 dark:border-slate-800"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                  <span>Rendez-vous (🤝)</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white">
                  <input
                    type="checkbox"
                    checked={filterRappel}
                    onChange={(e) => setFilterRappel(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 border-slate-300 focus:ring-amber-500 dark:bg-slate-950 dark:border-slate-800"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <span>Rappels & Relances (🔔)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Upcoming Event Miniature list */}
          <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 p-4 shadow-md">
            <h2 className="text-sm font-bold text-slate-950 dark:text-white font-heading mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>Prochainement</span>
            </h2>

            {loading ? (
              <div className="text-center py-6 text-slate-400 text-xs">
                <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-primary" />
                Chargement...
              </div>
            ) : filteredEvents.filter(e => e.date >= dateKey(today)).length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-4">Aucun événement à venir.</p>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {filteredEvents
                  .filter((event) => event.date >= dateKey(today))
                  .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
                  .slice(0, 5)
                  .map((event) => (
                    <button
                      key={event.id}
                      onClick={() => openEditModal(event)}
                      className="flex w-full gap-2.5 rounded-xl p-2 text-left hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700/45 group"
                    >
                      <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                        event.type === 'appointment' ? 'bg-indigo-600' : 'bg-amber-500'
                      }`} />

                      <div className="min-w-0">
                        <span className="block text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-primary transition truncate">
                          {event.title.split(': ')[1] || event.title}
                        </span>
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 block mt-0.5 font-mono">
                          {new Date(`${event.date}T00:00:00`).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                          })}{' '}
                          · {formatTime(event.startTime)}
                        </span>
                        <span className="text-[9px] text-slate-400 block mt-0.5 truncate">
                          {event.subtitle}
                        </span>
                      </div>
                    </button>
                  ))}
              </div>
            )}
          </div>
        </aside>

        {/* CALENDAR MONTH CONTAINER */}
        <main className="glass dark:bg-slate-900/60 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 shadow-xl overflow-hidden">
          
          {/* Calendar Header Tool bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800/40 p-5 bg-slate-50/50 dark:bg-slate-950/20">
            <div className="flex items-center gap-1.5">
              <button
                onClick={goToToday}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 active:scale-98 transition shadow-sm cursor-pointer"
              >
                Aujourd'hui
              </button>

              <button
                onClick={() => goToMonth(-1)}
                className="rounded-xl p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850 cursor-pointer"
                aria-label="Mois précédent"
              >
                <ChevronLeft size={18} />
              </button>

              <button
                onClick={() => goToMonth(1)}
                className="rounded-xl p-1.5 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850 cursor-pointer"
                aria-label="Mois suivant"
              >
                <ChevronRight size={18} />
              </button>
            </div>

            <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading capitalize">
              {formatDate(currentMonth)}
            </h2>
          </div>

          {loading ? (
            <div className="p-36 text-center text-slate-400">
              <Loader2 className="w-10 h-10 animate-spin mx-auto mb-3 text-primary" />
              <p className="text-sm font-semibold">Synchronisation avec la base de données CRM...</p>
            </div>
          ) : (
            <>
              {/* Day names list */}
              <div className="grid grid-cols-7 border-b border-slate-200/50 dark:border-slate-850/50 bg-slate-100/30 dark:bg-slate-950/40">
                {['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'].map((day) => (
                  <div
                    key={day}
                    className="p-3 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Grid cell layout */}
              <div className="grid grid-cols-7 bg-slate-200/10 dark:bg-slate-950/10">
                {calendarDays.map((day: Date) => {
                  const dayKey = dateKey(day);
                  const dayEvents = filteredEvents.filter((e) => e.date === dayKey);
                  const isCurrentMonth = day.getMonth() === currentMonth.getMonth();
                  const isToday = dayKey === dateKey(today);
                  const isSelected = dayKey === selectedDate;

                  return (
                    <div
                      key={dayKey}
                      onClick={() => {
                        setSelectedDate(dayKey);
                        openCreateModal(dayKey);
                      }}
                      className={`min-h-[110px] border-b border-r border-slate-200/60 dark:border-slate-800/40 p-1.5 transition-all flex flex-col justify-between ${
                        !isCurrentMonth ? 'bg-slate-100/30 dark:bg-slate-950/20 opacity-40' : 'bg-white dark:bg-slate-900/10'
                      } ${isSelected ? 'bg-primary/5 dark:bg-primary/5' : ''} hover:bg-slate-50/80 dark:hover:bg-slate-800/20 cursor-pointer`}
                    >
                      {/* Day Number Row */}
                      <div className="flex justify-between items-center mb-1">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                            isToday
                              ? 'bg-primary text-white shadow-sm shadow-primary/30'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {day.getDate()}
                        </span>
                        
                        {dayEvents.length > 0 && (
                          <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-950/60 px-1.5 py-0.5 rounded">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>

                      {/* Small Event Cards */}
                      <div className="flex-1 space-y-1 overflow-y-auto max-h-[85px] scrollbar-thin">
                        {dayEvents.slice(0, 3).map((event) => (
                          <button
                            key={event.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(event);
                            }}
                            className={`block w-full truncate rounded-lg px-2 py-1 text-left text-[10px] font-bold text-white shadow-sm transition active:scale-98 cursor-pointer ${event.color}`}
                          >
                            <span className="text-[9px] mr-1 opacity-80">{event.startTime}</span>
                            <span>{event.type === 'appointment' ? '🤝 ' : '🔔 '}{event.title.split(': ')[1] || event.title}</span>
                          </button>
                        ))}

                        {dayEvents.length > 3 && (
                          <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 pl-1">
                            + {dayEvents.length - 3} de plus
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </main>
      </div>

      {/* EDIT/CREATE DIALOG MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          
          <form
            onSubmit={saveEvent}
            className="w-full max-w-lg rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-2xl space-y-4"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200/60 dark:border-slate-800/40">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white font-heading flex items-center gap-2">
                <CheckSquare className="text-primary w-5 h-5" />
                <span>{editingEvent ? "Modifier l'événement" : "Nouveau Planning"}</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={18} />
              </button>
            </div>

            {/* Error alerts */}
            {error && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Type selector (only for creation) */}
            {!editingEvent ? (
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Type d'activité
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'appointment', etat: 'Planifié' })}
                    className={`py-3 px-4 rounded-2xl text-xs font-bold border transition-all text-center ${
                      form.type === 'appointment'
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/20 dark:border-indigo-800 dark:text-indigo-400'
                        : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    🤝 Rendez-vous Commercial
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: 'reminder', etat: 'En attente' })}
                    className={`py-3 px-4 rounded-2xl text-xs font-bold border transition-all text-center ${
                      form.type === 'reminder'
                        ? 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:border-amber-800 dark:text-amber-400'
                        : 'bg-white border-slate-200 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    🔔 Rappel / Relance
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 bg-slate-100/50 dark:bg-slate-950/40 rounded-2xl border border-slate-200/50 dark:border-slate-850/50 text-xs space-y-1">
                <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  Fiche Événement
                </p>
                <p className="text-slate-800 dark:text-slate-200 font-semibold text-sm">
                  {editingEvent.type === 'appointment' ? '🤝 Rendez-vous' : '🔔 Rappel'} - Client : {editingEvent.title.split(': ')[1]}
                </p>
              </div>
            )}

            {/* Client selector (only for creation) */}
            {!editingEvent && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Client Concerné
                </label>
                <select
                  required
                  value={form.client_id}
                  onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                  className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                >
                  <option value="" disabled>Sélectionner un client...</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.prenom} {c.nom} ({c.entreprise || 'Particulier'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Service selector (Editable for RDV, read-only for Rappel) */}
            {(!editingEvent || form.type === 'appointment') ? (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  Prestation / Service
                </label>
                <select
                  required
                  value={form.service_id}
                  onChange={(e) => setForm({ ...form, service_id: e.target.value })}
                  className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                >
                  <option value="" disabled>Sélectionner un service...</option>
                  {services.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            ) : (
              editingEvent && form.type === 'reminder' && (
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Service associé</p>
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-semibold">{editingEvent.subtitle}</p>
                </div>
              )
            )}

            {/* Date & Time fields (Editable for new or RDV, read-only for Rappel) */}
            {(!editingEvent || form.type === 'appointment') ? (
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })}
                    className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Heure
                  </label>
                  <input
                    type="time"
                    required
                    value={form.heure}
                    onChange={(e) => setForm({ ...form, heure: e.target.value })}
                    className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                  />
                </div>
              </div>
            ) : (
              editingEvent && form.type === 'reminder' && (
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Date planifiée</p>
                    <p className="text-slate-850 dark:text-slate-200 font-semibold">
                      {new Date(`${form.date}T00:00:00`).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 font-semibold uppercase tracking-wider text-[10px]">Heure planifiée</p>
                    <p className="text-slate-850 dark:text-slate-200 font-semibold">{form.heure}</p>
                  </div>
                </div>
              )
            )}

            {/* APPOINTMENT SPECIFIC EDITING FIELDS */}
            {form.type === 'appointment' && (
              <>
                {/* Remarque */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                    Notes / Remarques
                  </label>
                  <textarea
                    rows={2}
                    value={form.remarque}
                    onChange={(e) => setForm({ ...form, remarque: e.target.value })}
                    placeholder="Consignes, coordonnées Zoom, ordres du jour..."
                    className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Etat / Resultat (only visible in edit mode) */}
                {editingEvent && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                        Statut
                      </label>
                      <select
                        value={form.etat}
                        onChange={(e) => setForm({ ...form, etat: e.target.value })}
                        className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                      >
                        <option value="Planifié">Planifié 🤝</option>
                        <option value="Réalisé">Réalisé ✅</option>
                        <option value="Annulé">Annulé ❌</option>
                      </select>
                    </div>

                    {form.etat === 'Réalisé' && (
                      <div className="space-y-1">
                        <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                          Résultat Vente
                        </label>
                        <select
                          required
                          value={form.resultat}
                          onChange={(e) => setForm({ ...form, resultat: e.target.value })}
                          className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                        >
                          <option value="" disabled>Sélectionner...</option>
                          <option value="Validé">Vente Validée 💰</option>
                          <option value="Non validé">Vente Non Validée 💔</option>
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* REMINDER SPECIFIC EDITING FIELDS */}
            {editingEvent && form.type === 'reminder' && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Statut du Rappel
                    </label>
                    <select
                      value={form.etat}
                      onChange={(e) => setForm({ ...form, etat: e.target.value })}
                      className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                    >
                      <option value="En attente">En attente ⏳</option>
                      <option value="Traité">Traité (Relancé) ✅</option>
                      <option value="Non traité">Non traité (Sans suite) ❌</option>
                    </select>
                  </div>
                </div>

                {form.etat === 'Non traité' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      Motif du non-traitement (Obligatoire)
                    </label>
                    <textarea
                      required
                      rows={2}
                      value={form.raison}
                      onChange={(e) => setForm({ ...form, raison: e.target.value })}
                      placeholder="Pourquoi le rappel n'a pas été fait (ex: Injoignable, plus intéressé, etc.)..."
                      className="w-full text-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-2.5 outline-none focus:border-primary text-slate-800 dark:text-slate-200"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Modal Buttons Footer */}
            <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/60 dark:border-slate-800/40">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2.5 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 active:scale-98 transition cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={submitLoading}
                className="px-4 py-2.5 text-xs font-bold rounded-xl bg-primary text-white hover:bg-primary/95 shadow-md shadow-primary/10 active:scale-98 transition disabled:opacity-50 flex items-center gap-2 cursor-pointer"
              >
                {submitLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Enregistrer</span>
              </button>
            </div>

          </form>
        </div>
      )}
    </div>
  );
}