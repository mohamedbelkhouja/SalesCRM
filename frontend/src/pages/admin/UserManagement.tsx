import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  Plus,
  Edit2,
  ToggleLeft,
  ToggleRight,
  Mail,
  User,
  X,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface Commercial {
  id: number;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

const UserManagement: React.FC = () => {
  const [commerciaux, setCommerciaux] = useState<Commercial[]>([]);
  
  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingComm, setEditingComm] = useState<Commercial | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [isLoading, setIsLoading] = useState(true);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [successIsWarning, setSuccessIsWarning] = useState(false);

  const fetchCommerciaux = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/users');
      setCommerciaux(response.data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCommerciaux();
  }, []);

  const openAddModal = () => {
    setEditingComm(null);
    setName('');
    setEmail('');
    setPassword('');
    setError(null);
    setSuccessMessage(null);
    setSuccessIsWarning(false);
    setModalOpen(true);
  };

  const openEditModal = (comm: Commercial) => {
    setEditingComm(comm);
    setName(comm.name);
    setEmail(comm.email);
    setPassword('');
    setError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitLoading(true);
    setError(null);
    setSuccessMessage(null);
    setSuccessIsWarning(false);

    const payload: { name: string; email: string; password?: string } = { name, email };

    try {
      if (editingComm) {
        if (password) payload.password = password;
        await api.put(`/users/${editingComm.id}`, payload);
        fetchCommerciaux();
        setModalOpen(false);
      } else {
        const response = await api.post('/users', payload);
        fetchCommerciaux();
        setModalOpen(false);
        setSuccessMessage(
          response.data.message ||
            'Le compte commercial a été créé avec succès. Les identifiants de connexion ont été envoyés par email au commercial.'
        );
        setSuccessIsWarning(response.data.email_sent === false);
      }
    } catch (err: any) {
      console.error(err);
      const data = err.response?.data;
      if (data?.errors) {
        const firstError = Object.values(data.errors).flat()[0] as string;
        setError(firstError);
      } else {
        setError(data?.message || "Erreur lors de la sauvegarde. Veuillez réessayer.");
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleToggleActive = async (id: number) => {
    try {
      const response = await api.patch(`/users/${id}/toggle-active`);
      setCommerciaux((prev) =>
        prev.map((c) => (c.id === id ? { ...c, active: response.data.user.active } : c))
      );
    } catch (err) {
      console.error(err);
      alert("Impossible de modifier le statut de ce compte.");
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
            Comptes Commerciaux
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Créer, éditer ou suspendre des comptes commerciaux. Les comptes désactivés ne peuvent plus se connecter.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white font-medium hover:bg-primary/95 shadow-md shadow-primary/10 active:scale-98 transition-all cursor-pointer text-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Créer un commercial</span>
        </button>
      </div>

      {successMessage && (
        <div className={`flex items-center gap-2 p-4 rounded-xl text-sm ${
          successIsWarning
            ? 'bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400'
            : 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400'
        }`}>
          <span>{successMessage}</span>
        </div>
      )}

      {/* TABLE LIST */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement des comptes commerciaux...</p>
          </div>
        ) : commerciaux.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucun compte commercial créé.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Commercial / ID</th>
                  <th className="px-6 py-4">Adresse Email</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {commerciaux.map((comm) => (
                  <tr key={comm.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* ID & Name */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold">
                          {comm.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {comm.name}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            ID Compte : #{comm.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-650 dark:text-slate-300">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span>{comm.email}</span>
                      </span>
                    </td>

                    {/* Statut */}
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                        comm.active
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                      }`}>
                        {comm.active ? 'Actif' : 'Désactivé'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end items-center gap-3">
                        {/* Toggle activation */}
                        <button
                          onClick={() => handleToggleActive(comm.id)}
                          className="text-slate-500 hover:text-primary transition-colors cursor-pointer"
                          title={comm.active ? 'Désactiver le compte' : 'Activer le compte'}
                        >
                          {comm.active ? (
                            <ToggleRight className="w-8 h-8 text-emerald-500" />
                          ) : (
                            <ToggleLeft className="w-8 h-8 text-slate-400" />
                          )}
                        </button>
                        {/* Edit details */}
                        <button
                          onClick={() => openEditModal(comm)}
                          className="p-2 rounded-xl bg-slate-150 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          title="Modifier les coordonnées"
                        >
                          <Edit2 className="w-4 h-4" />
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

      {/* FORM MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm" onClick={() => setModalOpen(false)}></div>
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 overflow-hidden relative animate-in fade-in zoom-in-95 duration-200">
            
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                {editingComm ? 'Modifier le compte' : 'Créer un compte commercial'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 mb-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-xs">
                <AlertCircle className="w-4.5 h-4.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Nom Complet
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                  Adresse Email
                </label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              </div>

              {/* Password — edit only */}
              {editingComm && (
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
                    Mot de passe <span className="text-[10px] text-slate-400">(laisser vide pour ne pas changer)</span>
                  </label>
                  <input
                    type="password"
                    value={password}
                    placeholder="••••••••"
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-950/50 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex justify-end gap-2 pt-4 border-t border-slate-200 dark:border-slate-800">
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
                  <span>{editingComm ? 'Enregistrer' : 'Créer le commercial'}</span>
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default UserManagement;
