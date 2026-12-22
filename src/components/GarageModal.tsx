import { useState } from 'react';
import { Award, Bookmark, Crown, Lock, RotateCcw, Save, Shield, Wrench, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CAMO_PALETTES,
  CHASSIS_SPECS,
  COMMANDER_DOCTRINES,
  DOCTRINE_BRANCH_META,
  getChassisTurretSynergy,
  isCamoUnlocked,
  isDecalUnlocked,
  PASSIVE_MODULES,
  PLAYER_COLORS,
  PROJECTILE_TRAILS,
  SECONDARY_WEAPONS,
  SKINS,
  TOP_TURRET_SPECS,
  TURRET_SPECS,
  UPGRADE_META,
  VICTORY_DECALS,
} from '../data/constants';
import {
  canPrestige,
  computeDoctrineModifiers,
  computeDoctrinePointsSpent,
  computeDoctrinePointsTotal,
  getMasteryRank,
  getPrestigeRankTitle,
} from '../engine/gameLogic';
import {
  AchievementId,
  CamoId,
  CamoPattern,
  ChassisType,
  DecalId,
  DoctrineBranch,
  DoctrineId,
  LoadoutPreset,
  PassiveModuleId,
  PlayerConfig,
  ProjectileTrailId,
  SecondaryWeaponKind,
  SkinId,
  TopTurretId,
  TurretType,
  UpgradeKey,
  UserProfile,
} from '../types/game';
import { TankPreview3D } from './TankPreview3D';

interface GarageModalProps {
  profile: UserProfile;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onUnlockAchievement: (id: AchievementId) => void;
  onClose: () => void;
}

