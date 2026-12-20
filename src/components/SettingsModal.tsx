import { useState } from 'react';
import {
  Bot,
  Crosshair,
  Eye,
  Gamepad2,
  LayoutGrid,
  Monitor,
  Music,
  Radar,
  Rocket,
  RotateCcw,
  Settings,
  Sliders,
  Sparkles,
  Swords,
  User,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  CROSSHAIR_COLORS,
  CROSSHAIR_STYLES,
  DEFAULT_HUD_SETTINGS,
  HUD_LAYOUT_PRESETS,
  PLAYER_COLORS,
  resolveHudOpacityClass,
  SECONDARY_WEAPONS,
} from '../data/constants';
import {
  CrosshairStyle,
  HudCornerPosition,
  HudLayoutPreset,
  HudSettings,
  SecondaryWeaponKind,
  UserProfile,
} from '../types/game';
import { hapticsEngine } from '../utils/haptics';
import { ControlsPanel } from './ControlsPanel';

export type SettingsTab = 'general' | 'hud' | 'controls';

interface SettingsModalProps {
  profile: UserProfile;
  initialTab?: SettingsTab;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onClose: () => void;
}

interface ToggleRowProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
  accentClass?: string;
}

function ToggleRow({
  icon,
  title,
  description,
  enabled,
  onToggle,
  accentClass = 'bg-amber-500/20 border-amber-400 text-amber-300',
}: ToggleRowProps) {
  return (
    <div className="border border-slate-800 bg-[#0D121A] px-3.5 py-3 flex items-center justify-between gap-4">
      <div className="flex items-start gap-3 min-w-0">
        <div className="mt-0.5 shrink-0">{icon}</div>
        <div className="min-w-0">
          <div className="text-xs font-bold text-white">{title}</div>
          <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{description}</div>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={`bevel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 min-w-[92px] transition-colors ${
          enabled
            ? accentClass
            : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
        }`}
      >
        {enabled ? 'Activado' : 'Desactivado'}
      </button>
    </div>
  );
}

