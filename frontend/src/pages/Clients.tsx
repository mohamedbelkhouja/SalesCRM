import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Building,
  Phone,
  Mail,
  MapPin,
  X,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface Client {
  id: number;
  commercial_id: number;
  nom: string;
  prenom: string;
  telephone: string;
  email: string;
  adresse: string;
  region: string;
  entreprise: string;
  commercial?: {
    id: number;
    name: string;
  };
}

const Clients: React.FC = () => {
  const { user } = useAuth();
  
  const [clients, setClients] = useState<Client[]>([]);
  const [commerciaux, setCommerciaux] = useState<any[]>([]);
  
  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('');
  const [regions, setRegions] = useState<string[]>([]);

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  
  // Form Fields
  const [nom, setNom] = useState('');
  const [prenom, setPrenom] = useState('');
  const [telephone, setTelephone] = useState('');
  const [email, setEmail] = useState('');
  const [adresse, setAdresse] = useState('');
  const [region, setRegion] = useState('');
  const [isCustomRegion, setIsCustomRegion] = useState(false);
  const [customRegion, setCustomRegion] = useState('');
  const [entreprise, setEntreprise] = useState('');
  const [commercialId, setCommercialId] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRegions = async () => {
    try {
      const response = await api.get('/clients/regions');
      setRegions(response.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchClients = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/clients');
      setClients(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCommerciaux = async () => {
    if (user?.role === 'admin') {
      try {
        const response = await api.get('/users');
        setCommerciaux(response.data);
      } catch (err) {
        console.error(err);
      }
    }
  };

  useEffect(() => {
    fetchClients();
    fetchRegions();
    fetchCommerciaux();
  }, [user]);

  const openAddModal = () => {
    setEditingClient(null);
    setNom('');
    setPrenom('');
    setTelephone('');
    setEmail('');
    setAdresse('');
    setRegion(regions[0] || '');
    setIsCustomRegion(regions.length === 0);
    setCustomRegion('');
    setEntreprise('');
    setCommercialId('');
    setError(null);
    setModalOpen(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setNom(client.nom);
    setPrenom(client.prenom);
    setTelephone(client.telephone);
    setEmail(client.email);
    setAdresse(client.adresse);
    
    if (regions.includes(client.region)) {
      setRegion(client.region);
      setIsCustomRegion(false);
      setCustomRegion('');
    } else {
      setRegion('__custom__');
      setIsCustomRegion(true);
      setCustomRegion(client.region);
    }

    setEntreprise(client.entreprise);
    setCommercialId(client.commercial_id.toString());
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);

    const finalRegion = isCustomRegion ? customRegion.trim() : region;
    if (!finalRegion) {
      setError("Veuillez renseigner une région.");
      setSubmitLoading(false);
      return;
    }

    const payload: any = {
      nom,
      prenom,
      telephone,
      email,
      adresse,
      region: finalRegion,
      entreprise,
    };

    if (user?.role === 'admin') {
      payload.commercial_id = parseInt(commercialId);
    }

    try {
      if (editingClient) {
        await api.put(`/clients/${editingClient.id}`, payload);
      } else {
        await api.post('/clients', payload);
      }
      fetchClients();
      fetchRegions();
      setModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || "Erreur de validation. Veuillez vérifier vos entrées.");
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer définitivement ce client ?")) {
      try {
        await api.delete(`/clients/${id}`);
        fetchClients();
      } catch (err) {
        console.error(err);
        alert("Impossible de supprimer ce client.");
      }
    }
  };

  // Filter clients locally for speed
  const filteredClients = clients.filter((client) => {
    const searchString = `${client.nom} ${client.prenom} ${client.entreprise} ${client.email}`.toLowerCase();
    const matchesSearch = searchString.includes(searchQuery.toLowerCase());
    const matchesRegion = selectedRegion ? client.region === selectedRegion : true;
    return matchesSearch && matchesRegion;
  });

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Portefeuille Clients
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === 'admin' 
              ? 'Consulter et administrer l\'ensemble des clients CRM' 
              : 'Gérer vos fiches clients et coordonner les interactions'}
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 hover:shadow-primary/20 active:scale-98 transition-all cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Ajouter un client</span>
        </button>
      </div>

      {/* FILTER SEARCH BAR */}
      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
            <Search className="w-5 h-5" />
          </span>
          <input
            type="text"
            placeholder="Rechercher par nom, prénom ou entreprise..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
          />
        </div>
        <div className="w-full md:w-64">
          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-700 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
          >
            <option value="">Toutes les régions</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      {/* CLIENTS DATA TABLE */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement des fiches clients...</p>
          </div>
        ) : filteredClients.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucun client trouvé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Client / Entreprise</th>
                  <th className="px-6 py-4">Coordonnées</th>
                  <th className="px-6 py-4">Région</th>
                  {user?.role === 'admin' && <th className="px-6 py-4">Commercial Assigné</th>}
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {filteredClients.map((client) => (
                  <tr key={client.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* Nom / Entreprise */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                          {client.nom.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {client.prenom} {client.nom}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                            <Building className="w-3.5 h-3.5" />
                            <span>{client.entreprise}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Coordonnées */}
                    <td className="px-6 py-4">
                      <div className="space-y-1 text-xs text-slate-600 dark:text-slate-350">
                        <p className="flex items-center gap-2">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          <span>{client.email}</span>
                        </p>
                        <p className="flex items-center gap-2">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          <span>{client.telephone}</span>
                        </p>
                      </div>
                    </td>

                    {/* Région */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span>{client.region}</span>
                      </span>
                    </td>

                    {/* Admin - Commercial column */}
                    {user?.role === 'admin' && (
                      <td className="px-6 py-4">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300">
                          {client.commercial?.name || 'Non assigné'}
                        </span>
                      </td>
                    )}

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEditModal(client)}
                          className="p-2 rounded-xl bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          title="Modifier"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(client.id)}
                          className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-500 transition-colors cursor-pointer"
                          title="Supprimer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>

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
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative max-h-[90vh] flex flex-col">
            
            {/* Modal Header */}
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4 shrink-0">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                {editingClient ? 'Modifier la fiche client' : 'Ajouter un nouveau client'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error alerts */}
            {error && (
              <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs shrink-0">
                <AlertCircle className="w-4.5 h-4.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Form scrollable body */}
            <form onSubmit={handleSave} className="flex-1 overflow-y-auto space-y-4 pr-1">
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Prenom */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Prénom
                  </label>
                  <input
                    type="text"
                    required
                    value={prenom}
                    onChange={(e) => setPrenom(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                {/* Nom */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Nom
                  </label>
                  <input
                    type="text"
                    required
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* Entreprise */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Entreprise
                </label>
                <input
                  type="text"
                  required
                  value={entreprise}
                  onChange={(e) => setEntreprise(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Email */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                {/* Telephone */}
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Téléphone
                  </label>
                  <input
                    type="text"
                    required
                    value={telephone}
                    onChange={(e) => setTelephone(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* Region */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Région
                </label>
                <select
                  value={isCustomRegion ? '__custom__' : region}
                  onChange={(e) => {
                    if (e.target.value === '__custom__') {
                      setIsCustomRegion(true);
                      setRegion('__custom__');
                    } else {
                      setIsCustomRegion(false);
                      setRegion(e.target.value);
                    }
                  }}
                  required={!isCustomRegion}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                >
                  {regions.length === 0 && (
                    <option value="">Aucune région enregistrée</option>
                  )}
                  {regions.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                  <option value="__custom__">+ Créer une nouvelle région...</option>
                </select>

                {isCustomRegion && (
                  <input
                    type="text"
                    required
                    placeholder="Saisir le nom de la nouvelle région..."
                    value={customRegion}
                    onChange={(e) => setCustomRegion(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-primary/50 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm animate-in fade-in slide-in-from-top-1 duration-150"
                  />
                )}
              </div>

              {/* Adresse */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Adresse Postale
                </label>
                <textarea
                  required
                  rows={2}
                  value={adresse}
                  onChange={(e) => setAdresse(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                />
              </div>

              {/* Commercial Assignment (Admin only) */}
              {user?.role === 'admin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Commercial responsable
                  </label>
                  <select
                    required
                    value={commercialId}
                    onChange={(e) => setCommercialId(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-800 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  >
                    <option value="">Sélectionner un commercial</option>
                    {commerciaux.map((c) => (
                      <option key={c.id} value={c.id}>{c.name} ({c.email})</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Action Buttons */}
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

    </div>
  );
};

export default Clients;