export function GarageModal({
  profile,
  onUpdateProfile,
  onUnlockAchievement,
  onClose,
}: GarageModalProps) {
  const [activeTab, setActiveTab] = useState<'equipment' | 'doctrines'>('equipment');
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [previewLockedSkin, setPreviewLockedSkin] = useState<SkinId | null>(null);
  const [previewLockedCamo, setPreviewLockedCamo] = useState<CamoId | null>(null);
  const [previewLockedDecal, setPreviewLockedDecal] = useState<DecalId | null>(null);
  const [previewTopTurret, setPreviewTopTurret] = useState<TopTurretId | null>(null);
  const [hoveredCompare, setHoveredCompare] = useState<{
    kind: 'chassis' | 'turret' | 'topTurret' | 'passive';
    id: string;
    label: string;
  } | null>(null);

  const player = profile.players[selectedSlot];
  const activeSkinToRender = previewLockedSkin ?? (previewLockedCamo ? 'standard' : player.skin);
  const activeCamoToRender = previewLockedCamo ?? player.camo;
  const activeDecalToRender: DecalId = previewLockedDecal ?? (player.decal ?? 'none');
  const activeTopTurret: TopTurretId = player.topTurret ?? 'none';
  const unlockedTopTurrets = new Set<TopTurretId>([
    'none',
    ...(profile.unlockedTopTurrets ?? []),
  ]);

  const totalDoctrinePts = computeDoctrinePointsTotal(profile);
  const spentDoctrinePts = computeDoctrinePointsSpent(profile.doctrines);
  const availableDoctrinePts = Math.max(0, totalDoctrinePts - spentDoctrinePts);
  const doctrineMods = computeDoctrineModifiers(profile.doctrines);

  const handleUpgradeDoctrine = (id: DoctrineId, maxRank: number) => {
    const currentRank = Math.max(0, Math.min(maxRank, Math.floor(profile.doctrines?.[id] ?? 0)));
    if (currentRank >= maxRank || availableDoctrinePts <= 0) return;
    soundEngine.playUpgrade();
    onUpdateProfile((prev) => {
      const avail =
        computeDoctrinePointsTotal(prev) - computeDoctrinePointsSpent(prev.doctrines);
      const cur = Math.max(0, Math.min(maxRank, Math.floor(prev.doctrines?.[id] ?? 0)));
      if (cur >= maxRank || avail <= 0) return prev;
      return {
        ...prev,
        doctrines: {
          ...(prev.doctrines ?? {}),
          [id]: cur + 1,
        },
      };
    });
  };

  const handleResetDoctrines = () => {
    if (spentDoctrinePts <= 0) return;
    soundEngine.playCountdownTick(false);
    onUpdateProfile((prev) => ({
      ...prev,
      doctrines: {},
    }));
  };

  const candidateChassis: ChassisType =
    hoveredCompare?.kind === 'chassis' ? (hoveredCompare.id as ChassisType) : player.chassis;
  const candidateTurret: TurretType =
    hoveredCompare?.kind === 'turret' ? (hoveredCompare.id as TurretType) : player.turret;
  const candidateTopTurret: TopTurretId =
    hoveredCompare?.kind === 'topTurret'
      ? (hoveredCompare.id as TopTurretId)
      : (previewTopTurret ?? activeTopTurret);
  const candidatePassive: PassiveModuleId =
    hoveredCompare?.kind === 'passive'
      ? (hoveredCompare.id as PassiveModuleId)
      : (player.passiveModule ?? 'none');

  const hasComparisonPreview =
    candidateChassis !== player.chassis ||
    candidateTurret !== player.turret ||
    candidateTopTurret !== activeTopTurret ||
    candidatePassive !== (player.passiveModule ?? 'none');

  const previewLabel = hoveredCompare?.label ?? (
    previewTopTurret
      ? TOP_TURRET_SPECS.find((t) => t.id === previewTopTurret)?.name ?? ''
      : ''
  );

  const computeLoadoutStats = (
    cId: ChassisType,
    tId: TurretType,
    topId: TopTurretId,
    pId: PassiveModuleId
  ) => {
    const cS = CHASSIS_SPECS[cId];
    const tS = TURRET_SPECS[tId];
    const syn = getChassisTurretSynergy(cId, tId);
    const topBonusDmg =
      topId === 'rocket_double' ? 14 : topId === 'rocket_single' ? 8 : topId === 'autocannon' ? 5 : 0;
    const armor = Math.round(cS.hp + (player.upgrades.armor - 1) * 26 + doctrineMods.bonusHp);
    const speed = Math.round(
      (cS.speed + (player.upgrades.thruster - 1) * 14) * (syn?.speedMult ?? 1)
    );
    const dmg = Math.round(
      (tS.damage + (player.upgrades.cannon - 1) * 5) * (syn?.dmgMult ?? 1) + topBonusDmg
    );
    const rof = Number(
      ((tS.fireRate + (player.upgrades.cannon - 1) * 0.2) * (syn?.fireRateMult ?? 1)).toFixed(1)
    );
    const jump = Math.round(
      cS.jumpForce + (player.upgrades.thruster - 1) * 22 + (pId === 'shock_boots' ? 18 : 0)
    );
    return { armor, speed, dmg, rof, jump, syn };
  };

  const curStats = computeLoadoutStats(
    player.chassis,
    player.turret,
    activeTopTurret,
    player.passiveModule ?? 'none'
  );
  const candStats = computeLoadoutStats(
    candidateChassis,
    candidateTurret,
    candidateTopTurret,
    candidatePassive
  );

  const statComparisons = [
    {
      label: 'Blindaje',
      cur: curStats.armor,
      cand: candStats.armor,
      max: 320,
      unit: ' HP',
      bar: 'bg-emerald-400',
      decimals: 0,
    },
    {
      label: 'Movilidad',
      cur: curStats.speed,
      cand: candStats.speed,
      max: 230,
      unit: '',
      bar: 'bg-cyan-400',
      decimals: 0,
    },
    {
      label: 'Potencia',
      cur: curStats.dmg,
      cand: candStats.dmg,
      max: 90,
      unit: '',
      bar: 'bg-orange-400',
      decimals: 0,
    },
    {
      label: 'Cadencia',
      cur: curStats.rof,
      cand: candStats.rof,
      max: 6.2,
      unit: '/s',
      bar: 'bg-sky-300',
      decimals: 1,
    },
    {
      label: 'Salto Z',
      cur: curStats.jump,
      cand: candStats.jump,
      max: 430,
      unit: '',
      bar: 'bg-teal-300',
      decimals: 0,
    },
  ];

  const updatePlayer = (patch: Partial<PlayerConfig>) => {
    onUpdateProfile((prev) => ({
      ...prev,
      players: prev.players.map((p, idx) => (idx === selectedSlot ? { ...p, ...patch } : p)),
    }));
  };

  const handleSavePreset = (slotIdx: number) => {
    const preset: LoadoutPreset = {
      name: `${CHASSIS_SPECS[player.chassis].name.slice(0, 5)}·${TURRET_SPECS[player.turret].name.slice(0, 5)}`,
      chassis: player.chassis,
      turret: player.turret,
      topTurret: player.topTurret ?? 'none',
      passiveModule: player.passiveModule ?? 'none',
      camo: player.camo,
      skin: player.skin,
      decal: player.decal ?? 'none',
    };
    const nextPresets: (LoadoutPreset | null)[] = [
      player.presets?.[0] ?? null,
      player.presets?.[1] ?? null,
      player.presets?.[2] ?? null,
    ];
    nextPresets[slotIdx] = preset;
    soundEngine.playUpgrade();
    updatePlayer({ presets: nextPresets });
  };

  const handleLoadPreset = (slotIdx: number) => {
    const preset = player.presets?.[slotIdx];
    if (!preset) return;
    setPreviewLockedSkin(null);
    setPreviewLockedCamo(null);
    setPreviewLockedDecal(null);
    setPreviewTopTurret(null);
    updatePlayer({
      chassis: preset.chassis,
      turret: preset.turret,
      topTurret:
        preset.topTurret && unlockedTopTurrets.has(preset.topTurret)
          ? preset.topTurret
          : 'none',
      passiveModule: preset.passiveModule,
      camo: isCamoUnlocked(profile, preset.camo) ? preset.camo : 'olive',
      skin:
        preset.skin === 'standard' || profile.unlockedSkins.includes(preset.skin)
          ? preset.skin
          : 'standard',
      decal:
        preset.decal && isDecalUnlocked(profile, preset.decal) ? preset.decal : 'none',
    });
  };

  const handleUpgrade = (key: UpgradeKey) => {
    const currentLv = player.upgrades[key];
    if (currentLv >= 5) return;
    const cost = UPGRADE_META[key].costs[currentLv];
    if (profile.scrap < cost) return;

    soundEngine.playUpgrade();
    const nextLv = currentLv + 1;
    onUpdateProfile((prev) => ({
      ...prev,
      scrap: prev.scrap - cost,
      players: prev.players.map((p, idx) =>
        idx === selectedSlot
          ? { ...p, upgrades: { ...p.upgrades, [key]: nextLv } }
          : p
      ),
    }));
    if (nextLv === 5) {
      onUnlockAchievement('chief_engineer');
    }
  };

  const prestigeEligible = canPrestige(profile);
  const currentPrestige = profile.prestigeLevel ?? 0;

  const handleActivatePrestige = () => {
    if (!canPrestige(profile)) return;
    soundEngine.playAchievement();
    onUpdateProfile((prev) => {
      if (!canPrestige(prev)) return prev;
      return {
        ...prev,
        prestigeLevel: (prev.prestigeLevel ?? 0) + 1,
        scrap: prev.scrap + 300,
        players: prev.players.map((pl, idx) =>
          idx === 0
            ? {
                ...pl,
                upgrades: {
                  armor: 1,
                  thruster: 1,
                  cannon: 1,
                  ricochet: 1,
                  shieldMagnet: 1,
                },
              }
            : pl
        ),
      };
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-4 overflow-hidden">
      <div className="bastion-panel w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden text-cyan-50">
        <div className="bastion-nameplate shrink-0 flex flex-wrap items-center justify-between gap-4 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center border border-cyan-400/60 bg-[#041d26]">
              <Wrench className="h-4 w-4 text-cyan-300" />
            </div>
            <div>
              <h2 className="font-tactical text-base sm:text-lg font-bold uppercase tracking-[0.18em] text-white leading-tight">
                Garaje Táctico
              </h2>
              <div className="text-[10px] uppercase tracking-[0.2em] text-cyan-300/75">
                Hangar de blindados y mejoras
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-orange-400/45 bg-[#041d26]/90 px-3 py-1.5 text-xs">
              <span className="h-2 w-2 bg-orange-400" />
              <span className="uppercase tracking-wider text-cyan-200/80">Chatarra</span>
              <span className="font-tabular font-bold text-amber-300 text-sm">{profile.scrap}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bastion-btn px-3 py-1.5 text-xs font-semibold text-cyan-100 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4 text-cyan-300" />
              Cerrar
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {/* Section Tabs + Player P1-P4 Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Secciones del garaje">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'equipment'}
              onClick={() => setActiveTab('equipment')}
              className={`bastion-btn px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'equipment'
                  ? 'bg-cyan-400/20 text-white border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                  : 'text-cyan-200/75'
              }`}
            >
              <Wrench className="h-3.5 w-3.5 text-cyan-300" />
              <span>Equipamiento y Mejoras</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'doctrines'}
              onClick={() => setActiveTab('doctrines')}
              className={`bastion-btn px-4 py-2 text-xs font-bold uppercase tracking-wider flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'doctrines'
                  ? 'bg-cyan-400/20 text-white border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.28)]'
                  : 'text-cyan-200/75'
              }`}
            >
              <Shield className="h-3.5 w-3.5 text-emerald-300" />
              <span>Doctrinas de Comandante</span>
              <span
                className={`font-tabular text-[11px] font-bold ${
                  activeTab === 'doctrines'
                    ? 'text-emerald-300'
                    : availableDoctrinePts > 0
                      ? 'text-emerald-300'
                      : 'text-cyan-200/50'
                }`}
              >
                ({availableDoctrinePts})
              </span>
            </button>
          </div>

          {activeTab === 'equipment' && (
            <div className="flex flex-wrap gap-2">
              {profile.players.map((p, idx) => {
                const active = idx === selectedSlot;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedSlot(idx);
                      setPreviewLockedSkin(null);
                      setPreviewLockedCamo(null);
                      setPreviewLockedDecal(null);
                    }}
                    className={`bastion-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-emerald-500/25 text-white border-emerald-300 shadow-[0_0_14px_rgba(52,211,153,0.28)]'
                        : 'text-cyan-200/75'
                    }`}
                  >
                    P{idx + 1} · {p.callsign}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {activeTab === 'doctrines' ? (
          <div className="mt-5 space-y-4">
            <div className="border border-cyan-400/30 bg-[#05212b]/90 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-white flex flex-wrap items-center gap-2">
                  <span>Puntos de Doctrina disponibles:</span>
                  <span className="font-tabular text-sm text-emerald-300">
                    {availableDoctrinePts} / {totalDoctrinePts}
                  </span>
                </div>
                <p className="text-[11px] text-cyan-200/70">
                  Obtienes +3 pts por cada nivel de Prestigio, +1 pt por Logro y +1 pt por Trofeo de Jefe. Se aplican a todo tu escuadrón.
                </p>
              </div>
              <button
                type="button"
                disabled={spentDoctrinePts <= 0}
                onClick={handleResetDoctrines}
                className={`bevel-btn px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  spentDoctrinePts > 0
                    ? 'bg-[#072e3b] hover:bg-[#0b4355] text-cyan-100 border-cyan-400/55'
                    : 'bg-[#041d26] border-cyan-400/30 text-cyan-200/35 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reiniciar Doctrinas</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {(['armor', 'firepower', 'engineering'] as DoctrineBranch[]).map((branchId) => {
                const meta = DOCTRINE_BRANCH_META[branchId];
                const items = COMMANDER_DOCTRINES.filter((d) => d.branch === branchId);
                const headingColor =
                  meta.accent === 'emerald'
                    ? 'text-emerald-300'
                    : meta.accent === 'amber'
                      ? 'text-amber-300'
                      : 'text-sky-300';
                const pipBg =
                  meta.accent === 'emerald'
                    ? 'bg-emerald-400'
                    : meta.accent === 'amber'
                      ? 'bg-amber-400'
                      : 'bg-sky-400';

                return (
                  <div
                    key={branchId}
                    className="border border-cyan-400/30 bg-[#05212b]/90 p-3.5 space-y-3"
                  >
                    <div className="border-b border-cyan-400/30 pb-2">
                      <h3 className={`text-xs font-bold ${headingColor}`}>{meta.label}</h3>
                      <p className="text-[11px] text-cyan-200/70 mt-0.5">{meta.subtitle}</p>
                    </div>

                    <div className="space-y-3">
                      {items.map((doc) => {
                        const rank = Math.max(
                          0,
                          Math.min(doc.maxRank, Math.floor(profile.doctrines?.[doc.id] ?? 0))
                        );
                        const isMax = rank >= doc.maxRank;
                        const canBuy = !isMax && availableDoctrinePts > 0;
                        return (
                          <div
                            key={doc.id}
                            className="border border-cyan-400/30 bg-[#041d26]/84 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{doc.name}</span>
                              <span className="font-tabular text-[11px] font-bold text-cyan-100/85">
                                Rango {rank}/{doc.maxRank}
                              </span>
                            </div>
                            <p className="text-[11px] text-cyan-200/70 leading-snug">{doc.desc}</p>
                            <div className="text-[10px] font-semibold text-amber-300">
                              {doc.bonusPerRankLabel}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3].map((pip) => (
                                  <span
                                    key={pip}
                                    className={`h-2.5 w-5 border border-black/70 ${
                                      pip <= rank ? pipBg : 'bg-[#072e3b]'
                                    }`}
                                  />
                                ))}
                              </div>
                              <button
                                type="button"
                                disabled={!canBuy}
                                onClick={() => handleUpgradeDoctrine(doc.id, doc.maxRank)}
                                className={`bevel-btn px-2.5 py-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
                                  isMax
                                    ? 'bg-emerald-950/50 border-emerald-700 text-emerald-300 cursor-default'
                                    : canBuy
                                      ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)]'
                                      : 'bg-[#05232e] border-cyan-400/30 text-cyan-200/35 cursor-not-allowed'
                                }`}
                              >
                                {isMax ? 'MÁXIMO' : 'Mejorar (+1 pt)'}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border border-cyan-400/30 bg-[#041d26]/90 p-3.5">
              <div className="text-xs font-bold text-cyan-100 mb-2">
                Bonificaciones tácticas activas ahora mismo
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-tabular">
                <div className="border border-cyan-400/30 bg-[#041d26]/75 px-2.5 py-1.5 flex justify-between">
                  <span className="text-cyan-200/70">Blindaje / Escudo</span>
                  <span className="text-emerald-300 font-bold">
                    +{doctrineMods.bonusHp} / +{doctrineMods.bonusShield}
                  </span>
                </div>
                <div className="border border-cyan-400/30 bg-[#041d26]/75 px-2.5 py-1.5 flex justify-between">
                  <span className="text-cyan-200/70">Jefes / Muros</span>
                  <span className="text-amber-300 font-bold">
                    +{Math.round((doctrineMods.bossDmgMult - 1) * 100)}% / +{Math.round((doctrineMods.wallDmgMult - 1) * 100)}%
                  </span>
                </div>
                <div className="border border-cyan-400/30 bg-[#041d26]/75 px-2.5 py-1.5 flex justify-between">
                  <span className="text-cyan-200/70">Chatarra / Recarga</span>
                  <span className="text-sky-300 font-bold">
                    +{Math.round((doctrineMods.scrapMult - 1) * 100)}% / -{Math.round((1 - doctrineMods.abilityCooldownMult) * 100)}%
                  </span>
                </div>
                <div className="border border-cyan-400/30 bg-[#041d26]/75 px-2.5 py-1.5 flex justify-between">
                  <span className="text-cyan-200/70">Aliados IA / Carga [E]</span>
                  <span className="text-violet-300 font-bold">
                    +{Math.round((doctrineMods.aiAllyMult - 1) * 100)}% / +{doctrineMods.extraSecondaryAmmo}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ) : (
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Live Animated Preview & Identity */}
          <div className="lg:col-span-5 space-y-5">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 bastion-subpanel p-4">
              <div className="shrink-0">
                <TankPreview3D
                  chassis={candidateChassis}
                  turret={candidateTurret}
                  topTurret={candidateTopTurret}
                  camo={activeCamoToRender}
                  skin={activeSkinToRender}
                  decal={activeDecalToRender}
                  badgeColor={PLAYER_COLORS[selectedSlot]}
                  width={224}
                  height={162}
                  hangarStage
                  interactive
                  prestigeLevel={profile.prestigeLevel ?? 0}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <label
                    htmlFor="callsign-input"
                    className="block text-xs font-semibold text-cyan-200/70 mb-1"
                  >
                    Indicativo de piloto
                  </label>
                  <input
                    id="callsign-input"
                    type="text"
                    maxLength={14}
                    value={player.callsign}
                    onChange={(e) =>
                      updatePlayer({
                        callsign: e.target.value.toUpperCase().replace(/[^A-Z0-9_\- ]/g, ''),
                      })
                    }
                    onBlur={(e) => {
                      const trimmed = e.target.value.trim() || `PILOTO-${selectedSlot + 1}`;
                      if (trimmed !== e.target.value) {
                        updatePlayer({ callsign: trimmed });
                      }
                    }}
                    className="w-full border border-cyan-400/40 bg-[#041d26] px-2.5 py-1.5 font-tabular text-sm text-white focus:border-cyan-300 focus:outline-none"
                  />
                </div>
                <div className="text-xs text-cyan-200/70 space-y-0.5">
                  <div>
                    Chasis: <span className="text-cyan-100">{CHASSIS_SPECS[player.chassis].name}</span>
                  </div>
                  <div>
                    Torreta: <span className="text-cyan-100">{TURRET_SPECS[player.turret].name}</span>
                  </div>
                  <div>
                    Habilidad:{' '}
                    <span className="text-sky-300 font-semibold">
                      {CHASSIS_SPECS[player.chassis].abilityName}
                    </span>
                  </div>
                  <div>
                    Módulo:{' '}
                    <span className="text-emerald-300 font-semibold">
                      {PASSIVE_MODULES.find((m) => m.id === (player.passiveModule ?? 'none'))?.name ?? 'Estándar'}
                    </span>
                  </div>
                  {(previewLockedSkin || previewLockedCamo || previewLockedDecal) && (
                    <div className="text-amber-400">
                      Vista previa:{' '}
                      {previewLockedSkin
                        ? SKINS.find((s) => s.id === previewLockedSkin)?.name
                        : previewLockedCamo
                          ? CAMO_PALETTES[previewLockedCamo]?.name
                          : VICTORY_DECALS.find((d) => d.id === previewLockedDecal)?.name}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Visual Stat Comparator (Actual vs Candidate Build) */}
            <div className="border border-cyan-400/35 bg-[#05212b]/95 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-cyan-100/90">
                  {hasComparisonPreview ? 'Comparador: Actual vs Pieza' : 'Comparador de estadísticas'}
                </span>
                <span className="text-[10px] font-tabular truncate text-right">
                  {hasComparisonPreview ? (
                    <span className="text-amber-300 font-bold">Vista previa: {previewLabel}</span>
                  ) : (
                    <span className="text-cyan-200/70">Pasa cursor sobre piezas</span>
                  )}
                </span>
              </div>
              <div className="space-y-2">
                {statComparisons.map((sb) => {
                  const curPct = Math.max(4, Math.min(100, (sb.cur / sb.max) * 100));
                  const candPct = Math.max(4, Math.min(100, (sb.cand / sb.max) * 100));
                  const delta = Number((sb.cand - sb.cur).toFixed(sb.decimals));
                  const isGain = delta > 0;
                  const isLoss = delta < 0;
                  const basePct = Math.min(curPct, candPct);
                  const diffWidth = Math.abs(candPct - curPct);
                  return (
                    <div key={sb.label} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                      <span className="col-span-3 text-cyan-200/75 truncate">{sb.label}</span>
                      <div className="col-span-5 relative h-2.5 border border-cyan-400/30 bg-[#041d26] overflow-hidden">
                        <div
                          className={`absolute inset-y-0 left-0 ${sb.bar} transition-all duration-150`}
                          style={{ width: `${basePct}%` }}
                        />
                        {hasComparisonPreview && isGain && (
                          <div
                            className="absolute inset-y-0 bg-emerald-400/85 animate-pulse"
                            style={{ left: `${curPct}%`, width: `${diffWidth}%` }}
                          />
                        )}
                        {hasComparisonPreview && isLoss && (
                          <div
                            className="absolute inset-y-0 bg-rose-500/70"
                            style={{ left: `${candPct}%`, width: `${diffWidth}%` }}
                          />
                        )}
                      </div>
                      <div className="col-span-4 text-right font-tabular font-bold flex items-center justify-end gap-1 whitespace-nowrap">
                        <span className="text-cyan-100">
                          {sb.cand}
                          {sb.unit}
                        </span>
                        {hasComparisonPreview && delta !== 0 && (
                          <span
                            className={`text-[10px] px-1 border ${
                              isGain
                                ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                                : 'border-rose-400/50 bg-rose-950/60 text-rose-300'
                            }`}
                          >
                            {isGain ? `+${delta}` : delta}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              {hasComparisonPreview && candStats.syn?.name !== curStats.syn?.name && (
                <div className="border-t border-cyan-400/20 pt-1.5 flex items-center justify-between text-[10px]">
                  <span className="text-cyan-200/70">Sinergia resultante</span>
                  <span className={candStats.syn ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                    {candStats.syn ? `${candStats.syn.name} (${candStats.syn.bonusLabel})` : 'Ninguna'}
                  </span>
                </div>
              )}
            </div>

            {/* 3 Loadout Preset Slots */}
            <div className="border border-cyan-400/30 bg-[#05212b]/90 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-cyan-100/85 flex items-center gap-1.5">
                  <Bookmark className="h-3.5 w-3.5 text-amber-400" />
                  Presets de equipamiento
                </span>
                <span className="text-[10px] text-cyan-200/70">3 ranuras</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((slotIdx) => {
                  const preset = player.presets?.[slotIdx] ?? null;
                  return (
                    <div key={slotIdx} className="border border-cyan-400/30 bg-[#041d26]/82 p-2 space-y-1.5">
                      <div className="text-[10px] font-bold text-cyan-100/85 truncate">
                        {preset ? preset.name : `Ranura ${slotIdx + 1}`}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleSavePreset(slotIdx)}
                          className="bevel-btn flex-1 bg-amber-500/20 hover:bg-amber-500/35 border-amber-500/50 px-1.5 py-1 text-[10px] font-semibold text-amber-200 flex items-center justify-center gap-1"
                          title="Guardar equipamiento actual"
                        >
                          <Save className="h-2.5 w-2.5" />
                          Guardar
                        </button>
                        {preset && (
                          <button
                            type="button"
                            onClick={() => handleLoadPreset(slotIdx)}
                            className="bevel-btn bg-sky-500/20 hover:bg-sky-500/35 border-sky-500/50 px-1.5 py-1 text-[10px] font-semibold text-sky-200"
                            title="Cargar este preset"
                          >
                            Usar
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Chassis & Turret Selection */}
            <div className="space-y-3">
              {(() => {
                const syn = getChassisTurretSynergy(player.chassis, player.turret);
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-cyan-200/70">Chasis y Habilidad Táctica</div>
                    {syn && (
                      <div className="border border-amber-400/60 bg-amber-950/35 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 font-tabular">
                        Sinergia Activa: {syn.name} ({syn.bonusLabel})
                      </div>
                    )}
                  </div>
                );
              })()}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(CHASSIS_SPECS) as ChassisType[]).map((chId) => {
                  const spec = CHASSIS_SPECS[chId];
                  const active = player.chassis === chId;
                  const mastery = getMasteryRank(profile.mastery?.chassis?.[chId] ?? 0);
                  return (
                    <button
                      key={chId}
                      type="button"
                      onMouseEnter={() =>
                        !active && setHoveredCompare({ kind: 'chassis', id: chId, label: spec.name })
                      }
                      onMouseLeave={() => setHoveredCompare(null)}
                      onFocus={() =>
                        !active && setHoveredCompare({ kind: 'chassis', id: chId, label: spec.name })
                      }
                      onBlur={() => setHoveredCompare(null)}
                      onClick={() => {
                        setHoveredCompare(null);
                        updatePlayer({ chassis: chId });
                      }}
                      className={`bevel-btn p-2.5 text-left ${
                        active
                          ? 'bg-cyan-400/18 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                          : 'bg-[#062834]/84 text-cyan-100/85 hover:bg-[#093645]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold whitespace-nowrap truncate">{spec.name}</span>
                        <span className="text-[9px] font-tabular font-bold text-amber-300 shrink-0">
                          Nv.{mastery.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-cyan-200/70 font-tabular mt-0.5">
                        HP {spec.hp} · VEL {spec.speed}
                      </div>
                      <div className="text-[10px] text-sky-300 font-semibold mt-0.5 truncate">
                        {spec.abilityName}
                      </div>
                      <div className="mt-1 h-1 w-full bg-[#041d26] overflow-hidden">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${mastery.progressPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="border border-sky-500/30 bg-sky-950/20 px-3 py-2 text-xs flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-sky-300 flex items-center gap-2">
                    <span>{CHASSIS_SPECS[player.chassis].abilityName}</span>
                    <span className="text-[10px] font-tabular text-cyan-200/70">
                      · Recarga {CHASSIS_SPECS[player.chassis].abilityCooldown.toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-[11px] text-cyan-100/85 mt-0.5">
                    {CHASSIS_SPECS[player.chassis].abilityDesc}
                  </div>
                </div>
                <span className="border border-sky-400/50 bg-[#041d26] px-2 py-0.5 font-tabular text-[10px] font-bold text-sky-200 whitespace-nowrap shrink-0">
                  SHIFT / C
                </span>
              </div>

              <div className="text-xs font-semibold text-cyan-200/70 pt-1">Torreta</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(TURRET_SPECS) as TurretType[]).map((tId) => {
                  const spec = TURRET_SPECS[tId];
                  const active = player.turret === tId;
                  const mastery = getMasteryRank(profile.mastery?.turrets?.[tId] ?? 0);
                  return (
                    <button
                      key={tId}
                      type="button"
                      onMouseEnter={() =>
                        !active && setHoveredCompare({ kind: 'turret', id: tId, label: spec.name })
                      }
                      onMouseLeave={() => setHoveredCompare(null)}
                      onFocus={() =>
                        !active && setHoveredCompare({ kind: 'turret', id: tId, label: spec.name })
                      }
                      onBlur={() => setHoveredCompare(null)}
                      onClick={() => {
                        setHoveredCompare(null);
                        updatePlayer({ turret: tId });
                      }}
                      className={`bevel-btn p-2.5 text-left ${
                        active
                          ? 'bg-cyan-400/18 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                          : 'bg-[#062834]/84 text-cyan-100/85 hover:bg-[#093645]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold whitespace-nowrap truncate">{spec.name}</span>
                        <span className="text-[10px] font-tabular text-amber-300 shrink-0">
                          Nv.{mastery.level} · {spec.damage} DMG
                        </span>
                      </div>
                      <div className="text-[10px] font-tabular text-cyan-200/70 mt-0.5">
                        {spec.fireRate.toFixed(1)}/s · Vel {spec.projSpeed}
                      </div>
                      <div className="text-[11px] text-cyan-200/70 mt-1 leading-snug">{spec.desc}</div>
                      <div className="mt-1.5 h-1 w-full bg-[#041d26] overflow-hidden">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${mastery.progressPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Optional Compact Top Turret Upgrade */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs font-semibold text-cyan-200/80">
                  Torreta Superior (Mejora opcional)
                </div>
                {previewTopTurret && (
                  <button
                    type="button"
                    onClick={() => setPreviewTopTurret(null)}
                    className="text-[11px] text-orange-300 hover:underline whitespace-nowrap"
                  >
                    Quitar vista previa
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {TOP_TURRET_SPECS.map((tt) => {
                  const unlocked = tt.id === 'none' || unlockedTopTurrets.has(tt.id);
                  const equipped = activeTopTurret === tt.id && !previewTopTurret;
                  const previewing = previewTopTurret === tt.id;
                  const canBuy = !unlocked && profile.scrap >= tt.cost;

                  return (
                    <div
                      key={tt.id}
                      onMouseEnter={() =>
                        !equipped && setHoveredCompare({ kind: 'topTurret', id: tt.id, label: tt.name })
                      }
                      onMouseLeave={() => setHoveredCompare(null)}
                      onClick={() => {
                        setHoveredCompare(null);
                        if (unlocked) {
                          setPreviewTopTurret(null);
                          updatePlayer({ topTurret: tt.id });
                        } else {
                          setPreviewTopTurret(tt.id);
                        }
                      }}
                      className={`bastion-btn p-2.5 text-left cursor-pointer flex flex-col justify-between gap-2 ${
                        equipped
                          ? 'bg-emerald-500/20 border-emerald-300 text-white shadow-[0_0_12px_rgba(52,211,153,0.22)]'
                          : previewing
                            ? 'bg-orange-500/15 border-orange-400 text-white'
                            : 'text-cyan-100/85'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold truncate">{tt.name}</span>
                          <span className="text-[9px] font-tabular font-bold uppercase text-cyan-300 shrink-0">
                            {tt.shortLabel}
                          </span>
                        </div>
                        <div className="text-[10px] text-cyan-200/70 mt-0.5 leading-snug">
                          {tt.desc}
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        {unlocked ? (
                          <span
                            className={`text-[10px] font-bold uppercase tracking-wider ${
                              equipped ? 'text-emerald-300' : 'text-cyan-200/65'
                            }`}
                          >
                            {equipped ? 'Equipada' : 'Desbloqueada · Equipar'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canBuy}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (!canBuy) return;
                              soundEngine.playUpgrade();
                              setPreviewTopTurret(null);
                              onUpdateProfile((prev) => {
                                const prevSet = new Set<TopTurretId>([
                                  'none',
                                  ...(prev.unlockedTopTurrets ?? []),
                                ]);
                                if (prevSet.has(tt.id) || prev.scrap < tt.cost) return prev;
                                prevSet.add(tt.id);
                                return {
                                  ...prev,
                                  scrap: prev.scrap - tt.cost,
                                  unlockedTopTurrets: Array.from(prevSet),
                                  players: prev.players.map((pl, idx) =>
                                    idx === selectedSlot ? { ...pl, topTurret: tt.id } : pl
                                  ),
                                };
                              });
                            }}
                            className={`w-full px-2 py-1 text-[10px] font-tabular font-bold uppercase tracking-wider border ${
                              canBuy
                                ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-slate-950 border-emerald-200 hover:brightness-110'
                                : 'bg-[#041d26] text-cyan-200/45 border-cyan-400/25 cursor-not-allowed'
                            }`}
                          >
                            {canBuy ? `Comprar (${tt.cost})` : `Requiere ${tt.cost} chatarra`}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Passive Module Slot */}
              <div className="text-xs font-semibold text-cyan-200/70 pt-1">
                Módulo pasivo (1 ranura activa)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {PASSIVE_MODULES.map((mod) => {
                  const activeMod: PassiveModuleId = player.passiveModule ?? 'none';
                  const active = activeMod === mod.id;
                  const activeBorder =
                    mod.accent === 'amber'
                      ? 'border-amber-400 text-amber-200'
                      : mod.accent === 'sky'
                        ? 'border-sky-400 text-sky-200'
                        : mod.accent === 'cyan'
                          ? 'border-cyan-400 text-cyan-200'
                          : mod.accent === 'emerald'
                            ? 'border-emerald-400 text-emerald-200'
                            : 'border-slate-400 text-white';
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onMouseEnter={() =>
                        !active && setHoveredCompare({ kind: 'passive', id: mod.id, label: mod.name })
                      }
                      onMouseLeave={() => setHoveredCompare(null)}
                      onFocus={() =>
                        !active && setHoveredCompare({ kind: 'passive', id: mod.id, label: mod.name })
                      }
                      onBlur={() => setHoveredCompare(null)}
                      onClick={() => {
                        setHoveredCompare(null);
                        updatePlayer({ passiveModule: mod.id });
                      }}
                      className={`bevel-btn p-2 text-left ${
                        active
                          ? `bg-[#072e3b] ${activeBorder}`
                          : 'bg-[#062834]/84 text-cyan-100/85 hover:bg-[#093645]'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{mod.name}</div>
                      <div className="text-[10px] font-tabular text-amber-300 mt-0.5 truncate">
                        {mod.shortLabel}
                      </div>
                      <div className="text-[10px] text-cyan-200/70 mt-0.5 leading-snug">
                        {mod.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Advanced Aesthetic Camouflages */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs font-semibold text-cyan-200/70">
                  Camuflajes reales (pulsa uno bloqueado para vista previa)
                </div>
                {previewLockedCamo && (
                  <button
                    type="button"
                    onClick={() => setPreviewLockedCamo(null)}
                    className="text-[11px] text-amber-400 hover:underline whitespace-nowrap"
                  >
                    Volver a equipado
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {(['standard', 'urban', 'desert', 'forest'] as const).map((cat) => {
                  const camosInCat = (Object.keys(CAMO_PALETTES) as CamoId[]).filter((cId) => {
                    const catVal = CAMO_PALETTES[cId].category ?? 'standard';
                    return catVal === cat;
                  });
                  if (camosInCat.length === 0) return null;
                  const catLabel =
                    cat === 'standard'
                      ? 'Estándar y Fondeados'
                      : cat === 'urban'
                        ? 'Urbano Táctico'
                        : cat === 'desert'
                          ? 'Desierto & Dunas'
                          : 'Bosque & Selva';
                  const swatchStyleFor = (
                    pattern: CamoPattern,
                    base: string,
                    dark: string,
                    hi: string
                  ) => {
                    if (pattern === 'urban_splinter') {
                      return {
                        backgroundImage: `linear-gradient(125deg, ${dark} 0 32%, ${base} 32% 60%, ${hi} 60% 82%, #1e293b 82%)`,
                      };
                    }
                    if (pattern === 'urban_digital' || pattern === 'desert_digital') {
                      return {
                        backgroundColor: base,
                        backgroundImage: `conic-gradient(${dark} 90deg, ${hi} 90deg 180deg, ${base} 180deg 270deg, ${dark} 270deg)`,
                        backgroundSize: '8px 8px',
                      };
                    }
                    if (pattern === 'desert_dune') {
                      return {
                        backgroundImage: `repeating-linear-gradient(180deg, ${dark} 0 4px, ${base} 4px 8px, ${hi} 8px 11px)`,
                      };
                    }
                    if (pattern === 'forest_tiger') {
                      return {
                        backgroundImage: `repeating-linear-gradient(-25deg, ${dark} 0 3px, ${base} 3px 7px, ${hi} 7px 9px)`,
                      };
                    }
                    if (pattern === 'forest_m81') {
                      return {
                        backgroundColor: base,
                        backgroundImage: `radial-gradient(circle at 22% 30%, ${dark} 0 35%, transparent 36%), radial-gradient(circle at 75% 68%, ${hi} 0 32%, transparent 33%), radial-gradient(circle at 65% 22%, #1c1917 0 26%, transparent 27%)`,
                      };
                    }
                    return { backgroundColor: base };
                  };
                  return (
                    <div key={cat} className="border border-cyan-400/25 bg-[#041d26]/80 p-2.5 space-y-1.5">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300/85">
                        {catLabel}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {camosInCat.map((cId) => {
                          const cam = CAMO_PALETTES[cId];
                          const unlocked = isCamoUnlocked(profile, cId);
                          const equipped =
                            player.camo === cId &&
                            player.skin === 'standard' &&
                            !previewLockedCamo;
                          const previewing = previewLockedCamo === cId;
                          return (
                            <button
                              key={cId}
                              type="button"
                              onClick={() => {
                                if (unlocked) {
                                  soundEngine.playUpgrade();
                                  setPreviewLockedSkin(null);
                                  setPreviewLockedCamo(null);
                                  updatePlayer({ camo: cId, skin: 'standard' });
                                } else {
                                  setPreviewLockedSkin(null);
                                  setPreviewLockedCamo(cId);
                                }
                              }}
                              className={`bevel-btn p-2 text-left flex items-center gap-2 ${
                                equipped
                                  ? 'border-cyan-300 bg-cyan-400/18 text-white shadow-[0_0_12px_rgba(34,211,238,0.22)]'
                                  : previewing
                                    ? 'border-amber-400 bg-amber-500/15 text-white'
                                    : unlocked
                                      ? 'bg-[#05232e] text-cyan-100/85 hover:bg-[#093645]'
                                      : 'bg-[#041d26]/92 text-cyan-200/65 border-cyan-400/25 hover:bg-[#05232e]'
                              }`}
                            >
                              <span
                                className="h-5 w-7 shrink-0 border border-black/70"
                                style={swatchStyleFor(cam.pattern, cam.base, cam.dark, cam.highlight)}
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-bold truncate">{cam.name}</span>
                                  {!unlocked && <Lock className="h-3 w-3 shrink-0 text-amber-300/75" />}
                                </div>
                                <div
                                  className={`text-[9px] truncate ${
                                    equipped ? 'text-cyan-300 font-semibold' : unlocked ? 'text-emerald-300/80' : 'text-amber-300/80'
                                  }`}
                                >
                                  {equipped ? 'Equipado' : unlocked ? (cam.category === 'standard' ? 'Inicial' : 'Desbloqueado') : cam.unlockText}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Victory Decals & Metallic Turret Emblems */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div className="text-xs font-semibold text-cyan-200/70">
                  Calcomanías de victoria (emblema metálico en torreta)
                </div>
                {previewLockedDecal && (
                  <button
                    type="button"
                    onClick={() => setPreviewLockedDecal(null)}
                    className="text-[11px] text-amber-400 hover:underline whitespace-nowrap"
                  >
                    Volver a equipada
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {VICTORY_DECALS.map((dec) => {
                  const unlocked = isDecalUnlocked(profile, dec.id);
                  const equipped = (player.decal ?? 'none') === dec.id && !previewLockedDecal;
                  const previewing = previewLockedDecal === dec.id;
                  return (
                    <button
                      key={dec.id}
                      type="button"
                      onClick={() => {
                        if (unlocked) {
                          soundEngine.playUpgrade();
                          setPreviewLockedDecal(null);
                          updatePlayer({ decal: dec.id });
                        } else {
                          setPreviewLockedDecal(dec.id);
                        }
                      }}
                      className={`bevel-btn p-2.5 text-left flex flex-col justify-between gap-1.5 ${
                        equipped
                          ? 'border-amber-400 bg-amber-500/20 text-white shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                          : previewing
                            ? 'border-cyan-300 bg-cyan-400/18 text-white'
                            : unlocked
                              ? 'bg-[#05232e] text-cyan-100/85 hover:bg-[#093645]'
                              : 'bg-[#041d26]/92 text-cyan-200/65 border-cyan-400/25 hover:bg-[#05232e]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold truncate">{dec.name}</span>
                        {unlocked ? (
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/70 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${dec.metalHighlight}, ${dec.metalPrimary}, ${dec.metalRim})`,
                            }}
                          />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-amber-300/75" />
                        )}
                      </div>
                      <div className="text-[10px] text-cyan-200/70 leading-snug">{dec.desc}</div>
                      <div
                        className={`text-[9px] font-semibold truncate ${
                          equipped ? 'text-amber-300' : unlocked ? 'text-emerald-300/85' : 'text-amber-300/80'
                        }`}
                      >
                        {equipped ? 'Equipada' : unlocked ? 'Desbloqueada' : dec.unlockText}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Projectile Trails */}
              <div className="text-xs font-semibold text-cyan-200/70 pt-1">Estela de proyectil</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {PROJECTILE_TRAILS.map((tr) => {
                  const activeTrail: ProjectileTrailId = player.trail ?? 'standard';
                  const active = activeTrail === tr.id;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => updatePlayer({ trail: tr.id })}
                      className={`bevel-btn px-2 py-1.5 text-center ${
                        active
                          ? 'border-cyan-300 bg-cyan-400/18 text-white shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                          : 'bg-[#05232e] text-cyan-100/85 hover:bg-[#093645]'
                      }`}
                    >
                      <span
                        className="mx-auto mb-1 block h-2 w-8 border border-black/60"
                        style={{ backgroundColor: tr.color }}
                      />
                      <span className="block text-[10px] font-semibold truncate">{tr.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tactical Secondary Weapon Selector */}
              <div className="text-xs font-semibold text-cyan-200/70 pt-1">Arma secundaria táctica (Clic der. / [E])</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(['missile', 'emp', 'mines', 'napalm', 'rail_salvo', 'cryo_nova'] as SecondaryWeaponKind[]).map((kind) => {
                  const def = SECONDARY_WEAPONS[kind];
                  const active = (profile.secondaryWeapon ?? 'missile') === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        soundEngine.playUpgrade();
                        onUpdateProfile((p) => ({ ...p, secondaryWeapon: kind }));
                      }}
                      className={`bevel-btn px-2.5 py-2 text-left transition-colors ${
                        active
                          ? 'border-rose-400 bg-rose-500/20 text-white'
                          : 'bg-[#05232e] text-cyan-100/85 hover:bg-[#093645]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                        <span className="truncate">{def.name}</span>
                        <span className="font-tabular text-[10px] text-amber-300 shrink-0">
                          {def.maxAmmo}
                        </span>
                      </div>
                      <div className="text-[10px] text-cyan-200/70 mt-0.5 line-clamp-2">{def.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Subsystems Upgrades + Achievement Skins */}
          <div className="lg:col-span-7 space-y-5">
            {/* 5 Upgradable Subsystems */}
            <div>
              <div className="text-xs font-semibold text-cyan-200/70 mb-2">
                Subsistemas mejorables (Nivel 1 – 5)
              </div>
              <div className="space-y-2">
                {(Object.keys(UPGRADE_META) as UpgradeKey[]).map((key) => {
                  const meta = UPGRADE_META[key];
                  const lv = player.upgrades[key];
                  const isMax = lv >= 5;
                  const cost = isMax ? 0 : meta.costs[lv];
                  const canAfford = !isMax && profile.scrap >= cost;

                  return (
                    <div
                      key={key}
                      className="flex flex-wrap items-center justify-between gap-3 border border-cyan-400/30 bg-[#05212b]/90 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-white">
                          <span>{meta.name}</span>
                          <span className="text-cyan-200/50">·</span>
                          <span className="font-tabular text-amber-400">Nv {lv}/5</span>
                        </div>
                        <div className="text-xs text-cyan-200/70">{meta.desc}</div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <div
                            key={bar}
                            className={`h-3 w-4 border border-black/60 ${
                              bar <= lv ? 'bg-amber-400' : 'bg-[#072e3b]'
                            }`}
                          />
                        ))}
                      </div>

                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        onClick={() => handleUpgrade(key)}
                        className={`bevel-btn px-3 py-1.5 text-xs font-tabular font-bold whitespace-nowrap shrink-0 ${
                          isMax
                            ? 'bg-emerald-900/40 border-emerald-700 text-emerald-300 cursor-default'
                            : canAfford
                              ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)]'
                              : 'bg-[#072e3b] text-cyan-200/50 border-cyan-400/40 cursor-not-allowed'
                        }`}
                      >
                        {isMax ? 'MÁXIMO' : `Mejorar (${cost})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Prestige System */}
            <div
              className={`border p-3.5 flex flex-wrap items-center justify-between gap-3 ${
                currentPrestige > 0
                  ? 'border-amber-400 bg-amber-950/20 shadow-[0_0_16px_rgba(250,204,21,0.2)]'
                  : 'border-cyan-400/30 bg-[#05212b]/90'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                  <Crown className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>
                    Sistema de Prestigio ·{' '}
                    {currentPrestige > 0
                      ? `${getPrestigeRankTitle(currentPrestige)} (★P${currentPrestige})`
                      : 'Rango Inicial'}
                  </span>
                </div>
                <p className="text-[11px] text-cyan-200/70 leading-snug">
                  Al llevar los 5 subsistemas de P1 al nivel 5/5 puedes ascender: reinicia las mejoras
                  de P1 a Nv 1, otorga +300 chatarra y desbloquea bordes dorados exclusivos en menú y combate.
                </p>
              </div>
              <button
                type="button"
                disabled={!prestigeEligible}
                onClick={handleActivatePrestige}
                className={`bevel-btn px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  prestigeEligible
                    ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)]'
                    : 'bg-[#05232e] border-cyan-400/40 text-cyan-200/50 cursor-not-allowed'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                {prestigeEligible ? 'Ascender Prestigio (+300)' : 'Requiere P1 al Nv 5/5'}
              </button>
            </div>

            {/* 6 Achievement Skins */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-cyan-200/70">
                  Skins por logros (pulsa una bloqueada para vista previa)
                </span>
                {previewLockedSkin && (
                  <button
                    type="button"
                    onClick={() => setPreviewLockedSkin(null)}
                    className="text-xs text-amber-400 hover:underline whitespace-nowrap"
                  >
                    Volver a equipada
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {SKINS.map((sk) => {
                  const unlocked =
                    sk.id === 'standard' || profile.unlockedSkins.includes(sk.id);
                  const equipped = player.skin === sk.id && !previewLockedSkin;
                  const previewing = previewLockedSkin === sk.id;

                  return (
                    <button
                      key={sk.id}
                      type="button"
                      onClick={() => {
                        if (unlocked) {
                          setPreviewLockedSkin(null);
                          updatePlayer({ skin: sk.id });
                        } else {
                          setPreviewLockedSkin(sk.id);
                        }
                      }}
                      className={`bevel-btn p-2.5 text-left flex flex-col gap-1.5 ${
                        equipped
                          ? 'bg-[#072e3b] border-emerald-400 text-white'
                          : previewing
                            ? 'bg-cyan-400/18 border-cyan-300 text-white shadow-[0_0_14px_rgba(34,211,238,0.22)]'
                            : unlocked
                              ? 'bg-[#05232e] hover:bg-[#093645] text-cyan-100'
                              : 'bg-[#041d26]/92 hover:bg-[#05232e] text-cyan-200/70 border-cyan-400/30'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{sk.name}</span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-cyan-200/50" />}
                      </div>
                      <div className="flex items-center gap-1">
                        <span
                          className="h-2.5 w-5 border border-black/50"
                          style={{ backgroundColor: sk.primary }}
                        />
                        <span
                          className="h-2.5 w-5 border border-black/50"
                          style={{ backgroundColor: sk.secondary }}
                        />
                        <span
                          className="h-2.5 w-5 border border-black/50"
                          style={{ backgroundColor: sk.accent }}
                        />
                      </div>
                      <div className="text-[11px] text-cyan-200/70 truncate">
                        {equipped ? 'Equipada' : sk.unlockText}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
        )}
        </div>
      </div>
    </div>
  );
}
