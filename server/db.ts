import crypto from 'crypto';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';

export interface LeaderboardRecord {
  id: string;
  callsign: string;
  squadTag?: string | null;
  squadName?: string | null;
  mode: string;
  difficulty: string;
  score: number;
  sector: number;
  kills: number;
  players: number;
  dateKey?: string | null;
  createdAt: string;
}

export interface CloudProfileRecord {
  syncCode: string;
  updatedAt: string;
  data: Record<string, unknown>;
}

export interface SquadMemberRecord {
  memberId: string;
  publicId?: string;
  callsign: string;
  role: 'leader' | 'member';
  isSelf?: boolean;
  contributedScore: number;
  contributedKills: number;
  runsCount: number;
  joinedAt: string;
}

export interface SerializedSquad {
  id: string;
  name: string;
  tag: string;
  inviteCode?: string;
  emblemColor: string;
  motto: string;
  isLeader?: boolean;
  leaderMemberId?: string;
  leaderCallsign: string;
  memberCount: number;
  members?: SquadMemberRecord[];
  totalScore: number;
  totalKills: number;
  totalRuns: number;
  rank?: number;
  createdAt: string;
}

export class DbError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

interface LegacyDbSchema {
  leaderboard?: LeaderboardRecord[];
  profiles?: Record<string, CloudProfileRecord>;
  squads?: Record<
    string,
    {
      id: string;
      name: string;
      tag: string;
      inviteCode: string;
      emblemColor: string;
      motto: string;
      leaderMemberId?: string;
      leaderCallsign: string;
      members: {
        memberId: string;
        callsign: string;
        contributedScore: number;
        contributedKills: number;
        runsCount: number;
        joinedAt: string;
      }[];
      totalScore: number;
      totalKills: number;
      totalRuns: number;
      createdAt: string;
    }
  >;
}

function generateCodeWithPrefix(prefix: string): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const block = () =>
    Array.from({ length: 4 }, () => chars[crypto.randomInt(0, chars.length)]).join('');
  return `${prefix}-${block()}-${block()}`;
}

