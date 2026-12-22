import { useState } from 'react';
import { Activity, Award, Cloud, Copy, Crown, Download, Lock, RotateCw, Shield, Trophy, Upload, X } from 'lucide-react';
import {
  ACHIEVEMENTS,
  BIOME_THEMES,
  BOSS_TROPHY_CATALOG,
  CHASSIS_SPECS,
  DIFFICULTY_META,
  MODE_LABELS,
  SKINS,
  TURRET_SPECS,
} from '../data/constants';
import {
  computeDoctrineModifiers,
  computeDoctrinePointsSpent,
  computeDoctrinePointsTotal,
  getMasteryRank,
  getPrestigeRankTitle,
} from '../engine/gameLogic';
import { normalizeProfile, pullCloudProfile, pushCloudProfile } from '../services/apiClient';
import { ChassisType, MatchHistoryEntry, TurretType, UserProfile } from '../types/game';
import { BossTrophyCanvas } from './BossTrophyCanvas';
import { MatchHeatmapModal } from './MatchHeatmapModal';

interface StatsModalProps {
  profile: UserProfile;
  onReplaceProfile: (next: UserProfile) => void;
  onClose: () => void;
}

type StatsTab = 'summary' | 'history' | 'trophies' | 'achievements';

function formatTrophyDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Fecha registrada';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function StatsModal({ profile, onReplaceProfile, onClose }: StatsModalProps) {
  const [activeTab, setActiveTab] = useState<StatsTab>('summary');
  const [importCode, setImportCode] = useState(profile.syncCode ?? '');
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [spinModels, setSpinModels] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<MatchHistoryEntry | null>(null);

  const unlockedTrophies = profile.bossTrophies ?? [];
  const matchHistory = profile.matchHistory ?? [];

  const handlePush = async () => {
    setBusy(true);
    setSyncError(null);
    setSyncStatus(null);
    try {
      const res = await pushCloudProfile(profile);
      const updated: UserProfile = {
        ...profile,
        syncCode: res.syncCode,
        lastSyncedAt: res.updatedAt,
      };
      onReplaceProfile(updated);
      setImportCode(res.syncCode);
      setSyncStatus(`Perfil guardado en la nube. Código: ${res.syncCode}`);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error al sincronizar.');
    } finally {
      setBusy(false);
    }
  };

  const handlePull = async () => {
    if (!importCode.trim()) {
      setSyncError('Introduce un código de sincronización válido (ej. IB16-XXXX-XXXX).');
      return;
    }
    setBusy(true);
    setSyncError(null);
    setSyncStatus(null);
    try {
      const res = await pullCloudProfile(importCode);
      const normalized = normalizeProfile(res.data);
      onReplaceProfile({
        ...normalized,
        syncCode: res.syncCode,
        lastSyncedAt: res.updatedAt,
      });
      setSyncStatus(`Perfil restaurado desde la nube (${res.syncCode}).`);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'No se pudo descargar el perfil.');
    } finally {
      setBusy(false);
    }
  };

  const copyCode = () => {
    if (!profile.syncCode) return;
    navigator.clipboard?.writeText(profile.syncCode).catch(() => {});
    setSyncStatus('Código copiado al portapapeles.');
  };

  const statsList = [
    { label: 'Bajas totales', value: profile.stats.totalKills },
    { label: 'Jefes derrotados', value: profile.stats.bossesDefeated },
    { label: 'Sectores superados', value: profile.stats.sectorsCleared },
    { label: 'Reanimaciones Co-op', value: profile.stats.revivesPerformed },
    { label: 'Saltos tácticos', value: profile.stats.jumpsInCombat },
    { label: 'Mejor puntuación', value: profile.stats.bestScore },
    { label: 'Mejor racha (Combo)', value: profile.stats.bestCombo },
    { label: 'Sector máximo', value: profile.stats.highestSector },
    { label: 'Partidas jugadas', value: profile.stats.gamesPlayed },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-4 overflow-hidden">
      <div className="bastion-panel w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden text-cyan-50">
        <div className="bastion-nameplate shrink-0 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Award className="h-5 w-5 text-cyan-300 shrink-0" />
            <h2 className="font-tactical font-bold uppercase tracking-[0.16em] text-base sm:text-lg text-white">
              Estadísticas y Trofeos
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-3 py-1.5 text-xs font-semibold text-cyan-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <X className="h-4 w-4" />
            Cerrar
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de estadísticas"
          className="flex flex-wrap items-center gap-1.5 bg-[#0A0E15] border border-cyan-400/30 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'summary'}
            onClick={() => setActiveTab('summary')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'summary'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            Resumen y Nube
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'history'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            <span className="font-tabular">Historial y Mapas ({matchHistory.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'trophies'}
            onClick={() => setActiveTab('trophies')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'trophies'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="font-tabular">
              Trofeos de Guerra ({unlockedTrophies.length}/{BOSS_TROPHY_CATALOG.length})
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'achievements'}
            onClick={() => setActiveTab('achievements')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'achievements'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            <span className="font-tabular">
              Logros ({profile.unlockedAchievements.length}/{ACHIEVEMENTS.length})
            </span>
          </button>
        </div>

        {activeTab === 'summary' && (
          <>
            {/* Prestige Rank & Commander Doctrines Banner */}
            {(() => {
              const totalDocPts = computeDoctrinePointsTotal(profile);
              const spentDocPts = computeDoctrinePointsSpent(profile.doctrines);
              const availDocPts = Math.max(0, totalDocPts - spentDocPts);
              const docMods = computeDoctrineModifiers(profile.doctrines);
              return (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div
                    className={`border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${
                      (profile.prestigeLevel ?? 0) > 0
                        ? 'border-amber-400 bg-amber-950/20 shadow-[0_0_16px_rgba(250,204,21,0.18)]'
                        : 'border-cyan-400/30 bg-[#05212b]/90'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Crown className="h-5 w-5 text-amber-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">
                          Prestigio: {getPrestigeRankTitle(profile.prestigeLevel ?? 0)}
                        </div>
                        <div className="text-[11px] text-cyan-200/70">
                          {(profile.prestigeLevel ?? 0) > 0
                            ? `Bordes dorados activos · Nivel ★P${profile.prestigeLevel}`
                            : 'Lleva P1 al Nv 5/5 en el Garaje para ascender.'}
                        </div>
                      </div>
                    </div>
                    <span className="font-pixel text-xs text-amber-300 shrink-0">
                      ★P{profile.prestigeLevel ?? 0}
                    </span>
                  </div>

                  <div className="border border-cyan-400/30 bg-[#05212b]/90 px-4 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white">
                        Doctrinas de Comandante
                      </div>
                      <div className="text-[11px] text-cyan-200/70 font-tabular">
                        Invertidos: {spentDocPts}/{totalDocPts} pts ·{' '}
                        {docMods.totalRanks > 0
                          ? `+${docMods.bonusHp} HP · +${Math.round((docMods.scrapMult - 1) * 100)}% Ch.`
                          : 'Asigna puntos en el Garaje'}
                      </div>
                    </div>
                    <span
                      className={`font-tabular text-xs font-bold whitespace-nowrap shrink-0 ${
                        availDocPts > 0 ? 'text-emerald-300' : 'text-cyan-100/85'
                      }`}
                    >
                      {availDocPts} disp.
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Career Metrics */}
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {statsList.map((s) => (
                <div key={s.label} className="border border-cyan-400/30 bg-[#05212b]/90 px-3.5 py-3">
                  <div className="text-xs text-cyan-200/70">{s.label}</div>
                  <div className="font-tabular text-xl font-bold text-white mt-0.5">
                    {s.value.toLocaleString('es-ES')}
                  </div>
                </div>
              ))}
            </div>

            {/* Chassis & Turret Mastery */}
            <div className="mt-4 border border-cyan-400/30 bg-[#05212b]/90 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white">Maestría de Chasis y Torretas</span>
                <span className="text-cyan-200/70">Sube de nivel acumulando bajas en combate</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(Object.keys(CHASSIS_SPECS) as ChassisType[]).map((chId) => {
                  const m = getMasteryRank(profile.mastery?.chassis?.[chId] ?? 0);
                  return (
                    <div key={chId} className="border border-cyan-400/30 bg-[#041d26]/82 p-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-cyan-100 truncate">{CHASSIS_SPECS[chId].name}</span>
                        <span className="font-tabular text-amber-300">Nv.{m.level}</span>
                      </div>
                      <div className="h-1.5 bg-[#05232e] overflow-hidden">
                        <div className="h-full bg-amber-400" style={{ width: `${m.progressPct}%` }} />
                      </div>
                      <div className="text-[10px] font-tabular text-cyan-200/70">
                        {m.xp}{m.nextThreshold ? `/${m.nextThreshold}` : ' MAX'} bajas
                      </div>
                    </div>
                  );
                })}
                {(Object.keys(TURRET_SPECS) as TurretType[]).map((tId) => {
                  const m = getMasteryRank(profile.mastery?.turrets?.[tId] ?? 0);
                  return (
                    <div key={tId} className="border border-cyan-400/30 bg-[#041d26]/82 p-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-cyan-100 truncate">{TURRET_SPECS[tId].name}</span>
                        <span className="font-tabular text-sky-300">Nv.{m.level}</span>
                      </div>
                      <div className="h-1.5 bg-[#05232e] overflow-hidden">
                        <div className="h-full bg-sky-400" style={{ width: `${m.progressPct}%` }} />
                      </div>
                      <div className="text-[10px] font-tabular text-cyan-200/70">
                        {m.xp}{m.nextThreshold ? `/${m.nextThreshold}` : ' MAX'} bajas
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cloud Profile Sync Section */}
            <div className="mt-5 border border-cyan-400/30 bg-[#05212b]/90 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-bold text-white">
                  <Cloud className="h-4 w-4 text-sky-400" />
                  <span>Sincronización de perfil en la nube</span>
                </div>
                {profile.syncCode && (
                  <div className="flex items-center gap-2 text-xs text-cyan-100/85">
                    <span>Código activo:</span>
                    <span className="font-tabular font-bold text-sky-300">{profile.syncCode}</span>
                    <button
                      type="button"
                      onClick={copyCode}
                      aria-label="Copiar código de sincronización"
                      className="text-cyan-200/70 hover:text-white p-1"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <p className="text-xs text-cyan-200/70">
                Guarda tu progreso (chatarra, mejoras, skins, logros, trofeos de guerra y controles)
                en la nube y usa tu código único para sincronizarlo desde otro dispositivo.
              </p>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePush}
                  className="bevel-btn bg-sky-600 hover:bg-sky-500 text-white border-sky-400 px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {profile.syncCode ? 'Actualizar en Nube' : 'Subir y Crear Código'}
                </button>

                <input
                  type="text"
                  placeholder="IB16-XXXX-XXXX"
                  value={importCode}
                  onChange={(e) => setImportCode(e.target.value.toUpperCase())}
                  className="border border-cyan-400/40 bg-[#041d26] px-3 py-2 font-tabular text-xs text-white w-44 focus:border-cyan-300 focus:outline-none"
                />

                <button
                  type="button"
                  disabled={busy}
                  onClick={handlePull}
                  className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] text-cyan-50 px-3.5 py-2 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar Perfil
                </button>
              </div>

              {syncStatus && <div className="text-xs text-emerald-400">{syncStatus}</div>}
              {syncError && <div className="text-xs text-red-400">{syncError}</div>}
            </div>
          </>
        )}

        {activeTab === 'history' && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-200/70">
              <span>Comparativa de récords por modo y últimas 8 partidas con su mapa de calor.</span>
              <span className="font-tabular text-sky-300 font-semibold">{matchHistory.length} / 8 registros</span>
            </div>

            {matchHistory.length > 0 && (() => {
              const modeBuckets = new Map<
                string,
                { runs: number; bestScore: number; maxSector: number; totalKills: number; hits: number; fired: number }
              >();
              for (const entry of matchHistory) {
                const cur = modeBuckets.get(entry.mode) ?? {
                  runs: 0,
                  bestScore: 0,
                  maxSector: 0,
                  totalKills: 0,
                  hits: 0,
                  fired: 0,
                };
                cur.runs++;
                cur.bestScore = Math.max(cur.bestScore, entry.score);
                cur.maxSector = Math.max(cur.maxSector, entry.sector);
                cur.totalKills += entry.kills;
                cur.hits += entry.detailedStats.shotsHit;
                cur.fired += entry.detailedStats.shotsFired;
                modeBuckets.set(entry.mode, cur);
              }
              return (
                <div className="border border-cyan-400/30 bg-[#05212b]/90 p-3.5 space-y-2.5">
                  <div className="text-xs font-bold text-amber-300">Récords por Modo</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {Array.from(modeBuckets.entries()).map(([mKey, st]) => {
                      const avgAcc = st.fired > 0 ? Math.round((st.hits / st.fired) * 100) : 0;
                      const label = MODE_LABELS[mKey as keyof typeof MODE_LABELS] ?? mKey;
                      return (
                        <div key={mKey} className="border border-cyan-400/30 bg-[#041d26]/82 p-2.5 space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-white truncate">{label}</span>
                            <span className="font-tabular text-[10px] text-cyan-200/70">{st.runs} part.</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] font-tabular">
                            <span className="text-amber-300 font-bold">Récord: {st.bestScore.toLocaleString('es-ES')}</span>
                            <span className="text-sky-300">Sec. {st.maxSector}</span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] font-tabular text-cyan-200/70">
                            <span>Bajas: {st.totalKills}</span>
                            <span>Precisión media: {avgAcc}%</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {matchHistory.length === 0 ? (
              <div className="border border-cyan-400/30 bg-[#05212b]/90 p-8 text-center text-xs text-cyan-200/70">
                Aún no hay partidas registradas. Completa una misión en Campaña, Conquista, Supervivencia u otros modos para consultar aquí su mapa de calor.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {matchHistory.map((entry) => {
                  const acc =
                    entry.detailedStats.shotsFired > 0
                      ? Math.round((entry.detailedStats.shotsHit / entry.detailedStats.shotsFired) * 100)
                      : 0;
                  return (
                    <div
                      key={entry.id}
                      className="border border-cyan-400/30 bg-[#05212b]/90 p-3.5 flex flex-col gap-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {MODE_LABELS[entry.mode] ?? entry.mode}
                          </div>
                          <div className="text-[11px] text-cyan-200/70 font-tabular">
                            Sector {entry.sector} · {DIFFICULTY_META[entry.difficulty]?.name ?? entry.difficulty} ·{' '}
                            {formatTrophyDate(entry.playedAt)}
                          </div>
                        </div>
                        <span className="font-tabular text-sm font-bold text-amber-300 shrink-0">
                          {entry.score.toLocaleString('es-ES')}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-cyan-400/25 pt-2 text-[11px] font-tabular">
                        <div>
                          <span className="text-cyan-200/70">Bajas: </span>
                          <span className="text-white font-bold">{entry.kills}</span>
                        </div>
                        <div>
                          <span className="text-cyan-200/70">Precisión: </span>
                          <span className="text-sky-300 font-bold">{acc}%</span>
                        </div>
                        <div>
                          <span className="text-cyan-200/70">Chatarra: </span>
                          <span className="text-emerald-300 font-bold">+{entry.scrapEarned}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedMatch(entry)}
                        className="bevel-btn w-full bg-sky-600/25 hover:bg-sky-600/40 border-sky-400/70 text-sky-200 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Ver Mapa de Calor
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'trophies' && (
          <div className="mt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-cyan-100/85">
                Los Acorazados Jefe aparecen cada 3 sectores en Campaña y Co-op. Al destruirlos,
                su modelo pixelado queda registrado en tu galería.
              </div>
              <button
                type="button"
                onClick={() => setSpinModels((s) => !s)}
                className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-3 py-1.5 text-xs font-semibold text-cyan-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCw className="h-3.5 w-3.5 text-amber-400" />
                {spinModels ? 'Pausar rotación' : 'Rotar modelos'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {BOSS_TROPHY_CATALOG.map((def) => {
                const record = unlockedTrophies.find((t) => t.id === def.id);
                const unlocked = Boolean(record);
                const displayBiome = record?.biome ?? def.defaultBiome;

                return (
                  <article
                    key={def.id}
                    className={`border p-4 flex flex-col sm:flex-row gap-4 ${
                      unlocked
                        ? 'border-amber-500/50 bg-[#05212b]/90'
                        : 'border-cyan-400/30 bg-[#0A0E15] opacity-85'
                    }`}
                  >
                    <div className="w-full sm:w-44 shrink-0">
                      <BossTrophyCanvas
                        bossVariant={def.id}
                        biome={displayBiome}
                        accentColor={def.accentColor}
                        unlocked={unlocked}
                        spinning={spinModels}
                      />
                    </div>

                    <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
                      <div>
                        <h3 className="text-sm font-bold text-white leading-snug">
                          {unlocked ? def.title : `Objetivo ${def.codeName}`}
                        </h3>

                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-cyan-200/70 font-tabular">
                          <span>{record?.bossName ?? def.codeName}</span>
                          <span aria-hidden="true">·</span>
                          <span>Sector {record ? record.sector : def.minSector}</span>
                          <span aria-hidden="true">·</span>
                          <span>{BIOME_THEMES[displayBiome].name}</span>
                          {record && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{DIFFICULTY_META[record.difficulty].name}</span>
                            </>
                          )}
                        </div>

                        <p className="mt-2.5 text-xs leading-relaxed text-cyan-100/85">
                          {unlocked
                            ? def.encounterSummary
                            : `Archivo bloqueado. Derrota al Acorazado del Sector ${def.minSector} en Campaña o Co-op para desbloquear su trofeo y registro de combate.`}
                        </p>
                      </div>

                      <div className="border-t border-cyan-400/25 pt-2 text-xs space-y-1">
                        <div className="text-cyan-200/70">
                          Armamento: <span className="text-cyan-100">{def.armamentNote}</span>
                        </div>
                        <div className="font-tabular flex flex-wrap items-center gap-x-2 text-xs">
                          {record ? (
                            <>
                              <span className="text-emerald-400 font-semibold">
                                Obtenido el {formatTrophyDate(record.obtainedAt)}
                              </span>
                              {record.defeatCount > 1 && (
                                <>
                                  <span aria-hidden="true" className="text-cyan-200/35">
                                    ·
                                  </span>
                                  <span className="text-amber-300">
                                    {record.defeatCount} victorias
                                  </span>
                                </>
                              )}
                            </>
                          ) : (
                            <span className="text-cyan-200/50">Pendiente de captura</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-cyan-200/70 mb-3">
              <span>Logros de combate</span>
              <span className="font-tabular text-amber-400 font-bold">
                {profile.unlockedAchievements.length} / {ACHIEVEMENTS.length} desbloqueados
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-0.5">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = profile.unlockedAchievements.includes(ach.id);
                const rewardSkin = ach.rewardSkin
                  ? SKINS.find((s) => s.id === ach.rewardSkin)?.name
                  : null;

                return (
                  <div
                    key={ach.id}
                    className={`px-3.5 py-3 flex items-start justify-between gap-3 ${
                      unlocked
                        ? 'achievement-card-unlocked'
                        : 'achievement-card-locked border border-cyan-400/30 bg-[#05212b]/90 opacity-75'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center border ${
                          unlocked
                            ? 'border-amber-400/70 bg-amber-500/15 text-amber-300 shadow-[inset_0_1px_0_rgba(254,240,138,0.25)]'
                            : 'border-cyan-400/40 bg-[#062834]/92 text-cyan-200/50'
                        }`}
                      >
                        {unlocked ? (
                          <Award className="h-4 w-4" />
                        ) : (
                          <Lock className="h-3.5 w-3.5" />
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white flex flex-wrap items-center gap-x-2">
                          <span className={unlocked ? 'text-amber-100' : 'text-cyan-100'}>
                            {ach.title}
                          </span>
                          {rewardSkin && (
                            <span className="text-[11px] font-normal text-sky-300">
                              · Skin: {rewardSkin}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-cyan-200/70 mt-0.5">{ach.description}</div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${
                        unlocked ? 'text-amber-300' : 'text-cyan-200/50'
                      }`}
                    >
                      {unlocked ? 'Completado' : 'Bloqueado'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        </div>
      </div>

      {selectedMatch && (
        <MatchHeatmapModal
          score={selectedMatch.score}
          sector={selectedMatch.sector}
          kills={selectedMatch.kills}
          scrapEarned={selectedMatch.scrapEarned}
          heatmapSamples={selectedMatch.heatmapSamples}
          mapWidth={selectedMatch.mapWidth}
          mapHeight={selectedMatch.mapHeight}
          detailedStats={selectedMatch.detailedStats}
          onClose={() => setSelectedMatch(null)}
        />
      )}
    </div>
  );
}
