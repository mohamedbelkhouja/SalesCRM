import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Calendar,
  Clock,
  Plus,
  Edit2,
  X,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  Briefcase,
  Download
} from 'lucide-react';

interface RendezVous {
  id: number;
  client_id: number;
  commercial_id: number;
  service_id: number;
  contact_id: number | null;
  date_rdv: string;
  heure: string;
  etat: 'Planifié' | 'Réalisé' | 'Annulé';
  resultat: 'Validé' | 'Non validé' | null;
  remarque: string | null;
  client: {
    id: number;
    nom: string;
    prenom: string;
    entreprise: string;
    region: string;
  };
  commercial: {
    id: number;
    name: string;
  };
  service: {
    id: number;
    name: string;
  };
}

const Appointments: React.FC = () => {
  const { user } = useAuth();
  
  const [rdvs, setRdvs] = useState<RendezVous[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRdv, setEditingRdv] = useState<RendezVous | null>(null);

  // Form Fields
  const [clientId, setClientId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [dateRdv, setDateRdv] = useState('');
  const [heure, setHeure] = useState('');
  const [etat, setEtat] = useState<'Planifié' | 'Réalisé' | 'Annulé'>('Planifié');
  const [resultat, setResultat] = useState<'Validé' | 'Non validé' | ''>('');
  const [remarque, setRemarque] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRdvs = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/rendez-vous');
      setRdvs(response.data);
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
      "Région",
      "Date",
      "Heure",
      "Prestation",
      "Statut",
      "Résultat Vente",
      "Commercial Assigné",
      "Remarque"
    ];

    const rows = rdvs.map(rdv => [
      `${rdv.client.prenom} ${rdv.client.nom}`,
      rdv.client.entreprise || 'Particulier',
      rdv.client.region,
      rdv.date_rdv,
      rdv.heure.substring(0, 5),
      rdv.service.name,
      rdv.etat,
      rdv.resultat || '-',
      rdv.commercial.name,
      rdv.remarque || ''
    ]);

    const csvContent = "\uFEFF" + [
      headers.join(";"),
      ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(";"))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `rendez_vous_${new Date().toISOString().substring(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadFormData = async () => {
    try {
      const [resServices, resClients] = await Promise.all([
        api.get('/services?only_active=1'),
        api.get('/clients'),
      ]);
      setServices(resServices.data);
      setClients(resClients.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchRdvs();
    loadFormData();
  }, [user]);

  const openAddModal = () => {
    setEditingRdv(null);
    setClientId('');
    setServiceId('');
    setDateRdv('');
    setHeure('');
    setEtat('Planifié');
    setResultat('');
    setRemarque('');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (rdv: RendezVous) => {
    setEditingRdv(rdv);
    setClientId(rdv.client_id.toString());
    setServiceId(rdv.service_id.toString());
    setDateRdv(rdv.date_rdv);
    setHeure(rdv.heure.substring(0, 5));
    setEtat(rdv.etat);
    setResultat(rdv.resultat || '');
    setRemarque(rdv.remarque || '');
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);

    const payload: any = {
      service_id: parseInt(serviceId),
      date_rdv: dateRdv,
      heure: heure,
      remarque,
    };

    if (editingRdv) {
      payload.etat = etat;
      if (etat === 'Réalisé') {
        if (!resultat) {
          setError("Veuillez sélectionner un résultat pour un rendez-vous réalisé.");
          setSubmitLoading(false);
          return;
        }
        payload.resultat = resultat;
      }
    } else {
      payload.client_id = parseInt(clientId);
    }

    try {
      if (editingRdv) {
        await api.put(`/rendez-vous/${editingRdv.id}`, payload);
      } else {
        await api.post('/rendez-vous', payload);
      }
      fetchRdvs();
      setModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Erreur de validation. Veuillez vérifier vos entrées.");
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
            Rendez-vous Clients
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'admin' 
              ? 'Consulter le planning global des rendez-vous et opportunités de vente' 
              : 'Gérer vos rendez-vous planifiés et renseigner les résultats des rencontres'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {rdvs.length > 0 && (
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
            <button
              onClick={openAddModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 active:scale-98 transition-all cursor-pointer text-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Planifier un rendez-vous</span>
            </button>
          )}
        </div>
      </div>

      {/* APPOINTMENTS TABLE */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement des rendez-vous...</p>
          </div>
        ) : rdvs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucun rendez-vous enregistré.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Client / Entreprise</th>
                  <th className="px-6 py-4">Date & Heure</th>
                  <th className="px-6 py-4">Prestation</th>
                  <th className="px-6 py-4">État</th>
                  <th className="px-6 py-4">Résultat Vente</th>
                  {user?.role === 'admin' && <th className="px-6 py-4">Commercial assigné</th>}
                  {user?.role === 'commercial' && <th className="px-6 py-4 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {rdvs.map((rdv) => (
                  <tr key={rdv.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* Client info */}
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {rdv.client.prenom} {rdv.client.nom}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {rdv.client.entreprise} — <span className="text-[10px] text-slate-400">{rdv.client.region}</span>
                        </p>
                      </div>
                    </td>

                    {/* DateTime */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5 text-xs text-slate-650 dark:text-slate-300">
                        <p className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{new Date(rdv.date_rdv).toLocaleDateString('fr-FR')}</span>
                        </p>
                        <p className="flex items-center gap-1.5 text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>{rdv.heure.substring(0, 5)}</span>
                        </p>
                      </div>
                    </td>

                    {/* Service */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 text-slate-650 dark:text-slate-350">
                        <Briefcase className="w-4 h-4 text-slate-400" />
                        <span>{rdv.service.name}</span>
                      </span>
                    </td>

                    {/* Etat */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold ${
                        rdv.etat === 'Planifié'
                          ? 'bg-blue-500/10 text-blue-500'
                          : rdv.etat === 'Réalisé'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}>
                        {rdv.etat}
                      </span>
                    </td>

                    {/* Resultat */}
                    <td className="px-6 py-4">
                      {rdv.resultat ? (
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-semibold ${
                          rdv.resultat === 'Validé'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-rose-500/10 text-rose-650 dark:text-rose-400'
                        }`}>
                          {rdv.resultat === 'Validé' ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                          <span>{rdv.resultat}</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 dark:text-slate-600 italic text-xs">En attente</span>
                      )}
                    </td>

                    {/* Commercial label (Admin only) */}
                    {user?.role === 'admin' && (
                      <td className="px-6 py-4">
<span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200">
  {rdv.commercial.name}
</span>
                      </td>
                    )}

                    {/* Actions (Commercial only, allows editing / completing) */}
                    {user?.role === 'commercial' && (
                      <td className="px-6 py-4 text-right">
                        <button
                          onClick={() => openEditModal(rdv)}
                          className="p-2 rounded-xl bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          title="Gérer / Mettre à jour"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      </td>
                    )}

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* FORM MODAL (CREATE / EDIT) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            
            {/* Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4 shrink-0">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                {editingRdv ? 'Gérer le Rendez-vous' : 'Planifier un Rendez-vous'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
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

            {/* Form */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 pr-1">
              
              {/* Client Selection (Create only) */}
              {!editingRdv ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Sélectionner le Client
                  </label>
                  <select
                    required
                    value={clientId}
                    onChange={(e) => setClientId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-850 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  >
                    <option value="">-- Choisir un client --</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.id}>{c.prenom} {c.nom} ({c.entreprise})</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3.5 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850/50 text-xs">
                  <span className="font-semibold text-slate-400">Client concerné : </span>
                  <span className="font-bold text-slate-800 dark:text-slate-250">
                    {editingRdv.client.prenom} {editingRdv.client.nom} ({editingRdv.client.entreprise})
                  </span>
                </div>
              )}

              {/* Service Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Prestation proposée
                </label>
                <select
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-805 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  <option value="">-- Choisir un service --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              {/* Schedule coordinates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Date */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Date du RDV
                  </label>
                  <input
                    type="date"
                    required
                    value={dateRdv}
                    onChange={(e) => setDateRdv(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                {/* Hour */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Heure du RDV
                  </label>
                  <input
                    type="time"
                    required
                    value={heure}
                    onChange={(e) => setHeure(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* STATE & OUTCOME UPDATES (Edit only) */}
              {editingRdv && (
                <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850/50 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                      Statut de la rencontre
                    </label>
                    <select
                      value={etat}
                      onChange={(e) => setEtat(e.target.value as any)}
                      className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-850 bg-white dark:bg-slate-900 text-slate-850 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                    >
                      <option value="Planifié">Planifié</option>
                      <option value="Réalisé">Réalisé (Rencontre effectuée)</option>
                      <option value="Annulé">Annulé</option>
                    </select>
                  </div>

                  {/* Result input - mandatory if Réalisé */}
                  {etat === 'Réalisé' && (
                    <div className="animate-in fade-in slide-in-from-top-2 duration-150">
                      <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                        Résultat de la vente / négociation (Obligatoire)
                      </label>
                      <div className="flex gap-4">
                        <button
                          type="button"
                          onClick={() => setResultat('Validé')}
                          className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border flex-1 cursor-pointer transition-all ${
                            resultat === 'Validé'
                              ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'border-slate-200 dark:border-slate-800 text-slate-500'
                          }`}
                        >
                          <CheckCircle className="w-5 h-5" />
                          <span>Vente Validée</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setResultat('Non validé')}
                          className={`flex items-center justify-center gap-2 p-3.5 rounded-xl border flex-1 cursor-pointer transition-all ${
                            resultat === 'Non validé'
                              ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 font-semibold'
                              : 'border-slate-200 dark:border-slate-800 text-slate-500'
                          }`}
                        >
                          <XCircle className="w-5 h-5" />
                          <span>Vente non validée</span>
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              )}

              {/* Remarques */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Remarques / Notes complémentaires
                </label>
                <textarea
                  rows={3}
                  value={remarque}
                  onChange={(e) => setRemarque(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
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
                  <span>Enregistrer</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default Appointments;
