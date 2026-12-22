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
      className="animate-toast-slide-in fixed bottom-6 right-6 z-50 flex items-center gap-3 bastion-panel border-cyan-300/80 px-4 py-3 shadow-[0_0_26px_rgba(34,211,238,0.28)] max-w-sm"
    >
      <span className="h-10 w-1 shrink-0 bg-orange-400" />
      <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-emerald-500/20 border border-emerald-400/60 text-emerald-300">
        <Award className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-orange-300">
          Logro desbloqueado
        </div>
        <div className="font-tactical font-bold uppercase tracking-wider text-sm text-white truncate">{def.title}</div>
        <div className="text-xs text-cyan-100/80 truncate">{def.description}</div>
      </div>
    </div>
  );
}
