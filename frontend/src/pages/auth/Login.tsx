import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { warmupApi } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Briefcase
} from 'lucide-react';

const DEMO_ACCOUNTS = [
  {
    role: 'Administrateur',
    email: 'admin@crm.com',
    password: 'admin123',
    icon: ShieldCheck,
  },
  {
    role: 'Commercial',
    email: 'ahmed@crm.com',
    password: 'comm123',
    icon: Briefcase,
  },
];

const Login: React.FC = () => {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSlowWakeup, setIsSlowWakeup] = useState(false);

  // Wake sleeping free-tier backend as soon as the login screen opens
  useEffect(() => {
    warmupApi();
  }, []);

  useEffect(() => {
    if (!isLoading) {
      setIsSlowWakeup(false);
      return;
    }
    const timer = setTimeout(() => setIsSlowWakeup(true), 3000);
    return () => clearTimeout(timer);
  }, [isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const loggedInUser = await login(email, password, rememberMe);
      if (loggedInUser.must_change_password) {
        navigate('/change-password');
      } else {
        navigate('/');
      }
    } catch (err: any) {
      console.error(err);
      if (err.response?.data?.message) {
        setError(err.response.data.message);
      } else if (err.response?.data?.errors?.email?.[0]) {
        setError(err.response.data.errors.email[0]);
      } else {
        setError("Impossible de se connecter. Veuillez vérifier vos accès.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fillDemoAccount = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  const renderDemoAccounts = () => (
    <div className="p-4 rounded-2xl bg-white/70 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 backdrop-blur-sm space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Comptes de démonstration
        </p>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
          Accès évaluation
        </span>
      </div>
      <div className="grid grid-cols-1 gap-2.5">
        {DEMO_ACCOUNTS.map(({ role, email: demoEmail, password: demoPassword, icon: Icon }) => (
          <button
            key={demoEmail}
            type="button"
            onClick={() => fillDemoAccount(demoEmail, demoPassword)}
            className="w-full text-left flex items-start gap-3 p-3 rounded-xl bg-white/80 dark:bg-slate-900/60 border border-slate-200/70 dark:border-slate-800 hover:border-primary/40 dark:hover:border-primary/40 hover:bg-primary/5 dark:hover:bg-primary/10 transition-all cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-primary group-hover:text-white transition-colors">
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{role}</p>
                <span className="text-[11px] font-medium text-primary opacity-80 group-hover:opacity-100">
                  Remplir
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 font-mono truncate">
                {demoEmail}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                Mot de passe : <span className="text-slate-700 dark:text-slate-200 font-semibold">{demoPassword}</span>
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-gradient-to-br from-slate-50 via-white to-slate-100/70 dark:from-[#070917] dark:via-[#0a0c1a] dark:to-[#060814] text-slate-900 dark:text-white overflow-hidden relative font-sans transition-colors duration-300">
      
      {/* Theme Toggle */}
      <button
        onClick={toggleTheme}
        type="button"
        className="fixed top-6 right-6 z-50 p-2.5 rounded-xl bg-white/90 dark:bg-slate-900/80 border border-slate-200/70 dark:border-slate-800/60 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-900 transition-all cursor-pointer shadow-lg shadow-black/5 backdrop-blur-sm"
      >
        {theme === 'dark' ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
      </button>

      {/* Background Orbs - Present but subtle */}
      <div className="absolute top-[-15%] left-[-10%] w-[45%] h-[55%] bg-purple-500/8 dark:bg-purple-500/12 rounded-full blur-[130px] pointer-events-none"></div>
      <div className="absolute bottom-[-15%] right-[-10%] w-[45%] h-[55%] bg-indigo-500/8 dark:bg-indigo-500/12 rounded-full blur-[130px] pointer-events-none"></div>
      
      {/* Small accent dots */}
      <div className="absolute top-1/4 right-[8%] w-2 h-2 rounded-full bg-primary/20 dark:bg-primary/30 blur-[2px]"></div>
      <div className="absolute bottom-1/3 left-[12%] w-3 h-3 rounded-full bg-indigo-400/15 dark:bg-indigo-400/20 blur-[3px]"></div>

      {/* LEFT PANEL - Rich but clean */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-200/60 via-white/80 to-slate-100/60 dark:from-[#0b0d1e] dark:via-[#080a14] dark:to-[#05060b] border-r border-slate-300/40 dark:border-slate-800/40 p-14 flex-col justify-between relative transition-colors duration-300">
        
        {/* Decorative line */}
        <div className="absolute top-0 left-0 w-1.5 h-2/3 bg-gradient-to-b from-primary/60 via-primary/30 to-transparent rounded-r-full"></div>
        
        {/* Brand */}
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-primary/25">
            S
          </div>
          <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
            Sales<span className="text-primary">CRM</span>
          </span>
        </div>

        {/* Hero Content - Well balanced */}
        <div className="my-auto space-y-7 relative z-10 max-w-lg">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 dark:bg-primary/15 border border-primary/20 text-primary text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          
          <h1 className="text-4xl xl:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.1]">
            Accélérez vos ventes<br />
            <span className="bg-gradient-to-r from-primary to-indigo-400 bg-clip-text text-transparent">planifiez vos opportunités</span>
          </h1>
          
          <p className="text-slate-600 dark:text-slate-400 text-base leading-relaxed max-w-md">
            Consignez vos interactions clients, automatisez vos relances et visualisez votre croissance en temps réel.
          </p>

          {/* Feature grid - Cleaner layout */}
          <div className="grid grid-cols-1 gap-3 pt-2">
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm text-slate-900 dark:text-white">Gestion clients & portefeuilles</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Données isolées, coordination des agents</p>
              </div>
            </div>
            
            <div className="flex items-start gap-3 p-3 rounded-xl bg-white/50 dark:bg-white/5 border border-slate-200/50 dark:border-white/5">
              <CheckCircle2 className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-sm text-slate-900 dark:text-white">Relances & rappels automatisés</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Planification en un clic, motifs obligatoires</p>
              </div>
            </div>
          </div>

          {/* Temporary Demo Credentials for Professors */}
          <div className="pt-2">
            {renderDemoAccounts()}
          </div>
        </div>


      </div>

      {/* RIGHT PANEL - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-8">
          
          {/* Mobile Logo */}
          <div className="lg:hidden flex items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-lg shadow-primary/25">
              S
            </div>
            <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
              Sales<span className="text-primary">CRM</span>
            </span>
          </div>

          {/* Header */}
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Ravi de vous revoir
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Saisissez vos identifiants pour accéder à l'espace commercial
            </p>
          </div>

          {/* Form Card - With character */}
          <div className="relative p-7 rounded-2xl bg-white/80 dark:bg-slate-900/50 border border-slate-200/60 dark:border-slate-800/50 shadow-xl shadow-black/5 dark:shadow-black/20 backdrop-blur-sm transition-colors duration-300">
            
            {/* Subtle card accent */}
            <div className="absolute -top-px left-8 right-8 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent"></div>

            {error && (
              <div className="flex items-center gap-3 p-3.5 mb-5 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              
              {/* Email */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                  Email
                </label>
                <div className="relative group">
                  <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-primary transition-colors" />
                  <input
                    type="email"
                    required
                    placeholder="commercial@crm.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm"
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
                  Mot de passe
                </label>
                <div className="relative group">
                  <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500 group-focus-within:text-primary transition-colors" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/60 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember Me Checkbox */}
              <div className="flex items-center">
                <input
                  id="rememberMe"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded text-primary border-slate-350 dark:border-slate-800 bg-white dark:bg-slate-950 focus:ring-primary focus:ring-opacity-20 cursor-pointer"
                />
                <label
                  htmlFor="rememberMe"
                  className="ml-2.5 block text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 cursor-pointer select-none transition-colors"
                >
                  Se souvenir de moi
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed shadow-lg shadow-primary/20 hover:shadow-primary/30 active:scale-[0.98]"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isSlowWakeup ? 'Démarrage du serveur...' : 'Connexion en cours...'}</span>
                  </>
                ) : (
                  <>
                    <span>Se connecter</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>

              {isSlowWakeup && (
                <p className="text-center text-xs text-slate-500 dark:text-slate-400">
                  Le serveur gratuit sort de veille, cela peut prendre quelques secondes au premier accès.
                </p>
              )}

            </form>
          </div>

          {/* Temporary Demo Credentials on smaller screens */}
          <div className="lg:hidden">
            {renderDemoAccounts()}
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-slate-400 dark:text-slate-500 flex items-center justify-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-primary/40"></span>
            Accès sécurisé - Tous droits réservés
          </p>
        </div>
      </div>

    </div>
  );
};

export default Login;