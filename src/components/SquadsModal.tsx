import { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Crown,
  LogOut,
  Pencil,
  PlusSquare,
  RefreshCw,
  Share2,
  Shield,
  Trophy,
  UserPlus,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  createSquad,
  fetchMySquad,
  fetchSquadLeaderboard,
  joinSquadByCode,
  kickSquadMember,
  leaveSquad,
  transferSquadLeadership,
  updateSquadDetails,
} from '../services/apiClient';
import { SquadDetails, SquadMembership, UserProfile } from '../types/game';

interface SquadsModalProps {
  profile: UserProfile;
  onUpdateProfile: (updater: (prev: UserProfile) => UserProfile) => void;
  onClose: () => void;
}

type SquadTab = 'my_squad' | 'ranking';

const EMBLEM_COLORS = [
  { hex: '#F59E0B', name: 'Ámbar' },
  { hex: '#38BDF8', name: 'Cobalto' },
  { hex: '#10B981', name: 'Esmeralda' },
  { hex: '#F43F5E', name: 'Carmesí' },
  { hex: '#A78BFA', name: 'Violeta' },
  { hex: '#FB923C', name: 'Forja' },
];

function toMembership(sq: SquadDetails): SquadMembership {
  return {
    id: sq.id,
    name: sq.name,
    tag: sq.tag,
    inviteCode: sq.inviteCode ?? '',
    emblemColor: sq.emblemColor,
  };
}

