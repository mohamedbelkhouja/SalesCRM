import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import {
  User,
  Clock,
  Database,
  Search,
  ChevronLeft,
  ChevronRight,
  Loader2
} from 'lucide-react';

interface ActivityLog {
  id: number;
  user_id: number | null;
  action: string;
  table_name: string;
  record_id: number | null;
  details: any | null;
  created_at: string;
  user?: {
    id: number;
    name: string;
    email: string;
  };
}

interface PaginationData {
  current_page: number;
  last_page: number;
  total: number;
  prev_page_url: string | null;
  next_page_url: string | null;
}

const ActivityLogs: React.FC = () => {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] = useState<PaginationData | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/activity-logs?page=${page}`);
      setLogs(response.data.data);
      setPagination({
        current_page: response.data.current_page,
        last_page: response.data.last_page,
        total: response.data.total,
        prev_page_url: response.data.prev_page_url,
        next_page_url: response.data.next_page_url
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page]);

  const handlePrevPage = () => {
    if (page > 1) setPage(page - 1);
  };

  const handleNextPage = () => {
    if (pagination && page < pagination.last_page) setPage(page + 1);
  };

  // Local filtering helper for log entries based on action name or table
  const filteredLogs = logs.filter((log) => {
    const searchStr = `${log.action} ${log.table_name} ${log.user?.name || 'Système'}`.toLowerCase();
    return searchStr.includes(search.toLowerCase());
  });

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white font-heading">
          Journal d'Activité Système
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Consulter l'historique d'audit des actions critiques effectuées par les utilisateurs (créations, modifications, etc.).
        </p>
      </div>

      {/* SEARCH BAR */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 pointer-events-none">
          <Search className="w-5 h-5" />
        </span>
        <input
          type="text"
          placeholder="Rechercher par action, table ou utilisateur..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
        />
      </div>

      {/* AUDIT TABLE */}
      <div className="glass dark:bg-slate-900/60 rounded-2xl border border-slate-200/50 dark:border-slate-800/40 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin mx-auto mb-2 text-primary" />
            <p className="text-sm">Chargement des logs d'audit...</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-12 text-center text-slate-400">
            <p className="text-sm">Aucune activité enregistrée.</p>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/60 dark:border-slate-800/40 bg-slate-100/50 dark:bg-slate-950/20 text-slate-400 font-medium uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Utilisateur / Auteur</th>
                  <th className="px-6 py-4">Action effectuée</th>
                  <th className="px-6 py-4">Table / Record</th>
                  <th className="px-6 py-4">Détails de modification</th>
                  <th className="px-6 py-4">Horodatage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-100/30 dark:hover:bg-slate-850/20 transition-colors">
                    
                    {/* Author */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-xs">
                        <User className="w-4 h-4 text-slate-400" />
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {log.user?.name || 'Système (Auto)'}
                        </span>
                      </div>
                    </td>

                    {/* Action */}
                    <td className="px-6 py-4">
                      <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-655 dark:text-slate-350">
                        {log.action}
                      </span>
                    </td>

                    {/* Table Name / Record ID */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <Database className="w-3.5 h-3.5 text-slate-400" />
                        <span>{log.table_name} #{log.record_id || 'N/A'}</span>
                      </div>
                    </td>

                    {/* Modification Details */}
                    <td className="px-6 py-4">
                      <div className="max-w-xs overflow-hidden">
                        <pre className="text-[10px] text-slate-500 bg-slate-100/60 dark:bg-slate-950/40 p-2 rounded-lg max-h-16 overflow-y-auto font-mono leading-tight">
                          {JSON.stringify(log.details, null, 2)}
                        </pre>
                      </div>
                    </td>

                    {/* Timestamp */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-1.5 text-xs text-slate-450 dark:text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{new Date(log.created_at).toLocaleString('fr-FR')}</span>
                      </div>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* PAGINATION FOOTER */}
      {pagination && pagination.last_page > 1 && (
        <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Affichage page {page} sur {pagination.last_page} — Total {pagination.total} logs
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrevPage}
              disabled={page === 1}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-500 disabled:opacity-50 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={handleNextPage}
              disabled={page === pagination.last_page}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-850 dark:hover:bg-slate-800 text-slate-500 disabled:opacity-50 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default ActivityLogs;
