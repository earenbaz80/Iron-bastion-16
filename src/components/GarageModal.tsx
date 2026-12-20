import { useState } from 'react';
import { Award, Bookmark, Crown, Lock, RotateCcw, Save, Shield, Wrench, X } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CAMO_PALETTES,
  CHASSIS_SPECS,
  COMMANDER_DOCTRINES,
  DOCTRINE_BRANCH_META,
  getChassisTurretSynergy,
  PASSIVE_MODULES,
  PLAYER_COLORS,
  PROJECTILE_TRAILS,
  SKINS,
  TURRET_SPECS,
  UPGRADE_META,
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
  ChassisType,
  DoctrineBranch,
  DoctrineId,
  LoadoutPreset,
  PassiveModuleId,
  PlayerConfig,
  ProjectileTrailId,
  SkinId,
  TurretType,
  UpgradeKey,
  UserProfile,
} from '../types/game';
import { TankPreviewCanvas } from './TankPreviewCanvas';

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

  const player = profile.players[selectedSlot];
  const activeSkinToRender = previewLockedSkin ?? player.skin;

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

  const chSpec = CHASSIS_SPECS[player.chassis];
  const trSpec = TURRET_SPECS[player.turret];
  const armorVal = Math.round(chSpec.hp + (player.upgrades.armor - 1) * 26);
  const speedVal = Math.round(chSpec.speed + (player.upgrades.thruster - 1) * 14);
  const dmgVal = Math.round(trSpec.damage + (player.upgrades.cannon - 1) * 5);
  const rofVal = Number((trSpec.fireRate + (player.upgrades.cannon - 1) * 0.2).toFixed(1));
  const jumpVal = Math.round(chSpec.jumpForce + (player.upgrades.thruster - 1) * 22);
  const widthClassFor = (ratio: number) => {
    const clamped = Math.max(0.08, Math.min(1, ratio));
    const idx = Math.round(clamped * 10);
    const map = [
      'w-[10%]',
      'w-[10%]',
      'w-[20%]',
      'w-[30%]',
      'w-[40%]',
      'w-[50%]',
      'w-[60%]',
      'w-[70%]',
      'w-[80%]',
      'w-[90%]',
      'w-full',
    ];
    return map[idx] ?? 'w-1/2';
  };
  const statBars = [
    { label: 'Blindaje', value: `${armorVal} HP`, ratio: armorVal / 270, bar: 'bg-emerald-400' },
    { label: 'Movilidad', value: `${speedVal}`, ratio: speedVal / 215, bar: 'bg-sky-400' },
    { label: 'Potencia', value: `${dmgVal}`, ratio: dmgVal / 72, bar: 'bg-amber-400' },
    { label: 'Cadencia', value: `${rofVal}/s`, ratio: rofVal / 5.5, bar: 'bg-rose-400' },
    { label: 'Salto Z', value: `${jumpVal}`, ratio: jumpVal / 420, bar: 'bg-violet-400' },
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
      passiveModule: player.passiveModule ?? 'none',
      camo: player.camo,
      skin: player.skin,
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
    updatePlayer({
      chassis: preset.chassis,
      turret: preset.turret,
      passiveModule: preset.passiveModule,
      camo: preset.camo,
      skin:
        preset.skin === 'standard' || profile.unlockedSkins.includes(preset.skin)
          ? preset.skin
          : 'standard',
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
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
      <div className="bevel-panel w-full max-w-6xl p-6 text-slate-100 my-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Wrench className="h-5 w-5 text-amber-400" />
            <h2 className="font-pixel text-base text-white">Garaje Táctico</h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-sm text-slate-300">
              Chatarra disponible:{' '}
              <span className="font-tabular font-bold text-amber-400">{profile.scrap}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="bevel-btn bg-slate-800 hover:bg-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <X className="h-4 w-4" />
              Cerrar
            </button>
          </div>
        </div>

        {/* Section Tabs + Player P1-P4 Selector */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Secciones del garaje">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'equipment'}
              onClick={() => setActiveTab('equipment')}
              className={`bevel-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'equipment'
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Equipamiento y Mejoras</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'doctrines'}
              onClick={() => setActiveTab('doctrines')}
              className={`bevel-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
                activeTab === 'doctrines'
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Doctrinas de Comandante</span>
              <span
                className={`font-tabular text-[11px] font-bold ${
                  activeTab === 'doctrines'
                    ? 'text-slate-950'
                    : availableDoctrinePts > 0
                      ? 'text-emerald-300'
                      : 'text-slate-400'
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
                    }}
                    className={`bevel-btn px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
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
            <div className="border border-slate-800 bg-[#0D121A] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-bold text-white flex flex-wrap items-center gap-2">
                  <span>Puntos de Doctrina disponibles:</span>
                  <span className="font-tabular text-sm text-emerald-300">
                    {availableDoctrinePts} / {totalDoctrinePts}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  Obtienes +3 pts por cada nivel de Prestigio, +1 pt por Logro y +1 pt por Trofeo de Jefe. Se aplican a todo tu escuadrón.
                </p>
              </div>
              <button
                type="button"
                disabled={spentDoctrinePts <= 0}
                onClick={handleResetDoctrines}
                className={`bevel-btn px-3 py-1.5 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  spentDoctrinePts > 0
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-600'
                    : 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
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
                    className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-3"
                  >
                    <div className="border-b border-slate-800 pb-2">
                      <h3 className={`text-xs font-bold ${headingColor}`}>{meta.label}</h3>
                      <p className="text-[11px] text-slate-400 mt-0.5">{meta.subtitle}</p>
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
                            className="border border-slate-800 bg-slate-950/75 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{doc.name}</span>
                              <span className="font-tabular text-[11px] font-bold text-slate-300">
                                Rango {rank}/{doc.maxRank}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 leading-snug">{doc.desc}</p>
                            <div className="text-[10px] font-semibold text-amber-300">
                              {doc.bonusPerRankLabel}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <div className="flex items-center gap-1">
                                {[1, 2, 3].map((pip) => (
                                  <span
                                    key={pip}
                                    className={`h-2.5 w-5 border border-black/70 ${
                                      pip <= rank ? pipBg : 'bg-slate-800'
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
                                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                                      : 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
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

            <div className="border border-slate-800 bg-[#0A0F17] p-3.5">
              <div className="text-xs font-bold text-slate-200 mb-2">
                Bonificaciones tácticas activas ahora mismo
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-tabular">
                <div className="border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Blindaje / Escudo</span>
                  <span className="text-emerald-300 font-bold">
                    +{doctrineMods.bonusHp} / +{doctrineMods.bonusShield}
                  </span>
                </div>
                <div className="border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Jefes / Muros</span>
                  <span className="text-amber-300 font-bold">
                    +{Math.round((doctrineMods.bossDmgMult - 1) * 100)}% / +{Math.round((doctrineMods.wallDmgMult - 1) * 100)}%
                  </span>
                </div>
                <div className="border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Chatarra / Recarga</span>
                  <span className="text-sky-300 font-bold">
                    +{Math.round((doctrineMods.scrapMult - 1) * 100)}% / -{Math.round((1 - doctrineMods.abilityCooldownMult) * 100)}%
                  </span>
                </div>
                <div className="border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 flex justify-between">
                  <span className="text-slate-400">Aliados IA / Carga [E]</span>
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
            <div className="flex items-start gap-4 border border-slate-800 bg-[#0D121A] p-4">
              <TankPreviewCanvas
                chassis={player.chassis}
                turret={player.turret}
                camo={player.camo}
                skin={activeSkinToRender}
                badgeColor={PLAYER_COLORS[selectedSlot]}
                width={200}
                height={144}
                scale={3.1}
              />
              <div className="min-w-0 flex-1 space-y-3">
                <div>
                  <label
                    htmlFor="callsign-input"
                    className="block text-xs font-semibold text-slate-400 mb-1"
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
                    className="w-full border border-slate-700 bg-slate-950 px-2.5 py-1.5 font-tabular text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
                <div className="text-xs text-slate-400 space-y-0.5">
                  <div>
                    Chasis: <span className="text-slate-200">{CHASSIS_SPECS[player.chassis].name}</span>
                  </div>
                  <div>
                    Torreta: <span className="text-slate-200">{TURRET_SPECS[player.turret].name}</span>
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
                  {previewLockedSkin && (
                    <div className="text-amber-400">
                      Vista previa: {SKINS.find((s) => s.id === previewLockedSkin)?.name}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Visual Stat Comparator */}
            <div className="border border-slate-800 bg-[#0D121A] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300">Comparador de estadísticas</span>
                <span className="text-[10px] text-slate-400 font-tabular">
                  {chSpec.name} · {trSpec.name}
                </span>
              </div>
              <div className="space-y-1.5">
                {statBars.map((sb) => (
                  <div key={sb.label} className="grid grid-cols-12 items-center gap-2 text-[11px]">
                    <span className="col-span-3 text-slate-400">{sb.label}</span>
                    <div className="col-span-7 h-2 border border-slate-800 bg-slate-950 overflow-hidden">
                      <div className={`h-full ${sb.bar} ${widthClassFor(sb.ratio)} transition-all`} />
                    </div>
                    <span className="col-span-2 text-right font-tabular font-bold text-slate-200">
                      {sb.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Loadout Preset Slots */}
            <div className="border border-slate-800 bg-[#0D121A] p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                  <Bookmark className="h-3.5 w-3.5 text-amber-400" />
                  Presets de equipamiento
                </span>
                <span className="text-[10px] text-slate-400">3 ranuras</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[0, 1, 2].map((slotIdx) => {
                  const preset = player.presets?.[slotIdx] ?? null;
                  return (
                    <div key={slotIdx} className="border border-slate-800 bg-slate-950/70 p-2 space-y-1.5">
                      <div className="text-[10px] font-bold text-slate-300 truncate">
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
                    <div className="text-xs font-semibold text-slate-400">Chasis y Habilidad Táctica</div>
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
                      onClick={() => updatePlayer({ chassis: chId })}
                      className={`bevel-btn p-2.5 text-left ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold whitespace-nowrap truncate">{spec.name}</span>
                        <span className="text-[9px] font-tabular font-bold text-amber-300 shrink-0">
                          Nv.{mastery.level}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-tabular mt-0.5">
                        HP {spec.hp} · VEL {spec.speed}
                      </div>
                      <div className="text-[10px] text-sky-300 font-semibold mt-0.5 truncate">
                        {spec.abilityName}
                      </div>
                      <div className="mt-1 h-1 w-full bg-slate-950 overflow-hidden">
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
                    <span className="text-[10px] font-tabular text-slate-400">
                      · Recarga {CHASSIS_SPECS[player.chassis].abilityCooldown.toFixed(1)}s
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5">
                    {CHASSIS_SPECS[player.chassis].abilityDesc}
                  </div>
                </div>
                <span className="border border-sky-400/50 bg-slate-950 px-2 py-0.5 font-tabular text-[10px] font-bold text-sky-200 whitespace-nowrap shrink-0">
                  SHIFT / C
                </span>
              </div>

              <div className="text-xs font-semibold text-slate-400 pt-1">Torreta</div>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(TURRET_SPECS) as TurretType[]).map((tId) => {
                  const spec = TURRET_SPECS[tId];
                  const active = player.turret === tId;
                  const mastery = getMasteryRank(profile.mastery?.turrets?.[tId] ?? 0);
                  return (
                    <button
                      key={tId}
                      type="button"
                      onClick={() => updatePlayer({ turret: tId })}
                      className={`bevel-btn p-2.5 text-left ${
                        active
                          ? 'bg-slate-800 border-amber-400 text-white'
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold whitespace-nowrap truncate">{spec.name}</span>
                        <span className="text-[10px] font-tabular text-amber-300 shrink-0">
                          Nv.{mastery.level} · {spec.damage} DMG
                        </span>
                      </div>
                      <div className="text-[10px] font-tabular text-slate-400 mt-0.5">
                        {spec.fireRate.toFixed(1)}/s · Vel {spec.projSpeed}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">{spec.desc}</div>
                      <div className="mt-1.5 h-1 w-full bg-slate-950 overflow-hidden">
                        <div
                          className="h-full bg-sky-400"
                          style={{ width: `${mastery.progressPct}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Passive Module Slot */}
              <div className="text-xs font-semibold text-slate-400 pt-1">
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
                      onClick={() => updatePlayer({ passiveModule: mod.id })}
                      className={`bevel-btn p-2 text-left ${
                        active
                          ? `bg-slate-800 ${activeBorder}`
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{mod.name}</div>
                      <div className="text-[10px] font-tabular text-amber-300 mt-0.5 truncate">
                        {mod.shortLabel}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                        {mod.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Base Camouflages */}
              <div className="text-xs font-semibold text-slate-400 pt-1">Camuflaje base (Estándar)</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {(Object.keys(CAMO_PALETTES) as CamoId[]).map((cId) => {
                  const cam = CAMO_PALETTES[cId];
                  const active = player.camo === cId;
                  return (
                    <button
                      key={cId}
                      type="button"
                      onClick={() => {
                        setPreviewLockedSkin(null);
                        updatePlayer({ camo: cId, skin: 'standard' });
                      }}
                      className={`bevel-btn px-1.5 py-2 text-center ${
                        active && player.skin === 'standard'
                          ? 'border-amber-400 bg-slate-800 text-white'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="mx-auto mb-1 block h-3 w-8 border border-black/60"
                        style={{ backgroundColor: cam.base }}
                      />
                      <span className="block text-[10px] truncate">{cam.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Projectile Trails */}
              <div className="text-xs font-semibold text-slate-400 pt-1">Estela de proyectil</div>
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
                          ? 'border-amber-400 bg-slate-800 text-white'
                          : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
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
            </div>
          </div>

          {/* Right Column: Subsystems Upgrades + Achievement Skins */}
          <div className="lg:col-span-7 space-y-5">
            {/* 5 Upgradable Subsystems */}
            <div>
              <div className="text-xs font-semibold text-slate-400 mb-2">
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
                      className="flex flex-wrap items-center justify-between gap-3 border border-slate-800 bg-[#0D121A] px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-white">
                          <span>{meta.name}</span>
                          <span className="text-slate-500">·</span>
                          <span className="font-tabular text-amber-400">Nv {lv}/5</span>
                        </div>
                        <div className="text-xs text-slate-400">{meta.desc}</div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((bar) => (
                          <div
                            key={bar}
                            className={`h-3 w-4 border border-black/60 ${
                              bar <= lv ? 'bg-amber-400' : 'bg-slate-800'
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
                              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300'
                              : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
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
                  : 'border-slate-800 bg-[#0D121A]'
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
                <p className="text-[11px] text-slate-400 leading-snug">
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
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-200'
                    : 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                {prestigeEligible ? 'Ascender Prestigio (+300)' : 'Requiere P1 al Nv 5/5'}
              </button>
            </div>

            {/* 6 Achievement Skins */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-400">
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
                          ? 'bg-slate-800 border-emerald-400 text-white'
                          : previewing
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : unlocked
                              ? 'bg-slate-900 hover:bg-slate-800 text-slate-200'
                              : 'bg-slate-950/90 hover:bg-slate-900 text-slate-400 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold truncate">{sk.name}</span>
                        {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-slate-500" />}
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
                      <div className="text-[11px] text-slate-400 truncate">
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
  );
}
