import { DbError, SerializedSquad } from './db';

const ALLOWED_PROFILE_KEYS = new Set([
  'syncCode',
  'lastSyncedAt',
  'memberId',
  'squad',
  'scrap',
  'unlockedSkins',
  'unlockedAchievements',
  'bossTrophies',
  'stats',
  'players',
  'crtEnabled',
  'postFxEnabled',
  'autoAimEnabled',
  'hapticsEnabled',
  'musicEnabled',
  'sfxEnabled',
  'masterVolume',
  'musicVolume',
  'sfxVolume',
  'colorblindMode',
  'jukeboxTrack',
  'loginStreak',
  'hudSettings',
  'dailyContracts',
  'weeklyChallenges',
  'crosshair',
  'secondaryWeapon',
  'soloWingmanEnabled',
  'mastery',
  'prestigeLevel',
  'doctrines',
  'tutorialCompleted',
]);

const FORBIDDEN_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_PROFILE_JSON_BYTES = 64 * 1024;

export function isValidMemberId(raw: unknown): raw is string {
  return typeof raw === 'string' && /^[a-zA-Z0-9_-]{3,64}$/.test(raw.trim());
}

export function sanitizePlainText(raw: unknown, maxLen: number, fallback = ''): string {
  const cleaned = String(raw ?? '')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

export function stripDangerousKeys(value: unknown, depth = 0): unknown {
  if (depth > 8) return null;
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'string') {
      return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').slice(0, 2000);
    }
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : 0;
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.slice(0, 64).map((item) => stripDangerousKeys(item, depth + 1));
  }
  const safeObj: Record<string, unknown> = Object.create(null);
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (FORBIDDEN_OBJECT_KEYS.has(k)) continue;
    safeObj[k] = stripDangerousKeys(v, depth + 1);
  }
  return safeObj;
}

export function sanitizeProfilePayload(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new DbError(400, 'Datos de perfil inválidos.');
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (FORBIDDEN_OBJECT_KEYS.has(key) || !ALLOWED_PROFILE_KEYS.has(key)) continue;
    sanitized[key] = stripDangerousKeys(val, 0);
  }

  if (Object.keys(sanitized).length === 0) {
    throw new DbError(400, 'El perfil no contiene campos válidos.');
  }

  const serializedBytes = Buffer.byteLength(JSON.stringify(sanitized), 'utf-8');
  if (serializedBytes > MAX_PROFILE_JSON_BYTES) {
    throw new DbError(413, 'El perfil supera el tamaño máximo permitido (64 KB).');
  }

  return sanitized;
}

export function sanitizeSquadForClient(
  squad: SerializedSquad,
  viewerMemberId?: string
): SerializedSquad {
  const { leaderMemberId, members, ...rest } = squad;
  const isLeader =
    typeof rest.isLeader === 'boolean'
      ? rest.isLeader
      : Boolean(viewerMemberId && leaderMemberId && leaderMemberId === viewerMemberId);

  const safeSquad: SerializedSquad = {
    ...rest,
    ...(viewerMemberId ? { isLeader } : {}),
  };

  if (Array.isArray(members)) {
    safeSquad.members = members.map((m) => {
      const { publicId, memberId, ...memberRest } = m;
      const isSelf =
        typeof m.isSelf === 'boolean'
          ? m.isSelf
          : Boolean(viewerMemberId && memberId === viewerMemberId);
      return {
        ...memberRest,
        memberId: publicId || memberId,
        isSelf,
      };
    });
  }

  return safeSquad;
}