export function SquadsModal({ profile, onUpdateProfile, onClose }: SquadsModalProps) {
  const [activeTab, setActiveTab] = useState<SquadTab>('my_squad');
  const [mySquad, setMySquad] = useState<SquadDetails | null>(null);
  const [ranking, setRanking] = useState<SquadDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'invite' | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);

  // Leader management state
  const [editingSquad, setEditingSquad] = useState(false);
  const [editMotto, setEditMotto] = useState('');
  const [editColor, setEditColor] = useState(EMBLEM_COLORS[0].hex);
  const [pendingAction, setPendingAction] = useState<{
    type: 'kick' | 'transfer';
    memberId: string;
    callsign: string;
  } | null>(null);

  // Create form
  const [newName, setNewName] = useState('');
  const [newTag, setNewTag] = useState('');
  const [newMotto, setNewMotto] = useState('');
  const [emblemColor, setEmblemColor] = useState(EMBLEM_COLORS[0].hex);

  // Join form
  const [joinCode, setJoinCode] = useState('');

  const memberId = profile.memberId ?? '';
  const callsign = profile.players[0]?.callsign || 'PILOTO-1';
  const currentSquadId = profile.squad?.id ?? null;

  const refreshData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mine, board] = await Promise.all([
        memberId ? fetchMySquad(memberId, callsign) : Promise.resolve(null),
        fetchSquadLeaderboard(),
      ]);
      setMySquad(mine);
      setRanking(board);

      if (mine) {
        onUpdateProfile((prev) => ({
          ...prev,
          squad: toMembership(mine),
        }));
      } else if (currentSquadId) {
        onUpdateProfile((prev) => ({
          ...prev,
          squad: null,
        }));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al conectar con los escuadrones.');
    } finally {
      setLoading(false);
    }
  }, [memberId, callsign, currentSquadId, onUpdateProfile]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const created = await createSquad({
        name: newName,
        tag: newTag,
        motto: newMotto,
        emblemColor,
        memberId,
        callsign,
      });
      setMySquad(created);
      onUpdateProfile((prev) => ({ ...prev, squad: toMembership(created) }));
      setNewName('');
      setNewTag('');
      setNewMotto('');
      setStatusMsg(
        `Escuadrón [${created.tag}] creado. Comparte el código ${created.inviteCode} para invitar amigos.`
      );
      const board = await fetchSquadLeaderboard();
      setRanking(board);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo crear el escuadrón.');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMsg(null);
    const upper = joinCode.trim().toUpperCase();
    const extracted = upper.match(/SQ16-[A-Z0-9]{4}-[A-Z0-9]{4}/)?.[0] ?? upper;
    if (!/^SQ16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(extracted)) {
      setError('Introduce un código válido con formato SQ16-XXXX-XXXX.');
      return;
    }
    setBusy(true);
    try {
      const joined = await joinSquadByCode({
        inviteCode: extracted,
        memberId,
        callsign,
      });
      setMySquad(joined);
      onUpdateProfile((prev) => ({ ...prev, squad: toMembership(joined) }));
      setJoinCode('');
      setStatusMsg(`Te has unido al escuadrón [${joined.tag}] ${joined.name}.`);
      const board = await fetchSquadLeaderboard();
      setRanking(board);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo unir con ese código.');
    } finally {
      setBusy(false);
    }
  };

  const handleLeave = async () => {
    if (!confirmLeave) {
      setConfirmLeave(true);
      return;
    }
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      await leaveSquad(memberId);
      setMySquad(null);
      setConfirmLeave(false);
      onUpdateProfile((prev) => ({ ...prev, squad: null }));
      setStatusMsg('Has abandonado el escuadrón.');
      const board = await fetchSquadLeaderboard();
      setRanking(board);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo abandonar el escuadrón.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = (type: 'code' | 'invite') => {
    if (!mySquad?.inviteCode) return;
    const text =
      type === 'code'
        ? mySquad.inviteCode
        : `Únete a mi escuadrón [${mySquad.tag}] ${mySquad.name} en IRON BASTION 16. Código de invitación: ${mySquad.inviteCode}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedType(type);
    window.setTimeout(() => setCopiedType(null), 2000);
  };

  const isLeader = Boolean(
    mySquad &&
      (typeof mySquad.isLeader === 'boolean'
        ? mySquad.isLeader
        : mySquad.leaderMemberId
          ? mySquad.leaderMemberId === memberId
          : false)
  );

  const openSquadEditor = () => {
    if (!mySquad) return;
    setEditMotto(mySquad.motto);
    setEditColor(mySquad.emblemColor);
    setEditingSquad(true);
    setError(null);
    setStatusMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mySquad) return;
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      const updated = await updateSquadDetails({
        squadId: mySquad.id,
        memberId,
        motto: editMotto,
        emblemColor: editColor,
      });
      setMySquad(updated);
      onUpdateProfile((prev) => ({ ...prev, squad: toMembership(updated) }));
      setEditingSquad(false);
      setStatusMsg('Configuración del escuadrón actualizada.');
      const board = await fetchSquadLeaderboard();
      setRanking(board);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar los cambios.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmMemberAction = async () => {
    if (!mySquad || !pendingAction) return;
    setBusy(true);
    setError(null);
    setStatusMsg(null);
    try {
      if (pendingAction.type === 'kick') {
        const updated = await kickSquadMember({
          squadId: mySquad.id,
          leaderMemberId: memberId,
          targetMemberId: pendingAction.memberId,
        });
        setMySquad(updated);
        setStatusMsg(`${pendingAction.callsign} ha sido expulsado del escuadrón.`);
      } else {
        const updated = await transferSquadLeadership({
          squadId: mySquad.id,
          leaderMemberId: memberId,
          targetMemberId: pendingAction.memberId,
        });
        setMySquad(updated);
        setStatusMsg(`Liderazgo transferido a ${pendingAction.callsign}.`);
      }
      setPendingAction(null);
      const board = await fetchSquadLeaderboard();
      setRanking(board);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-4 overflow-hidden">
      <div className="bastion-panel w-full max-w-6xl max-h-[92dvh] flex flex-col overflow-hidden text-cyan-50">
        <div className="bastion-nameplate shrink-0 px-5 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Users className="h-5 w-5 text-cyan-300 shrink-0" />
            <h2 className="font-tactical font-bold uppercase tracking-[0.16em] text-base sm:text-lg text-white">Escuadrones y Clanes</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshData}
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
        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Secciones de escuadrones"
          className="flex flex-wrap items-center gap-1.5 bg-[#0A0E15] border border-cyan-400/30 p-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'my_squad'}
            onClick={() => setActiveTab('my_squad')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'my_squad'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Shield className="h-3.5 w-3.5" />
            {mySquad ? `Mi Escuadrón [${mySquad.tag}]` : 'Crear o Unirse'}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ranking'}
            onClick={() => setActiveTab('ranking')}
            className={`px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 ${
              activeTab === 'ranking'
                ? 'bg-amber-500 text-slate-950'
                : 'text-cyan-100/85 hover:bg-[#093645]/80 hover:text-white'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            <span className="font-tabular">
              Clasificación Acumulada ({ranking.length})
            </span>
          </button>
        </div>

        {statusMsg && (
          <div className="mt-4 border border-emerald-500/60 bg-emerald-950/30 px-3.5 py-2 text-xs text-emerald-300">
            {statusMsg}
          </div>
        )}
        {error && (
          <div className="mt-4 border border-red-500/60 bg-red-950/35 px-3.5 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-cyan-200/70">
            Sincronizando red de escuadrones...
          </div>
        ) : activeTab === 'my_squad' ? (
          mySquad ? (
            <div className="mt-5 space-y-5">
              {/* Squad Identity & Accumulated Stats */}
              <div className="border border-cyan-400/30 bg-[#05212b]/90 p-4 space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className="h-12 w-12 shrink-0 border-2 flex items-center justify-center font-pixel text-[10px] text-slate-950 font-bold shadow-[0_2px_12px_rgba(0,0,0,0.45)]"
                      style={{
                        backgroundColor: mySquad.emblemColor,
                        borderColor: '#E2E8F0',
                      }}
                    >
                      {mySquad.tag}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-white">{mySquad.name}</h3>
                        <span className="border border-amber-500/50 bg-amber-500/10 px-2 py-0.5 text-[11px] font-tabular font-bold text-amber-300">
                          Rango #{mySquad.rank ?? '-'}
                        </span>
                        {isLeader && (
                          <button
                            type="button"
                            onClick={() => (editingSquad ? setEditingSquad(false) : openSquadEditor())}
                            className="border border-cyan-400/40 bg-[#05232e] hover:bg-[#093645] px-2 py-0.5 text-[11px] text-cyan-100 flex items-center gap-1"
                          >
                            <Pencil className="h-3 w-3 text-amber-400" />
                            {editingSquad ? 'Cancelar edición' : 'Editar lema/color'}
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-cyan-100/85 mt-0.5">{mySquad.motto}</p>
                      <div className="text-[11px] text-cyan-200/70 mt-1 font-tabular flex flex-wrap items-center gap-x-2">
                        <span>
                          Líder: <span className="text-amber-300 font-semibold">{mySquad.leaderCallsign}</span>
                        </span>
                        <span>·</span>
                        <span>
                          Miembros: <span className="text-cyan-100">{mySquad.memberCount}/20</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5 shrink-0">
                    <div className="border border-cyan-400/30 bg-[#041d26] px-3 py-2 text-right">
                      <div className="text-[11px] text-cyan-200/70">Puntos totales</div>
                      <div className="font-tabular text-sm font-bold text-amber-400">
                        {mySquad.totalScore.toLocaleString('es-ES')}
                      </div>
                    </div>
                    <div className="border border-cyan-400/30 bg-[#041d26] px-3 py-2 text-right">
                      <div className="text-[11px] text-cyan-200/70">Bajas</div>
                      <div className="font-tabular text-sm font-bold text-white">
                        {mySquad.totalKills.toLocaleString('es-ES')}
                      </div>
                    </div>
                    <div className="border border-cyan-400/30 bg-[#041d26] px-3 py-2 text-right">
                      <div className="text-[11px] text-cyan-200/70">Partidas</div>
                      <div className="font-tabular text-sm font-bold text-sky-300">
                        {mySquad.totalRuns.toLocaleString('es-ES')}
                      </div>
                    </div>
                  </div>
                </div>

                {isLeader && editingSquad && (
                  <form
                    onSubmit={handleSaveEdit}
                    className="border-t border-cyan-400/30 pt-3 flex flex-col sm:flex-row sm:items-end gap-3"
                  >
                    <div className="flex-1">
                      <label className="block text-[11px] text-cyan-100/85 mb-1">
                        Nuevo lema del escuadrón
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={editMotto}
                        onChange={(e) => setEditMotto(e.target.value)}
                        className="w-full border border-cyan-400/40 bg-[#041d26] px-3 py-1.5 text-xs text-white focus:border-cyan-300 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-cyan-100/85 mb-1">Color</label>
                      <div className="flex items-center gap-1.5">
                        {EMBLEM_COLORS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setEditColor(c.hex)}
                            title={c.name}
                            aria-label={c.name}
                            className={`h-7 w-7 border-2 transition-transform ${
                              editColor === c.hex
                                ? 'border-white scale-110'
                                : 'border-cyan-400/40 opacity-75 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="bevel-btn bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 disabled:opacity-50"
                    >
                      Guardar cambios
                    </button>
                  </form>
                )}
              </div>

              {/* Invite Friends Bar */}
              <div className="border border-amber-500/40 bg-[#12161E] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Share2 className="h-3.5 w-3.5" />
                    Invitar amigos mediante código único
                  </div>
                  <p className="text-xs text-cyan-200/70 mt-0.5">
                    Todas las partidas completadas por los miembros suman automáticamente a la
                    clasificación acumulada del escuadrón.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="border border-cyan-400/40 bg-[#041d26] px-3 py-2 font-pixel text-xs text-sky-300 tracking-wider select-all">
                    {mySquad.inviteCode}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy('code')}
                    className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-3 py-2 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedType === 'code' ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-cyan-100/85" />
                    )}
                    {copiedType === 'code' ? 'Copiado' : 'Copiar código'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('invite')}
                    className="bevel-btn bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] px-3 py-2 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    {copiedType === 'invite' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Share2 className="h-3.5 w-3.5" />
                    )}
                    {copiedType === 'invite' ? 'Invitación copiada' : 'Copiar invitación'}
                  </button>
                </div>
              </div>

              {/* Members Contribution Roster */}
              <div className="border border-cyan-400/30 bg-[#05212b]/90 overflow-x-auto">
                <div className="px-4 py-2.5 border-b border-cyan-400/30 bg-[#041d26] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    Miembros del escuadrón ({mySquad.members?.length ?? mySquad.memberCount})
                  </span>
                  <span className="text-[11px] text-cyan-200/70">
                    {isLeader
                      ? 'Gestión de liderazgo activa: puedes ascender o expulsar miembros'
                      : 'Aportación acumulada por piloto'}
                  </span>
                </div>

                {pendingAction && (
                  <div className="px-4 py-2.5 border-b border-amber-500/40 bg-amber-950/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-amber-200">
                      {pendingAction.type === 'kick'
                        ? `¿Expulsar a ${pendingAction.callsign} del escuadrón?`
                        : `¿Transferir el liderazgo del escuadrón a ${pendingAction.callsign}?`}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setPendingAction(null)}
                        className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-2.5 py-1 text-xs text-cyan-100"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={handleConfirmMemberAction}
                        className={`bevel-btn px-2.5 py-1 text-xs font-bold ${
                          pendingAction.type === 'kick'
                            ? 'bg-red-600 hover:bg-red-500 border-red-400 text-white'
                            : 'bg-amber-500 hover:bg-amber-400 border-amber-300 text-slate-950'
                        }`}
                      >
                        Confirmar
                      </button>
                    </div>
                  </div>
                )}

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-cyan-400/30 text-cyan-200/70 bg-[#041d26]/75">
                    <tr>
                      <th className="py-2 px-3 font-semibold">#</th>
                      <th className="py-2 px-3 font-semibold">Piloto</th>
                      <th className="py-2 px-3 font-semibold">Rol</th>
                      <th className="py-2 px-3 font-semibold text-right">Partidas</th>
                      <th className="py-2 px-3 font-semibold text-right">Bajas</th>
                      <th className="py-2 px-3 font-semibold text-right">Puntos aportados</th>
                      {isLeader && (
                        <th className="py-2 px-3 font-semibold text-right">Acciones</th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {(mySquad.members ?? []).map((m, idx) => {
                      const isMe = Boolean(m.isSelf ?? m.memberId === memberId);
                      const memberIsLeader =
                        m.role === 'leader' ||
                        (mySquad.leaderMemberId
                          ? m.memberId === mySquad.leaderMemberId
                          : idx === 0);
                      return (
                        <tr
                          key={m.memberId}
                          className={isMe ? 'bg-amber-500/10' : 'hover:bg-[#093645]/35'}
                        >
                          <td className="py-2 px-3 font-tabular text-cyan-200/70">{idx + 1}</td>
                          <td className="py-2 px-3 font-bold text-white">
                            {m.callsign}
                            {isMe && (
                              <span className="ml-2 text-[11px] font-semibold text-amber-300">
                                (Tú)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3">
                            {memberIsLeader ? (
                              <span className="inline-flex items-center gap-1 border border-amber-500/50 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                <Crown className="h-3 w-3" />
                                Líder
                              </span>
                            ) : (
                              <span className="text-[11px] text-cyan-200/70">Miembro</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-tabular text-cyan-100/85">
                            {m.runsCount}
                          </td>
                          <td className="py-2 px-3 text-right font-tabular text-cyan-100">
                            {m.contributedKills.toLocaleString('es-ES')}
                          </td>
                          <td className="py-2 px-3 text-right font-tabular font-bold text-amber-400">
                            {m.contributedScore.toLocaleString('es-ES')}
                          </td>
                          {isLeader && (
                            <td className="py-2 px-3 text-right">
                              {!isMe && !memberIsLeader ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      setPendingAction({
                                        type: 'transfer',
                                        memberId: m.memberId,
                                        callsign: m.callsign,
                                      })
                                    }
                                    title="Transferir liderazgo"
                                    className="border border-amber-500/40 bg-[#05232e] hover:bg-amber-500/20 px-2 py-1 text-[11px] text-amber-300 inline-flex items-center gap-1"
                                  >
                                    <Crown className="h-3 w-3" />
                                    Líder
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() =>
                                      setPendingAction({
                                        type: 'kick',
                                        memberId: m.memberId,
                                        callsign: m.callsign,
                                      })
                                    }
                                    title="Expulsar miembro"
                                    className="border border-red-500/40 bg-[#05232e] hover:bg-red-950/60 px-2 py-1 text-[11px] text-red-300 inline-flex items-center gap-1"
                                  >
                                    <UserX className="h-3 w-3" />
                                    Expulsar
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[11px] text-cyan-200/35">—</span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Leave Squad */}
              <div className="flex items-center justify-end gap-2">
                {confirmLeave && (
                  <button
                    type="button"
                    onClick={() => setConfirmLeave(false)}
                    className="bevel-btn bg-[#072e3b] hover:bg-[#0b4355] px-3 py-1.5 text-xs text-cyan-100/85"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleLeave}
                  className={`bevel-btn px-3.5 py-1.5 text-xs font-semibold flex items-center gap-1.5 ${
                    confirmLeave
                      ? 'bg-red-600 hover:bg-red-500 border-red-400 text-white'
                      : 'bg-[#05232e] hover:bg-red-950/60 border-cyan-400/40 text-red-300'
                  }`}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {confirmLeave ? 'Confirmar salida del escuadrón' : 'Abandonar Escuadrón'}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Create Squad Form */}
              <form
                onSubmit={handleCreate}
                className="border border-cyan-400/30 bg-[#05212b]/90 p-4 space-y-3.5"
              >
                <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-cyan-400/30 pb-2.5">
                  <PlusSquare className="h-4 w-4 text-amber-400" />
                  <span>Crear Nuevo Escuadrón</span>
                </div>

                <div>
                  <label className="block text-xs text-cyan-100/85 mb-1">
                    Nombre del escuadrón
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    placeholder="Ej. Blindados Alfa"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full border border-cyan-400/40 bg-[#041d26] px-3 py-2 text-xs text-white focus:border-cyan-300 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-cyan-100/85 mb-1">
                      Etiqueta [TAG] (2–4 letras)
                    </label>
                    <input
                      type="text"
                      required
                      minLength={2}
                      maxLength={4}
                      placeholder="ALFA"
                      value={newTag}
                      onChange={(e) =>
                        setNewTag(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                      }
                      className="w-full border border-cyan-400/40 bg-[#041d26] px-3 py-2 font-tabular text-xs text-amber-300 uppercase focus:border-cyan-300 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-cyan-100/85 mb-1">Color de emblema</label>
                    <div className="flex items-center gap-1.5 pt-1">
                      {EMBLEM_COLORS.map((c) => (
                        <button
                          key={c.hex}
                          type="button"
                          onClick={() => setEmblemColor(c.hex)}
                          title={c.name}
                          aria-label={c.name}
                          className={`h-7 w-7 border-2 transition-transform ${
                            emblemColor === c.hex
                              ? 'border-white scale-110'
                              : 'border-cyan-400/40 opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-cyan-100/85 mb-1">
                    Lema del escuadrón (opcional)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    placeholder="Acero y fuego en cada sector."
                    value={newMotto}
                    onChange={(e) => setNewMotto(e.target.value)}
                    className="w-full border border-cyan-400/40 bg-[#041d26] px-3 py-2 text-xs text-white focus:border-cyan-300 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="bevel-btn w-full bg-gradient-to-b from-emerald-400 to-emerald-600 hover:brightness-110 text-slate-950 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.32)] py-2.5 text-xs font-bold disabled:opacity-50"
                >
                  Fundar Escuadrón y Generar Código
                </button>
              </form>

              {/* Join Squad via Unique Code */}
              <form
                onSubmit={handleJoin}
                className="border border-cyan-400/30 bg-[#05212b]/90 p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-white border-b border-cyan-400/30 pb-2.5">
                    <UserPlus className="h-4 w-4 text-sky-400" />
                    <span>Unirse con Código de Invitación</span>
                  </div>

                  <p className="text-xs leading-relaxed text-cyan-100/85">
                    Si un amigo ya fundó un escuadrón, introduce su código único para sumarte al
                    equipo. Todas tus bajas y puntuaciones en Campaña, Co-op, Versus o Time Attack
                    sumarán puntos acumulados para tu escuadrón.
                  </p>

                  <div>
                    <label className="block text-xs text-cyan-100/85 mb-1">
                      Código de escuadrón
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="SQ16-XXXX-XXXX"
                      value={joinCode}
                      onChange={(e) => {
                        const raw = e.target.value.toUpperCase();
                        const match = raw.match(/SQ16-[A-Z0-9]{4}-[A-Z0-9]{4}/);
                        setJoinCode(match ? match[0] : raw);
                      }}
                      className="w-full border border-cyan-400/40 bg-[#041d26] px-3 py-2.5 font-pixel text-xs text-sky-300 tracking-wider uppercase focus:border-cyan-300 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="bevel-btn w-full bg-sky-600 hover:bg-sky-500 text-white border-sky-400 py-2.5 text-xs font-bold disabled:opacity-50"
                >
                  Unirse al Escuadrón
                </button>
              </form>
            </div>
          )
        ) : (
          /* Accumulated Squad Ranking Tab */
          <div className="mt-5 border border-cyan-400/30 bg-[#05212b]/90 overflow-x-auto max-h-[58vh]">
            {ranking.length === 0 ? (
              <div className="py-12 text-center text-sm text-cyan-200/70">
                Todavía no hay escuadrones registrados. Crea el primero e invita a tus amigos.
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
                  {ranking.map((sq, idx) => {
                    const isMine = mySquad?.id === sq.id || profile.squad?.id === sq.id;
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
        )}
        </div>
      </div>
    </div>
  );
}
