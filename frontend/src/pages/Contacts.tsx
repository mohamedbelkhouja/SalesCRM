import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Eye,
  Plus,
  X,
  Loader2,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Briefcase
} from 'lucide-react';

interface Contact {
  id: number;
  client_id: number;
  commercial_id: number;
  service_id: number;
  date_contact: string;
  type_contact: 'Appel' | 'Email' | 'Visite';
  duree: number;
  remarque: string;
  avis: 'Intéressé' | 'Non intéressé';
  created_at: string;
  client: {
    id: number;
    nom: string;
    prenom: string;
    entreprise: string;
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

const Contacts: React.FC = () => {
  const { user } = useAuth();
  
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);

  // Form Fields
  const [clientId, setClientId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [typeContact, setTypeContact] = useState('Appel');
  const [duree, setDuree] = useState('10');
  const [remarque, setRemarque] = useState('');
  const [avis, setAvis] = useState('Intéressé');
  const [dateRappel, setDateRappel] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchContacts = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/contacts');
      setContacts(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadFormData = async () => {
    try {
      // Get services
      const resServices = await api.get('/services?only_active=1');
      setServices(resServices.data);

      // Get clients
      const resClients = await api.get('/clients');
      setClients(resClients.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchContacts();
    loadFormData();
  }, [user]);

  const openLogModal = () => {
    setClientId('');
    setServiceId('');
    setTypeContact('Appel');
    setDuree('10');
    setRemarque('');
    setAvis('Intéressé');
    setDateRappel('');
    setError(null);
    setModalOpen(true);
  };

  const handleOpenDetail = (contact: Contact) => {
    setSelectedContact(contact);
    setDetailModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);

    // Get today's local date in YYYY-MM-DD
    const todayStr = new Date().toISOString().split('T')[0];

    const payload: any = {
      client_id: parseInt(clientId),
      service_id: parseInt(serviceId),
      date_contact: todayStr,
      type_contact: typeContact,
      duree: parseInt(duree),
      remarque,
      avis,
    };

    if (dateRappel) {
      payload.date_rappel = dateRappel; // will auto-create a reminder in backend
    }

    try {
      await api.post('/contacts', payload);
      fetchContacts();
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
            Historique des Contacts
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'admin'
              ? 'Consulter le journal global des interactions commerciales'
              : 'Enregistrer vos appels, emails et visites et programmer vos rappels'}
          </p>
        </div>
        {user?.role === 'commercial' && (
          <button
            onClick={openLogModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 hover:shadow-primary/20 active:scale-98 transition-all cursor-pointer text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Enregistrer une interaction</span>
          </button>
        )}
      </div>

      {/* CONTACTS DATA TABLE */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement de l'historique...</p>
          </div>
        ) : contacts.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucun contact enregistré.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Client / Entreprise</th>
                  <th className="px-6 py-4">Interaction</th>
                  <th className="px-6 py-4">Service concerné</th>
                  <th className="px-6 py-4">Avis Client</th>
                  {user?.role === 'admin' && <th className="px-6 py-4">Commercial responsable</th>}
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {contacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* Client info */}
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {contact.client.prenom} {contact.client.nom}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {contact.client.entreprise}
                        </p>
                      </div>
                    </td>

                    {/* Interaction detail */}
                    <td className="px-6 py-4">
                      <div className="space-y-0.5">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          contact.type_contact === 'Appel'
                            ? 'bg-blue-500/10 text-blue-500'
                            : contact.type_contact === 'Email'
                            ? 'bg-cyan-500/10 text-cyan-500'
                            : 'bg-indigo-500/10 text-indigo-500'
                        }`}>
                          {contact.type_contact}
                        </span>
                        <p className="text-xs text-slate-500 dark:text-slate-450 mt-1">
                          Date : {new Date(contact.date_contact).toLocaleDateString('fr-FR')} ({contact.duree} min)
                        </p>
                      </div>
                    </td>

                    {/* Service */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <Briefcase className="w-4 h-4 text-slate-400" />
                        <span>{contact.service.name}</span>
                      </span>
                    </td>

                    {/* Avis */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-semibold ${
                        contact.avis === 'Intéressé'
                          ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                      }`}>
                        {contact.avis === 'Intéressé' ? (
                          <>
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>Intéressé</span>
                          </>
                        ) : (
                          <>
                            <ThumbsDown className="w-3.5 h-3.5" />
                            <span>Pas intéressé</span>
                          </>
                        )}
                      </span>
                    </td>

                    {/* Commercial label (Admin only) */}
                    {user?.role === 'admin' && (
                      <td className="px-6 py-4">
<span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-xs font-medium text-slate-700 dark:text-slate-200">
                          {contact.commercial.name}
                        </span>
                      </td>
                    )}

                    {/* View details */}
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleOpenDetail(contact)}
                        className="p-2 rounded-xl bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                        title="Consulter les remarques"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL: LOG NEW INTERACTION */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4 shrink-0">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                Enregistrer une interaction commerciale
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

            <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 pr-1">
              
              {/* Client Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Sélectionner le Client
                </label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  <option value="">-- Choisir un client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.prenom} {c.nom} ({c.entreprise})</option>
                  ))}
                </select>
              </div>

              {/* Service Selection */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Prestation discutée
                </label>
                <select
                  required
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  <option value="">-- Choisir un service --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Type Contact */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Canal de communication
                  </label>
                  <select
                    value={typeContact}
                    onChange={(e) => setTypeContact(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-850 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  >
                    <option value="Appel">Appel téléphonique</option>
                    <option value="Email">Email</option>
                    <option value="Visite">Visite / Réunion physique</option>
                  </select>
                </div>

                {/* Duration */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Durée de l'échange (minutes)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={duree}
                    onChange={(e) => setDuree(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* Feedback Avis */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Avis du client
                </label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 cursor-pointer flex-1 justify-center">
                    <input
                      type="radio"
                      name="avis"
                      value="Intéressé"
                      checked={avis === 'Intéressé'}
                      onChange={() => setAvis('Intéressé')}
                      className="accent-primary"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Intéressé</span>
                  </label>
                  <label className="flex items-center gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/40 cursor-pointer flex-1 justify-center">
                    <input
                      type="radio"
                      name="avis"
                      value="Non intéressé"
                      checked={avis === 'Non intéressé'}
                      onChange={() => setAvis('Non intéressé')}
                      className="accent-primary"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Pas intéressé</span>
                  </label>
                </div>
              </div>

              {/* Remarques */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Remarques / Compte-rendu
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Décrire brièvement l'échange..."
                  value={remarque}
                  onChange={(e) => setRemarque(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              {/* Date Rappel (Optional follow up) */}
              <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/40">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Programmer un rappel futur ? (Optionnel)
                </label>
                <input
                  type="datetime-local"
                  value={dateRappel}
                  onChange={(e) => setDateRappel(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              {/* Actions buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 font-medium text-slate-600 dark:text-slate-350 text-sm cursor-pointer"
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

      {/* DETAIL DRAWER / MODAL */}
      {detailModalOpen && selectedContact && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setDetailModalOpen(false)}></div>
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h3 className="font-bold text-base text-slate-900 dark:text-white font-heading">
                Détail de l'échange
              </h3>
              <button
                onClick={() => setDetailModalOpen(false)}
                className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <div className="space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <div className="flex gap-2">
                <span className="font-semibold text-slate-400 shrink-0 w-24">Client :</span>
                <span>{selectedContact.client.prenom} {selectedContact.client.nom} ({selectedContact.client.entreprise})</span>
              </div>
              <div className="flex gap-2">
                <span className="font-semibold text-slate-400 shrink-0 w-24">Canal :</span>
                <span>{selectedContact.type_contact} ({selectedContact.duree} minutes)</span>
              </div>
              <div className="flex gap-2">
                <span className="font-semibold text-slate-400 shrink-0 w-24">Prestation :</span>
                <span>{selectedContact.service.name}</span>
              </div>
              <div className="flex gap-2">
                <span className="font-semibold text-slate-400 shrink-0 w-24">Avis :</span>
                <span className={selectedContact.avis === 'Intéressé' ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                  {selectedContact.avis}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-800/30">
                <p className="font-semibold text-xs text-slate-400 mb-1">Compte-rendu :</p>
                <p className="text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line text-xs">
                  {selectedContact.remarque}
                </p>
              </div>
              <span className="text-[10px] text-slate-400 block text-right mt-2">
                Enregistré le {new Date(selectedContact.created_at).toLocaleString('fr-FR')} par {selectedContact.commercial.name}
              </span>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Contacts;