export function SettingsModal({
  profile,
  initialTab = 'general',
  onUpdateProfile,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const postFxOn = profile.postFxEnabled ?? true;
  const autoAimOn = profile.autoAimEnabled ?? false;
  const hapticsOn = profile.hapticsEnabled ?? true;

  const masterPct = Math.round((profile.masterVolume ?? 0.85) * 100);
  const musicPct = Math.round((profile.musicVolume ?? 0.75) * 100);
  const sfxPct = Math.round((profile.sfxVolume ?? 0.85) * 100);

  const hud: HudSettings = {
    ...DEFAULT_HUD_SETTINGS,
    ...(profile.hudSettings ?? {}),
  };
  const hudOpacityPct = Math.round(hud.opacity * 100);
  const hudOpacityClass = resolveHudOpacityClass(hud.opacity);

  const updateHud = (patch: Partial<HudSettings>, markCustom = true) => {
    onUpdateProfile((prev) => {
      const current: HudSettings = {
        ...DEFAULT_HUD_SETTINGS,
        ...(prev.hudSettings ?? {}),
      };
      return {
        ...prev,
        hudSettings: {
          ...current,
          ...patch,
          layout: patch.layout ?? (markCustom ? 'custom' : current.layout),
        },
      };
    });
  };

  const applyHudPreset = (presetKey: Exclude<HudLayoutPreset, 'custom'>) => {
    hapticsEngine.uiTap();
    const preset = HUD_LAYOUT_PRESETS[presetKey];
    updateHud(
      {
        layout: presetKey,
        radarPosition: preset.radarPosition,
        killFeedPosition: preset.killFeedPosition,
        showRadar: preset.showRadar,
        showKillFeed: preset.showKillFeed,
        showSquadStrip: preset.showSquadStrip,
        compactTopBar: preset.compactTopBar,
      },
      false
    );
  };

  const handleResetDefaults = () => {
    hapticsEngine.setEnabled(true);
    hapticsEngine.uiTap();
    soundEngine.unlock();
    soundEngine.setSettings(true, true, 0.85, 0.75, 0.85);
    onUpdateProfile((prev) => ({
      ...prev,
      musicEnabled: true,
      sfxEnabled: true,
      masterVolume: 0.85,
      musicVolume: 0.75,
      sfxVolume: 0.85,
      crtEnabled: false,
      postFxEnabled: true,
      colorblindMode: false,
      autoAimEnabled: false,
      jukeboxTrack: 'auto',
      crosshair: { style: 'tactical', color: '#FACC15' },
      secondaryWeapon: 'missile',
      soloWingmanEnabled: false,
      hapticsEnabled: true,
      hudSettings: { ...DEFAULT_HUD_SETTINGS },
    }));
  };

  const handleResetHudOnly = () => {
    hapticsEngine.uiTap();
    onUpdateProfile((prev) => ({
      ...prev,
      hudSettings: { ...DEFAULT_HUD_SETTINGS },
    }));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4 overflow-y-auto">
      <div className="bevel-panel w-full max-w-3xl p-5 sm:p-6 text-slate-100 my-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <Settings className="h-5 w-5 text-amber-400 shrink-0" />
            <h2 className="font-pixel text-sm sm:text-base text-white">Configuración</h2>
          </div>
          <div className="flex items-center gap-2">
            {activeTab === 'general' && (
              <button
                type="button"
                onClick={handleResetDefaults}
                className="bevel-btn bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar
              </button>
            )}
            {activeTab === 'hud' && (
              <button
                type="button"
                onClick={handleResetHudOnly}
                className="bevel-btn bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar HUD
              </button>
            )}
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

        {/* Settings Tabs */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Secciones de configuración">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'general'}
            onClick={() => {
              hapticsEngine.uiTap();
              setActiveTab('general');
            }}
            className={`bevel-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'general'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            <span>General, Perfil y Audio</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'hud'}
            onClick={() => {
              hapticsEngine.uiTap();
              setActiveTab('hud');
            }}
            className={`bevel-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'hud'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>HUD en Batalla</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'controls'}
            onClick={() => {
              hapticsEngine.uiTap();
              setActiveTab('controls');
            }}
            className={`bevel-btn px-4 py-2 text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0 ${
              activeTab === 'controls'
                ? 'bg-amber-500 text-slate-950 border-amber-300'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Controles y Mandos</span>
          </button>
        </div>

        {activeTab === 'controls' ? (
          <ControlsPanel profile={profile} onUpdateProfile={onUpdateProfile} />
        ) : activeTab === 'hud' ? (
          <div className="space-y-5">
            {/* Live Interactive HUD Preview */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Vista previa en tiempo real
                </h3>
                <span className="text-[11px] font-tabular text-amber-300">
                  {hud.layout === 'custom'
                    ? 'Disposición personalizada'
                    : HUD_LAYOUT_PRESETS[hud.layout].label}{' '}
                  · Opacidad {hudOpacityPct}%
                </span>
              </div>

              <div className="border-2 border-slate-800 bg-[#070B12] p-2.5 space-y-2">
                {/* Simulated Top Bar */}
                <div
                  className={`border border-slate-700/80 bg-[#0E1420] px-2.5 flex items-center justify-between text-[10px] transition-opacity ${
                    hud.compactTopBar ? 'py-1' : 'py-1.5'
                  } ${hudOpacityClass}`}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-pixel text-[9px] text-amber-400">IRON BASTION 16</span>
                    {!hud.compactTopBar && (
                      <span className="text-slate-400 font-tabular hidden sm:inline">
                        · Sec 4 · Fundición
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 font-tabular">
                    <span className="text-amber-300 font-bold">2.450 pts</span>
                    <span className="border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-300">
                      Pausa
                    </span>
                  </div>
                </div>

                {/* Simulated Arena with 4 Corner Slots */}
                <div className="relative h-40 sm:h-44 border border-slate-800 bg-[#090F17] overflow-hidden p-2">
                  {/* Subtle tactical grid background */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(51,65,85,0.16)_1px,transparent_1px),linear-gradient(to_bottom,rgba(51,65,85,0.16)_1px,transparent_1px)] bg-[size:24px_24px]"
                  />

                  {/* Center Player Tank Silhouette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center"
                  >
                    <div className="flex items-center gap-1.5 opacity-45">
                      <div className="h-5 w-7 border border-emerald-400/70 bg-emerald-950/60" />
                      <div className="h-1.5 w-3 bg-emerald-400/70" />
                    </div>
                  </div>

                  {/* 4 Corner Stacks */}
                  {(
                    [
                      {
                        pos: 'top_left' as HudCornerPosition,
                        cls: 'top-2 left-2 items-start flex-col',
                      },
                      {
                        pos: 'top_right' as HudCornerPosition,
                        cls: 'top-2 right-2 items-end flex-col',
                      },
                      {
                        pos: 'bottom_left' as HudCornerPosition,
                        cls: 'bottom-2 left-2 items-start flex-col-reverse',
                      },
                      {
                        pos: 'bottom_right' as HudCornerPosition,
                        cls: 'bottom-2 right-2 items-end flex-col-reverse',
                      },
                    ] as const
                  ).map((corner) => (
                    <div
                      key={corner.pos}
                      className={`absolute flex gap-1.5 ${corner.cls} ${hudOpacityClass}`}
                    >
                      {hud.showRadar && hud.radarPosition === corner.pos && (
                        <div className="border border-emerald-500/60 bg-[#06110D] px-2 py-1.5 w-20 shadow-[0_2px_0_#05070A]">
                          <div className="flex items-center justify-between font-pixel text-[7px] text-emerald-300 mb-1">
                            <span>RADAR</span>
                            <span className="text-red-400">1/4</span>
                          </div>
                          <div className="h-8 border border-emerald-900/80 bg-[#071510] relative">
                            <span className="absolute left-3 top-3 h-1.5 w-1.5 bg-emerald-400" />
                            <span className="absolute right-3 top-2 h-1.5 w-1.5 bg-red-500" />
                            <span className="absolute right-5 bottom-2 h-1.5 w-1.5 bg-amber-400" />
                          </div>
                        </div>
                      )}
                      {hud.showKillFeed && hud.killFeedPosition === corner.pos && (
                        <div className="border border-slate-700 bg-[#090C11] px-2 py-1 text-[8px] font-pixel text-slate-200 whitespace-nowrap shadow-[0_2px_0_#05070A]">
                          <span className="text-amber-300">P1</span>
                          <span className="text-slate-500 mx-1">▸</span>
                          <span className="text-red-400">BOT</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Simulated Bottom Squad Strip */}
                {hud.showSquadStrip && (
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-4 gap-1.5 transition-opacity ${hudOpacityClass}`}
                  >
                    <div className="border border-slate-800 bg-[#10151E] px-2 py-1">
                      <div className="flex justify-between text-[9px] font-tabular">
                        <span className="font-bold text-amber-400">P1 · PILOTO</span>
                        <span className="text-slate-300">HP 115</span>
                      </div>
                      <div className="h-1 bg-amber-400 mt-1 w-4/5" />
                    </div>
                    <div className="border border-slate-800/60 bg-[#10151E]/60 px-2 py-1 text-[9px] text-slate-500 hidden sm:block">
                      Escuadrón Co-op
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Opacity Control */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Opacidad de los Elementos
              </h3>
              <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <Eye className="h-4 w-4 text-sky-400" />
                    <span>Opacidad general del HUD en combate</span>
                  </div>
                  <span className="font-tabular text-sm font-bold text-amber-300">
                    {hudOpacityPct}%
                  </span>
                </div>

                <input
                  type="range"
                  min={25}
                  max={100}
                  step={5}
                  aria-label="Opacidad del HUD en batalla"
                  value={hudOpacityPct}
                  onChange={(e) => {
                    const nextOpacity = Number(e.target.value) / 100;
                    updateHud({ opacity: nextOpacity }, false);
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-sky-400 cursor-pointer"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span>Más transparente (25% · máxima visibilidad de arena)</span>
                  <div className="flex items-center gap-1.5">
                    {[40, 65, 85, 100].map((pct) => {
                      const active = hudOpacityPct === pct;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            hapticsEngine.uiTap();
                            updateHud({ opacity: pct / 100 }, false);
                          }}
                          className={`bevel-btn px-2 py-0.5 text-[11px] font-tabular font-bold ${
                            active
                              ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {pct}%
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Layout Presets */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Disposición Predefinida
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['standard', 'swapped', 'bottom_corners', 'minimal'] as const).map((key) => {
                  const preset = HUD_LAYOUT_PRESETS[key];
                  const active = hud.layout === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => applyHudPreset(key)}
                      className={`bevel-btn p-3 text-left transition-colors ${
                        active
                          ? 'bg-amber-500/15 border-amber-400 text-white'
                          : 'bg-[#0D121A] border-slate-800 hover:bg-slate-900 text-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{preset.label}</span>
                        {active && (
                          <span className="text-[10px] font-tabular font-bold text-amber-300">
                            Activo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                        {preset.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Corner Placement & Element Visibility */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Ubicación por Elemento y Visibilidad
              </h3>

              <div className="space-y-2">
                {/* Radar Táctico */}
                <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Radar className="h-4 w-4 text-emerald-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">Radar Táctico</div>
                        <div className="text-[11px] text-slate-400">
                          Esquina de pantalla donde se muestra el radar en batalla.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hud.showRadar}
                      onClick={() => {
                        hapticsEngine.uiTap();
                        updateHud({ showRadar: !hud.showRadar });
                      }}
                      className={`bevel-btn px-3 py-1 text-xs font-bold min-w-[92px] ${
                        hud.showRadar
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {hud.showRadar ? 'Visible' : 'Oculto'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'top_left', label: 'Sup. Izquierda' },
                        { id: 'top_right', label: 'Sup. Derecha' },
                        { id: 'bottom_left', label: 'Inf. Izquierda' },
                        { id: 'bottom_right', label: 'Inf. Derecha' },
                      ] as { id: HudCornerPosition; label: string }[]
                    ).map((pos) => {
                      const active = hud.radarPosition === pos.id;
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          disabled={!hud.showRadar}
                          onClick={() => {
                            hapticsEngine.uiTap();
                            updateHud({ radarPosition: pos.id });
                          }}
                          className={`bevel-btn px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                            !hud.showRadar
                              ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                              : active
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Registro de Bajas */}
                <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Swords className="h-4 w-4 text-rose-400 shrink-0" />
                      <div>
                        <div className="text-xs font-bold text-white">Registro de Bajas (Kill Feed)</div>
                        <div className="text-[11px] text-slate-400">
                          Esquina de notificaciones de eliminaciones y derribos.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hud.showKillFeed}
                      onClick={() => {
                        hapticsEngine.uiTap();
                        updateHud({ showKillFeed: !hud.showKillFeed });
                      }}
                      className={`bevel-btn px-3 py-1 text-xs font-bold min-w-[92px] ${
                        hud.showKillFeed
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {hud.showKillFeed ? 'Visible' : 'Oculto'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'top_left', label: 'Sup. Izquierda' },
                        { id: 'top_right', label: 'Sup. Derecha' },
                        { id: 'bottom_left', label: 'Inf. Izquierda' },
                        { id: 'bottom_right', label: 'Inf. Derecha' },
                      ] as { id: HudCornerPosition; label: string }[]
                    ).map((pos) => {
                      const active = hud.killFeedPosition === pos.id;
                      return (
                        <button
                          key={pos.id}
                          type="button"
                          disabled={!hud.showKillFeed}
                          onClick={() => {
                            hapticsEngine.uiTap();
                            updateHud({ killFeedPosition: pos.id });
                          }}
                          className={`bevel-btn px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                            !hud.showKillFeed
                              ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed'
                              : active
                                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                                : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          {pos.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ToggleRow
                  icon={<LayoutGrid className="h-4 w-4 text-sky-400" />}
                  title="Barra Inferior de Escuadrón"
                  description="Muestra las tarjetas de salud y escudo del equipo debajo de la arena en escritorio."
                  enabled={hud.showSquadStrip}
                  accentClass="bg-sky-500/20 border-sky-400 text-sky-300"
                  onToggle={() => {
                    hapticsEngine.uiTap();
                    updateHud({ showSquadStrip: !hud.showSquadStrip });
                  }}
                />

                <ToggleRow
                  icon={<Monitor className="h-4 w-4 text-amber-400" />}
                  title="Barra Superior Compacta"
                  description="Reduce los metadatos de la cabecera superior en combate para ganar altura visual."
                  enabled={hud.compactTopBar}
                  onToggle={() => {
                    hapticsEngine.uiTap();
                    updateHud({ compactTopBar: !hud.compactTopBar });
                  }}
                />
              </div>
            </section>

            {/* Mobile Touch Controls Scale & Opacity */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Controles Táctiles (Teléfono)
              </h3>
              <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Tamaño de joysticks y botones</span>
                    <span className="font-tabular font-bold text-amber-300">
                      {Math.round((hud.touchScale ?? 1) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={75}
                    max={130}
                    step={5}
                    aria-label="Tamaño de controles táctiles"
                    value={Math.round((hud.touchScale ?? 1) * 100)}
                    onChange={(e) => {
                      updateHud({ touchScale: Number(e.target.value) / 100 }, false);
                    }}
                    className="w-full h-1.5 bg-slate-800 accent-amber-400 cursor-pointer"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {[80, 95, 100, 115, 125].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          hapticsEngine.uiTap();
                          updateHud({ touchScale: pct / 100 }, false);
                        }}
                        className={`bevel-btn px-2 py-0.5 text-[11px] font-tabular font-bold ${
                          Math.round((hud.touchScale ?? 1) * 100) === pct
                            ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                            : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 pt-3 border-t border-slate-800/80">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Opacidad de controles táctiles</span>
                    <span className="font-tabular font-bold text-sky-300">
                      {Math.round((hud.touchOpacity ?? 0.9) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={35}
                    max={100}
                    step={5}
                    aria-label="Opacidad de controles táctiles"
                    value={Math.round((hud.touchOpacity ?? 0.9) * 100)}
                    onChange={(e) => {
                      updateHud({ touchOpacity: Number(e.target.value) / 100 }, false);
                    }}
                    className="w-full h-1.5 bg-slate-800 accent-sky-400 cursor-pointer"
                  />
                  <div className="text-[11px] text-slate-400">
                    En teléfono: doble toque o desliza hacia arriba sobre la arena para saltar (Eje Z). Pellizca el radar para ampliarlo o reducirlo.
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-800/80">
                  <ToggleRow
                    icon={<LayoutGrid className="h-4 w-4 text-emerald-400" />}
                    title="Modo zurdo (invertir controles táctiles)"
                    description="Intercambia la posición de los joysticks de movimiento y apuntado junto con sus botones."
                    enabled={Boolean(hud.touchLeftHanded)}
                    accentClass="bg-emerald-500/20 border-emerald-400 text-emerald-300"
                    onToggle={() => {
                      hapticsEngine.uiTap();
                      updateHud({ touchLeftHanded: !hud.touchLeftHanded });
                    }}
                  />
                </div>
              </div>
            </section>
          </div>
        ) : (
          <div className="space-y-5">

        {/* Profile & Pilots Section */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Perfil y Pilotos
          </h3>
          <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-3">
            <div>
              <label
                htmlFor="settings-p1-callsign"
                className="flex items-center justify-between gap-2 text-xs font-bold text-white mb-1.5"
              >
                <span className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5 text-amber-400" />
                  Nombre de perfil / Piloto principal (P1)
                </span>
                <span className="text-[11px] font-normal text-slate-400">
                  Visible en escuadrón y ranking
                </span>
              </label>
              <input
                id="settings-p1-callsign"
                type="text"
                maxLength={14}
                value={profile.players[0]?.callsign ?? 'PILOTO-1'}
                onChange={(e) => {
                  const next = e.target.value
                    .toUpperCase()
                    .replace(/[^A-Z0-9_\- ]/g, '')
                    .slice(0, 14);
                  onUpdateProfile((prev) => ({
                    ...prev,
                    players: prev.players.map((pl, idx) =>
                      idx === 0 ? { ...pl, callsign: next } : pl
                    ),
                  }));
                }}
                onBlur={(e) => {
                  const trimmed = e.target.value.trim();
                  if (!trimmed) {
                    onUpdateProfile((prev) => ({
                      ...prev,
                      players: prev.players.map((pl, idx) =>
                        idx === 0 ? { ...pl, callsign: 'PILOTO-1' } : pl
                      ),
                    }));
                  } else if (trimmed !== e.target.value) {
                    onUpdateProfile((prev) => ({
                      ...prev,
                      players: prev.players.map((pl, idx) =>
                        idx === 0 ? { ...pl, callsign: trimmed } : pl
                      ),
                    }));
                  }
                }}
                className="w-full border border-slate-700 bg-slate-950 px-3 py-1.5 font-tabular text-sm font-bold text-white focus:border-amber-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 border-t border-slate-800/80">
              {profile.players.slice(1).map((pl, offset) => {
                const idx = offset + 1;
                return (
                  <div key={pl.id}>
                    <label
                      htmlFor={`settings-p${idx + 1}-callsign`}
                      className="block text-[11px] font-bold mb-1"
                      style={{ color: PLAYER_COLORS[idx] }}
                    >
                      Piloto P{idx + 1}
                    </label>
                    <input
                      id={`settings-p${idx + 1}-callsign`}
                      type="text"
                      maxLength={14}
                      value={pl.callsign}
                      onChange={(e) => {
                        const next = e.target.value
                          .toUpperCase()
                          .replace(/[^A-Z0-9_\- ]/g, '')
                          .slice(0, 14);
                        onUpdateProfile((prev) => ({
                          ...prev,
                          players: prev.players.map((item, i) =>
                            i === idx ? { ...item, callsign: next } : item
                          ),
                        }));
                      }}
                      onBlur={(e) => {
                        const trimmed = e.target.value.trim() || `PILOTO-${idx + 1}`;
                        if (trimmed !== e.target.value) {
                          onUpdateProfile((prev) => ({
                            ...prev,
                            players: prev.players.map((item, i) =>
                              i === idx ? { ...item, callsign: trimmed } : item
                            ),
                          }));
                        }
                      }}
                      className="w-full border border-slate-700 bg-slate-950 px-2.5 py-1 font-tabular text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Audio Section */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Audio y Sonido
          </h3>
          <div className="space-y-2">
            <ToggleRow
              icon={<Music className="h-4 w-4 text-amber-400" />}
              title="Música Chiptune"
              description="Banda sonora dinámica de menú, combate y batallas contra jefes."
              enabled={profile.musicEnabled}
              onToggle={() => {
                soundEngine.unlock();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => {
                  const next = !p.musicEnabled;
                  soundEngine.setSettings(next, p.sfxEnabled);
                  return { ...p, musicEnabled: next };
                });
              }}
            />
            <ToggleRow
              icon={<Volume2 className="h-4 w-4 text-sky-400" />}
              title="Efectos de Sonido (SFX)"
              description="Disparos, rebotes metálicos, saltos, explosiones y ataques aéreos."
              enabled={profile.sfxEnabled}
              accentClass="bg-sky-500/20 border-sky-400 text-sky-300"
              onToggle={() => {
                soundEngine.unlock();
                hapticsEngine.uiTap();
                onUpdateProfile((p) => {
                  const next = !p.sfxEnabled;
                  soundEngine.setSettings(p.musicEnabled, next);
                  return { ...p, sfxEnabled: next };
                });
              }}
            />

            <div className="border border-slate-800 bg-[#0D121A] px-3.5 py-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Maestro</span>
                  <span className="font-tabular text-amber-300">{masterPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label="Volumen Maestro"
                  value={masterPct}
                  onChange={(e) => {
                    const vol = Number(e.target.value) / 100;
                    soundEngine.unlock();
                    soundEngine.setVolumes({ master: vol });
                    onUpdateProfile((p) => ({ ...p, masterVolume: vol }));
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Vol. Música</span>
                  <span className="font-tabular text-slate-300">{musicPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label="Volumen Música"
                  value={musicPct}
                  onChange={(e) => {
                    const vol = Number(e.target.value) / 100;
                    soundEngine.unlock();
                    soundEngine.setVolumes({ music: vol });
                    onUpdateProfile((p) => ({ ...p, musicVolume: vol }));
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-amber-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-semibold">Vol. Efectos</span>
                  <span className="font-tabular text-slate-300">{sfxPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={1}
                  aria-label="Volumen Efectos"
                  value={sfxPct}
                  onChange={(e) => {
                    const vol = Number(e.target.value) / 100;
                    soundEngine.unlock();
                    soundEngine.setVolumes({ sfx: vol });
                    onUpdateProfile((p) => ({ ...p, sfxVolume: vol }));
                  }}
                  className="w-full h-1.5 bg-slate-800 accent-sky-400 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-semibold">Jukebox Chiptune</span>
                <span className="text-[11px] text-slate-400">
                  Pista de fondo (Auto cambia según combate)
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Automático' },
                    { id: 'menu', label: 'Menú' },
                    { id: 'combat', label: 'Combate' },
                    { id: 'boss', label: 'Jefe' },
                  ] as const
                ).map((track) => {
                  const active = (profile.jukeboxTrack ?? 'auto') === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() => {
                        hapticsEngine.uiTap();
                        soundEngine.unlock();
                        soundEngine.setJukeboxTrack(track.id);
                        onUpdateProfile((p) => ({ ...p, jukeboxTrack: track.id }));
                      }}
                      className={`bevel-btn px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {track.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Display Section */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Pantalla y Gráficos 16-Bits
          </h3>
          <div className="space-y-2">
            <ToggleRow
              icon={<Monitor className="h-4 w-4 text-amber-400" />}
              title="Filtro CRT Arcade"
              description="Superpone líneas de escaneo clásicas de monitor CRT sobre menús y arena."
              enabled={profile.crtEnabled}
              onToggle={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, crtEnabled: !p.crtEnabled }));
              }}
            />
            <ToggleRow
              icon={<Sparkles className="h-4 w-4 text-sky-400" />}
              title="Efectos Post-FX"
              description="Gradación cromática de bioma y destellos de impacto en explosiones."
              enabled={postFxOn}
              accentClass="bg-sky-500/20 border-sky-400 text-sky-300"
              onToggle={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, postFxEnabled: !(p.postFxEnabled ?? true) }));
              }}
            />
            <ToggleRow
              icon={<Eye className="h-4 w-4 text-amber-300" />}
              title="Alto Contraste / Daltonismo"
              description="Proyectiles enemigos en magenta con forma de rombo y aliados en azul celeste de alto contraste."
              enabled={profile.colorblindMode ?? false}
              accentClass="bg-amber-500/20 border-amber-400 text-amber-200"
              onToggle={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, colorblindMode: !(p.colorblindMode ?? false) }));
              }}
            />
          </div>
        </section>

        {/* Gameplay Assist, Secondary Ordnance & Haptics */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Combate, Asistencia y Respuesta
          </h3>
          <div className="space-y-2">
            {/* Secondary Weapon Selector */}
            <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Rocket className="h-4 w-4 text-rose-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Arma Secundaria Táctica [E]</div>
                    <div className="text-[11px] text-slate-400">
                      Munición limitada activable con tecla [E], gatillo LT o botón táctil.
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(['missile', 'emp', 'mines', 'napalm'] as SecondaryWeaponKind[]).map((kind) => {
                  const def = SECONDARY_WEAPONS[kind];
                  const active = (profile.secondaryWeapon ?? 'missile') === kind;
                  return (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => {
                        hapticsEngine.uiTap();
                        onUpdateProfile((p) => ({ ...p, secondaryWeapon: kind }));
                      }}
                      className={`bevel-btn p-2.5 text-left transition-colors ${
                        active
                          ? 'bg-rose-500/20 border-rose-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span>{def.name}</span>
                        <span className="font-tabular text-[10px] text-amber-300">
                          {def.maxAmmo} cargas
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">{def.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Solo AI Wingman */}
            <ToggleRow
              icon={<Bot className="h-4 w-4 text-sky-400" />}
              title="Tanque Escolta IA en Solitario"
              description="Despliega un tanque aliado autónomo que patrulla, ataca hostiles y te cubre en modos 1P."
              enabled={profile.soloWingmanEnabled ?? false}
              accentClass="bg-sky-500/20 border-sky-400 text-sky-200"
              onToggle={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({
                  ...p,
                  soloWingmanEnabled: !(p.soloWingmanEnabled ?? false),
                }));
              }}
            />

            {/* Custom Tactical Crosshair */}
            <div className="border border-slate-800 bg-[#0D121A] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Crosshair className="h-4 w-4 text-amber-400 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-white">Mira y Cursor Táctico</div>
                    <div className="text-[11px] text-slate-400">
                      Personaliza el estilo y color del puntero proyectado sobre la arena.
                    </div>
                  </div>
                </div>
                {/* Live SVG Preview */}
                {(() => {
                  const style: CrosshairStyle = profile.crosshair?.style ?? 'tactical';
                  const color = profile.crosshair?.color ?? '#FACC15';
                  return (
                    <div className="h-11 w-11 border border-slate-700 bg-[#070B12] flex items-center justify-center shrink-0">
                      <svg viewBox="0 0 36 36" className="h-8 w-8" aria-hidden="true">
                        {style === 'tactical' && (
                          <g stroke={color} strokeWidth="2" fill="none">
                            <line x1="18" y1="4" x2="18" y2="12" />
                            <line x1="18" y1="24" x2="18" y2="32" />
                            <line x1="4" y1="18" x2="12" y2="18" />
                            <line x1="24" y1="18" x2="32" y2="18" />
                            <circle cx="18" cy="18" r="2" fill={color} />
                          </g>
                        )}
                        {style === 'dot' && (
                          <g stroke={color} strokeWidth="1.8" fill="none">
                            <circle cx="18" cy="18" r="9" strokeOpacity="0.45" />
                            <circle cx="18" cy="18" r="3" fill={color} />
                          </g>
                        )}
                        {style === 'chevron' && (
                          <g stroke={color} strokeWidth="2" fill="none">
                            <polyline points="8,14 18,6 28,14" />
                            <polyline points="8,22 18,30 28,22" />
                            <circle cx="18" cy="18" r="2" fill={color} />
                          </g>
                        )}
                        {style === 'ring' && (
                          <g stroke={color} strokeWidth="2" fill="none">
                            <circle cx="18" cy="18" r="10" />
                            <line x1="18" y1="5" x2="18" y2="9" />
                            <line x1="18" y1="27" x2="18" y2="31" />
                            <line x1="5" y1="18" x2="9" y2="18" />
                            <line x1="27" y1="18" x2="31" y2="18" />
                            <circle cx="18" cy="18" r="2" fill={color} />
                          </g>
                        )}
                      </svg>
                    </div>
                  );
                })()}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {CROSSHAIR_STYLES.map((st) => {
                  const active = (profile.crosshair?.style ?? 'tactical') === st.id;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        hapticsEngine.uiTap();
                        onUpdateProfile((p) => ({
                          ...p,
                          crosshair: {
                            style: st.id,
                            color: p.crosshair?.color ?? '#FACC15',
                          },
                        }));
                      }}
                      className={`bevel-btn px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-[11px] text-slate-400 mr-1">Color de mira:</span>
                {CROSSHAIR_COLORS.map((col) => {
                  const active = (profile.crosshair?.color ?? '#FACC15') === col.hex;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        hapticsEngine.uiTap();
                        onUpdateProfile((p) => ({
                          ...p,
                          crosshair: {
                            style: p.crosshair?.style ?? 'tactical',
                            color: col.hex,
                          },
                        }));
                      }}
                      className={`bevel-btn px-2.5 py-1 text-[11px] font-semibold flex items-center gap-1.5 ${
                        active
                          ? 'bg-slate-800 border-white text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 border border-black/60"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <ToggleRow
              icon={<Crosshair className="h-4 w-4 text-emerald-400" />}
              title="Auto-Aim (Apuntado Automático)"
              description="Fija automáticamente la torreta hacia el objetivo enemigo más cercano (atajo [T] en partida)."
              enabled={autoAimOn}
              accentClass="bg-emerald-500/20 border-emerald-400 text-emerald-300"
              onToggle={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({
                  ...p,
                  autoAimEnabled: !(p.autoAimEnabled ?? false),
                }));
              }}
            />
            <ToggleRow
              icon={<Vibrate className="h-4 w-4 text-emerald-400" />}
              title="Respuesta Háptica y Vibración"
              description="Vibración en mandos compatibles y dispositivos móviles al impactar o saltar."
              enabled={hapticsOn}
              accentClass="bg-emerald-500/20 border-emerald-400 text-emerald-300"
              onToggle={() => {
                const next = !hapticsOn;
                hapticsEngine.setEnabled(next);
                if (next) hapticsEngine.uiTap();
                onUpdateProfile((p) => ({ ...p, hapticsEnabled: next }));
              }}
            />
          </div>
        </section>

          </div>
        )}
      </div>
    </div>
  );
}
