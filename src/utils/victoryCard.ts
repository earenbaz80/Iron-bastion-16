import { DIFFICULTY_META, MODE_LABELS } from '../data/constants';
import { Difficulty, GameMode, MatchSummary } from '../types/game';

export interface MatchCardParams {
  victory: boolean;
  mode: GameMode;
  difficulty: Difficulty;
  score: number;
  sector: number;
  kills: number;
  scrapEarned: number;
  winnerCallsign?: string;
  matchSummary?: MatchSummary;
}

export function renderMatchCardCanvas(params: MatchCardParams): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 840;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const accent = params.victory ? '#FACC15' : '#F43F5E';
  const accentSoft = params.victory ? 'rgba(250, 204, 21, 0.16)' : 'rgba(244, 63, 94, 0.16)';

  // Base steel background
  const bg = ctx.createLinearGradient(0, 0, 0, 480);
  bg.addColorStop(0, '#090D16');
  bg.addColorStop(0.55, '#111827');
  bg.addColorStop(1, '#070A11');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 840, 480);

  // Subtle tactical grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 24; x < 840; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 480);
    ctx.stroke();
  }
  for (let y = 24; y < 480; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(840, y);
    ctx.stroke();
  }

  // Outer pixel frame
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 804, 444);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, 788, 428);

  // Corner rivets
  ctx.fillStyle = accent;
  for (const [rx, ry] of [
    [32, 32],
    [802, 32],
    [32, 442],
    [802, 442],
  ]) {
    ctx.fillRect(rx, ry, 6, 6);
  }

  // Header band
  ctx.fillStyle = accentSoft;
  ctx.fillRect(36, 36, 768, 92);
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('IRON BASTION 16  ·  REPORTE TÁCTICO', 54, 62);

  ctx.fillStyle = accent;
  ctx.font = 'bold 42px monospace';
  ctx.fillText(params.victory ? 'VICTORIA TÁCTICA' : 'OPERACIÓN FALLIDA', 54, 110);

  const diffLabel = DIFFICULTY_META[params.difficulty]?.name ?? params.difficulty.toUpperCase();
  const modeLabel = MODE_LABELS[params.mode] ?? params.mode.toUpperCase();
  ctx.fillStyle = '#94A3B8';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(modeLabel.toUpperCase(), 786, 66);
  ctx.fillStyle = '#38BDF8';
  ctx.fillText(`DIFICULTAD: ${diffLabel.toUpperCase()}`, 786, 90);
  if (params.winnerCallsign) {
    ctx.fillStyle = '#FDE047';
    ctx.fillText(`GANADOR: ${params.winnerCallsign}`, 786, 114);
  }
  ctx.textAlign = 'left';

  // Stat boxes
  const stats = [
    { label: 'PUNTUACIÓN', value: params.score.toLocaleString('es-ES'), color: '#FACC15' },
    { label: 'SECTOR', value: `S-${String(params.sector).padStart(2, '0')}`, color: '#38BDF8' },
    { label: 'BAJAS', value: String(params.kills), color: '#FB7185' },
    { label: 'CHATARRA', value: `+${params.scrapEarned}`, color: '#34D399' },
  ];

  stats.forEach((st, idx) => {
    const bx = 36 + idx * 195;
    const by = 148;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(bx, by, 183, 86);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(bx, by, 183, 86);
    ctx.fillStyle = st.color;
    ctx.fillRect(bx, by, 183, 4);

    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(st.label, bx + 14, by + 28);

    ctx.fillStyle = st.color;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(st.value, bx + 14, by + 68);
  });

  // Squad / MVP report table
  ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.fillRect(36, 254, 768, 166);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 254, 768, 166);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('RESUMEN DE ESCUADRA / PILOTOS', 54, 280);

  const players = params.matchSummary?.players ?? [];
  if (players.length > 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('PILOTO', 54, 304);
    ctx.fillText('BAJAS', 320, 304);
    ctx.fillText('DAÑO', 410, 304);
    ctx.fillText('FLANCO/RET.', 515, 304);
    ctx.fillText('RESCATES', 660, 304);

    players.slice(0, 4).forEach((p, i) => {
      const ry = 330 + i * 24;
      if (p.isMvp) {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
        ctx.fillRect(46, ry - 16, 748, 22);
      }
      ctx.fillStyle = p.isMvp ? '#FACC15' : '#E2E8F0';
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`${p.isMvp ? '★ ' : ''}${p.callsign}`, 54, ry);
      ctx.fillStyle = '#FB7185';
      ctx.fillText(String(p.kills), 320, ry);
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(String(Math.round(p.damageDealt)), 410, ry);
      ctx.fillStyle = '#F59E0B';
      ctx.fillText(`${p.flankCrits} / ${p.rearCrits}`, 515, ry);
      ctx.fillStyle = '#34D399';
      ctx.fillText(String(p.revives), 660, ry);
    });
  } else {
    ctx.fillStyle = '#64748B';
    ctx.font = '14px monospace';
    ctx.fillText('Combate completado · Datos tácticos registrados.', 54, 340);
  }

  // Footer
  ctx.fillStyle = '#64748B';
  ctx.font = '12px monospace';
  const dateStr = new Date().toLocaleDateString('es-ES');
  ctx.fillText(`FECHA: ${dateStr}`, 54, 442);
  ctx.textAlign = 'right';
  ctx.fillText('IRON BASTION 16 · ARCADE EDITION', 786, 442);

  return canvas;
}

export function downloadMatchCardPng(params: MatchCardParams): boolean {
  if (typeof document === 'undefined') return false;
  const canvas = renderMatchCardCanvas(params);
  try {
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `iron-bastion-16-${params.victory ? 'victoria' : 'reporte'}-s${params.sector}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}
