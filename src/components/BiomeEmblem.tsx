import { useState } from 'react';
import { BIOME_UI_PALETTES } from '../data/biomePalettes';
import { BiomeId } from '../types/game';

export const BIOME_EMBLEM_ASSETS: Partial<Record<BiomeId, { src: string; alt: string }>> = {
  highway: {
    src: '/src/assets/images/biome_emblem_highway_1796847709860.jpg',
    alt: 'Emblema 16-bits del bioma Carretera Desértica',
  },
  forest: {
    src: '/src/assets/images/biome_emblem_forest_1796847710236.jpg',
    alt: 'Emblema 16-bits del bioma Sendero del Bosque',
  },
  asphalt: {
    src: '/src/assets/images/biome_emblem_asphalt_1796847710717.jpg',
    alt: 'Emblema 16-bits del bioma Asfalto Urbano',
  },
  desert: {
    src: '/src/assets/images/biome_emblem_desert_1796847711038.jpg',
    alt: 'Emblema 16-bits del bioma Desierto',
  },
  foundry: {
    src: '/src/assets/images/biome_emblem_foundry_1796847716677.jpg',
    alt: 'Emblema 16-bits del bioma Fundición',
  },
  citadel: {
    src: '/src/assets/images/biome_emblem_citadel_1796847711840.jpg',
    alt: 'Emblema 16-bits del bioma Ciudadela',
  },
};

interface BiomeEmblemProps {
  biome: BiomeId | 'auto';
  className?: string;
}

function CoastEmblemSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-label="Emblema 16-bits del bioma Costa Naval"
      className={`pixel-canvas block ${className}`}
    >
      <rect width="32" height="32" fill="#0B2239" />
      {/* Sky horizon & sun glint */}
      <rect x="0" y="0" width="32" height="11" fill="#0284C7" />
      <rect x="22" y="2" width="6" height="6" fill="#FDE047" />
      {/* Ocean waves */}
      <rect x="0" y="11" width="32" height="11" fill="#0369A1" />
      <rect x="2" y="13" width="8" height="2" fill="#38BDF8" />
      <rect x="14" y="16" width="9" height="2" fill="#BAE6FD" />
      <rect x="0" y="20" width="32" height="2" fill="#E0F2FE" />
      {/* Sandy shore & dock */}
      <rect x="0" y="22" width="32" height="10" fill="#D97706" />
      <rect x="0" y="22" width="32" height="3" fill="#FCD34D" />
      <rect x="15" y="18" width="10" height="7" fill="#78350F" />
      <rect x="16" y="19" width="8" height="2" fill="#A16207" />
      {/* Lighthouse */}
      <rect x="5" y="8" width="6" height="16" fill="#F8FAFC" />
      <rect x="5" y="11" width="6" height="3" fill="#EF4444" />
      <rect x="5" y="17" width="6" height="3" fill="#EF4444" />
      <rect x="6" y="5" width="4" height="3" fill="#FEF08A" />
      <rect x="5" y="4" width="6" height="1" fill="#1E293B" />
    </svg>
  );
}

function GlacierEmblemSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-label="Emblema 16-bits del bioma Glaciar Alpino"
      className={`pixel-canvas block ${className}`}
    >
      <rect width="32" height="32" fill="#0F2940" />
      {/* Aurora alpine sky */}
      <rect x="0" y="0" width="32" height="14" fill="#1E3A5F" />
      <rect x="3" y="2" width="12" height="2" fill="#34D399" />
      <rect x="12" y="4" width="14" height="2" fill="#38BDF8" />
      {/* Mountain peaks */}
      <polygon points="2,20 11,7 20,20" fill="#64748B" />
      <polygon points="7,12 11,7 15,12" fill="#F8FAFC" />
      <polygon points="14,21 23,9 31,21" fill="#475569" />
      <polygon points="19,14 23,9 27,14" fill="#E2E8F0" />
      {/* Snow plain & frozen river */}
      <rect x="0" y="20" width="32" height="12" fill="#CBD5E1" />
      <rect x="0" y="20" width="32" height="3" fill="#F8FAFC" />
      <rect x="0" y="24" width="32" height="5" fill="#7DD3FC" />
      <rect x="5" y="25" width="7" height="2" fill="#E0F2FE" />
      <rect x="19" y="26" width="8" height="2" fill="#F0F9FF" />
      {/* Pine & ice crystal */}
      <rect x="3" y="18" width="4" height="5" fill="#14532D" />
      <rect x="25" y="17" width="3" height="6" fill="#38BDF8" />
    </svg>
  );
}

