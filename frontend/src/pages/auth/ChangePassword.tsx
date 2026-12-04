import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import ChangePasswordForm from '../../components/ChangePasswordForm';
import { ShieldCheck, Sun, Moon } from 'lucide-react';

const ChangePassword: React.FC = () => {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 text-slate-900 dark:bg-[#060814] dark:text-slate-100 p-6 relative">
      <button
        onClick={toggleTheme}
        type="button"
        className="absolute top-4 right-4 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-900/80 text-slate-600 dark:text-slate-350 transition-all cursor-pointer"
        title={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}
      >
        {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-primary/10 text-primary border border-primary/20 mx-auto">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white font-heading">
            Modifier votre mot de passe
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bonjour {user?.name}, pour des raisons de sécurité, vous devez définir un nouveau mot de passe avant d'accéder à l'application.
          </p>
        </div>

        <div className="p-8 rounded-3xl bg-white/80 border border-slate-200/80 shadow-xl backdrop-blur-md dark:bg-slate-900/40 dark:border-slate-800/60">
          <ChangePasswordForm onSuccess={() => navigate('/')} />
        </div>
      </div>
    </div>
  );
};

export default ChangePassword;