function generatePublicMemberId(): string {
  return `P-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
}

export function sanitizeCallsign(raw: unknown, fallback = ''): string {
  const cleaned = String(raw ?? '')
    .trim()
    .slice(0, 16)
    .replace(/[^a-zA-Z0-9_\- ]/g, '');
  return cleaned || fallback;
}

export function createDatabase(dbPath: string, legacyJsonPath?: string) {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  const db = new Database(dbPath);
  if (dbPath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS leaderboard (
      id TEXT PRIMARY KEY,
      callsign TEXT NOT NULL,
      squad_tag TEXT,
      squad_name TEXT,
      mode TEXT NOT NULL,
      difficulty TEXT NOT NULL,
      score INTEGER NOT NULL,
      sector INTEGER NOT NULL,
      kills INTEGER NOT NULL,
      players INTEGER NOT NULL,
      date_key TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
      ON leaderboard (score DESC, sector DESC);

    CREATE INDEX IF NOT EXISTS idx_leaderboard_filter
      ON leaderboard (mode, difficulty, score DESC, sector DESC);

    CREATE TABLE IF NOT EXISTS profiles (
      sync_code TEXT PRIMARY KEY,
      updated_at TEXT NOT NULL,
      data_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS squads (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL COLLATE NOCASE UNIQUE,
      tag TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      emblem_color TEXT NOT NULL,
      motto TEXT NOT NULL,
      leader_member_id TEXT NOT NULL,
      leader_callsign TEXT NOT NULL,
      total_score INTEGER NOT NULL DEFAULT 0,
      total_kills INTEGER NOT NULL DEFAULT 0,
      total_runs INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_squads_rank
      ON squads (total_score DESC, total_kills DESC, created_at ASC);

    CREATE TABLE IF NOT EXISTS squad_members (
      member_id TEXT PRIMARY KEY,
      public_id TEXT,
      squad_id TEXT NOT NULL REFERENCES squads(id) ON DELETE CASCADE,
      callsign TEXT NOT NULL,
      contributed_score INTEGER NOT NULL DEFAULT 0,
      contributed_kills INTEGER NOT NULL DEFAULT 0,
      runs_count INTEGER NOT NULL DEFAULT 0,
      joined_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_squad_members_squad_id
      ON squad_members (squad_id);
  `);

  // Idempotent migration for existing databases missing public_id or date_key
  const lbColumns = db.prepare(`PRAGMA table_info(leaderboard)`).all() as { name: string }[];
  if (!lbColumns.some((c) => c.name === 'date_key')) {
    db.exec(`ALTER TABLE leaderboard ADD COLUMN date_key TEXT`);
  }
  db.exec(`CREATE INDEX IF NOT EXISTS idx_leaderboard_daily ON leaderboard (mode, date_key, score DESC)`);

  const memberColumns = db.prepare(`PRAGMA table_info(squad_members)`).all() as { name: string }[];
  if (!memberColumns.some((c) => c.name === 'public_id')) {
    db.exec(`ALTER TABLE squad_members ADD COLUMN public_id TEXT`);
  }
  const missingPublicIds = db
    .prepare(`SELECT member_id FROM squad_members WHERE public_id IS NULL OR public_id = ''`)
    .all() as { member_id: string }[];
  if (missingPublicIds.length > 0) {
    const updatePublicId = db.prepare(`UPDATE squad_members SET public_id = ? WHERE member_id = ?`);
    for (const row of missingPublicIds) {
      updatePublicId.run(generatePublicMemberId(), row.member_id);
    }
  }

  // One-time automatic migration from legacy JSON file if SQLite is currently empty
  if (legacyJsonPath && fs.existsSync(legacyJsonPath)) {
    const counts = db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM leaderboard) AS lb,
          (SELECT COUNT(*) FROM profiles) AS pf,
          (SELECT COUNT(*) FROM squads) AS sq`
      )
      .get() as { lb: number; pf: number; sq: number };

    if (counts.lb === 0 && counts.pf === 0 && counts.sq === 0) {
      try {
        const raw = fs.readFileSync(legacyJsonPath, 'utf-8');
        const legacy = JSON.parse(raw) as LegacyDbSchema;

        const migrateTx = db.transaction(() => {
          const insLb = db.prepare(
            `INSERT OR IGNORE INTO leaderboard
              (id, callsign, squad_tag, squad_name, mode, difficulty, score, sector, kills, players, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );
          for (const e of legacy.leaderboard ?? []) {
            insLb.run(
              e.id,
              e.callsign,
              e.squadTag ?? null,
              e.squadName ?? null,
              e.mode,
              e.difficulty,
              e.score,
              e.sector,
              e.kills,
              e.players,
              e.createdAt
            );
          }

          const insProf = db.prepare(
            `INSERT OR IGNORE INTO profiles (sync_code, updated_at, data_json)
             VALUES (?, ?, ?)`
          );
          for (const [code, prof] of Object.entries(legacy.profiles ?? {})) {
            insProf.run(prof.syncCode || code, prof.updatedAt, JSON.stringify(prof.data ?? {}));
          }

          const insSq = db.prepare(
            `INSERT OR IGNORE INTO squads
              (id, name, tag, invite_code, emblem_color, motto, leader_member_id, leader_callsign, total_score, total_kills, total_runs, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          );
          const insMem = db.prepare(
            `INSERT OR IGNORE INTO squad_members
              (member_id, public_id, squad_id, callsign, contributed_score, contributed_kills, runs_count, joined_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          );

          for (const sq of Object.values(legacy.squads ?? {})) {
            const members = Array.isArray(sq.members) ? sq.members : [];
            if (members.length === 0) continue;
            const leader =
              members.find((m) => m.memberId === sq.leaderMemberId) ??
              members.find((m) => m.callsign === sq.leaderCallsign) ??
              members[0];
            insSq.run(
              sq.id,
              sq.name,
              sq.tag,
              sq.inviteCode,
              sq.emblemColor,
              sq.motto,
              leader.memberId,
              leader.callsign,
              sq.totalScore ?? 0,
              sq.totalKills ?? 0,
              sq.totalRuns ?? 0,
              sq.createdAt
            );
            for (const m of members) {
              insMem.run(
                m.memberId,
                generatePublicMemberId(),
                sq.id,
                m.callsign,
                m.contributedScore ?? 0,
                m.contributedKills ?? 0,
                m.runsCount ?? 0,
                m.joinedAt ?? sq.createdAt
              );
            }
          }
        });

        migrateTx();
        try {
          fs.renameSync(legacyJsonPath, `${legacyJsonPath}.migrated`);
        } catch {
          // Non-fatal if legacy file cannot be renamed
        }
      } catch {
        // Ignore malformed legacy JSON
      }
    }
  }

  interface RawSquadRow {
    id: string;
    name: string;
    tag: string;
    invite_code: string;
    emblem_color: string;
    motto: string;
    leader_member_id: string;
    leader_callsign: string;
    total_score: number;
    total_kills: number;
    total_runs: number;
    created_at: string;
    member_count: number;
  }

  interface RawMemberRow {
    member_id: string;
    public_id: string | null;
    squad_id: string;
    callsign: string;
    contributed_score: number;
    contributed_kills: number;
    runs_count: number;
    joined_at: string;
  }

  function getSquadRank(squadId: string): number | undefined {
    const row = db
      .prepare(
        `SELECT rank_num FROM (
          SELECT id, ROW_NUMBER() OVER (ORDER BY total_score DESC, total_kills DESC, created_at ASC) AS rank_num
          FROM squads
        ) WHERE id = ?`
      )
      .get(squadId) as { rank_num: number } | undefined;
    return row?.rank_num;
  }

  function serializeSquadRow(
    sq: RawSquadRow,
    rank?: number,
    includePrivate = false,
    viewerMemberId?: string
  ): SerializedSquad {
    const base: SerializedSquad = {
      id: sq.id,
      name: sq.name,
      tag: sq.tag,
      ...(includePrivate ? { inviteCode: sq.invite_code } : {}),
      emblemColor: sq.emblem_color,
      motto: sq.motto,
      ...(includePrivate
        ? {
            leaderMemberId: sq.leader_member_id,
            ...(viewerMemberId ? { isLeader: sq.leader_member_id === viewerMemberId } : {}),
          }
        : {}),
      leaderCallsign: sq.leader_callsign,
      memberCount: sq.member_count,
      totalScore: sq.total_score,
      totalKills: sq.total_kills,
      totalRuns: sq.total_runs,
      ...(rank !== undefined ? { rank } : {}),
      createdAt: sq.created_at,
    };

    if (includePrivate) {
      const members = db
        .prepare(
          `SELECT member_id, public_id, squad_id, callsign, contributed_score, contributed_kills, runs_count, joined_at
           FROM squad_members
           WHERE squad_id = ?
           ORDER BY (CASE WHEN member_id = ? THEN 0 ELSE 1 END) ASC, contributed_score DESC, contributed_kills DESC, joined_at ASC`
        )
        .all(sq.id, sq.leader_member_id) as RawMemberRow[];

      base.members = members.map((m) => ({
        memberId: m.member_id,
        publicId: m.public_id ?? m.member_id,
        callsign: m.callsign,
        role: m.member_id === sq.leader_member_id ? 'leader' : 'member',
        ...(viewerMemberId ? { isSelf: m.member_id === viewerMemberId } : {}),
        contributedScore: m.contributed_score,
        contributedKills: m.contributed_kills,
        runsCount: m.runs_count,
        joinedAt: m.joined_at,
      }));
    }

    return base;
  }

  function fetchSquadRowById(squadId: string): RawSquadRow | undefined {
    return db
      .prepare(
        `SELECT s.*, (SELECT COUNT(*) FROM squad_members m WHERE m.squad_id = s.id) AS member_count
         FROM squads s
         WHERE s.id = ?`
      )
      .get(squadId) as RawSquadRow | undefined;
  }

  function detachMemberFromCurrentSquad(memberId: string): void {
    const existing = db
      .prepare(`SELECT squad_id FROM squad_members WHERE member_id = ?`)
      .get(memberId) as { squad_id: string } | undefined;
    if (!existing) return;

    const sq = db
      .prepare(`SELECT id, leader_member_id FROM squads WHERE id = ?`)
      .get(existing.squad_id) as { id: string; leader_member_id: string } | undefined;

    db.prepare(`DELETE FROM squad_members WHERE member_id = ?`).run(memberId);

    if (!sq) return;
    const remaining = db
      .prepare(
        `SELECT member_id, callsign FROM squad_members
         WHERE squad_id = ?
         ORDER BY contributed_score DESC, joined_at ASC`
      )
      .all(sq.id) as { member_id: string; callsign: string }[];

    if (remaining.length === 0) {
      db.prepare(`DELETE FROM squads WHERE id = ?`).run(sq.id);
    } else if (sq.leader_member_id === memberId) {
      const successor = remaining[0];
      db.prepare(
        `UPDATE squads SET leader_member_id = ?, leader_callsign = ? WHERE id = ?`
      ).run(successor.member_id, successor.callsign, sq.id);
    }
  }

  return {
    getLeaderboard(mode = '', difficulty = '', dateKey = ''): LeaderboardRecord[] {
      const clauses: string[] = [];
      const params: string[] = [];
      if (mode && mode !== 'all') {
        clauses.push('mode = ?');
        params.push(mode);
      }
      if (difficulty && difficulty !== 'all') {
        clauses.push('difficulty = ?');
        params.push(difficulty);
      }
      if (dateKey && /^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
        clauses.push('date_key = ?');
        params.push(dateKey);
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = db
        .prepare(
          `SELECT id, callsign, squad_tag, squad_name, mode, difficulty, score, sector, kills, players, date_key, created_at
           FROM leaderboard
           ${where}
           ORDER BY score DESC, sector DESC
           LIMIT 100`
        )
        .all(...params) as {
        id: string;
        callsign: string;
        squad_tag: string | null;
        squad_name: string | null;
        mode: string;
        difficulty: string;
        score: number;
        sector: number;
        kills: number;
        players: number;
        date_key: string | null;
        created_at: string;
      }[];

      return rows.map((r) => ({
        id: r.id,
        callsign: r.callsign,
        squadTag: r.squad_tag,
        squadName: r.squad_name,
        mode: r.mode,
        difficulty: r.difficulty,
        score: r.score,
        sector: r.sector,
        kills: r.kills,
        players: r.players,
        dateKey: r.date_key,
        createdAt: r.created_at,
      }));
    },

    addLeaderboardEntry(input: Omit<LeaderboardRecord, 'id' | 'createdAt'>): LeaderboardRecord {
      const record: LeaderboardRecord = {
        ...input,
        dateKey: input.dateKey ?? null,
        id: `${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        createdAt: new Date().toISOString(),
      };
      const tx = db.transaction(() => {
        db.prepare(
          `INSERT INTO leaderboard
            (id, callsign, squad_tag, squad_name, mode, difficulty, score, sector, kills, players, date_key, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          record.id,
          record.callsign,
          record.squadTag ?? null,
          record.squadName ?? null,
          record.mode,
          record.difficulty,
          record.score,
          record.sector,
          record.kills,
          record.players,
          record.dateKey ?? null,
          record.createdAt
        );
        db.prepare(
          `DELETE FROM leaderboard
           WHERE id NOT IN (
             SELECT id FROM leaderboard ORDER BY score DESC, sector DESC LIMIT 500
           )`
        ).run();
      });
      tx();
      return record;
    },

    getProfile(syncCode: string): CloudProfileRecord | null {
      const row = db
        .prepare(`SELECT sync_code, updated_at, data_json FROM profiles WHERE sync_code = ?`)
        .get(syncCode) as { sync_code: string; updated_at: string; data_json: string } | undefined;
      if (!row) return null;
      return {
        syncCode: row.sync_code,
        updatedAt: row.updated_at,
        data: JSON.parse(row.data_json) as Record<string, unknown>,
      };
    },

    upsertProfile(requestedCode: string, data: Record<string, unknown>): CloudProfileRecord {
      let syncCode = requestedCode;
      if (!syncCode || !/^IB16-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(syncCode)) {
        const existsStmt = db.prepare(`SELECT 1 FROM profiles WHERE sync_code = ?`);
        do {
          syncCode = generateCodeWithPrefix('IB16');
        } while (existsStmt.get(syncCode));
      }
      const updatedAt = new Date().toISOString();
      db.prepare(
        `INSERT INTO profiles (sync_code, updated_at, data_json)
         VALUES (?, ?, ?)
         ON CONFLICT(sync_code) DO UPDATE SET
           updated_at = excluded.updated_at,
           data_json = excluded.data_json`
      ).run(syncCode, updatedAt, JSON.stringify(data));
      return { syncCode, updatedAt, data };
    },

    listSquads(limit = 100): SerializedSquad[] {
      const rows = db
        .prepare(
          `SELECT s.*, (SELECT COUNT(*) FROM squad_members m WHERE m.squad_id = s.id) AS member_count
           FROM squads s
           ORDER BY s.total_score DESC, s.total_kills DESC, s.created_at ASC
           LIMIT ?`
        )
        .all(limit) as RawSquadRow[];
      return rows.map((sq, idx) => serializeSquadRow(sq, idx + 1, false));
    },

    getMemberSquad(memberId: string, callsign?: string): SerializedSquad | null {
      const tx = db.transaction(() => {
        const mem = db
          .prepare(`SELECT squad_id, callsign FROM squad_members WHERE member_id = ?`)
          .get(memberId) as { squad_id: string; callsign: string } | undefined;
        if (!mem) return null;

        const sq = fetchSquadRowById(mem.squad_id);
        if (!sq) return null;

        if (callsign && mem.callsign !== callsign) {
          db.prepare(`UPDATE squad_members SET callsign = ? WHERE member_id = ?`).run(
            callsign,
            memberId
          );
          if (sq.leader_member_id === memberId) {
            db.prepare(`UPDATE squads SET leader_callsign = ? WHERE id = ?`).run(callsign, sq.id);
            sq.leader_callsign = callsign;
          }
        }
        const rank = getSquadRank(sq.id);
        return serializeSquadRow(sq, rank, true, memberId);
      });
      return tx();
    },

    createSquad(input: {
      name: string;
      tag: string;
      motto: string;
      emblemColor: string;
      memberId: string;
      callsign: string;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const conflict = db
          .prepare(`SELECT 1 FROM squads WHERE LOWER(name) = LOWER(?)`)
          .get(input.name);
        if (conflict) {
          throw new DbError(409, 'Ya existe un escuadrón con ese nombre.');
        }

        detachMemberFromCurrentSquad(input.memberId);

        const codeStmt = db.prepare(`SELECT 1 FROM squads WHERE invite_code = ?`);
        let inviteCode = '';
        do {
          inviteCode = generateCodeWithPrefix('SQ16');
        } while (codeStmt.get(inviteCode));

        const id = `sq-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
        const now = new Date().toISOString();

        db.prepare(
          `INSERT INTO squads
            (id, name, tag, invite_code, emblem_color, motto, leader_member_id, leader_callsign, total_score, total_kills, total_runs, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?)`
        ).run(
          id,
          input.name,
          input.tag,
          inviteCode,
          input.emblemColor,
          input.motto,
          input.memberId,
          input.callsign,
          now
        );

        db.prepare(
          `INSERT INTO squad_members
            (member_id, public_id, squad_id, callsign, contributed_score, contributed_kills, runs_count, joined_at)
           VALUES (?, ?, ?, ?, 0, 0, 0, ?)`
        ).run(input.memberId, generatePublicMemberId(), id, input.callsign, now);

        const sq = fetchSquadRowById(id)!;
        const rank = getSquadRank(id);
        return serializeSquadRow(sq, rank, true, input.memberId);
      });
      return tx();
    },

    joinSquadByCode(input: {
      inviteCode: string;
      memberId: string;
      callsign: string;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const target = db
          .prepare(`SELECT id, leader_member_id FROM squads WHERE invite_code = ?`)
          .get(input.inviteCode) as { id: string; leader_member_id: string } | undefined;

        if (!target) {
          throw new DbError(404, 'No existe ningún escuadrón con ese código de invitación.');
        }

        const existingMember = db
          .prepare(`SELECT squad_id FROM squad_members WHERE member_id = ?`)
          .get(input.memberId) as { squad_id: string } | undefined;

        if (existingMember?.squad_id === target.id) {
          db.prepare(`UPDATE squad_members SET callsign = ? WHERE member_id = ?`).run(
            input.callsign,
            input.memberId
          );
          if (target.leader_member_id === input.memberId) {
            db.prepare(`UPDATE squads SET leader_callsign = ? WHERE id = ?`).run(
              input.callsign,
              target.id
            );
          }
        } else {
          const countRow = db
            .prepare(`SELECT COUNT(*) AS cnt FROM squad_members WHERE squad_id = ?`)
            .get(target.id) as { cnt: number };
          if (countRow.cnt >= 20) {
            throw new DbError(400, 'Este escuadrón ya alcanzó el límite de 20 miembros.');
          }
          detachMemberFromCurrentSquad(input.memberId);
          db.prepare(
            `INSERT INTO squad_members
              (member_id, public_id, squad_id, callsign, contributed_score, contributed_kills, runs_count, joined_at)
             VALUES (?, ?, ?, ?, 0, 0, 0, ?)`
          ).run(
            input.memberId,
            generatePublicMemberId(),
            target.id,
            input.callsign,
            new Date().toISOString()
          );
        }

        const sq = fetchSquadRowById(target.id)!;
        const rank = getSquadRank(target.id);
        return serializeSquadRow(sq, rank, true, input.memberId);
      });
      return tx();
    },

    leaveSquad(memberId: string): void {
      const tx = db.transaction(() => {
        detachMemberFromCurrentSquad(memberId);
      });
      tx();
    },

    updateSquad(input: {
      squadId: string;
      memberId: string;
      motto?: string;
      emblemColor?: string;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const sq = db
          .prepare(`SELECT id, leader_member_id, motto, emblem_color FROM squads WHERE id = ?`)
          .get(input.squadId) as
          | { id: string; leader_member_id: string; motto: string; emblem_color: string }
          | undefined;
        if (!sq) {
          throw new DbError(404, 'El escuadrón no existe.');
        }
        if (sq.leader_member_id !== input.memberId) {
          throw new DbError(403, 'Solo el líder puede editar la configuración del escuadrón.');
        }
        const nextMotto =
          typeof input.motto === 'string'
            ? input.motto.trim().slice(0, 60) || 'Acero y fuego en cada sector.'
            : sq.motto;
        const nextColor =
          typeof input.emblemColor === 'string' && /^#[0-9A-Fa-f]{6}$/.test(input.emblemColor)
            ? input.emblemColor
            : sq.emblem_color;

        db.prepare(`UPDATE squads SET motto = ?, emblem_color = ? WHERE id = ?`).run(
          nextMotto,
          nextColor,
          sq.id
        );
        const updated = fetchSquadRowById(sq.id)!;
        const rank = getSquadRank(sq.id);
        return serializeSquadRow(updated, rank, true, input.memberId);
      });
      return tx();
    },

    kickSquadMember(input: {
      squadId: string;
      leaderMemberId: string;
      targetMemberId: string;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const sq = db
          .prepare(`SELECT id, leader_member_id FROM squads WHERE id = ?`)
          .get(input.squadId) as { id: string; leader_member_id: string } | undefined;
        if (!sq) {
          throw new DbError(404, 'El escuadrón no existe.');
        }
        if (sq.leader_member_id !== input.leaderMemberId) {
          throw new DbError(403, 'Solo el líder del escuadrón puede expulsar miembros.');
        }
        const target = db
          .prepare(
            `SELECT member_id FROM squad_members
             WHERE squad_id = ? AND (member_id = ? OR public_id = ?)`
          )
          .get(sq.id, input.targetMemberId, input.targetMemberId) as
          | { member_id: string }
          | undefined;
        if (!target) {
          throw new DbError(404, 'El piloto seleccionado ya no pertenece a este escuadrón.');
        }
        if (target.member_id === input.leaderMemberId) {
          throw new DbError(400, 'El líder no puede expulsarse a sí mismo; usa Abandonar Escuadrón.');
        }
        db.prepare(`DELETE FROM squad_members WHERE squad_id = ? AND member_id = ?`).run(
          sq.id,
          target.member_id
        );
        const updated = fetchSquadRowById(sq.id)!;
        const rank = getSquadRank(sq.id);
        return serializeSquadRow(updated, rank, true, input.leaderMemberId);
      });
      return tx();
    },

    transferSquadLeadership(input: {
      squadId: string;
      leaderMemberId: string;
      targetMemberId: string;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const sq = db
          .prepare(`SELECT id, leader_member_id FROM squads WHERE id = ?`)
          .get(input.squadId) as { id: string; leader_member_id: string } | undefined;
        if (!sq) {
          throw new DbError(404, 'El escuadrón no existe.');
        }
        if (sq.leader_member_id !== input.leaderMemberId) {
          throw new DbError(403, 'Solo el líder actual puede transferir el liderazgo.');
        }
        const target = db
          .prepare(
            `SELECT member_id, callsign FROM squad_members
             WHERE squad_id = ? AND (member_id = ? OR public_id = ?)`
          )
          .get(sq.id, input.targetMemberId, input.targetMemberId) as
          | { member_id: string; callsign: string }
          | undefined;
        if (!target) {
          throw new DbError(404, 'El piloto destino no pertenece a este escuadrón.');
        }
        if (target.member_id === input.leaderMemberId) {
          throw new DbError(400, 'Ya eres el líder de este escuadrón.');
        }
        db.prepare(
          `UPDATE squads SET leader_member_id = ?, leader_callsign = ? WHERE id = ?`
        ).run(target.member_id, target.callsign, sq.id);
        const updated = fetchSquadRowById(sq.id)!;
        const rank = getSquadRank(sq.id);
        return serializeSquadRow(updated, rank, true, input.leaderMemberId);
      });
      return tx();
    },

    contributeToSquad(input: {
      squadId: string;
      memberId: string;
      callsign: string;
      score: number;
      kills: number;
    }): SerializedSquad {
      const tx = db.transaction(() => {
        const sq = db
          .prepare(`SELECT id, leader_member_id FROM squads WHERE id = ?`)
          .get(input.squadId) as { id: string; leader_member_id: string } | undefined;
        if (!sq) {
          throw new DbError(404, 'El escuadrón ya no existe.');
        }

        const existing = db
          .prepare(`SELECT squad_id FROM squad_members WHERE member_id = ?`)
          .get(input.memberId) as { squad_id: string } | undefined;

        if (!existing) {
          throw new DbError(
            403,
            'El piloto no pertenece a este escuadrón; únete primero con un código de invitación.'
          );
        }
        if (existing.squad_id !== sq.id) {
          throw new DbError(409, 'El piloto ya pertenece a otro escuadrón.');
        }

        db.prepare(
          `UPDATE squad_members
           SET callsign = ?,
               contributed_score = contributed_score + ?,
               contributed_kills = contributed_kills + ?,
               runs_count = runs_count + 1
           WHERE member_id = ?`
        ).run(input.callsign, input.score, input.kills, input.memberId);

        if (sq.leader_member_id === input.memberId) {
          db.prepare(`UPDATE squads SET leader_callsign = ? WHERE id = ?`).run(
            input.callsign,
            sq.id
          );
        }

        db.prepare(
          `UPDATE squads
           SET total_score = total_score + ?,
               total_kills = total_kills + ?,
               total_runs = total_runs + 1
           WHERE id = ?`
        ).run(input.score, input.kills, sq.id);

        const updated = fetchSquadRowById(sq.id)!;
        const rank = getSquadRank(sq.id);
        return serializeSquadRow(updated, rank, true, input.memberId);
      });
      return tx();
    },

    close(): void {
      db.close();
    },
  };
}
