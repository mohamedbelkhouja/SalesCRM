import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import api from '../services/api';
import {
  LayoutDashboard,
  Users,
  Briefcase,
  UserCheck,
  History,
  PhoneCall,
  Calendar,
  LogOut,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  Check,
  User as UserIcon,
  ChevronLeft,
  ChevronRight,
  CalendarCheck
} from 'lucide-react';

interface Notification {
  id: number;
  titre: string;
  message: string;
  lu: boolean;
  created_at: string;
}

interface DashboardLayoutProps {
  children: React.ReactNode;
}

const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Fetch user notifications
  const fetchNotifications = async () => {
    try {
      const response = await api.get('/notifications');
      setNotifications(response.data);
    } catch (error) {
      console.error("Error fetching notifications", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30 seconds only when tab is visible
    const interval = setInterval(() => {
      if (!document.hidden) {
        fetchNotifications();
      }
    }, 30000);
    const handleVisibility = () => {
      if (!document.hidden) {
        fetchNotifications();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const handleMarkAsRead = async (id: number) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, lu: true } : n))
      );
    } catch (error) {
      console.error(error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.post('/notifications/mark-all-read');
      setNotifications((prev) => prev.map((n) => ({ ...n, lu: true })));
    } catch (error) {
      console.error(error);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const unreadCount = notifications.filter((n) => !n.lu).length;

  // Sidebar link definition
  const adminLinks = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Commerciaux', path: '/users', icon: Users },
    { name: 'Prestations', path: '/services', icon: Briefcase },
    { name: 'Clients', path: '/clients', icon: UserCheck },
    { name: 'Contacts', path: '/contacts', icon: PhoneCall },
    { name: 'Rendez-vous', path: '/rendez-vous', icon: Calendar },
    { name: 'Logs d\'Activité', path: '/logs', icon: History },
  ];

  const commercialLinks = [
    { name: 'Mon Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Mes Clients', path: '/clients', icon: UserCheck },
    { name: 'Journal des Contacts', path: '/contacts', icon: PhoneCall },
    { name: 'Rappels & Relances', path: '/rappels', icon: Bell },
    { name: 'Mes Rendez-vous', path: '/rendez-vous', icon: CalendarCheck },
    { name: 'Calendrier', path: '/calendars', icon: Calendar },
    { name: 'Mon Profil', path: '/profile', icon: UserIcon },
  ];

  const links = user?.role === 'admin' ? adminLinks : commercialLinks;

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#0b0f19] text-slate-900 dark:text-slate-100 transition-colors duration-300">
      
      {/* SIDEBAR - DESKTOP - FIXED */}
      <aside
        className={`hidden lg:flex flex-col h-screen sticky top-0 border-r border-slate-200/80 dark:border-slate-800/40 bg-white/95 dark:bg-slate-900/60 backdrop-blur-xl shrink-0 z-20 overflow-y-auto transition-all duration-300 ease-in-out ${
          sidebarCollapsed ? 'w-20' : 'w-72'
        }`}
      >
        {/* Brand Logo */}
        <div className={`h-16 flex items-center border-b border-slate-200/80 dark:border-slate-800/40 shrink-0 ${
          sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-6'
        }`}>
          <div className={`flex items-center gap-3 overflow-hidden ${sidebarCollapsed ? 'justify-center' : ''}`}>
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 text-primary shrink-0">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
              </svg>
            </div>
            {!sidebarCollapsed && (
              <span className="font-bold text-xl font-heading text-slate-900 dark:text-white whitespace-nowrap">
                Sales<span className="text-primary font-bold">CRM</span>
              </span>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60 transition-colors cursor-pointer shrink-0"
              title="Réduire le menu"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Collapsed expand button (own row, since header is centered when collapsed) */}
        {sidebarCollapsed && (
          <div className="flex justify-center py-2 border-b border-slate-200/80 dark:border-slate-800/30 shrink-0">
            <button
              onClick={() => setSidebarCollapsed(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
              title="Développer le menu"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        )}

        {/* User profile quick view */}
        <div className={`border-b border-slate-200/80 dark:border-slate-800/30 shrink-0 ${sidebarCollapsed ? 'px-3 py-4' : 'px-6 py-6'}`}>
          <div
            className={`flex items-center gap-3 rounded-2xl bg-slate-100/80 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800/20 ${
              sidebarCollapsed ? 'p-2 justify-center' : 'p-3'
            }`}
            title={sidebarCollapsed ? user?.name : undefined}
          >
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold text-lg shrink-0">
              {user?.name.charAt(0)}
            </div>
            {!sidebarCollapsed && (
              <div className="overflow-hidden">
                <p className="text-sm font-semibold truncate text-slate-900 dark:text-white">{user?.name}</p>
                <span className="inline-block text-[10px] uppercase font-bold tracking-wider text-primary mt-0.5">
                  {user?.role === 'admin' ? 'Administrateur' : 'Commercial'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Links Navigation */}
        <nav className={`flex-1 py-6 space-y-1 overflow-y-auto ${sidebarCollapsed ? 'px-3' : 'px-4'}`}>
          {links.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                title={sidebarCollapsed ? link.name : undefined}
                className={`flex items-center gap-3 py-3 rounded-xl text-sm font-medium transition-all group relative ${
                  sidebarCollapsed ? 'px-0 justify-center' : 'px-4'
                } ${
                  isActive
                    ? 'bg-primary text-white shadow-lg shadow-primary/30 dark:shadow-primary/20'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className={`w-5 h-5 shrink-0 ${
                  isActive 
                    ? 'text-white' 
                    : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-300'
                }`} />
                {!sidebarCollapsed && <span>{link.name}</span>}
                {isActive && !sidebarCollapsed && (
                  <span className="absolute right-3 w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                )}
                {isActive && sidebarCollapsed && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Logout bottom area */}
        <div className={`border-t border-slate-200/80 dark:border-slate-800/40 shrink-0 ${sidebarCollapsed ? 'p-3' : 'p-4'}`}>
          <button
            onClick={handleLogout}
            title={sidebarCollapsed ? 'Déconnexion' : undefined}
            className={`w-full flex items-center gap-3 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-500/10 active:scale-98 transition-all cursor-pointer ${
              sidebarCollapsed ? 'px-0 justify-center' : 'px-4'
            }`}
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {!sidebarCollapsed && <span>Déconnexion</span>}
          </button>
        </div>
      </aside>

      {/* MOBILE MENU - OVERLAY */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-40 lg:hidden" onClick={() => setMobileMenuOpen(false)}></div>
      )}

      {/* SIDEBAR - MOBILE */}
      <aside className={`fixed inset-y-0 left-0 w-72 bg-white/95 dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 z-50 transform lg:hidden transition-transform duration-300 ease-in-out ${
        mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
      }`}>
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <span className="font-bold text-xl font-heading text-slate-900 dark:text-white">
            Sales<span className="text-primary font-bold">CRM</span>
          </span>
          <button onClick={() => setMobileMenuOpen(false)} className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-6 h-6 text-slate-700 dark:text-slate-300" />
          </button>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {links.map((link) => {
            const isActive = location.pathname === link.path;
            const Icon = link.icon;
            return (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary text-white'
                    : 'text-slate-700 hover:text-slate-950 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className={`w-5 h-5 ${
                  isActive 
                    ? 'text-white' 
                    : 'text-slate-500 group-hover:text-slate-700 dark:text-slate-400 dark:group-hover:text-slate-300'
                }`} />
                <span>{link.name}</span>
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-600 hover:bg-red-500/10 cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTAINER */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* HEADER TOPBAR - FIXED */}
        <header className="h-16 flex items-center justify-between px-6 lg:px-8 border-b border-slate-200/80 dark:border-slate-800/40 bg-white/95 dark:bg-slate-900/60 backdrop-blur-xl sticky top-0 z-10 transition-colors duration-300 shrink-0">
          
          {/* Mobile hamburger menu */}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden p-2 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800"
          >
            <Menu className="w-6 h-6" />
          </button>

          {/* Topbar section right */}
          <div className="flex items-center gap-4 ml-auto">
            
            {/* Theme switcher */}
            <button
              onClick={toggleTheme}
              className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-all cursor-pointer"
              title={theme === 'dark' ? 'Mode Clair' : 'Mode Sombre'}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications panel dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-all relative cursor-pointer"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold px-1.5 ring-2 ring-white dark:ring-slate-900 animate-pulse">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Drawer List */}
              {showNotifications && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowNotifications(false)}></div>
                  <div className="absolute right-0 mt-3 w-80 lg:w-96 rounded-2xl border border-slate-200 dark:border-slate-800/50 bg-white dark:bg-slate-900 shadow-xl z-40 overflow-hidden transition-all duration-300">
                    <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/20">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        Notifications ({unreadCount})
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-xs text-primary hover:underline font-medium cursor-pointer"
                        >
                          Tout marquer lue
                        </button>
                      )}
                    </div>
                    <div className="max-h-[350px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/50">
                      {notifications.length === 0 ? (
                        <div className="p-8 text-center text-slate-400 dark:text-slate-500">
                          <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                          <p className="text-xs">Aucune notification</p>
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div
                            key={notif.id}
                            className={`p-4 transition-colors ${
                              notif.lu ? 'bg-transparent opacity-75' : 'bg-primary/5 dark:bg-primary/5'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-2">
                              <p className={`text-xs font-semibold ${notif.lu ? 'text-slate-600 dark:text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                                {notif.titre}
                              </p>
                              {!notif.lu && (
                                <button
                                  onClick={() => handleMarkAsRead(notif.id)}
                                  className="p-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-primary transition-colors cursor-pointer"
                                  title="Marquer comme lu"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 whitespace-pre-line leading-relaxed">
                              {notif.message}
                            </p>
                            <span className="text-[9px] text-slate-400 dark:text-slate-500 mt-2 block">
                              {new Date(notif.created_at).toLocaleString('fr-FR')}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile circular shorthand */}
            <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center font-bold text-sm shadow-md shadow-primary/30 dark:shadow-primary/20">
              {user?.name.charAt(0)}
            </div>

          </div>
        </header>

        {/* PAGE BODY AREA - Scrollable */}
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;