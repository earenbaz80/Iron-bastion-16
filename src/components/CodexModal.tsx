import { useState } from 'react';
import { BookOpen, Compass, Flame, ShieldAlert, Skull, Sparkles, Swords, X, Zap } from 'lucide-react';
import {
  BIOME_THEMES,
  BOSS_TROPHY_CATALOG,
  CHASSIS_SPECS,
  getChassisTurretSynergy,
  RUN_PERKS,
  SECONDARY_WEAPONS,
  TURRET_SPECS,
} from '../data/constants';
import { BOSS_ATTACK_PROFILES, getBiomeHazardConfig } from '../engine/gameLogic';
import { BiomeId, ChassisType, EnemyTier, TurretType, UserProfile } from '../types/game';
import { BossTrophyCanvas } from './BossTrophyCanvas';

interface CodexModalProps {
  profile: UserProfile;
  onClose: () => void;
}

type CodexTab = 'enemies' | 'bosses' | 'hazards' | 'synergies' | 'arsenal' | 'tactics';

const SYNERGY_PAIRS: { chassis: ChassisType; turret: TurretType; desc: string }[] = [
  {
    chassis: 'scout',
    turret: 'railgun',
    desc: 'Alta movilidad combinada con penetración magnética para cazar francotiradores y flancos.',
  },
  {
    chassis: 'heavy',
    turret: 'mortar',
    desc: 'Bastión artillero que demuele búnkeres y grupos detrás de cobertura con cadencia mejorada.',
  },
  {
    chassis: 'assault',
    turret: 'rotary',
    desc: 'Fuego de supresión incesante ideal para barrer hordas e interceptores kamikaze.',
  },
  {
    chassis: 'engineer',
    turret: 'arc',
    desc: 'Especialista táctico que encadena descargas eléctricas contra médicos y drones.',
  },
  {
    chassis: 'scout',
    turret: 'flamer',
    desc: 'Flanqueador veloz que quema blindajes ligeros y pesados en combate cercano.',
  },
  {
    chassis: 'heavy',
    turret: 'laser',
    desc: 'Plataforma estable para sostener el haz térmico al máximo contra acorazados jefes.',
  },
];

const KILLSTREAK_REWARDS = [
  { streak: 'x5', title: 'Impulso Táctico', reward: '+20 Escudo + Turbo (3s)', accent: 'text-sky-300 border-sky-500/40 bg-sky-500/10' },
  { streak: 'x8', title: 'Suministro Exprés', reward: '+1 Mun. Secundaria + 25 Chatarra', accent: 'text-amber-300 border-amber-500/40 bg-amber-500/10' },
  { streak: 'x12', title: 'Dominio Aéreo', reward: 'Ataque Aéreo listo (-10s)', accent: 'text-orange-300 border-orange-500/40 bg-orange-500/10' },
];

const TACTICS_CODEX: {
  id: string;
  title: string;
  category: string;
  accent: string;
  desc: string;
  tip: string;
}[] = [
  {
    id: 'escort_convoy',
    title: 'Convoy Blindado',
    category: 'Misión de Escolta',
    accent: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
    desc: 'Vehículo aliado que avanza hacia la zona de extracción en sectores 5, 10 y sucesivos.',
    tip: 'Permanece a menos de 145px para duplicar su velocidad y reparar su blindaje continuamente.',
  },
  {
    id: 'walls_craters',
    title: 'Búnkeres y Cráteres',
    category: 'Destrucción del Entorno',
    accent: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    desc: 'Los muros interiores muestran grietas y ferralla antes de colapsar en escombros. Las explosiones dejan cráteres que frenan -12% al rodar.',
    tip: 'Salta en eje Z sobre los cráteres para mantener velocidad y usa Láser o Minas AT para abrir brechas.',
  },
  {
    id: 'laser_turret',
    title: 'Torreta Láser Continuo',
    category: 'Arsenal Principal',
    accent: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
    desc: 'Proyecta un haz térmico continuo de hasta 365px cuyo daño escala hasta +55% al sostener el foco.',
    tip: 'Ideal para fundir acorazados jefes, núcleos y muros sin desperdiciar munición.',
  },
  {
    id: 'at_mines',
    title: 'Minas Antitanque [E]',
    category: 'Arma Secundaria',
    accent: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    desc: 'Despliega 2 minas pesadas de proximidad que detonan en 76px perforando armadura y abriendo cráteres.',
    tip: 'Colócalas en cuellos de botella frente al convoy o en la ruta de tanques pesados.',
  },
  {
    id: 'open_conquest',
    title: 'Mega-Sectores y Conquista',
    category: 'Mundo Ampliado',
    accent: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
    desc: 'Campos abiertos sin muros perimetrales conectados por carreteras, ríos, patrullas móviles y 3 bases estratégicas (Alfa, Bravo y Charlie).',
    tip: 'Captura cada base para convertirla en punto aliado curativo. Pulsa [M] para ampliar el radar táctico.',
  },
];

