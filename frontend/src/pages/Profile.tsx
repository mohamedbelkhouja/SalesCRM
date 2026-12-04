import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import ChangePasswordForm from '../components/ChangePasswordForm';
import { Shield, ShieldCheck, Lock, X, CheckCircle2 } from 'lucide-react';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handlePasswordChangeSuccess = () => {
    setPasswordModalOpen(false);
    setSuccessMessage('Votre mot de passe a été modifié avec succès.');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
          Mon Profil
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Consulter vos informations de compte et gérer vos paramètres de sécurité.
        </p>
      </div>

      {successMessage && (
        <div className="flex items-center gap-2 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="glass dark:bg-slate-900/60 rounded-3xl border border-slate-200/50 dark:border-slate-800/40 p-8 shadow-xl relative overflow-hidden">
        
        <div className="absolute -top-12 -right-12 w-40 h-40 bg-primary/10 rounded-full blur-2xl pointer-events-none"></div>

        <div className="flex flex-col items-center sm:flex-row gap-6">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold text-3xl shrink-0 shadow-md">
            {user?.name.charAt(0)}
          </div>
          
          <div className="flex-1 text-center sm:text-left space-y-1">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-heading">
              {user?.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {user?.email}
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-2">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[10px] uppercase font-bold tracking-wider">
                <Shield className="w-3.5 h-3.5" />
                <span>{user?.role === 'admin' ? 'Administrateur' : 'Commercial'}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] uppercase font-bold tracking-wider">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Compte Actif</span>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-200/60 dark:border-slate-800/40 space-y-4">
          <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-2">
            Paramètres du Compte
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850/50 space-y-1">
              <p className="text-slate-400 font-semibold">Identifiant Unique</p>
              <p className="text-slate-800 dark:text-slate-200 font-mono">CRM-USR-{user?.id.toString().padStart(4, '0')}</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-950/40 border border-slate-200/50 dark:border-slate-850/50 space-y-1">
              <p className="text-slate-400 font-semibold">Ressource Rôle</p>
              <p className="text-slate-800 dark:text-slate-200">
                {user?.role === 'admin' 
                  ? 'Accès global aux entités, audits et configurations.' 
                  : 'Accès limité au portefeuille clients propre.'}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-slate-200/60 dark:border-slate-800/40">
          <h3 className="font-semibold text-sm text-slate-900 dark:text-white mb-2">
            Sécurité
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Modifiez votre mot de passe pour sécuriser votre compte.
          </p>
          <button
            onClick={() => setPasswordModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary/10 hover:bg-primary/15 text-primary border border-primary/20 font-medium text-sm transition-colors cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Modifier le mot de passe</span>
          </button>
        </div>

      </div>

      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm"
            onClick={() => setPasswordModalOpen(false)}
          />
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-xl z-10 relative">
            <div className="flex justify-between items-center pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
                Modifier le mot de passe
              </h3>
              <button
                onClick={() => setPasswordModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-700 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ChangePasswordForm
              showCancel
              onCancel={() => setPasswordModalOpen(false)}
              onSuccess={handlePasswordChangeSuccess}
              submitLabel="Enregistrer"
            />
          </div>
        </div>
      )}

    </div>
  );
};

export default Profile;
