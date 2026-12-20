import { useEffect } from 'react';
import { Award } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ACHIEVEMENTS } from '../data/constants';
import { AchievementId } from '../types/game';

interface AchievementToastProps {
  achievementId: AchievementId | null;
}

export function AchievementToast({ achievementId }: AchievementToastProps) {
  const def = achievementId ? ACHIEVEMENTS.find((a) => a.id === achievementId) : undefined;

  useEffect(() => {
    if (!achievementId || !def) return;
    soundEngine.playLevelComplete();
  }, [achievementId, def]);

  if (!achievementId || !def) return null;

  return (
    <div
      key={achievementId}
      role="status"
      aria-live="polite"
      className="animate-toast-slide-in fixed bottom-6 right-6 z-50 flex items-center gap-3 bevel-panel border-amber-400/80 px-4 py-3 shadow-2xl max-w-sm"
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-amber-500/20 border border-amber-400/50 text-amber-300">
        <Award className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[11px] font-semibold tracking-wide text-amber-400">
          Logro desbloqueado
        </div>
        <div className="font-pixel text-xs text-white truncate">{def.title}</div>
        <div className="text-xs text-slate-300 truncate">{def.description}</div>
      </div>
    </div>
  );
}