const ENEMY_CODEX: {
  tier: EnemyTier;
  name: string;
  role: string;
  threat: string;
  accent: string;
  desc: string;
  tip: string;
}[] = [
  {
    tier: 'grunt',
    name: 'Blindado Estándar',
    role: 'Infantería',
    threat: 'Baja',
    accent: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    desc: 'Tanque de patrulla equilibrado. Avanza en formación buscando línea de tiro directa.',
    tip: 'Rodea su casco para activar críticos por flanco o retaguardia.',
  },
  {
    tier: 'gatling',
    name: 'Supresor Rotativo',
    role: 'Fuego Sostenido',
    threat: 'Media',
    accent: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
    desc: 'Dispara ráfagas continuas de bajo calibre que cubren corredores y puentes.',
    tip: 'Usa búnkeres como cobertura o salta en eje Z por encima de la ráfaga.',
  },
  {
    tier: 'sniper',
    name: 'Francotirador Láser',
    role: 'Largo Alcance',
    threat: 'Alta',
    accent: 'text-fuchsia-300 border-fuchsia-500/40 bg-fuchsia-500/10',
    desc: 'Proyecta una mira láser antes de lanzar un disparo veloz y perforante.',
    tip: 'Sigue la flecha de amenaza fuera de pantalla y salta justo al destello.',
  },
  {
    tier: 'heavy',
    name: 'Tanque Pesado',
    role: 'Bastión Móvil',
    threat: 'Alta',
    accent: 'text-orange-300 border-orange-500/40 bg-orange-500/10',
    desc: 'Casco hiperblindado con proyectiles de alto impacto capaces de quebrar búnkeres.',
    tip: 'Combina disparo cargado, Railgun o Lanzallamas por la retaguardia.',
  },
  {
    tier: 'kamikaze',
    name: 'Interceptor Kamikaze',
    role: 'Asalto Suicida',
    threat: 'Crítica',
    accent: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
    desc: 'Carga a máxima velocidad hacia tu posición y detona en área al acercarse.',
    tip: 'Elimínalo a distancia o esquiva con Dash/salto Z antes de la explosión.',
  },
  {
    tier: 'mortar',
    name: 'Artillería Mortero',
    role: 'Fuego Indirecto',
    threat: 'Alta',
    accent: 'text-yellow-300 border-yellow-500/40 bg-yellow-500/10',
    desc: 'Lanza proyectiles parabólicos que sobrevuelan coberturas con anillo de impacto.',
    tip: 'Mantente en movimiento al aparecer el círculo amarillo en el suelo.',
  },
  {
    tier: 'turret_bunker',
    name: 'Torreta Búnker',
    role: 'Defensa Fija',
    threat: 'Media',
    accent: 'text-sky-300 border-sky-500/40 bg-sky-500/10',
    desc: 'Emplazamiento fortificado inmóvil que protege nodos de energía y portales.',
    tip: 'Atácala con Mortero o flanqueándola con una torreta aliada del Ingeniero.',
  },
  {
    tier: 'medic',
    name: 'Médico de Soporte',
    role: 'Reparación',
    threat: 'Alta',
    accent: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
    desc: 'Emite un enlace verde periódico que repara hasta 2 tanques aliados heridos cercanos.',
    tip: 'Priorízalo primero o rompe la línea usando el Arco Eléctrico en cadena.',
  },
  {
    tier: 'shield_bearer',
    name: 'Portador de Escudo',
    role: 'Vanguardia Blindada',
    threat: 'Alta',
    accent: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
    desc: 'Proyecta un escudo frontal de energía cian que absorbe gran parte del daño directo.',
    tip: 'Flanquéalo, ataca por la retaguardia o usa el Disparo de Potencia perforante.',
  },
  {
    tier: 'repair_drone',
    name: 'Dron de Reparación',
    role: 'Soporte Aéreo',
    threat: 'Media',
    accent: 'text-lime-300 border-lime-500/40 bg-lime-500/10',
    desc: 'Unidad aérea que orbita a enemigos dañados reparando su casco de forma continua.',
    tip: 'Derríbalo antes de enfrentarte al blindado pesado que está protegiendo.',
  },
];

const BIOME_ORDER: BiomeId[] = [
  'coast',
  'glacier',
  'asphalt',
  'desert',
  'forest',
  'highway',
  'foundry',
  'volcano',
  'citadel',
];

