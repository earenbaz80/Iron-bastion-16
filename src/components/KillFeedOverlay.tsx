import { KillFeedEntry, KillFeedWeapon } from '../types/game';

interface KillFeedOverlayProps {
  entries: KillFeedEntry[];
  isPhone: boolean;
  embedded?: boolean;
  align?: 'left' | 'right';
  className?: string;
}

function PixelWeaponIcon({ weapon }: { weapon: KillFeedWeapon }) {
  switch (weapon) {
    case 'precision':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Cañón de precisión"
          className="shrink-0"
        >
          {/* Dark outline */}
          <rect x="2" y="4" width="11" height="4" fill="#05070A" />
          <rect x="12" y="5" width="4" height="2" fill="#05070A" />
          {/* Shell casing + glowing warhead */}
          <rect x="3" y="5" width="4" height="2" fill="#D97706" />
          <rect x="7" y="5" width="5" height="2" fill="#FACC15" />
          <rect x="12" y="5" width="3" height="2" fill="#FEF08A" />
          <rect x="14" y="5" width="1" height="1" fill="#FFFFFF" />
          {/* Tail spark */}
          <rect x="0" y="5" width="2" height="2" fill="#FB923C" />
        </svg>
      );

    case 'rotary':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Cañón rotativo"
          className="shrink-0"
        >
          {/* Three staggered rapid-fire pixel rounds */}
          <rect x="2" y="1" width="7" height="3" fill="#05070A" />
          <rect x="3" y="2" width="4" height="1" fill="#FDE047" />
          <rect x="7" y="2" width="1" height="1" fill="#FFFFFF" />

          <rect x="8" y="4" width="8" height="3" fill="#05070A" />
          <rect x="9" y="5" width="5" height="1" fill="#FB923C" />
          <rect x="14" y="5" width="1" height="1" fill="#FFFFFF" />

          <rect x="3" y="8" width="7" height="3" fill="#05070A" />
          <rect x="4" y="9" width="4" height="1" fill="#FDE047" />
          <rect x="8" y="9" width="1" height="1" fill="#FFFFFF" />
        </svg>
      );

    case 'ricochet':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Rebote"
          className="shrink-0"
        >
          {/* Steel wall bounce block */}
          <rect x="6" y="1" width="6" height="2" fill="#64748B" />
          <rect x="7" y="2" width="4" height="1" fill="#E2E8F0" />
          {/* Incoming + bounced cyan bolt */}
          <rect x="2" y="8" width="2" height="2" fill="#38BDF8" />
          <rect x="4" y="6" width="2" height="2" fill="#38BDF8" />
          <rect x="6" y="4" width="2" height="2" fill="#BAE6FD" />
          <rect x="8" y="3" width="2" height="2" fill="#FFFFFF" />
          <rect x="10" y="4" width="2" height="2" fill="#38BDF8" />
          <rect x="12" y="6" width="2" height="2" fill="#38BDF8" />
          <rect x="14" y="8" width="2" height="2" fill="#FEF08A" />
        </svg>
      );

    case 'boss_cannon':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Cañón de jefe"
          className="shrink-0"
        >
          <rect x="1" y="2" width="14" height="8" fill="#05070A" />
          <rect x="15" y="4" width="2" height="4" fill="#05070A" />
          <rect x="2" y="3" width="4" height="6" fill="#991B1B" />
          <rect x="6" y="3" width="6" height="6" fill="#EF4444" />
          <rect x="12" y="4" width="4" height="4" fill="#FB923C" />
          <rect x="14" y="5" width="2" height="2" fill="#FEF08A" />
          <rect x="0" y="4" width="2" height="4" fill="#FACC15" />
        </svg>
      );

    case 'airstrike':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Ataque aéreo"
          className="shrink-0"
        >
          {/* Pixel tactical jet / falling missile silhouette */}
          <rect x="7" y="1" width="4" height="10" fill="#05070A" />
          <rect x="2" y="4" width="14" height="4" fill="#05070A" />
          <rect x="5" y="9" width="8" height="2" fill="#05070A" />
          <rect x="8" y="2" width="2" height="8" fill="#E2E8F0" />
          <rect x="3" y="5" width="12" height="2" fill="#F59E0B" />
          <rect x="6" y="9" width="6" height="1" fill="#F59E0B" />
          <rect x="8" y="2" width="2" height="2" fill="#FFFFFF" />
          <rect x="8" y="10" width="2" height="2" fill="#EF4444" />
        </svg>
      );

    case 'electric':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Red eléctrica"
          className="shrink-0"
        >
          <rect x="9" y="1" width="4" height="2" fill="#38BDF8" />
          <rect x="7" y="3" width="4" height="2" fill="#BAE6FD" />
          <rect x="5" y="5" width="8" height="2" fill="#FFFFFF" />
          <rect x="8" y="7" width="4" height="2" fill="#38BDF8" />
          <rect x="6" y="9" width="4" height="2" fill="#0284C7" />
        </svg>
      );

    case 'railgun':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Railgun láser"
          className="shrink-0"
        >
          <rect x="0" y="4" width="18" height="4" fill="#082F49" />
          <rect x="1" y="5" width="15" height="2" fill="#22D3EE" />
          <rect x="4" y="5" width="12" height="1" fill="#E0F2FE" />
          <rect x="14" y="4" width="3" height="4" fill="#38BDF8" />
          <rect x="15" y="5" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );

    case 'mortar':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Mortero explosivo"
          className="shrink-0"
        >
          <rect x="4" y="2" width="10" height="8" fill="#05070A" />
          <rect x="5" y="3" width="8" height="6" fill="#F97316" />
          <rect x="7" y="4" width="5" height="4" fill="#FACC15" />
          <rect x="9" y="5" width="2" height="2" fill="#FFFFFF" />
          <rect x="2" y="5" width="2" height="2" fill="#EF4444" />
          <rect x="14" y="5" width="2" height="2" fill="#EF4444" />
        </svg>
      );

    case 'mine':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Mina de proximidad"
          className="shrink-0"
        >
          <rect x="4" y="4" width="10" height="6" fill="#05070A" />
          <rect x="5" y="5" width="8" height="4" fill="#475569" />
          <rect x="7" y="3" width="4" height="2" fill="#EF4444" />
          <rect x="8" y="2" width="2" height="1" fill="#FEF08A" />
          <rect x="3" y="7" width="12" height="1" fill="#94A3B8" />
        </svg>
      );

    case 'kamikaze':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Explosión kamikaze"
          className="shrink-0"
        >
          <rect x="6" y="1" width="6" height="10" fill="#DC2626" />
          <rect x="3" y="3" width="12" height="6" fill="#F97316" />
          <rect x="6" y="4" width="6" height="4" fill="#FDE047" />
          <rect x="8" y="5" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );

    case 'barrel':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Barril explosivo"
          className="shrink-0"
        >
          <rect x="5" y="1" width="8" height="10" fill="#05070A" />
          <rect x="6" y="2" width="6" height="8" fill="#B91C1C" />
          <rect x="6" y="4" width="6" height="2" fill="#FACC15" />
          <rect x="6" y="7" width="6" height="1" fill="#EF4444" />
          <rect x="8" y="4" width="2" height="2" fill="#FFFFFF" />
        </svg>
      );

    case 'abyss':
      return (
        <svg
          width="18"
          height="12"
          viewBox="0 0 18 12"
          shapeRendering="crispEdges"
          aria-label="Abismo"
          className="shrink-0"
        >
          <rect x="5" y="1" width="8" height="8" fill="#05070A" />
          <rect x="6" y="2" width="6" height="5" fill="#CBD5E1" />
          <rect x="7" y="3" width="1" height="2" fill="#EF4444" />
          <rect x="10" y="3" width="1" height="2" fill="#EF4444" />
          <rect x="7" y="7" width="1" height="2" fill="#CBD5E1" />
          <rect x="9" y="7" width="1" height="2" fill="#CBD5E1" />
          <rect x="11" y="7" width="1" height="2" fill="#CBD5E1" />
          <rect x="4" y="10" width="10" height="1" fill="#475569" />
        </svg>
      );
  }
}

