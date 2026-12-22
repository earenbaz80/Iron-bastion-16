import { useEffect, useState } from 'react';
import { Calendar, RefreshCw, Trophy, Users, X } from 'lucide-react';
import { DIFFICULTY_META, MODE_LABELS } from '../data/constants';
import { getTodayDateKey } from '../engine/gameLogic';
import { fetchLeaderboard, fetchSquadLeaderboard } from '../services/apiClient';
import { LeaderboardEntry, SquadDetails } from '../types/game';

interface LeaderboardModalProps {
  mySquadId?: string | null;
  onClose: () => void;
}

const MODE_FILTERS = [
  { id: 'all', label: 'Todos' },
  { id: '1p_campaign', label: '1P Campaña' },
  { id: 'conquest', label: 'Conquista' },
  { id: '2p_coop', label: '2P Co-op' },
  { id: '4p_coop', label: '4P Co-op' },
  { id: '4p_versus', label: '4P Versus' },
  { id: '4p_koth', label: 'Rey Colina' },
  { id: 'time_attack', label: 'Time Attack' },
  { id: 'boss_rush', label: 'Boss Rush' },
  { id: 'survival', label: 'Supervivencia' },
  { id: 'daily_challenge', label: 'Desafío Diario' },
];

const DIFF_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'cadet', label: 'Cadete' },
  { id: 'veteran', label: 'Veterano' },
  { id: 'elite', label: 'Élite' },
];

