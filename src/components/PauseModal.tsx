import { Camera, Crosshair, Music, Pause, Play, RotateCcw, Sliders, Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getChassisTurretSynergy, RUN_PERKS, SECONDARY_WEAPONS } from '../data/constants';
import { PerkId, UserProfile } from '../types/game';
import { hapticsEngine } from '../utils/haptics';

interface PauseModalProps {
  profile: UserProfile;
  subtitle?: string;
  restartLabel?: string;
  showAutoAim?: boolean;
  activePerks?: PerkId[];
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onOpenSettings?: () => void;
  onOpenPhotoMode?: () => void;
  onResume: () => void;
  onRestart: () => void;
  onExitToMenu: () => void;
}

export function PauseModal({
  profile,
  subtitle = 'Combate suspendido · Música en pausa',
  restartLabel = 'Reiniciar Misión',
  showAutoAim = true,
  activePerks = [],
  onUpdateProfile,
  onOpenSettings,
  onOpenPhotoMode,
  onResume,
  onRestart,
  onExitToMenu,
}: PauseModalProps) {
  const masterPct = Math.round((profile.masterVolume ?? 0.85) * 100);
  const musicPct = Math.round((profile.musicVolume ?? 0.75) * 100);
  const sfxPct = Math.round((profile.sfxVolume ?? 0.85) * 100);
  const autoAimOn = profile.autoAimEnabled ?? false;

  const handleMasterChange = (pct: number) => {
    const vol = Math.max(0, Math.min(1, pct / 100));
    soundEngine.unlock();
    soundEngine.setVolumes({ master: vol });
    onUpdateProfile((prev) => ({ ...prev, masterVolume: vol }));
  };

  const handleMusicVolumeChange = (pct: number) => {
    const vol = Math.max(0, Math.min(1, pct / 100));
    const enabled = vol > 0 ? true : false;
    soundEngine.unlock();
    soundEngine.setSettings(enabled, profile.sfxEnabled, undefined, vol, undefined);
    onUpdateProfile((prev) => ({
      ...prev,
      musicVolume: vol,
      musicEnabled: vol > 0 ? true : false,
    }));
  };

  const handleSfxVolumeChange = (pct: number) => {
    const vol = Math.max(0, Math.min(1, pct / 100));
    const enabled = vol > 0 ? true : false;
    soundEngine.unlock();
    soundEngine.setSettings(profile.musicEnabled, enabled, undefined, undefined, vol);
    onUpdateProfile((prev) => ({
      ...prev,
      sfxVolume: vol,
      sfxEnabled: vol > 0 ? true : false,
    }));
  };

  const handleToggleMusic = () => {
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onUpdateProfile((prev) => {
      const next = !prev.musicEnabled;
      const restoredVol = next && (prev.musicVolume ?? 0) === 0 ? 0.75 : (prev.musicVolume ?? 0.75);
      soundEngine.setSettings(next, prev.sfxEnabled, undefined, restoredVol, undefined);
      return { ...prev, musicEnabled: next, musicVolume: restoredVol };
    });
  };

  const handleToggleSfx = () => {
    soundEngine.unlock();
    hapticsEngine.uiTap();
    onUpdateProfile((prev) => {
      const next = !prev.sfxEnabled;
      const restoredVol = next && (prev.sfxVolume ?? 0) === 0 ? 0.85 : (prev.sfxVolume ?? 0.85);
      soundEngine.setSettings(prev.musicEnabled, next, undefined, undefined, restoredVol);
      return { ...prev, sfxEnabled: next, sfxVolume: restoredVol };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paused-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#021218]/82 p-2 sm:p-4 overflow-hidden"
    >
      <div className="bastion-panel w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden text-center">
        {/* Header Crest */}
        <div className="bastion-nameplate shrink-0 px-6 py-4 space-y-1">
          <div className="flex items-center justify-center gap-2 text-cyan-200">
            <Pause className="h-4 w-4 shrink-0 text-orange-400" />
            <h3 id="paused-modal-title" className="font-tactical font-bold uppercase text-lg tracking-[0.2em] text-white">
              PAUSA TÁCTICA
            </h3>
          </div>
          <p className="text-[11px] text-cyan-200/75">{subtitle}</p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
        {/* Tactical Synergy & Active Perks Summary */}
        {(() => {
          const p1 = profile.players[0];
          const synergy = p1 ? getChassisTurretSynergy(p1.chassis, p1.turret) : null;
          const sec = SECONDARY_WEAPONS[profile.secondaryWeapon ?? 'missile'];
          if (!synergy && activePerks.length === 0 && !sec) return null;
          return (
            <div className="bastion-subpanel p-3 text-left space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold uppercase tracking-wider text-cyan-300/80">
                  Equipo y Perks Activos
                </span>
                {sec && (
                  <span className="text-[10px] font-bold text-orange-300">
                    Sec: {sec.name}
                  </span>
                )}
              </div>
              {synergy && (
                <div className="flex items-center justify-between gap-2 border border-orange-400/50 bg-orange-950/30 px-2 py-1 text-[11px]">
                  <span className="font-bold text-orange-200">Sinergia: {synergy.name}</span>
                  <span className="font-tabular text-amber-300">{synergy.bonusLabel}</span>
                </div>
              )}
              {activePerks.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {activePerks.map((perkId) => {
                    const def = RUN_PERKS.find((pk) => pk.id === perkId);
                    if (!def) return null;
                    return (
                      <span
                        key={perkId}
                        title={def.desc}
                        className="border border-emerald-400/50 bg-emerald-950/40 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200"
                      >
                        {def.name} · {def.shortLabel}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="text-[10px] text-cyan-200/55">
                  Sin perks activos todavía. Supera sectores para elegir mejoras de combate.
                </div>
              )}
            </div>
          );
        })()}

        {/* Volume Adjustment Panel */}
        <div className="bastion-subpanel p-3 text-left space-y-3">
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-cyan-300/80">
            <span>Control de Volumen</span>
            <span className="text-[10px] font-normal text-orange-300/90">Música en pausa</span>
          </div>

          {/* Master Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-cyan-50 font-medium">
                <Volume2 className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
                Volumen Maestro
              </span>
              <span className="font-tabular text-cyan-200 font-bold">{masterPct}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Volumen Maestro"
              value={masterPct}
              onChange={(e) => handleMasterChange(Number(e.target.value))}
              onPointerUp={() => {
                if (profile.sfxEnabled && masterPct > 0) soundEngine.playCountdownTick(false);
              }}
              className="w-full h-1.5 bg-[#083344] accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Music Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs gap-2">
              <button
                type="button"
                onClick={handleToggleMusic}
                className="flex items-center gap-1.5 text-cyan-50 hover:text-white font-medium"
                title={profile.musicEnabled ? 'Silenciar música' : 'Activar música'}
              >
                {profile.musicEnabled ? (
                  <Music className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-cyan-200/40 shrink-0" />
                )}
                <span>Música</span>
              </button>
              <span className="font-tabular text-cyan-200/80">
                {profile.musicEnabled ? `${musicPct}%` : 'Mute'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Volumen de Música"
              value={profile.musicEnabled ? musicPct : 0}
              onChange={(e) => handleMusicVolumeChange(Number(e.target.value))}
              className="w-full h-1.5 bg-[#083344] accent-emerald-400 cursor-pointer"
            />
          </div>

          {/* SFX Volume */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs gap-2">
              <button
                type="button"
                onClick={handleToggleSfx}
                className="flex items-center gap-1.5 text-cyan-50 hover:text-white font-medium"
                title={profile.sfxEnabled ? 'Silenciar efectos' : 'Activar efectos'}
              >
                {profile.sfxEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-orange-400 shrink-0" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-cyan-200/40 shrink-0" />
                )}
                <span>Efectos (SFX)</span>
              </button>
              <span className="font-tabular text-cyan-200/80">
                {profile.sfxEnabled ? `${sfxPct}%` : 'Mute'}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              aria-label="Volumen de Efectos SFX"
              value={profile.sfxEnabled ? sfxPct : 0}
              onChange={(e) => handleSfxVolumeChange(Number(e.target.value))}
              onPointerUp={() => {
                if (sfxPct > 0) soundEngine.playCountdownTick(false);
              }}
              className="w-full h-1.5 bg-[#083344] accent-orange-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={onResume}
            className="bastion-cta-gold w-full py-2.5 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Continuar</span>
          </button>

          {showAutoAim && (
            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onUpdateProfile((p) => ({
                  ...p,
                  autoAimEnabled: !(p.autoAimEnabled ?? false),
                }));
              }}
              className={`bastion-btn w-full py-2 text-xs font-semibold flex items-center justify-center gap-1.5 ${
                autoAimOn
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                  : 'text-cyan-100'
              }`}
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Auto-Aim: {autoAimOn ? 'Activado' : 'Desactivado'}</span>
            </button>
          )}

          {onOpenPhotoMode && (
            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onOpenPhotoMode();
              }}
              className="bastion-btn w-full border-orange-400/60 bg-orange-500/15 hover:bg-orange-500/25 text-orange-200 py-2 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Modo Foto Táctico</span>
            </button>
          )}

          {onOpenSettings && (
            <button
              type="button"
              onClick={() => {
                hapticsEngine.uiTap();
                onOpenSettings();
              }}
              className="bastion-btn w-full border-cyan-400/60 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-100 py-2 text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Configuración y HUD</span>
            </button>
          )}

          <button
            type="button"
            onClick={onRestart}
            className="bastion-btn w-full text-cyan-50 py-2 text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{restartLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              hapticsEngine.uiTap();
              onExitToMenu();
            }}
            className="bastion-btn w-full bg-[#041d26] hover:bg-[#072e3b] text-cyan-200/80 py-2 text-xs font-semibold"
          >
            Volver al Menú
          </button>
        </div>
        </div>
      </div>
    </div>
  );
}
