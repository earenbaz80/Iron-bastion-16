import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AchievementToast } from './components/AchievementToast';
import { CodexModal } from './components/CodexModal';
import { GameView } from './components/GameView';
import { GarageModal } from './components/GarageModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { SquadsModal } from './components/SquadsModal';
import { StatsModal } from './components/StatsModal';
import { getUnlockedStartSectors, TitleMenu } from './components/TitleMenu';
import { TutorialMode } from './components/TutorialMode';
import { ACHIEVEMENTS } from './data/constants';
import {
  computeLoginStreak,
  generateDailyContracts,
  generateWeeklyChallenges,
  getCurrentWeekKey,
  getDailyChallengeConfig,
  getStreakRewardScrap,
  getTodayDateKey,
} from './engine/gameLogic';
import { loadLocalProfile, saveLocalProfile } from './services/apiClient';
import {
  AchievementId,
  BiomeId,
  DailyContractMetric,
  Difficulty,
  GameMode,
  MutatorId,
  SkinId,
  UserProfile,
} from './types/game';
import { hapticsEngine } from './utils/haptics';

type ScreenState = 'TITLE_MENU' | 'TUTORIAL' | 'PLAYING';
type ModalKind =
  | 'none'
  | 'garage'
  | 'stats'
  | 'leaderboard'
  | 'squads'
  | 'codex'
  | 'settings';

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => loadLocalProfile());
  const [screen, setScreen] = useState<ScreenState>('TITLE_MENU');
  const [activeModal, setActiveModal] = useState<ModalKind>('none');
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('general');
  const [selectedMode, setSelectedMode] = useState<GameMode>('1p_campaign');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('veteran');
  const [versusBots, setVersusBots] = useState<boolean[]>([false, false, true, true]);
  const [startSector, setStartSector] = useState<number>(1);
  const [selectedBiome, setSelectedBiome] = useState<BiomeId | 'auto'>('auto');
  const [selectedMutators, setSelectedMutators] = useState<MutatorId[]>([]);
  const [pendingCampaignFromTutorial, setPendingCampaignFromTutorial] = useState<boolean>(false);
  const [toastAchievement, setToastAchievement] = useState<AchievementId | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    saveLocalProfile(profile);
    soundEngine.setSettings(
      profile.musicEnabled,
      profile.sfxEnabled,
      profile.masterVolume ?? 0.85,
      profile.musicVolume ?? 0.75,
      profile.sfxVolume ?? 0.85
    );
    soundEngine.setJukeboxTrack(profile.jukeboxTrack ?? 'auto');
    soundEngine.setAmbientEnabled(profile.ambientAudioEnabled ?? true);
    hapticsEngine.setEnabled(profile.hapticsEnabled ?? true);
  }, [profile]);

  useEffect(() => {
    const unlocked = getUnlockedStartSectors(profile.stats.highestSector);
    if (!unlocked.includes(startSector)) {
      setStartSector(1);
    }
  }, [profile.stats.highestSector, startSector]);

  useEffect(() => {
    if (screen === 'TITLE_MENU') {
      soundEngine.setMusicPaused(false);
      soundEngine.setMusicState('menu');
    }
  }, [screen]);

  useEffect(() => {
    if (activeModal === 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        setActiveModal('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const updateProfile = useCallback((updater: (prev: UserProfile) => UserProfile) => {
    setProfile((prev) => updater(prev));
  }, []);

  const unlockAchievement = useCallback((id: AchievementId) => {
    setProfile((prev) => {
      if (prev.unlockedAchievements.includes(id)) return prev;
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      const nextSkins: SkinId[] =
        def?.rewardSkin && !prev.unlockedSkins.includes(def.rewardSkin)
          ? [...prev.unlockedSkins, def.rewardSkin]
          : prev.unlockedSkins;

      setToastAchievement(id);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastAchievement(null);
      }, 4000);

      return {
        ...prev,
        unlockedAchievements: [...prev.unlockedAchievements, id],
        unlockedSkins: nextSkins,
      };
    });
  }, []);

  const handleStartGame = useCallback(() => {
    soundEngine.unlock();
    hapticsEngine.uiTap();
    setActiveModal('none');
    setPendingCampaignFromTutorial(false);
    setScreen('PLAYING');
  }, []);

  const handleOpenTutorial = useCallback(() => {
    soundEngine.unlock();
    hapticsEngine.uiTap();
    setActiveModal('none');
    setPendingCampaignFromTutorial(false);
    setScreen('TUTORIAL');
  }, []);

  const handleTutorialToCampaign = useCallback(() => {
    soundEngine.unlock();
    hapticsEngine.uiTap();
    setProfile((prev) => (prev.tutorialCompleted ? prev : { ...prev, tutorialCompleted: true }));
    setSelectedMode('1p_campaign');
    setPendingCampaignFromTutorial(false);
    setScreen('PLAYING');
  }, []);

  useEffect(() => {
    if (screen !== 'TITLE_MENU' || activeModal !== 'none') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Enter' || e.repeat) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'BUTTON' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'A') {
        return;
      }
      e.preventDefault();
      handleStartGame();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeModal, handleStartGame]);

  const handleToggleVersusBot = (idx: number) => {
    setVersusBots((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleToggleMutator = useCallback((id: MutatorId) => {
    setSelectedMutators((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const handleWeeklyProgress = useCallback(
    (metric: DailyContractMetric | 'barrels', delta: number) => {
      if (delta <= 0) return;
      const weekKey = getCurrentWeekKey();
      const defs = generateWeeklyChallenges(weekKey).filter((d) => d.metric === metric);
      if (defs.length === 0) return;
      setProfile((prev) => {
        const current =
          prev.weeklyChallenges?.weekKey === weekKey
            ? prev.weeklyChallenges
            : { weekKey, progress: {}, claimed: [] };
        const nextProgress = { ...current.progress };
        for (const d of defs) {
          nextProgress[d.id] = Math.min(d.target, (nextProgress[d.id] ?? 0) + delta);
        }
        return {
          ...prev,
          weeklyChallenges: {
            weekKey,
            progress: nextProgress,
            claimed: current.claimed,
          },
        };
      });
    },
    []
  );

  const handleContractProgress = useCallback(
    (metric: DailyContractMetric, delta: number) => {
      if (delta <= 0) return;
      handleWeeklyProgress(metric, delta);
      const todayKey = getTodayDateKey();
      const defs = generateDailyContracts(todayKey).filter((d) => d.metric === metric);
      if (defs.length === 0) return;
      setProfile((prev) => {
        const current =
          prev.dailyContracts?.dateKey === todayKey
            ? prev.dailyContracts
            : { dateKey: todayKey, progress: {}, claimed: [] };
        const nextProgress = { ...current.progress };
        for (const d of defs) {
          nextProgress[d.id] = Math.min(d.target, (nextProgress[d.id] ?? 0) + delta);
        }
        return {
          ...prev,
          dailyContracts: {
            dateKey: todayKey,
            progress: nextProgress,
            claimed: current.claimed,
          },
        };
      });
    },
    [handleWeeklyProgress]
  );

  const handleClaimWeekly = useCallback((challengeId: string, rewardScrap: number) => {
    const weekKey = getCurrentWeekKey();
    soundEngine.playAchievement();
    setProfile((prev) => {
      const current =
        prev.weeklyChallenges?.weekKey === weekKey
          ? prev.weeklyChallenges
          : { weekKey, progress: {}, claimed: [] };
      if (current.claimed.includes(challengeId)) return prev;
      return {
        ...prev,
        scrap: prev.scrap + rewardScrap,
        weeklyChallenges: {
          weekKey,
          progress: current.progress,
          claimed: [...current.claimed, challengeId],
        },
      };
    });
  }, []);

  const handleClaimContract = useCallback((contractId: string, rewardScrap: number) => {
    const todayKey = getTodayDateKey();
    soundEngine.playAchievement();
    setProfile((prev) => {
      const current =
        prev.dailyContracts?.dateKey === todayKey
          ? prev.dailyContracts
          : { dateKey: todayKey, progress: {}, claimed: [] };
      if (current.claimed.includes(contractId)) return prev;
      return {
        ...prev,
        scrap: prev.scrap + rewardScrap,
        dailyContracts: {
          dateKey: todayKey,
          progress: current.progress,
          claimed: [...current.claimed, contractId],
        },
      };
    });
  }, []);

  const handleClaimStreak = useCallback(() => {
    const todayKey = getTodayDateKey();
    soundEngine.playAchievement();
    setProfile((prev) => {
      const nextState = computeLoginStreak(prev.loginStreak, todayKey);
      if (nextState.claimedDateKey === todayKey) return prev;
      const bonus = getStreakRewardScrap(nextState.streak);
      return {
        ...prev,
        scrap: prev.scrap + bonus,
        loginStreak: {
          ...nextState,
          claimedDateKey: todayKey,
        },
      };
    });
  }, []);

  const handleRenamePlayer = useCallback((playerIdx: number, rawCallsign: string) => {
    const sanitized = rawCallsign
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_\- ]/g, '')
      .slice(0, 14);
    const nextCallsign = sanitized || `PILOTO-${playerIdx + 1}`;
    setProfile((prev) => ({
      ...prev,
      players: prev.players.map((pl, i) =>
        i === playerIdx ? { ...pl, callsign: nextCallsign } : pl
      ),
    }));
  }, []);

  return (
    <div className="relative min-h-screen bg-[#051f28] text-cyan-50">
      {screen === 'TITLE_MENU' ? (
        <TitleMenu
          profile={profile}
          selectedMode={selectedMode}
          selectedDifficulty={selectedDifficulty}
          versusBots={versusBots}
          startSector={startSector}
          selectedBiome={selectedBiome}
          selectedMutators={selectedMutators}
          onSelectMode={setSelectedMode}
          onSelectDifficulty={setSelectedDifficulty}
          onToggleVersusBot={handleToggleVersusBot}
          onSelectStartSector={setStartSector}
          onSelectBiome={setSelectedBiome}
          onToggleMutator={handleToggleMutator}
          onClaimContract={handleClaimContract}
          onClaimWeekly={handleClaimWeekly}
          onClaimStreak={handleClaimStreak}
          onRenamePlayer={handleRenamePlayer}
          onSelectSecondaryWeapon={(kind) =>
            updateProfile((prev) => ({ ...prev, secondaryWeapon: kind }))
          }
          onStartGame={handleStartGame}
          onOpenGarage={() => {
            soundEngine.unlock();
            setActiveModal('garage');
          }}
          onOpenStats={() => {
            soundEngine.unlock();
            setActiveModal('stats');
          }}
          onOpenLeaderboard={() => {
            soundEngine.unlock();
            setActiveModal('leaderboard');
          }}
          onOpenSquads={() => {
            soundEngine.unlock();
            setActiveModal('squads');
          }}
          onOpenCodex={() => {
            soundEngine.unlock();
            setActiveModal('codex');
          }}
          onOpenSettings={(tab = 'general') => {
            soundEngine.unlock();
            setSettingsTab(tab);
            setActiveModal('settings');
          }}
          onOpenTutorial={handleOpenTutorial}
        />
      ) : screen === 'TUTORIAL' ? (
        <TutorialMode
          profile={profile}
          pendingCampaignLaunch={pendingCampaignFromTutorial}
          onUpdateProfile={updateProfile}
          onCompleteToCampaign={handleTutorialToCampaign}
          onExitToMenu={() => {
            setPendingCampaignFromTutorial(false);
            setScreen('TITLE_MENU');
          }}
        />
      ) : (
        <GameView
          mode={selectedMode}
          difficulty={selectedDifficulty}
          versusBots={versusBots}
          initialSector={startSector}
          initialBiome={
            selectedMode === 'daily_challenge'
              ? getDailyChallengeConfig(getTodayDateKey()).biome
              : selectedBiome
          }
          mutators={
            selectedMode === 'proving_grounds'
              ? []
              : selectedMode === 'daily_challenge'
                ? getDailyChallengeConfig(getTodayDateKey()).mutators
                : selectedMutators
          }
          profile={profile}
          onUpdateProfile={updateProfile}
          onUnlockAchievement={unlockAchievement}
          onContractProgress={handleContractProgress}
          onWeeklyProgress={handleWeeklyProgress}
          onOpenGarage={() => {
            soundEngine.unlock();
            setActiveModal('garage');
          }}
          onExitToMenu={() => setScreen('TITLE_MENU')}
        />
      )}

      {activeModal === 'garage' && (
        <GarageModal
          profile={profile}
          onUpdateProfile={updateProfile}
          onUnlockAchievement={unlockAchievement}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'stats' && (
        <StatsModal
          profile={profile}
          onReplaceProfile={(next) => setProfile(next)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'leaderboard' && (
        <LeaderboardModal
          mySquadId={profile.squad?.id ?? null}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'squads' && (
        <SquadsModal
          profile={profile}
          onUpdateProfile={updateProfile}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'codex' && (
        <CodexModal
          profile={profile}
          onClose={() => setActiveModal('none')}
        />
      )}

      {activeModal === 'settings' && (
        <SettingsModal
          profile={profile}
          initialTab={settingsTab}
          onUpdateProfile={updateProfile}
          onClose={() => setActiveModal('none')}
        />
      )}

      {profile.crtEnabled && screen === 'TITLE_MENU' && (
        <div className="crt-overlay pointer-events-none fixed inset-0 z-50" />
      )}

      <AchievementToast achievementId={toastAchievement} />
    </div>
  );
}