export function LeaderboardModal({ mySquadId = null, onClose }: LeaderboardModalProps) {
  const [boardKind, setBoardKind] = useState<'pilots' | 'squads'>('pilots');
  const [modeFilter, setModeFilter] = useState('all');
  const [diffFilter, setDiffFilter] = useState('all');
  const [onlyToday, setOnlyToday] = useState(false);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [squads, setSquads] = useState<SquadDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const todayKey = getTodayDateKey();

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      if (boardKind === 'pilots') {
        const list = await fetchLeaderboard(
          modeFilter,
          diffFilter,
          onlyToday || modeFilter === 'daily_challenge' ? todayKey : undefined
        );
        setEntries(list);
      } else {
        const list = await fetchSquadLeaderboard();
        setSquads(list);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [boardKind, modeFilter, diffFilter, onlyToday]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-4 overflow-hidden">
      <div className="bastion-panel w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden text-cyan-50">
        <div className="bastion-nameplate shrink-0 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-cyan-300" />
            <h2 className="font-tactical font-bold uppercase tracking-[0.16em] text-base sm:text-lg text-white">Clasificación Global</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="bevel-btn bg-[#05232e] hover:bg-[#093645] px-3 py-1.5 text-xs font-semibold text-cyan-100/85 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Actualizar
            </button>
            <button
              type="button"
              onClick={onClose}
              className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-3 py-1.5 text-xs font-semibold text-cyan-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" />
              Cerrar
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {/* Pilots vs Accumulated Squads Tabs */}
        <div className="flex flex-wrap gap-1.5 bg-[#0A0E15] border border-cyan-400/30 p-1">
          <button
            type="button"
            onClick={() => setBoardKind('pilots')}
            className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              boardKind === 'pilots'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            Pilotos Individuales
          </button>
          <button
            type="button"
            onClick={() => setBoardKind('squads')}
            className={`px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              boardKind === 'squads'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Escuadrones (Acumulada)
          </button>
        </div>

        {/* Interactive Filter Tabs (Pilots mode) */}
        {boardKind === 'pilots' && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1 bg-[#041d26] p-1 border border-cyan-400/30">
              {MODE_FILTERS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setModeFilter(m.id);
                    if (m.id === 'daily_challenge') {
                      setOnlyToday(true);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    modeFilter === m.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-cyan-200/70 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyToday((prev) => !prev)}
                className={`px-3 py-1.5 text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  onlyToday || modeFilter === 'daily_challenge'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-cyan-400/30 bg-[#041d26] text-cyan-200/70 hover:text-white'
                }`}
                title="Filtrar puntuaciones registradas hoy para la semilla diaria"
              >
                <Calendar className="h-3.5 w-3.5" />
                Hoy ({todayKey})
              </button>

              <div className="flex flex-wrap gap-1 bg-[#041d26] p-1 border border-cyan-400/30">
                {DIFF_FILTERS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDiffFilter(d.id)}
                    className={`px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      diffFilter === d.id
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-cyan-200/70 hover:text-white'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Table */}
        <div className="mt-4 border border-cyan-400/30 bg-[#05212b]/90 overflow-x-auto max-h-[55vh]">
          {loading ? (
            <div className="py-12 text-center text-sm text-cyan-200/70">
              Cargando clasificación global...
            </div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-red-400">{error}</div>
          ) : boardKind === 'pilots' ? (
            entries.length === 0 ? (
              <div className="py-12 text-center text-sm text-cyan-200/70">
                No hay registros todavía para estos filtros. Completa una incursión para inaugurar
                la tabla.
              </div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-cyan-400/30 bg-[#041d26] text-cyan-200/70">
                  <tr>
                    <th className="py-2.5 px-3 font-semibold">#</th>
                    <th className="py-2.5 px-3 font-semibold">Piloto</th>
                    <th className="py-2.5 px-3 font-semibold">Modo</th>
                    <th className="py-2.5 px-3 font-semibold">Dificultad</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Sector</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Bajas</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Puntuación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {entries.map((row, idx) => (
                    <tr key={row.id} className="hover:bg-[#093645]/40">
                      <td className="py-2.5 px-3 font-tabular text-cyan-200/70">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-bold text-white">
                        {row.squadTag && (
                          <span className="mr-1.5 text-amber-300 font-tabular">
                            [{row.squadTag}]
                          </span>
                        )}
                        {row.callsign}
                      </td>
                      <td className="py-2.5 px-3 text-cyan-100/85">
                        {MODE_LABELS[row.mode] ?? row.mode}
                      </td>
                      <td className="py-2.5 px-3 text-cyan-100/85">
                        {DIFFICULTY_META[row.difficulty]?.name ?? row.difficulty}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular text-cyan-100">
                        {row.sector}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular text-cyan-100">
                        {row.kills}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular font-bold text-amber-400">
                        {row.score.toLocaleString('es-ES')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : squads.length === 0 ? (
            <div className="py-12 text-center text-sm text-cyan-200/70">
              Aún no hay escuadrones compitiendo. Abre la pestaña Escuadrones en el menú para
              fundar uno o unirte con un código.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="border-b border-cyan-400/30 bg-[#041d26] text-cyan-200/70">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">#</th>
                  <th className="py-2.5 px-3 font-semibold">Escuadrón</th>
                  <th className="py-2.5 px-3 font-semibold">Líder</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Miembros</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Partidas</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Bajas totales</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Puntuación acumulada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {squads.map((sq, idx) => {
                  const isMine = Boolean(mySquadId && sq.id === mySquadId);
                  return (
                    <tr
                      key={sq.id}
                      className={isMine ? 'bg-amber-500/12' : 'hover:bg-[#093645]/40'}
                    >
                      <td className="py-2.5 px-3 font-tabular text-cyan-200/70">
                        {sq.rank ?? idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="px-1.5 py-0.5 text-[10px] font-pixel text-slate-950 font-bold"
                            style={{ backgroundColor: sq.emblemColor }}
                          >
                            {sq.tag}
                          </span>
                          <span className="font-bold text-white">{sq.name}</span>
                          {isMine && (
                            <span className="text-[11px] font-semibold text-amber-300">
                              (Tu escuadrón)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-cyan-100/85">{sq.leaderCallsign}</td>
                      <td className="py-2.5 px-3 text-right font-tabular text-cyan-100">
                        {sq.memberCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular text-cyan-100/85">
                        {sq.totalRuns}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular text-cyan-100">
                        {sq.totalKills.toLocaleString('es-ES')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-tabular font-bold text-amber-400">
                        {sq.totalScore.toLocaleString('es-ES')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
        </div>
      </div>
    </div>
  );
}
