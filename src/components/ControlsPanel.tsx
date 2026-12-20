import { useEffect, useState } from 'react';
import { Crosshair, Gamepad2, Keyboard, Mouse, RotateCcw } from 'lucide-react';
import { DEFAULT_BINDINGS, formatKeyCode, PLAYER_COLORS } from '../data/constants';
import { ControlScheme, KeyBindings, UserProfile } from '../types/game';
import { hapticsEngine } from '../utils/haptics';

interface ControlsPanelProps {
  profile: UserProfile;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
}

const BINDING_LABELS: { key: keyof KeyBindings; label: string }[] = [
  { key: 'up', label: 'Arriba' },
  { key: 'down', label: 'Abajo' },
  { key: 'left', label: 'Izquierda' },
  { key: 'right', label: 'Derecha' },
  { key: 'shoot', label: 'Disparar' },
  { key: 'jump', label: 'Saltar (Eje Z)' },
  { key: 'aimLeft', label: 'Rotar Torreta Izq' },
  { key: 'aimRight', label: 'Rotar Torreta Der' },
];

export function ControlsPanel({ profile, onUpdateProfile }: ControlsPanelProps) {
  const [selectedSlot, setSelectedSlot] = useState(0);
  const [listeningField, setListeningField] = useState<keyof KeyBindings | null>(null);
  const [conflictMsg, setConflictMsg] = useState<string | null>(null);
  const [connectedPads, setConnectedPads] = useState<{ index: number; id: string }[]>([]);

  useEffect(() => {
    const pollPads = () => {
      const gps = navigator.getGamepads ? navigator.getGamepads() : [];
      const list: { index: number; id: string }[] = [];
      for (let i = 0; i < gps.length; i++) {
        const g = gps[i];
        if (g && g.connected) {
          list.push({ index: g.index, id: g.id });
        }
      }
      setConnectedPads(list);
    };
    pollPads();
    const id = window.setInterval(pollPads, 600);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!listeningField) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningField(null);
        return;
      }

      for (let i = 0; i < profile.players.length; i++) {
        const p = profile.players[i];
        for (const [k, boundCode] of Object.entries(p.bindings)) {
          if (i === selectedSlot && k === listeningField) continue;
          if (boundCode === e.code) {
            setConflictMsg(
              `Conflicto: ${formatKeyCode(e.code)} ya está asignada a P${i + 1} (${
                BINDING_LABELS.find((b) => b.key === k)?.label ?? k
              }).`
            );
            setListeningField(null);
            return;
          }
        }
      }

      setConflictMsg(null);
      onUpdateProfile((prev) => ({
        ...prev,
        players: prev.players.map((p, idx) =>
          idx === selectedSlot
            ? { ...p, bindings: { ...p.bindings, [listeningField]: e.code } }
            : p
        ),
      }));
      setListeningField(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningField, profile.players, selectedSlot, onUpdateProfile]);

  const player = profile.players[selectedSlot];

  const setScheme = (scheme: ControlScheme) => {
    hapticsEngine.uiTap();
    setConflictMsg(null);
    onUpdateProfile((prev) => ({
      ...prev,
      players: prev.players.map((p, idx) =>
        idx === selectedSlot ? { ...p, controlScheme: scheme } : p
      ),
    }));
  };

  const resetDefaults = () => {
    hapticsEngine.uiTap();
    setConflictMsg(null);
    setListeningField(null);
    onUpdateProfile((prev) => ({
      ...prev,
      players: prev.players.map((p, idx) => ({
        ...p,
        bindings: { ...DEFAULT_BINDINGS[idx] },
      })),
    }));
  };

  return (
    <div className="space-y-4">
      {/* Gamepad detection bar */}
      <div className="border border-slate-800 bg-[#0D121A] px-3.5 py-2.5 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
        <span>
          Mandos detectados (Plug-and-Play):{' '}
          <strong className="font-tabular text-white">{connectedPads.length}</strong>
        </span>
        <span className="text-slate-400">
          {connectedPads.length > 0
            ? connectedPads.map((g) => `Mando ${g.index + 1}: ${g.id.slice(0, 24)}`).join(' · ')
            : 'Pulsa cualquier botón de un mando USB/Bluetooth para detectarlo.'}
        </span>
      </div>

      {/* Auto-Aim quick toggle */}
      <div className="border border-slate-800 bg-[#0D121A] px-3.5 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <Crosshair
            className={`h-4 w-4 mt-0.5 shrink-0 ${
              profile.autoAimEnabled ? 'text-emerald-400' : 'text-slate-400'
            }`}
          />
          <div>
            <div className="text-xs font-bold text-white">Apuntado Automático (Auto-Aim)</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Fija la torreta automáticamente hacia el enemigo más cercano. Atajo:{' '}
              <span className="text-slate-200 font-tabular">[T]</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            hapticsEngine.uiTap();
            onUpdateProfile((prev) => ({
              ...prev,
              autoAimEnabled: !(prev.autoAimEnabled ?? false),
            }));
          }}
          className={`bevel-btn px-3 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
            profile.autoAimEnabled
              ? 'bg-emerald-500 text-slate-950 border-emerald-300'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
          }`}
        >
          {profile.autoAimEnabled ? 'ACTIVADO' : 'DESACTIVADO'}
        </button>
      </div>

      {/* Player tabs + reset controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {profile.players.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedSlot(idx);
                setListeningField(null);
                setConflictMsg(null);
              }}
              className={`bevel-btn px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                selectedSlot === idx
                  ? 'bg-amber-500 text-slate-950 border-amber-300'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <span
                className="inline-block h-2 w-2 mr-1.5"
                style={{ backgroundColor: PLAYER_COLORS[idx] }}
              />
              P{idx + 1} · {p.callsign || `PILOTO-${idx + 1}`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={resetDefaults}
          className="bevel-btn bg-slate-900 hover:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Restaurar P1–P4
        </button>
      </div>

      {/* Control Scheme */}
      <div>
        <div className="text-xs font-semibold text-slate-400 mb-2">
          Método de control para P{selectedSlot + 1}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setScheme('keyboard_mouse')}
            className={`bevel-btn p-3 text-left flex items-center gap-2.5 ${
              player.controlScheme === 'keyboard_mouse'
                ? 'bg-slate-800 border-amber-400 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Mouse className="h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-xs font-bold whitespace-nowrap">Teclado + Ratón</div>
              <div className="text-[11px] text-slate-400">Apuntado con cursor</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScheme('keyboard_only')}
            className={`bevel-btn p-3 text-left flex items-center gap-2.5 ${
              player.controlScheme === 'keyboard_only'
                ? 'bg-slate-800 border-amber-400 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Keyboard className="h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-xs font-bold whitespace-nowrap">Solo Teclado</div>
              <div className="text-[11px] text-slate-400">Ideal 2–4 en un teclado</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScheme('gamepad')}
            className={`bevel-btn p-3 text-left flex items-center gap-2.5 ${
              player.controlScheme === 'gamepad'
                ? 'bg-slate-800 border-amber-400 text-white'
                : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Gamepad2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-xs font-bold whitespace-nowrap">Mando (Gamepad)</div>
              <div className="text-[11px] text-slate-400">Sticks y gatillos</div>
            </div>
          </button>
        </div>
      </div>

      {conflictMsg && (
        <div className="border border-red-500/70 bg-red-950/60 px-3.5 py-2 text-xs text-red-200">
          {conflictMsg}
        </div>
      )}

      {player.controlScheme === 'gamepad' ? (
        <div className="border border-slate-800 bg-[#0D121A] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs font-semibold text-slate-300">
              Índice de mando asignado
            </div>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    onUpdateProfile((prev) => ({
                      ...prev,
                      players: prev.players.map((p, pIdx) =>
                        pIdx === selectedSlot ? { ...p, gamepadIndex: idx } : p
                      ),
                    }))
                  }
                  className={`bevel-btn px-3 py-1.5 text-xs font-tabular font-bold ${
                    player.gamepadIndex === idx
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'bg-slate-900 text-slate-300'
                  }`}
                >
                  Mando {idx + 1}
                </button>
              ))}
            </div>
          </div>
          <div className="text-xs text-slate-400">
            Controles de mando: Stick Izquierdo / Cruceta = Mover · Stick Derecho = Apuntar ·
            Gatillo R2 / Botón A = Disparar · Botón B / R1 = Saltar · Botón L1 (o tecla R) = Ataque Aéreo.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {BINDING_LABELS.map((item) => {
            const isListening = listeningField === item.key;
            const disabledForMouse =
              player.controlScheme === 'keyboard_mouse' &&
              (item.key === 'aimLeft' || item.key === 'aimRight');

            return (
              <div
                key={item.key}
                className="flex items-center justify-between border border-slate-800 bg-[#0D121A] px-3.5 py-2.5"
              >
                <span className="text-xs font-semibold text-slate-200">{item.label}</span>
                <button
                  type="button"
                  disabled={disabledForMouse}
                  onClick={() => {
                    setConflictMsg(null);
                    setListeningField(item.key);
                  }}
                  className={`bevel-btn min-w-[116px] px-3 py-1.5 text-xs font-tabular font-bold whitespace-nowrap shrink-0 ${
                    disabledForMouse
                      ? 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
                      : isListening
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                  }`}
                >
                  {disabledForMouse
                    ? 'RATÓN'
                    : isListening
                      ? 'PULSA TECLA...'
                      : formatKeyCode(player.bindings[item.key])}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