export function KillFeedOverlay({
  entries,
  isPhone,
  embedded = false,
  align = 'right',
  className = '',
}: KillFeedOverlayProps) {
  if (entries.length === 0) return null;

  const alignClass = align === 'left' ? 'items-start' : 'items-end';
  const positionClass = embedded
    ? 'relative z-20'
    : isPhone
      ? 'fixed top-14 right-2.5 pr-[env(safe-area-inset-right)] z-20'
      : 'absolute top-2.5 right-2.5 z-20';

  return (
    <div
      aria-live="polite"
      className={`pointer-events-none select-none flex flex-col gap-1 ${alignClass} ${positionClass} ${className}`}
    >
      {entries.map((entry) => {
        const fadingOut = entry.remainingSeconds < 0.7;
        return (
          <div
            key={entry.id}
            style={{ opacity: fadingOut ? Math.max(0, entry.remainingSeconds / 0.7) : 1 }}
            className={`flex items-center gap-2 px-2.5 py-1.5 border shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-opacity duration-150 ${
              entry.isBossKill
                ? 'bg-[#082c36]/92 border-orange-400/85'
                : 'bg-[#041d26]/86 border-cyan-400/40'
            }`}
          >
            <span
              className="font-pixel text-[9px] sm:text-[10px] leading-none truncate max-w-[104px] sm:max-w-[136px] whitespace-nowrap"
              style={{ color: entry.killerColor }}
            >
              {entry.killerName}
            </span>
            <PixelWeaponIcon weapon={entry.weapon} />
            <span
              className="font-pixel text-[9px] sm:text-[10px] leading-none truncate max-w-[104px] sm:max-w-[136px] whitespace-nowrap"
              style={{ color: entry.victimColor }}
            >
              {entry.isDowned ? `${entry.victimName}!` : entry.victimName}
            </span>
          </div>
        );
      })}
    </div>
  );
}
