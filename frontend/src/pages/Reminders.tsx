import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Bell,
  CheckCircle,
  XCircle,
  AlertCircle,
  Loader2,
  X,
  Plus,
  Download
} from 'lucide-react';

interface Rappel {
  id: number;
  contact_id?: number;
  client_id?: number;
  service_id?: number;
  date_rappel: string;
  etat: 'En attente' | 'Traité' | 'Non traité';
  raison: string | null;
  contact?: {
    id: number;
    client_id: number;
    service_id: number;
    type_contact: string;
    remarque: string;
    client?: {
      id: number;
      nom: string;
      prenom: string;
      entreprise: string;
    };
    service: {
      id: number;
      name: string;
    };
  };
  client?: {
    id: number;
    nom: string;
    prenom: string;
    entreprise: string;
  };
  service?: {
    id: number;
    name: string;
  };
}

const getClientSummary = (rappel: Rappel) => {
  const client = rappel.contact?.client ?? rappel.client;

  if (!client) {
    return {
      name: 'Client inconnu',
      entreprise: '—'
    };
  }

  return {
    name: `${client.prenom ?? ''} ${client.nom ?? ''}`.trim() || 'Client inconnu',
    entreprise: client.entreprise || '—'
  };
};

const Reminders: React.FC = () => {
  const { user } = useAuth();
  
  const [rappels, setRappels] = useState<Rappel[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  
  // Status Modal State
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [selectedRappel, setSelectedRappel] = useState<Rappel | null>(null);
  const [newEtat, setNewEtat] = useState<'Traité' | 'Non traité'>('Traité');
  const [raison, setRaison] = useState('');

  // Creation Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [clientId, setClientId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [dateRappel, setDateRappel] = useState('');

  // Nested Appointment scheduling
  const [scheduleAppointment, setScheduleAppointment] = useState(false);
  const [dateRdv, setDateRdv] = useState('');
  const [heure, setHeure] = useState('');
  const [remarqueRdv, setRemarqueRdv] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRappels = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/rappels');
      setRappels(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const exportToExcel = () => {
    const headers = [
      "Client",
      "Entreprise",
      "Service",
      "Date du Rappel",
      "Statut",
      "Motif de non-traitement"
    ];

    const rows = rappels.map(rappel => {
      const summary = getClientSummary(rappel);
      const serviceName = rappel.contact?.service?.name ?? rappel.service?.name ?? '—';
      return [
        summary.name,
        summary.entreprise,
        serviceName,
        rappel.date_rappel,
        rappel.etat,
        rappel.raison || ''
      ];
    });

    const csvContent = "\uFEFF" + [
      headers.join(";"),
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";"))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `rappels_suivis_${new Date().toISOString().substring(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const fetchClients = async () => {
    try {
      const response = await api.get('/clients');
      setClients(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchServices = async () => {
    try {
      const response = await api.get('/services?only_active=1');
      setServices(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRappels();
    fetchClients();
    fetchServices();
  }, [user]);

  const openStatusModal = (rappel: Rappel) => {
    setSelectedRappel(rappel);
    setNewEtat('Traité');
    setRaison('');
    setScheduleAppointment(false);
    setDateRdv('');
    setHeure('');
    setRemarqueRdv('');
    setError(null);
    setStatusModalOpen(true);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRappel) return;
    
    setSubmitLoading(true);
    setError(null);

    try {
      // 1. Update reminder status
      await api.patch(`/rappels/${selectedRappel.id}/status`, {
        etat: newEtat,
        raison: newEtat === 'Non traité' ? raison : null,
      });

      // 2. Schedule appointment if selected and Traité
      if (newEtat === 'Traité' && scheduleAppointment) {
        if (!dateRdv || !heure) {
          throw new Error("Veuillez remplir la date et l'heure du rendez-vous.");
        }

        const clientIdForAppointment = selectedRappel.client_id ?? selectedRappel.contact?.client_id;
        const serviceIdForAppointment = selectedRappel.service_id ?? selectedRappel.contact?.service_id;
        const contactIdForAppointment = selectedRappel.contact_id ?? selectedRappel.contact?.id;

        if (!clientIdForAppointment || !serviceIdForAppointment || !contactIdForAppointment) {
          throw new Error('Informations du rappel incomplètes pour créer le rendez-vous.');
        }

        await api.post('/rendez-vous', {
          client_id: clientIdForAppointment,
          service_id: serviceIdForAppointment,
          contact_id: contactIdForAppointment,
          date_rdv: dateRdv,
          heure: heure,
          remarque: remarqueRdv || `Créé automatiquement suite au rappel #${selectedRappel.id}`,
        });
      }

      fetchRappels();
      setStatusModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || err.message || "Erreur de traitement.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const openCreateModal = () => {
    setClientId('');
    setServiceId('');
    setDateRappel('');
    setError(null);
    setCreateModalOpen(true);
  };

  const handleCreateReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);

    try {
      await api.post('/rappels', {
        client_id: parseInt(clientId),
        service_id: parseInt(serviceId),
        date_rappel: dateRappel,
      });
      fetchRappels();
      setCreateModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Erreur lors de la création du rappel.");
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Rappels & Suivis Commerciaux
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'admin' 
              ? 'Consulter le journal global des relances programmées' 
              : 'Traiter vos rappels et convertir vos opportunités en rendez-vous'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {rappels.length > 0 && (
            <button
              onClick={exportToExcel}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/40 bg-emerald-50/50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-semibold hover:bg-emerald-50 dark:hover:bg-emerald-950/40 active:scale-98 transition-all cursor-pointer text-sm shadow-sm"
              title="Exporter au format Excel CSV"
            >
              <Download className="w-4.5 h-4.5" />
              <span>Exporter en Excel</span>
            </button>
          )}
          {user?.role === 'commercial' && (
            <Link
              to="/contacts"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 font-medium hover:bg-slate-50 dark:hover:bg-slate-900/80 active:scale-98 transition-all cursor-pointer text-sm"
            >
              <span>Journal des contacts</span>
            </Link>
          )}
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 hover:shadow-primary/20 active:scale-98 transition-all cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Créer un rappel</span>
          </button>
        </div>
      </div>

      {/* RAPPELS GRID */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement des rappels...</p>
          </div>
        ) : rappels.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucun rappel programmé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Client / Entreprise</th>
                  <th className="px-6 py-4">Date de Relance</th>
                  <th className="px-6 py-4">Contact Origine</th>
                  <th className="px-6 py-4">État</th>
                  <th className="px-6 py-4">Raison / Notes</th>
                  {user?.role === 'commercial' && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {rappels.map((rappel) => (
                  <tr key={rappel.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* Client details */}
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {getClientSummary(rappel).name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {getClientSummary(rappel).entreprise}
                        </p>
                      </div>
                    </td>

                    {/* Date Relance */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-650 dark:text-slate-300">
                        <Bell className="w-3.5 h-3.5 text-slate-400" />
                        <span>{new Date(rappel.date_rappel).toLocaleString('fr-FR')}</span>
                      </span>
                    </td>

                    {/* Origine */}
                    <td className="px-6 py-4">
                      <div className="text-xs">
                        {rappel.contact ? (
                          <>
                            <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 font-medium">
                              {rappel.contact.type_contact}
                            </span>
                            <p className="text-[10px] text-slate-400 mt-1 truncate max-w-[150px]" title={rappel.contact.remarque}>
                              {rappel.contact.remarque}
                            </p>
                          </>
                        ) : (
                          <>
                            <span className="px-2 py-0.5 rounded bg-amber-500/10 text-[10px] text-amber-600 dark:text-amber-400 font-medium">
                              Relance Directe
                            </span>
                            <p className="text-[10px] text-slate-400 mt-1">
                              Prestation : {rappel.service?.name ?? 'N/A'}
                            </p>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Etat */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold ${
                        rappel.etat === 'En attente'
                          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          : rappel.etat === 'Traité'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}>
                        {rappel.etat}
                      </span>
                    </td>

                    {/* Raison (if non traité) */}
                    <td className="px-6 py-4">
                      <p className="text-xs text-slate-600 dark:text-slate-350 max-w-[200px] truncate" title={rappel.raison || ''}>
                        {rappel.raison || <span className="text-slate-400 dark:text-slate-600">—</span>}
                      </p>
                    </td>

                    {/* Action buttons (Commercial only, can only change En attente reminders) */}
                    {user?.role === 'commercial' && (
                      <td className="px-6 py-4 text-right">
                        {rappel.etat === 'En attente' ? (
                          <button
                            onClick={() => openStatusModal(rappel)}
                            className="px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-medium hover:bg-primary/95 shadow-md shadow-primary/10 active:scale-98 transition-all cursor-pointer"
                          >
                            Traiter
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-600 italic">Terminé</span>
                        )}
                      </td>
                    )}

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* STATUS TREATMENT MODAL */}
      {statusModalOpen && selectedRappel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setStatusModalOpen(false)}></div>
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4 shrink-0">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                Traiter le rappel — {getClientSummary(selectedRappel).name}
              </h3>
              <button
                onClick={() => setStatusModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs shrink-0">
                <AlertCircle className="w-4.5 h-4.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Body */}
            <form onSubmit={handleUpdateStatus} className="flex-1 overflow-y-auto space-y-4 pr-1">
              
              {/* State select */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  État final du rappel
                </label>
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => { setNewEtat('Traité'); setScheduleAppointment(true); }}
                    className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border flex-1 cursor-pointer transition-all ${
                      newEtat === 'Traité'
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <CheckCircle className="w-5 h-5" />
                    <span>Marquer comme Traité</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setNewEtat('Non traité'); setScheduleAppointment(false); }}
                    className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border flex-1 cursor-pointer transition-all ${
                      newEtat === 'Non traité'
                        ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500'
                    }`}
                  >
                    <XCircle className="w-5 h-5" />
                    <span>Marquer comme Non traité</span>
                  </button>
                </div>
              </div>

              {/* Conditionally show Reason if Non traité */}
              {newEtat === 'Non traité' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Motif / Raison de non-traitement (Obligatoire)
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Pourquoi ce rappel n'a pas pu être traité ? (ex: Client injoignable, n'a plus besoin...)"
                    value={raison}
                    onChange={(e) => setRaison(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              )}

              {/* Conditionally show Appointment scheduling if Traité */}
              {newEtat === 'Traité' && (
                <div className="pt-4 border-t border-slate-200/50 dark:border-slate-800/40 space-y-4">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={scheduleAppointment}
                        onChange={(e) => setScheduleAppointment(e.target.checked)}
                        className="accent-primary w-4.5 h-4.5 rounded"
                      />
                      <span>Planifier un rendez-vous client ?</span>
                    </label>
                  </div>

                  {scheduleAppointment && (
                    <div className="space-y-4 p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850/50 animate-in fade-in slide-in-from-top-2 duration-200">
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Date RDV */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                            Date du Rendez-vous
                          </label>
                          <input
                            type="date"
                            required
                            min={new Date().toISOString().split('T')[0]}
                            value={dateRdv}
                            onChange={(e) => setDateRdv(e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                          />
                        </div>
                        {/* Heure */}
                        <div>
                          <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                            Heure (HH:MM)
                          </label>
                          <input
                            type="time"
                            required
                            value={heure}
                            onChange={(e) => setHeure(e.target.value)}
                            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                          />
                        </div>
                      </div>

                      {/* Remarques */}
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                          Remarques de préparation
                        </label>
                        <textarea
                          rows={2}
                          placeholder="Points à aborder lors de la rencontre..."
                          value={remarqueRdv}
                          onChange={(e) => setRemarqueRdv(e.target.value)}
                          className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                        />
                      </div>

                    </div>
                  )}

                </div>
              )}

              {/* Action buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setStatusModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 font-medium text-slate-600 dark:text-slate-355 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 text-sm cursor-pointer"
                >
                  {submitLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Confirmer</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* DIRECT CREATION MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-lg p-6 shadow-2xl relative animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            
            <button
              onClick={() => setCreateModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer animate-none"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white font-heading">
                Programmer un nouveau rappel
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Définissez une relance directe pour un client et une prestation de service.
              </p>
            </div>

            {error && (
              <div className="p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/25 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleCreateReminder} className="space-y-4 overflow-y-auto pr-1">
              
              {/* Client Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Client à relancer
                </label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  <option value="">-- Sélectionner un client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.prenom} {c.nom} ({c.entreprise || 'Particulier'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Service Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Prestation / Service associé
                </label>
                <select
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  <option value="">-- Sélectionner une prestation --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Time Relance */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Date & Heure du rappel
                </label>
                <input
                  type="datetime-local"
                  required
                  min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                  value={dateRappel}
                  onChange={(e) => setDateRappel(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              {/* Action buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 font-medium text-slate-600 dark:text-slate-355 text-sm cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 text-sm cursor-pointer"
                >
                  {submitLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>Créer le rappel</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reminders;