function ProceduralRotationSvg({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-label="Emblema táctico de rotación procedural de biomas"
      className={`pixel-canvas block ${className}`}
    >
      <rect width="32" height="32" fill="#090C11" />
      <polygon
        points="10,2 22,2 30,10 30,22 22,30 10,30 2,22 2,10"
        fill="#334155"
        stroke="#0F172A"
        strokeWidth="1"
      />
      <polygon
        points="11,5 21,5 27,11 27,21 21,27 11,27 5,21 5,11"
        fill="#0B111B"
      />
      <rect x="7" y="7" width="9" height="9" fill="#9A3412" />
      <rect x="16" y="7" width="9" height="9" fill="#065F46" />
      <rect x="7" y="16" width="9" height="9" fill="#B45309" />
      <rect x="16" y="16" width="9" height="9" fill="#0369A1" />
      <rect x="8" y="8" width="5" height="2" fill="#FB923C" />
      <rect x="19" y="9" width="4" height="4" fill="#34D399" />
      <rect x="8" y="19" width="5" height="3" fill="#FBBF24" />
      <rect x="19" y="18" width="4" height="5" fill="#38BDF8" />
      <rect x="15" y="6" width="2" height="20" fill="#090C11" />
      <rect x="6" y="15" width="20" height="2" fill="#090C11" />
      <rect x="13" y="13" width="6" height="6" fill="#090C11" />
      <rect x="14" y="14" width="4" height="4" fill="#FDE047" />
      <rect x="11" y="3" width="1" height="1" fill="#94A3B8" />
      <rect x="20" y="3" width="1" height="1" fill="#94A3B8" />
      <rect x="28" y="11" width="1" height="1" fill="#94A3B8" />
      <rect x="28" y="20" width="1" height="1" fill="#94A3B8" />
      <rect x="11" y="28" width="1" height="1" fill="#94A3B8" />
      <rect x="20" y="28" width="1" height="1" fill="#94A3B8" />
      <rect x="3" y="11" width="1" height="1" fill="#94A3B8" />
      <rect x="3" y="20" width="1" height="1" fill="#94A3B8" />
    </svg>
  );
}

export function BiomeEmblem({ biome, className = 'h-12 w-12' }: BiomeEmblemProps) {
  const [failed, setFailed] = useState(false);
  const palette = BIOME_UI_PALETTES[biome];

  if (biome === 'auto') {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#090C11] border ${palette.border} ${className}`}
      >
        <ProceduralRotationSvg className="w-full h-full" />
      </div>
    );
  }

  if (biome === 'coast') {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#090C11] border ${palette.border} ${className}`}
      >
        <CoastEmblemSvg className="w-full h-full" />
      </div>
    );
  }

  if (biome === 'glacier') {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#090C11] border ${palette.border} ${className}`}
      >
        <GlacierEmblemSvg className="w-full h-full" />
      </div>
    );
  }

  const asset = BIOME_EMBLEM_ASSETS[biome];

  if (failed || !asset) {
    return (
      <div
        aria-label={asset?.alt ?? `Emblema del bioma ${biome}`}
        className={`relative shrink-0 overflow-hidden bg-[#090C11] border ${palette.border} flex items-center justify-center ${className}`}
      >
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className="w-4/5 h-4/5"
        >
          <polygon
            points="7,2 17,2 22,7 22,17 17,22 7,22 2,17 2,7"
            fill="#1E293B"
            stroke={palette.accentHex}
            strokeWidth="1.5"
          />
          <rect x="8" y="8" width="8" height="8" fill={palette.accentHex} />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-[#090C11] border ${palette.border} ${className}`}
    >
      <img
        src={asset.src}
        alt={asset.alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="pixel-canvas block w-full h-full object-cover"
      />
    </div>
  );
}