export function CodexModal({ profile, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('enemies');
  const unlockedBosses = new Set((profile.bossTrophies ?? []).map((t) => t.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#021218]/86 p-2 sm:p-3 overflow-hidden">
      <div className="bastion-panel flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden text-cyan-50">
        {/* Header */}
        <div className="bastion-nameplate shrink-0 flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <BookOpen className="h-5 w-5 text-cyan-300" />
            <div>
              <h2 className="font-tactical text-base font-bold uppercase tracking-[0.18em] text-white">
                CÓDICE TÁCTICO
              </h2>
              <p className="font-mono text-[11px] text-cyan-200/70">
                Archivo de hostiles, acorazados y peligros de bioma
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-cyan-400/55 bg-[#072e3b]/86 p-1.5 text-cyan-100/85 transition hover:border-amber-400/60 hover:text-white"
            aria-label="Cerrar códice"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="shrink-0 flex flex-wrap gap-2 border-b border-cyan-400/30 bg-[#041d26]/95 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab('enemies')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'enemies'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Skull className="h-3.5 w-3.5" />
            Enemigos ({ENEMY_CODEX.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bosses')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'bosses'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            Jefes ({BOSS_TROPHY_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('hazards')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'hazards'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Flame className="h-3.5 w-3.5" />
            Peligros ({BIOME_ORDER.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('synergies')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'synergies'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sinergias ({SYNERGY_PAIRS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('arsenal')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'arsenal'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Arsenal y Perks ({RUN_PERKS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('synergies')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'synergies'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Sinergias ({SYNERGY_PAIRS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('arsenal')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'arsenal'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            Arsenal y Perks ({RUN_PERKS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('tactics')}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-xs font-bold transition whitespace-nowrap shrink-0 ${
              tab === 'tactics'
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-cyan-400/40 bg-[#062834]/72 text-cyan-200/70 hover:text-cyan-100'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Táctica y Entorno ({TACTICS_CODEX.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'enemies' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {ENEMY_CODEX.map((enemy) => (
                <div
                  key={enemy.tier}
                  className="rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-mono text-sm font-black text-white">{enemy.name}</h3>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-200/70">
                        {enemy.role}
                      </p>
                    </div>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${enemy.accent}`}
                    >
                      {enemy.threat}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                    {enemy.desc}
                  </p>
                  <div className="mt-2.5 rounded border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 font-mono text-[11px] text-sky-200">
                    Consejo: {enemy.tip}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'bosses' && (
            <div className="grid gap-3.5 sm:grid-cols-2">
              {BOSS_TROPHY_CATALOG.map((boss) => {
                const atk = BOSS_ATTACK_PROFILES[boss.id];
                const defeated = unlockedBosses.has(boss.id);
                return (
                  <div
                    key={boss.id}
                    className="flex flex-col gap-3 rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="shrink-0 overflow-hidden rounded-lg border border-cyan-400/40 bg-[#041d26]">
                        <BossTrophyCanvas
                          bossVariant={boss.id}
                          biome={boss.defaultBiome}
                          accentColor={boss.accentColor}
                          unlocked={defeated}
                          width={118}
                          height={84}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-400">
                            {boss.codeName}
                          </span>
                          <span
                            className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase ${
                              defeated
                                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                                : 'border-cyan-400/55 bg-[#072e3b] text-cyan-200/70'
                            }`}
                          >
                            {defeated ? 'DERROTADO' : `S-${boss.minSector}+`}
                          </span>
                        </div>
                        <h3 className="mt-0.5 font-mono text-sm font-black text-white">
                          {boss.title}
                        </h3>
                        <p className="mt-1 font-mono text-[11px] text-amber-200">
                          Especial: {atk.label}
                        </p>
                      </div>
                    </div>
                    <p className="font-mono text-xs leading-relaxed text-cyan-100/85">
                      {boss.encounterSummary}
                    </p>
                    <p className="font-mono text-[11px] text-cyan-200/70">
                      Armamento: <span className="text-cyan-100">{boss.armamentNote}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'hazards' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {BIOME_ORDER.map((biome) => {
                const theme = BIOME_THEMES[biome];
                const hz = getBiomeHazardConfig(biome);
                return (
                  <div
                    key={biome}
                    className="rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="font-mono text-sm font-black text-white">
                          {theme?.name ?? biome.toUpperCase()}
                        </h3>
                        <p className="font-mono text-[11px] text-amber-300">{hz.label}</p>
                      </div>
                      <span className="rounded border border-cyan-400/55 bg-[#072e3b] px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100">
                        Ciclo {hz.cycleSec.toFixed(1)}s
                      </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[11px]">
                      <div className="rounded border border-cyan-400/30 bg-[#041d26]/82 px-2 py-1.5 text-center">
                        <div className="text-[9px] text-cyan-200/70">DAÑO</div>
                        <div className="font-bold text-rose-300">{hz.damage}</div>
                      </div>
                      <div className="rounded border border-cyan-400/30 bg-[#041d26]/82 px-2 py-1.5 text-center">
                        <div className="text-[9px] text-cyan-200/70">AVISO</div>
                        <div className="font-bold text-amber-300">{hz.telegraphSec.toFixed(1)}s</div>
                      </div>
                      <div className="rounded border border-cyan-400/30 bg-[#041d26]/82 px-2 py-1.5 text-center">
                        <div className="text-[9px] text-cyan-200/70">ESQUIVA</div>
                        <div className="font-bold text-sky-300">Salto Z</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'synergies' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {SYNERGY_PAIRS.map((pair) => {
                  const syn = getChassisTurretSynergy(pair.chassis, pair.turret);
                  const p1 = profile.players[0];
                  const isEquipped = p1?.chassis === pair.chassis && p1?.turret === pair.turret;
                  return (
                    <div
                      key={`${pair.chassis}-${pair.turret}`}
                      className={`rounded-lg border p-3.5 ${
                        isEquipped
                          ? 'border-amber-400/80 bg-amber-500/10'
                          : 'border-cyan-400/40 bg-[#062834]/78'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-mono text-sm font-black text-white">
                            {syn?.name ?? `${pair.chassis} + ${pair.turret}`}
                          </h3>
                          <p className="font-mono text-[11px] text-amber-300">
                            {CHASSIS_SPECS[pair.chassis].name} + {TURRET_SPECS[pair.turret].name}
                          </p>
                        </div>
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 ${
                            isEquipped
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          }`}
                        >
                          {isEquipped ? 'EQUIPADA' : syn?.bonusLabel}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                        {pair.desc}
                      </p>
                      {isEquipped && syn && (
                        <div className="mt-2 font-mono text-[11px] font-bold text-amber-200">
                          Bono activo: {syn.bonusLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg border border-cyan-400/40 bg-[#062834]/72 p-3.5">
                <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wider text-orange-300">
                  <Zap className="h-3.5 w-3.5" />
                  Recompensas por Racha en Vivo
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {KILLSTREAK_REWARDS.map((item) => (
                    <div
                      key={item.streak}
                      className={`rounded-lg border px-3 py-2 font-mono ${item.accent}`}
                    >
                      <div className="text-xs font-black">
                        {item.streak} · {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-cyan-50">{item.reward}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'arsenal' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2.5 font-mono text-xs font-black uppercase tracking-wider text-rose-300">
                  Armas Secundarias [E]
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.values(SECONDARY_WEAPONS).map((wpn) => {
                    const equipped = (profile.secondaryWeapon ?? 'missile') === wpn.id;
                    return (
                      <div
                        key={wpn.id}
                        className={`rounded-lg border p-3.5 ${
                          equipped
                            ? 'border-rose-400/80 bg-rose-500/10'
                            : 'border-cyan-400/40 bg-[#062834]/78'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-mono text-sm font-black text-white">{wpn.name}</h4>
                          <span className="rounded border border-cyan-400/55 bg-[#072e3b] px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100 whitespace-nowrap shrink-0">
                            {equipped ? 'EQUIPADA' : `${wpn.maxAmmo} cargas`}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                          {wpn.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 font-mono text-xs font-black uppercase tracking-wider text-amber-300">
                  Perks de Partida ({RUN_PERKS.length})
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {RUN_PERKS.map((perk) => {
                    const accent =
                      perk.accent === 'amber'
                        ? 'border-amber-500/40 text-amber-300'
                        : perk.accent === 'sky'
                          ? 'border-sky-500/40 text-sky-300'
                          : perk.accent === 'emerald'
                            ? 'border-emerald-500/40 text-emerald-300'
                            : perk.accent === 'cyan'
                              ? 'border-cyan-500/40 text-cyan-300'
                              : 'border-rose-500/40 text-rose-300';
                    return (
                      <div
                        key={perk.id}
                        className="rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-mono text-xs font-black text-white">{perk.name}</h4>
                          <span
                            className={`rounded border bg-[#041d26]/82 px-1.5 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap shrink-0 ${accent}`}
                          >
                            {perk.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-cyan-100/85">
                          {perk.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'synergies' && (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {SYNERGY_PAIRS.map((pair) => {
                  const syn = getChassisTurretSynergy(pair.chassis, pair.turret);
                  const p1 = profile.players[0];
                  const isEquipped = p1?.chassis === pair.chassis && p1?.turret === pair.turret;
                  return (
                    <div
                      key={`${pair.chassis}-${pair.turret}`}
                      className={`rounded-lg border p-3.5 ${
                        isEquipped
                          ? 'border-amber-400/80 bg-amber-500/10'
                          : 'border-cyan-400/40 bg-[#062834]/78'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-mono text-sm font-black text-white">
                            {syn?.name ?? `${pair.chassis} + ${pair.turret}`}
                          </h3>
                          <p className="font-mono text-[11px] text-amber-300">
                            {CHASSIS_SPECS[pair.chassis].name} + {TURRET_SPECS[pair.turret].name}
                          </p>
                        </div>
                        <span
                          className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 ${
                            isEquipped
                              ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                          }`}
                        >
                          {isEquipped ? 'EQUIPADA' : syn?.bonusLabel}
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                        {pair.desc}
                      </p>
                      {isEquipped && syn && (
                        <div className="mt-2 font-mono text-[11px] font-bold text-amber-200">
                          Bono activo: {syn.bonusLabel}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="rounded-lg border border-cyan-400/40 bg-[#062834]/72 p-3.5">
                <div className="mb-2.5 flex items-center gap-2 font-mono text-xs font-black uppercase tracking-wider text-orange-300">
                  <Zap className="h-3.5 w-3.5" />
                  Recompensas por Racha en Vivo
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  {KILLSTREAK_REWARDS.map((item) => (
                    <div
                      key={item.streak}
                      className={`rounded-lg border px-3 py-2 font-mono ${item.accent}`}
                    >
                      <div className="text-xs font-black">
                        {item.streak} · {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-cyan-50">{item.reward}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'arsenal' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2.5 font-mono text-xs font-black uppercase tracking-wider text-rose-300">
                  Armas Secundarias [E]
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {Object.values(SECONDARY_WEAPONS).map((wpn) => {
                    const equipped = (profile.secondaryWeapon ?? 'missile') === wpn.id;
                    return (
                      <div
                        key={wpn.id}
                        className={`rounded-lg border p-3.5 ${
                          equipped
                            ? 'border-rose-400/80 bg-rose-500/10'
                            : 'border-cyan-400/40 bg-[#062834]/78'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-mono text-sm font-black text-white">{wpn.name}</h4>
                          <span className="rounded border border-cyan-400/55 bg-[#072e3b] px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-100 whitespace-nowrap shrink-0">
                            {equipped ? 'EQUIPADA' : `${wpn.maxAmmo} cargas`}
                          </span>
                        </div>
                        <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                          {wpn.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 font-mono text-xs font-black uppercase tracking-wider text-amber-300">
                  Perks de Partida ({RUN_PERKS.length})
                </h3>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {RUN_PERKS.map((perk) => {
                    const accent =
                      perk.accent === 'amber'
                        ? 'border-amber-500/40 text-amber-300'
                        : perk.accent === 'sky'
                          ? 'border-sky-500/40 text-sky-300'
                          : perk.accent === 'emerald'
                            ? 'border-emerald-500/40 text-emerald-300'
                            : perk.accent === 'cyan'
                              ? 'border-cyan-500/40 text-cyan-300'
                              : 'border-rose-500/40 text-rose-300';
                    return (
                      <div
                        key={perk.id}
                        className="rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-mono text-xs font-black text-white">{perk.name}</h4>
                          <span
                            className={`rounded border bg-[#041d26]/82 px-1.5 py-0.5 font-mono text-[9px] font-bold whitespace-nowrap shrink-0 ${accent}`}
                          >
                            {perk.shortLabel}
                          </span>
                        </div>
                        <p className="mt-1.5 font-mono text-[11px] leading-relaxed text-cyan-100/85">
                          {perk.desc}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'tactics' && (
            <div className="grid gap-3 sm:grid-cols-2">
              {TACTICS_CODEX.map((item) => (
                <div
                  key={item.id}
                  className="rounded-lg border border-cyan-400/40 bg-[#062834]/78 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-mono text-sm font-black text-white">{item.title}</h3>
                    <span
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase whitespace-nowrap shrink-0 ${item.accent}`}
                    >
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-xs leading-relaxed text-cyan-100/85">
                    {item.desc}
                  </p>
                  <div className="mt-2.5 rounded border border-sky-500/25 bg-sky-500/10 px-2.5 py-1.5 font-mono text-[11px] text-sky-200">
                    Táctica: {item.tip}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
