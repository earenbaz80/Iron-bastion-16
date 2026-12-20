import { describe, expect, it } from 'vitest';
import { createDatabase, DbError } from '../server/db';
import {
  isValidMemberId,
  sanitizePlainText,
  sanitizeProfilePayload,
  sanitizeSquadForClient,
} from '../server/security';
import { generateMemberId } from '../src/data/constants';

describe('Security audit & PoC regression tests', () => {
  it('never leaks leaderMemberId or private memberIds in public or client-sanitized squad responses', () => {
    const db = createDatabase(':memory:');
    const created = db.createSquad({
      name: 'Escuadron Blindado',
      tag: 'BLND',
      motto: 'Defensa total.',
      emblemColor: '#F59E0B',
      memberId: 'M-SECRET-LEADER-1',
      callsign: 'CMDR-1',
    });

    db.joinSquadByCode({
      inviteCode: created.inviteCode!,
      memberId: 'M-SECRET-MEMBER-2',
      callsign: 'WING-2',
    });

    // Public ranking must not expose leaderMemberId or inviteCode or member list
    const publicList = db.listSquads(50).map((s) => sanitizeSquadForClient(s));
    expect(publicList).toHaveLength(1);
    expect(publicList[0].leaderMemberId).toBeUndefined();
    expect(publicList[0].inviteCode).toBeUndefined();
    expect(publicList[0].members).toBeUndefined();

    // Member view must replace every member's private memberId with publicId and hide leaderMemberId
    const memberViewRaw = db.getMemberSquad('M-SECRET-MEMBER-2')!;
    const memberViewSafe = sanitizeSquadForClient(memberViewRaw, 'M-SECRET-MEMBER-2');
    expect(memberViewSafe.leaderMemberId).toBeUndefined();
    expect(memberViewSafe.isLeader).toBe(false);
    expect(memberViewSafe.members).toHaveLength(2);
    for (const m of memberViewSafe.members ?? []) {
      expect(m.memberId).toMatch(/^P-[A-F0-9]{12}$/);
      expect(m.memberId).not.toBe('M-SECRET-LEADER-1');
      expect(m.memberId).not.toBe('M-SECRET-MEMBER-2');
    }

    // Leader view sees isLeader=true and can kick via safe publicId without knowing raw memberId
    const leaderViewSafe = sanitizeSquadForClient(
      db.getMemberSquad('M-SECRET-LEADER-1')!,
      'M-SECRET-LEADER-1'
    );
    expect(leaderViewSafe.isLeader).toBe(true);
    const wingPublicId = leaderViewSafe.members!.find((m) => m.callsign === 'WING-2')!.memberId;
    const afterKick = db.kickSquadMember({
      squadId: created.id,
      leaderMemberId: 'M-SECRET-LEADER-1',
      targetMemberId: wingPublicId,
    });
    expect(afterKick.memberCount).toBe(1);
    db.close();
  });

  it('blocks squad invite-code bypass via contributeToSquad for non-members', () => {
    const db = createDatabase(':memory:');
    const sq = db.createSquad({
      name: 'Ciudadela',
      tag: 'CIUD',
      motto: 'Solo con código.',
      emblemColor: '#38BDF8',
      memberId: 'M-OWNER-1',
      callsign: 'OWNER',
    });

    expect(() =>
      db.contributeToSquad({
        squadId: sq.id,
        memberId: 'M-UNINVITED-99',
        callsign: 'INTRUDER',
        score: 5000,
        kills: 20,
      })
    ).toThrow(DbError);

    expect(db.getMemberSquad('M-UNINVITED-99')).toBeNull();
    db.close();
  });

  it('sanitizes cloud profile payloads against prototype pollution keys and oversized blobs', () => {
    const malicious = JSON.parse(
      '{"scrap": 250, "__proto__": {"polluted": true}, "constructor": {"bad": 1}, "unknownField": "drop"}'
    );
    const clean = sanitizeProfilePayload(malicious);
    expect(clean.scrap).toBe(250);
    expect(Object.prototype.hasOwnProperty.call(clean, '__proto__')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'constructor')).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(clean, 'unknownField')).toBe(false);

    const oversized = {
      unlockedSkins: Array.from({ length: 64 }, () => 'x'.repeat(1800)),
    };
    expect(() => sanitizeProfilePayload(oversized)).toThrow(DbError);
  });

  it('validates memberIds, strips control characters, and generates unpredictable memberIds', () => {
    expect(isValidMemberId('M-VALID_01')).toBe(true);
    expect(isValidMemberId('../etc/passwd')).toBe(false);
    expect(isValidMemberId('M1')).toBe(false);
    expect(sanitizePlainText('Escuadrón\u0000\u0007  Alfa', 24)).toBe('Escuadrón Alfa');

    const ids = new Set(Array.from({ length: 20 }, () => generateMemberId()));
    expect(ids.size).toBe(20);
    for (const id of ids) {
      expect(id).toMatch(/^M-[A-Z0-9]{10,30}$/);
    }
  });
});
