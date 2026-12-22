import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createDatabase, DbError, sanitizeCallsign } from './server/db';
import {
  isValidMemberId,
  sanitizePlainText,
  sanitizeProfilePayload,
  sanitizeSquadForClient,
} from './server/security';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const SQLITE_FILE = path.join(DATA_DIR, 'iron_bastion.db');
const LEGACY_JSON_FILE = path.join(DATA_DIR, 'iron_bastion_db.json');

function sendRouteError(res: express.Response, err: unknown, fallbackMessage: string) {
  if (err instanceof DbError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(fallbackMessage, err);
  res.status(500).json({ error: fallbackMessage });
}

async function startServer() {
  const db = createDatabase(SQLITE_FILE, LEGACY_JSON_FILE);
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '512kb' }));
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
      res.status(400).json({ error: 'Cuerpo JSON inválido.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'iron-bastion-16', storage: 'sqlite' });
  });

  // Global Leaderboard: query filtered by mode, difficulty, and optional dateKey
  app.get('/api/leaderboard', (req, res) => {
    const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : '';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty.trim() : '';
    const dateKey =
      typeof req.query.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.dateKey.trim())
        ? req.query.dateKey.trim()
        : '';
    const entries = db.getLeaderboard(mode, difficulty, dateKey);
    res.json({ entries });
  });

  // Global Leaderboard: record new score
  app.post('/api/leaderboard', (req, res) => {
    const body = req.body ?? {};
    const validModes = [
      '1p_campaign',
      '2p_coop',
      '4p_coop',
      '4p_versus',
      '4p_koth',
      'time_attack',
      'boss_rush',
      'survival',
      'daily_challenge',
      'conquest',
    ];
    const validDiffs = ['cadet', 'veteran', 'elite'];

    const callsign = sanitizeCallsign(body.callsign);
    const mode = String(body.mode ?? '');
    const difficulty = String(body.difficulty ?? '');
    const score = Math.max(0, Math.min(99_999_999, Math.floor(Number(body.score) || 0)));
    const sector = Math.max(1, Math.min(999, Math.floor(Number(body.sector) || 1)));
    const kills = Math.max(0, Math.min(99_999, Math.floor(Number(body.kills) || 0)));
    const players = Math.max(1, Math.min(4, Math.floor(Number(body.players) || 1)));
    const dateKey =
      typeof body.dateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.dateKey.trim())
        ? body.dateKey.trim()
        : null;
    const squadTag =
      typeof body.squadTag === 'string'
        ? body.squadTag.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || null
        : null;
    const squadName =
      typeof body.squadName === 'string'
        ? sanitizePlainText(body.squadName, 24) || null
        : null;

    if (!callsign) {
      res.status(400).json({ error: 'El indicativo de piloto es obligatorio.' });
      return;
    }
    if (!validModes.includes(mode)) {
      res.status(400).json({ error: 'Modo de juego inválido.' });
      return;
    }
    if (!validDiffs.includes(difficulty)) {
      res.status(400).json({ error: 'Dificultad inválida.' });
      return;
    }

    try {
      const record = db.addLeaderboardEntry({
        callsign,
        squadTag,
        squadName,
        mode,
        difficulty,
        score,
        sector,
        kills,
        players,
        dateKey,
      });
      res.status(201).json({ entry: record });
    } catch (err) {
      sendRouteError(res, err, 'Error al guardar la puntuación.');
    }
  });

  // Squads / Clans Leaderboard (accumulated score ranking)
  app.get('/api/squads', (_req, res) => {
    const squads = db.listSquads(100).map((sq) => sanitizeSquadForClient(sq));
    res.json({ squads });
  });

  // Get current player's squad details (including invite code and full member roster)
  app.get('/api/squads/member/:memberId', (req, res) => {
    const memberId = String(req.params.memberId ?? '').trim();
    if (!isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Identificador de piloto inválido.' });
      return;
    }
    const callsign = typeof req.query.callsign === 'string' ? sanitizeCallsign(req.query.callsign) : '';
    const squad = db.getMemberSquad(memberId, callsign || undefined);
    res.json({ squad: squad ? sanitizeSquadForClient(squad, memberId) : null });
  });

  // Create a new Squad / Clan and generate unique invite code
  app.post('/api/squads', (req, res) => {
    const body = req.body ?? {};
    const name = sanitizePlainText(body.name, 24);
    const tag = String(body.tag ?? '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 4);
    const motto = sanitizePlainText(body.motto, 60, 'Acero y fuego en cada sector.');
    const emblemColor = /^#[0-9A-Fa-f]{6}$/.test(String(body.emblemColor ?? ''))
      ? String(body.emblemColor)
      : '#F59E0B';
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    const callsign = sanitizeCallsign(body.callsign, 'PILOTO-1');

    if (name.length < 3) {
      res.status(400).json({ error: 'El nombre del escuadrón debe tener al menos 3 caracteres.' });
      return;
    }
    if (tag.length < 2) {
      res.status(400).json({ error: 'La etiqueta [TAG] debe tener entre 2 y 4 letras o números.' });
      return;
    }
    if (!isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Identificador de piloto inválido.' });
      return;
    }

    try {
      const squad = db.createSquad({
        name,
        tag,
        motto,
        emblemColor,
        memberId,
        callsign,
      });
      res.status(201).json({ squad: sanitizeSquadForClient(squad, memberId) });
    } catch (err) {
      sendRouteError(res, err, 'Error al crear el escuadrón.');
    }
  });

  // Join an existing Squad using its unique invite code
  app.post('/api/squads/join', (req, res) => {
    const body = req.body ?? {};
    const inviteCode = String(body.inviteCode ?? '').trim().toUpperCase();
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    const callsign = sanitizeCallsign(body.callsign, 'PILOTO-1');

    if (!/^SQ16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(inviteCode)) {
      res.status(400).json({ error: 'Formato de código inválido (ej. SQ16-XXXX-XXXX).' });
      return;
    }
    if (!isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Identificador de piloto inválido.' });
      return;
    }

    try {
      const squad = db.joinSquadByCode({ inviteCode, memberId, callsign });
      res.json({ squad: sanitizeSquadForClient(squad, memberId) });
    } catch (err) {
      sendRouteError(res, err, 'No se pudo unir al escuadrón.');
    }
  });

  // Leave current Squad
  app.post('/api/squads/leave', (req, res) => {
    const body = req.body ?? {};
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    if (!isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Identificador de piloto inválido.' });
      return;
    }
    db.leaveSquad(memberId);
    res.json({ left: true });
  });

  // Leader management: edit motto / emblem color
  app.post('/api/squads/update', (req, res) => {
    const body = req.body ?? {};
    const squadId = typeof body.squadId === 'string' ? body.squadId.trim() : '';
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    if (!squadId || !isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Faltan datos válidos de escuadrón o líder.' });
      return;
    }
    try {
      const squad = db.updateSquad({
        squadId,
        memberId,
        motto: typeof body.motto === 'string' ? sanitizePlainText(body.motto, 60) : undefined,
        emblemColor: typeof body.emblemColor === 'string' ? body.emblemColor : undefined,
      });
      res.json({ squad: sanitizeSquadForClient(squad, memberId) });
    } catch (err) {
      sendRouteError(res, err, 'No se pudo actualizar el escuadrón.');
    }
  });

  // Leader management: kick member
  app.post('/api/squads/kick', (req, res) => {
    const body = req.body ?? {};
    const squadId = typeof body.squadId === 'string' ? body.squadId.trim() : '';
    const leaderMemberId =
      typeof body.leaderMemberId === 'string' ? body.leaderMemberId.trim() : '';
    const targetMemberId =
      typeof body.targetMemberId === 'string' ? body.targetMemberId.trim() : '';
    if (!squadId || !isValidMemberId(leaderMemberId) || !isValidMemberId(targetMemberId)) {
      res.status(400).json({ error: 'Faltan datos válidos para expulsar al piloto.' });
      return;
    }
    try {
      const squad = db.kickSquadMember({ squadId, leaderMemberId, targetMemberId });
      res.json({ squad: sanitizeSquadForClient(squad, leaderMemberId) });
    } catch (err) {
      sendRouteError(res, err, 'No se pudo expulsar al piloto.');
    }
  });

  // Leader management: transfer leadership
  app.post('/api/squads/transfer', (req, res) => {
    const body = req.body ?? {};
    const squadId = typeof body.squadId === 'string' ? body.squadId.trim() : '';
    const leaderMemberId =
      typeof body.leaderMemberId === 'string' ? body.leaderMemberId.trim() : '';
    const targetMemberId =
      typeof body.targetMemberId === 'string' ? body.targetMemberId.trim() : '';
    if (!squadId || !isValidMemberId(leaderMemberId) || !isValidMemberId(targetMemberId)) {
      res.status(400).json({ error: 'Faltan datos válidos para transferir el liderazgo.' });
      return;
    }
    try {
      const squad = db.transferSquadLeadership({ squadId, leaderMemberId, targetMemberId });
      res.json({ squad: sanitizeSquadForClient(squad, leaderMemberId) });
    } catch (err) {
      sendRouteError(res, err, 'No se pudo transferir el liderazgo.');
    }
  });

  // Accumulate match score & kills into the player's Squad
  app.post('/api/squads/contribute', (req, res) => {
    const body = req.body ?? {};
    const squadId = typeof body.squadId === 'string' ? body.squadId.trim() : '';
    const memberId = typeof body.memberId === 'string' ? body.memberId.trim() : '';
    const callsign = sanitizeCallsign(body.callsign, 'PILOTO-1');
    const score = Math.max(0, Math.min(99_999_999, Math.floor(Number(body.score) || 0)));
    const kills = Math.max(0, Math.min(99_999, Math.floor(Number(body.kills) || 0)));

    if (!squadId || !isValidMemberId(memberId)) {
      res.status(400).json({ error: 'Faltan datos válidos de escuadrón o piloto.' });
      return;
    }

    try {
      const squad = db.contributeToSquad({ squadId, memberId, callsign, score, kills });
      res.json({ squad: sanitizeSquadForClient(squad, memberId) });
    } catch (err) {
      sendRouteError(res, err, 'No se pudo registrar la contribución al escuadrón.');
    }
  });

  // Cloud Profile Sync: pull profile by syncCode
  app.get('/api/profiles/:syncCode', (req, res) => {
    const code = String(req.params.syncCode ?? '').trim().toUpperCase();
    if (!/^IB16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) {
      res.status(400).json({ error: 'Formato de código inválido (ej. IB16-ABCD-1234).' });
      return;
    }
    const record = db.getProfile(code);
    if (!record) {
      res.status(404).json({ error: 'No se encontró ningún perfil en la nube con ese código.' });
      return;
    }
    res.json({ profile: record });
  });

  // Cloud Profile Sync: register or update profile
  app.post('/api/profiles/sync', (req, res) => {
    const body = req.body ?? {};
    const requestedCode = typeof body.syncCode === 'string' ? body.syncCode.trim().toUpperCase() : '';
    if (requestedCode && !/^IB16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(requestedCode)) {
      res.status(400).json({ error: 'Formato de código de sincronización inválido.' });
      return;
    }

    try {
      const cleanData = sanitizeProfilePayload(body.data);
      const record = db.upsertProfile(requestedCode, cleanData);
      res.json({ profile: record });
    } catch (err) {
      sendRouteError(res, err, 'Error al sincronizar el perfil.');
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    console.log(`IRON BASTION 16 server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
