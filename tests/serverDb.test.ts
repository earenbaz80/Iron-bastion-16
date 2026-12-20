import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabase, DbError } from '../server/db';

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ib16-test-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop()!;
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('SQLite relational storage, migration & squad leadership', () => {
  it('migrates legacy JSON data automatically into SQLite', () => {
    const dir = makeTempDir();
    const jsonPath = path.join(dir, 'iron_bastion_db.json');
    const dbPath = path.join(dir, 'iron_bastion.db');

    fs.writeFileSync(
      jsonPath,
      JSON.stringify({
        leaderboard: [
          {
            id: 'lb-1',
            callsign: 'LEGACY-ACE',
            squadTag: 'OLD',
            squadName: 'Old Guard',
            mode: '1p_campaign',
            difficulty: 'veteran',
            score: 8400,
            sector: 5,
            kills: 42,
            players: 1,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ],
        profiles: {
          'IB16-AAAA-BBBB': {
            syncCode: 'IB16-AAAA-BBBB',
            updatedAt: '2026-01-01T00:00:00.000Z',
            data: { scrap: 999 },
          },
        },
        squads: {
          'sq-legacy': {
            id: 'sq-legacy',
            name: 'Old Guard',
            tag: 'OLD',
            inviteCode: 'SQ16-1111-2222',
            emblemColor: '#F59E0B',
            motto: 'Desde el inicio.',
            leaderCallsign: 'LEGACY-ACE',
            members: [
              {
                memberId: 'M-LEG-1',
                callsign: 'LEGACY-ACE',
                contributedScore: 8400,
                contributedKills: 42,
                runsCount: 2,
                joinedAt: '2026-01-01T00:00:00.000Z',
              },
            ],
            totalScore: 8400,
            totalKills: 42,
            totalRuns: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        },
      }),
      'utf-8'
    );

    const db = createDatabase(dbPath, jsonPath);
    const lb = db.getLeaderboard();
    expect(lb).toHaveLength(1);
    expect(lb[0].callsign).toBe('LEGACY-ACE');

    const prof = db.getProfile('IB16-AAAA-BBBB');
    expect(prof?.data.scrap).toBe(999);

    const sq = db.getMemberSquad('M-LEG-1');
    expect(sq?.name).toBe('Old Guard');
    expect(sq?.leaderMemberId).toBe('M-LEG-1');
    expect(fs.existsSync(`${jsonPath}.migrated`)).toBe(true);
    db.close();
  });

  it('supports squad creation, invite join, leader editing, transfer, kick & auto-succession', () => {
    const db = createDatabase(':memory:');

    const created = db.createSquad({
      name: 'Blindados Alfa',
      tag: 'ALFA',
      motto: 'Fuego primero.',
      emblemColor: '#F59E0B',
      memberId: 'M-1',
      callsign: 'CMDR-1',
    });
    expect(created.leaderMemberId).toBe('M-1');
    expect(created.members?.[0].role).toBe('leader');

    // Join second and third pilots via invite code
    db.joinSquadByCode({
      inviteCode: created.inviteCode!,
      memberId: 'M-2',
      callsign: 'WING-2',
    });
    const afterJoin3 = db.joinSquadByCode({
      inviteCode: created.inviteCode!,
      memberId: 'M-3',
      callsign: 'ROOKIE-3',
    });
    expect(afterJoin3.memberCount).toBe(3);

    // Non-leader cannot update motto
    expect(() =>
      db.updateSquad({ squadId: created.id, memberId: 'M-2', motto: 'Hacked' })
    ).toThrow(DbError);

    // Leader updates motto & color
    const updated = db.updateSquad({
      squadId: created.id,
      memberId: 'M-1',
      motto: 'Acero inoxidable.',
      emblemColor: '#38BDF8',
    });
    expect(updated.motto).toBe('Acero inoxidable.');
    expect(updated.emblemColor).toBe('#38BDF8');

    // Leader kicks M-3
    const afterKick = db.kickSquadMember({
      squadId: created.id,
      leaderMemberId: 'M-1',
      targetMemberId: 'M-3',
    });
    expect(afterKick.memberCount).toBe(2);
    expect(db.getMemberSquad('M-3')).toBeNull();

    // Leader transfers leadership to M-2
    const transferred = db.transferSquadLeadership({
      squadId: created.id,
      leaderMemberId: 'M-1',
      targetMemberId: 'M-2',
    });
    expect(transferred.leaderMemberId).toBe('M-2');
    expect(transferred.leaderCallsign).toBe('WING-2');

    // M-2 contributes score and then leaves; M-1 automatically regains leadership
    db.contributeToSquad({
      squadId: created.id,
      memberId: 'M-2',
      callsign: 'WING-2',
      score: 3200,
      kills: 15,
    });
    db.leaveSquad('M-2');
    const remaining = db.getMemberSquad('M-1');
    expect(remaining?.leaderMemberId).toBe('M-1');
    expect(remaining?.totalScore).toBe(3200);
    expect(remaining?.memberCount).toBe(1);

    // Last member leaves -> squad is deleted
    db.leaveSquad('M-1');
    expect(db.listSquads()).toHaveLength(0);
    db.close();
  });

  it('filters leaderboard and caps records cleanly', () => {
    const db = createDatabase(':memory:');
    db.addLeaderboardEntry({
      callsign: 'ACE-TA',
      mode: 'time_attack',
      difficulty: 'elite',
      score: 9500,
      sector: 3,
      kills: 40,
      players: 1,
    });
    db.addLeaderboardEntry({
      callsign: 'ACE-CAMP',
      mode: '1p_campaign',
      difficulty: 'veteran',
      score: 5200,
      sector: 4,
      kills: 28,
      players: 1,
    });

    const filtered = db.getLeaderboard('time_attack', 'elite');
    expect(filtered).toHaveLength(1);
    expect(filtered[0].callsign).toBe('ACE-TA');

    const all = db.getLeaderboard('all', 'all');
    expect(all.map((e) => e.callsign)).toEqual(['ACE-TA', 'ACE-CAMP']);

    db.addLeaderboardEntry({
      callsign: 'DAILY-TODAY',
      mode: 'daily_challenge',
      difficulty: 'veteran',
      score: 7700,
      sector: 3,
      kills: 25,
      players: 1,
      dateKey: '2026-12-19',
    });
    db.addLeaderboardEntry({
      callsign: 'DAILY-OLD',
      mode: 'daily_challenge',
      difficulty: 'veteran',
      score: 9900,
      sector: 4,
      kills: 35,
      players: 1,
      dateKey: '2026-12-18',
    });

    const todayOnly = db.getLeaderboard('daily_challenge', 'all', '2026-12-19');
    expect(todayOnly).toHaveLength(1);
    expect(todayOnly[0].callsign).toBe('DAILY-TODAY');
    expect(todayOnly[0].dateKey).toBe('2026-12-19');
    db.close();
  });
});
