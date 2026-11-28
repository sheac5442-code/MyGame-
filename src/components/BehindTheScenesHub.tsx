import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Eye,
  EyeOff,
  Film,
  KeyRound,
  Lock,
  Mic,
  Play,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import {
  BtsCategoryId,
  BtsCharacterDossier,
  BtsProgressState,
  BtsSceneDefinition,
} from '../types/behindTheScenes';
import { CharacterId, VenueId } from '../types/game';
import {
  ALL_BTS_CHARACTER_DOSSIERS,
  BTS_CATEGORIES,
  BTS_CURATED_COLLECTIONS,
  BTS_SCENES,
  FEATURED_GROUP_CAST_IDS,
  getBtsDossierByCharacterId,
  getBtsScenesByCharacter,
} from '../data/behindTheScenesIndex';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import { CUTSCENE_CAST_META } from '../data/cinematicCutscenesData';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import { VENUES } from '../data/venuesAndStore';
import { CastPortraitImg } from './CastPortraitImg';
import { BehindTheScenesPlayer } from './BehindTheScenesPlayer';

interface BehindTheScenesHubProps {
  isOpen: boolean;
  activeSeason: number;
  completedEpisodes: number[];
  progress: BtsProgressState;
  isMuted: boolean;
  subtitlesEnabled: boolean;
  onUpdateProgress: (next: BtsProgressState) => void;
  onToggleMute: () => void;
  onToggleSubtitles: () => void;
  onClose: () => void;
}

type HubSection = 'overview' | 'categories' | 'dossiers' | 'seasons' | 'collections';

function getPortraitForBtsCharacter(charId: CharacterId): string | undefined {
  if (charId === 'luna') return ILLUSTRATED_2D_SPRITES.luna;
  if (charId === 'amara') return CUTSCENE_CAST_META.nylah.spriteUrl;
  if (charId === 'zena') return CUTSCENE_CAST_META.zena.spriteUrl;
  if (charId === 'jayda') return CUTSCENE_CAST_META.jayda.spriteUrl;
  if (charId === 'nyx') return CUTSCENE_CAST_META.nyx.spriteUrl;
  if (charId === 'priya') return CUTSCENE_CAST_META.priya.spriteUrl;
  if (charId === 'saige') return CUTSCENE_CAST_META.saige.spriteUrl;
  return CAST_ROSTER[charId]?.portraitUrl;
}

const FEATURED_DIRECT_PORTRAIT_IDS = new Set<string>([
  'luna',
  'amara',
  'zena',
  'jayda',
  'nyx',
  'priya',
  'saige',
]);

const BtsPortrait: React.FC<{
  characterId: CharacterId;
  alt: string;
  className?: string;
}> = ({ characterId, alt, className = 'w-full h-full object-cover object-top' }) => {
  const directSrc = getPortraitForBtsCharacter(characterId);
  if (FEATURED_DIRECT_PORTRAIT_IDS.has(characterId) && directSrc) {
    return (
      <img
        src={directSrc}
        alt={alt}
        referrerPolicy="no-referrer"
        className={className}
      />
    );
  }
  return (
    <CastPortraitImg
      characterId={characterId}
      fallbackSrc={directSrc}
      alt={alt}
      className={className}
    />
  );
};

function getNameForBtsCharacter(charId: CharacterId): string {
  if (charId === 'luna') return 'Luna';
  return CAST_ROSTER[charId]?.name || charId;
}

export const BehindTheScenesHub: React.FC<BehindTheScenesHubProps> = ({
  isOpen,
  activeSeason,
  completedEpisodes,
  progress,
  isMuted,
  subtitlesEnabled,
  onUpdateProgress,
  onToggleMute,
  onToggleSubtitles,
  onClose,
}) => {
  const [section, setSection] = useState<HubSection>('overview');
  const [selectedCategory, setSelectedCategory] = useState<BtsCategoryId | 'all'>('all');
  const [selectedSeasonFilter, setSelectedSeasonFilter] = useState<number | 'all'>('all');
  const [dossierEraFilter, setDossierEraFilter] = useState<'all' | 'featured' | 1 | 2 | 3 | 4>('all');
  const [dossierSearch, setDossierSearch] = useState('');
  const [selectedDossier, setSelectedDossier] = useState<BtsCharacterDossier | null>(null);

  // Active playback state
  const [playingScene, setPlayingScene] = useState<BtsSceneDefinition | null>(null);
  const [playingConfessional, setPlayingConfessional] = useState<BtsCharacterDossier | null>(null);
  const [spoilerConfirmScene, setSpoilerConfirmScene] = useState<BtsSceneDefinition | null>(null);

  const highestPlayerSeason = useMemo(() => {
    const maxFromCompleted =
      completedEpisodes.length > 0 ? Math.ceil(Math.max(...completedEpisodes) / 12) : 1;
    return Math.max(activeSeason, maxFromCompleted, 1);
  }, [activeSeason, completedEpisodes]);

  const unlockedSet = useMemo(() => new Set(progress.unlockedSceneIds), [progress.unlockedSceneIds]);
  const watchedSet = useMemo(() => new Set(progress.watchedSceneIds), [progress.watchedSceneIds]);
  const watchedConfSet = useMemo(
    () => new Set(progress.watchedConfessionalIds),
    [progress.watchedConfessionalIds]
  );

  const availableSeasons = useMemo(
    () => Array.from(new Set(BTS_SCENES.map((s) => s.seasonNumber))).sort((a, b) => a - b),
    []
  );

  const filteredScenes = useMemo(() => {
    return BTS_SCENES.filter((s) => {
      if (selectedCategory !== 'all' && s.categoryId !== selectedCategory) return false;
      if (selectedSeasonFilter !== 'all' && s.seasonNumber !== selectedSeasonFilter) return false;
      return true;
    });
  }, [selectedCategory, selectedSeasonFilter]);

  const filteredDossiers = useMemo(() => {
    const q = dossierSearch.trim().toLowerCase();
    return ALL_BTS_CHARACTER_DOSSIERS.filter((d) => {
      if (dossierEraFilter === 'featured' && !d.featuredGroupMember) return false;
      if (typeof dossierEraFilter === 'number' && d.generation !== dossierEraFilter) return false;
      if (!q) return true;
      return (
        d.displayName.toLowerCase().includes(q) ||
        d.moniker.toLowerCase().includes(q) ||
        d.hometown.toLowerCase().includes(q)
      );
    });
  }, [dossierEraFilter, dossierSearch]);

  if (!isOpen) return null;

  const isSceneUnlocked = (scene: BtsSceneDefinition) =>
    scene.unlockKeyCost === 0 || unlockedSet.has(scene.id);

  const isSpoilerForPlayer = (scene: BtsSceneDefinition) =>
    progress.spoilerShieldEnabled && scene.spoilerSeason > highestPlayerSeason;

  const handleRequestLaunchScene = (scene: BtsSceneDefinition) => {
    if (!isSceneUnlocked(scene)) {
      if (progress.vaultKeys >= scene.unlockKeyCost) {
        onUpdateProgress({
          ...progress,
          unlockedSceneIds: Array.from(new Set([...progress.unlockedSceneIds, scene.id])),
          vaultKeys: Math.max(0, progress.vaultKeys - scene.unlockKeyCost),
        });
      } else {
        return;
      }
    }

    if (isSpoilerForPlayer(scene)) {
      setSpoilerConfirmScene(scene);
      return;
    }

    setPlayingConfessional(null);
    setPlayingScene(scene);
  };

  const handleLaunchConfessional = (dossier: BtsCharacterDossier) => {
    setPlayingScene(null);
    setPlayingConfessional(dossier);
  };

  const handleCompleteScene = (sceneId: string) => {
    const alreadyWatched = progress.watchedSceneIds.includes(sceneId);
    onUpdateProgress({
      ...progress,
      watchedSceneIds: alreadyWatched
        ? progress.watchedSceneIds
        : [...progress.watchedSceneIds, sceneId],
      vaultKeys: alreadyWatched ? progress.vaultKeys : progress.vaultKeys + 1,
    });
  };

  const handleCompleteConfessional = (characterId: CharacterId) => {
    const alreadyWatched = progress.watchedConfessionalIds.includes(characterId);
    onUpdateProgress({
      ...progress,
      watchedConfessionalIds: alreadyWatched
        ? progress.watchedConfessionalIds
        : [...progress.watchedConfessionalIds, characterId],
      vaultKeys: alreadyWatched ? progress.vaultKeys : progress.vaultKeys + 1,
    });
  };

  const handleExplorePerspective = (sceneId: string, perspectiveId: string) => {
    const prev = progress.exploredPerspectives[sceneId] || [];
    if (prev.includes(perspectiveId)) return;
    onUpdateProgress({
      ...progress,
      exploredPerspectives: {
        ...progress.exploredPerspectives,
        [sceneId]: [...prev, perspectiveId],
      },
    });
  };

  const handleUnlockSecretEnding = (secretId: string) => {
    if (progress.unlockedSecretEndingIds.includes(secretId)) return;
    onUpdateProgress({
      ...progress,
      unlockedSecretEndingIds: [...progress.unlockedSecretEndingIds, secretId],
      vaultKeys: progress.vaultKeys + 1,
    });
  };

  const handleToggleSpoilerShield = () => {
    onUpdateProgress({
      ...progress,
      spoilerShieldEnabled: !progress.spoilerShieldEnabled,
    });
  };

  const renderSceneCard = (scene: BtsSceneDefinition) => {
    const unlocked = isSceneUnlocked(scene);
    const watched = watchedSet.has(scene.id);
    const hasSpoiler = isSpoilerForPlayer(scene);
    const venue = VENUES[scene.venueId] || VENUES[VenueId.BOARDROOM_COURT];
    const categoryMeta = BTS_CATEGORIES.find((c) => c.id === scene.categoryId);

    return (
      <article
        key={scene.id}
        className="group bg-[#12101a] border border-white/10 hover:border-white/25 rounded-2xl overflow-hidden flex flex-col transition-colors"
      >
        <div className="relative h-44 w-full overflow-hidden bg-[#0a0812]">
          <img
            src={venue.backgroundUrl}
            alt={scene.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
              hasSpoiler ? 'blur-[2px] opacity-65' : 'opacity-85'
            }`}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#12101a] via-[#12101a]/35 to-transparent" />

          {/* Featured Cast Strip Over Backdrop */}
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
            <div className="flex items-center -space-x-2">
              {scene.charactersPresent.slice(0, 4).map((cid) => (
                <div
                  key={cid}
                  className="w-9 h-9 rounded-full overflow-hidden border border-white/30 bg-[#1a1528] shrink-0"
                >
                  <BtsPortrait
                    characterId={cid}
                    alt={getNameForBtsCharacter(cid)}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              ))}
              {scene.charactersPresent.length > 4 && (
                <span className="pl-3 text-[11px] font-semibold text-slate-200">
                  +{scene.charactersPresent.length - 4}
                </span>
              )}
            </div>
            <span className="text-[11px] font-mono tabular-nums text-slate-200">
              {scene.durationLabel}
            </span>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-400">
              <span className="text-amber-300 font-semibold">{categoryMeta?.shortTitle}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {scene.timelineRelation} S{String(scene.seasonNumber).padStart(2, '0')}
                {scene.episodeNumber ? ` E${String(scene.episodeNumber).padStart(2, '0')}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span>{scene.canonStatus}</span>
            </div>

            <h3 className="text-base sm:text-lg font-bold text-white leading-snug">{scene.title}</h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-3">
              {scene.subtitle}
            </p>

            {scene.featuredGroupCast && (
              <p className="text-[11px] text-[#f472b6] font-medium">
                Featured Group Cast Cutscene
              </p>
            )}
            {scene.perspectiveBranches && (
              <p className="text-[11px] text-amber-300/90 font-medium">
                Interactive Multi-Perspective · Unlockable Secret Tape
              </p>
            )}
            {hasSpoiler && (
              <p className="text-[11px] text-amber-300 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Spoiler warning: references Season {scene.spoilerSeason}</span>
              </p>
            )}
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            <span className="text-xs text-slate-400 truncate">
              {watched ? 'Watched · Ready to Replay' : unlocked ? 'Unlocked' : `Requires ${scene.unlockKeyCost} Vault Key`}
            </span>

            {unlocked ? (
              <button
                type="button"
                onClick={() => handleRequestLaunchScene(scene)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {watched ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                <span>{watched ? 'Replay' : 'Watch Scene'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleRequestLaunchScene(scene)}
                disabled={progress.vaultKeys < scene.unlockKeyCost}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-white/10 disabled:text-slate-400 text-[#09080f] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>
                  {progress.vaultKeys >= scene.unlockKeyCost
                    ? `Unlock (${scene.unlockKeyCost} Key)`
                    : 'Watch Scenes for Key'}
                </span>
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="fixed inset-0 z-[110] bg-[#09080d] text-white flex flex-col overflow-hidden">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="shrink-0 bg-[#09080d]/95 border-b border-white/10 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-6 backdrop-blur-md">
        {/* Zone 1: Single-line Brand Wordmark */}
        <div className="text-sm sm:text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          B2B.TV <span className="text-amber-300 font-semibold">Behind The Scenes</span>
        </div>

        {/* Zone 2: Concise Single-Line Nav Tabs */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'categories', label: '10 Categories' },
              { id: 'dossiers', label: 'Cast Dossiers' },
              { id: 'seasons', label: 'By Season' },
              { id: 'collections', label: 'Collections' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedDossier(null);
                setSection(item.id);
              }}
              className={`pb-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === item.id && !selectedDossier
                  ? 'text-white border-b-2 border-[#ec4899]'
                  : 'hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Show</span>
          </button>
        </div>
      </header>

      {/* Mobile Compact Section Switcher */}
      <div className="md:hidden shrink-0 px-4 py-2 border-b border-white/10 bg-[#0d0b14] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'categories', label: '10 Categories' },
            { id: 'dossiers', label: 'Cast Dossiers' },
            { id: 'seasons', label: 'By Season' },
            { id: 'collections', label: 'Collections' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setSelectedDossier(null);
              setSection(item.id);
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              section === item.id && !selectedDossier
                ? 'bg-[#ec4899] text-white'
                : 'bg-white/5 text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Main Scrollable Documentary Archive Canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10 space-y-10 pb-20">
          {/* =============================================================== */}
          {/* VIEW A: DETAILED 21-FACET CHARACTER DOSSIER                     */}
          {/* =============================================================== */}
          {selectedDossier ? (
            <div className="space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setSelectedDossier(null)}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>All Cast Dossiers</span>
                </button>
                <span className="text-xs text-slate-400">
                  {selectedDossier.eraLabel} · {selectedDossier.hometown}
                </span>
              </div>

              {/* Dossier Split Header */}
              <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-[#12101a] border border-white/10 flex flex-col">
                  <div className="relative h-80 lg:h-full min-h-[320px] bg-[#0b0912]">
                    <BtsPortrait
                      characterId={selectedDossier.characterId}
                      alt={selectedDossier.displayName}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#12101a] via-transparent to-transparent" />
                  </div>
                </div>

                <div className="lg:col-span-8 bg-[#12101a] border border-white/10 rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="text-xs text-amber-300 font-semibold">
                      Exclusive Character Profile · {selectedDossier.moniker}
                    </div>
                    <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
                      {selectedDossier.displayName}
                    </h1>
                    <p className="text-sm sm:text-base italic text-slate-200 leading-relaxed">
                      {selectedDossier.confessionalQuotePreview}
                    </p>

                    <div className="pt-4 border-t border-white/10 space-y-2">
                      <h2 className="text-xs font-semibold text-white">Established Game Canon</h2>
                      <ul className="space-y-1.5 text-xs sm:text-sm text-slate-300 list-disc pl-4">
                        {selectedDossier.establishedCanonFacts.map((fact, idx) => (
                          <li key={idx}>{fact}</li>
                        ))}
                      </ul>
                      <p className="text-[11px] text-slate-400 pt-1">
                        {selectedDossier.supplementalDisclaimer}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchConfessional(selectedDossier)}
                      className="min-h-[44px] px-6 py-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                    >
                      <Mic className="w-4 h-4" />
                      <span>
                        {watchedConfSet.has(selectedDossier.characterId)
                          ? `Replay Uncut Confessional: ${selectedDossier.confessionalTitle}`
                          : `Watch Uncut Confessional: ${selectedDossier.confessionalTitle}`}
                      </span>
                    </button>
                  </div>
                </div>
              </section>

              {/* 21-Facet Deep Documentary Psychology Grid */}
              <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-[#12101a] border border-white/10 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white pb-3 border-b border-white/10">
                    01. Roots, Upbringing &amp; Family
                  </h2>
                  <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                    <p><strong className="text-white">Life Before the Game:</strong> {selectedDossier.lifeBeforeGame}</p>
                    <p><strong className="text-white">Upbringing &amp; Childhood:</strong> {selectedDossier.upbringingAndChildhood}</p>
                    <p><strong className="text-white">Family Relationships:</strong> {selectedDossier.familyRelationships}</p>
                    <p><strong className="text-white">Personality:</strong> {selectedDossier.personality}</p>
                    <p><strong className="text-white">Ambitions:</strong> {selectedDossier.ambitions}</p>
                  </div>
                </div>

                <div className="bg-[#12101a] border border-white/10 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white pb-3 border-b border-white/10">
                    02. Vulnerability, Fears &amp; Boundaries
                  </h2>
                  <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                    <p><strong className="text-white">Insecurities:</strong> {selectedDossier.insecurities}</p>
                    <p><strong className="text-white">Biggest Fears:</strong> {selectedDossier.biggestFears}</p>
                    <p><strong className="text-white">Emotional Struggles:</strong> {selectedDossier.emotionalStruggles}</p>
                    <p><strong className="text-white">Personal Boundaries:</strong> {selectedDossier.personalBoundaries}</p>
                    <p><strong className="text-white">Trust Issues:</strong> {selectedDossier.trustIssues}</p>
                  </div>
                </div>

                <div className="bg-[#12101a] border border-white/10 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white pb-3 border-b border-white/10">
                    03. Alliances, Triggers &amp; Humor
                  </h2>
                  <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                    <p><strong className="text-white">Strengths:</strong> {selectedDossier.strengths.join(' · ')}</p>
                    <p><strong className="text-white">Weaknesses:</strong> {selectedDossier.weaknesses.join(' · ')}</p>
                    <p><strong className="text-white">Friendships:</strong> {selectedDossier.friendships}</p>
                    <p><strong className="text-white">Rivalries:</strong> {selectedDossier.rivalries}</p>
                    <p><strong className="text-white">What Makes Them Angry:</strong> {selectedDossier.whatMakesThemAngry}</p>
                    <p><strong className="text-white">What Makes Them Emotional:</strong> {selectedDossier.whatMakesThemEmotional}</p>
                    <p><strong className="text-white">What Makes Them Laugh:</strong> {selectedDossier.whatMakesThemLaugh}</p>
                  </div>
                </div>

                <div className="bg-[#12101a] border border-white/10 rounded-2xl p-6 space-y-4">
                  <h2 className="text-lg font-bold text-white pb-3 border-b border-white/10">
                    04. Private Truths &amp; Evolution
                  </h2>
                  <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                    <p><strong className="text-white">What They Hide:</strong> {selectedDossier.whatTheyHide}</p>
                    <p><strong className="text-white">What They Regret:</strong> {selectedDossier.whatTheyRegret}</p>
                    <p><strong className="text-white">What They Wish People Understood:</strong> {selectedDossier.whatTheyWishPeopleUnderstood}</p>
                    <p><strong className="text-white">How Experiences Shape Decisions:</strong> {selectedDossier.howExperiencesShapeDecisions}</p>
                    <p><strong className="text-white">Arc Across the Storyline:</strong> {selectedDossier.howTheyChangeAcrossSeasons}</p>
                  </div>
                </div>
              </section>

              {/* Exclusive Scenes Featuring This Character */}
              {(() => {
                const charScenes = getBtsScenesByCharacter(selectedDossier.characterId);
                if (charScenes.length === 0) return null;
                return (
                  <section className="space-y-4">
                    <h2 className="text-xl font-bold text-white">
                      Exclusive Behind The Scenes Episodes Featuring {selectedDossier.displayName}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {charScenes.map(renderSceneCard)}
                    </div>
                  </section>
                );
              })()}
            </div>
          ) : (
            <>
              {/* =============================================================== */}
              {/* VIEW B: OVERVIEW (EDITORIAL SPLIT HERO + 10 CATEGORIES + FEATURED) */}
              {/* =============================================================== */}
              {section === 'overview' && (
                <div className="space-y-12">
                  {/* Editorial Split Hero */}
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-7 bg-[#12101a] border border-white/10 rounded-2xl p-6 sm:p-10 flex flex-col justify-between gap-8">
                      <div className="space-y-4">
                        <p className="text-xs font-semibold text-amber-300 tracking-wide">
                          Baddies to Boardrooms · Exclusive Documentary Expansion
                        </p>
                        <h1 className="text-3xl sm:text-5xl font-bold text-white tracking-tight leading-[1.08] [text-wrap:balance]">
                          BEHIND THE SCENES: THE UNTOLD STORIES
                        </h1>
                        <p className="text-sm sm:text-base font-semibold text-[#f472b6] tracking-wide">
                          WHAT YOU DIDN’T SEE. WHAT THEY DIDN’T TELL YOU. WHAT REALLY HAPPENED.
                        </p>
                        <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
                          Step past the main broadcast across all 25 seasons. Experience voiced, animated private conversations, character flashbacks before fame, raw confessionals, multi-perspective showdowns, and off-camera vows without altering your main game progress.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleRequestLaunchScene(BTS_SCENES[1])}
                          className="min-h-[44px] px-6 py-3 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          <span>Watch Featured Group Premiere</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setSection('categories')}
                          className="min-h-[44px] px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-sm flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <Film className="w-4 h-4 text-amber-300" />
                          <span>Explore All 10 Categories</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleToggleSpoilerShield}
                          className="min-h-[44px] px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          {progress.spoilerShieldEnabled ? (
                            <EyeOff className="w-4 h-4 text-amber-300" />
                          ) : (
                            <Eye className="w-4 h-4 text-slate-400" />
                          )}
                          <span>
                            Spoiler Shield: {progress.spoilerShieldEnabled ? `On (Past S${highestPlayerSeason})` : 'Off'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Right Hero Visual: Featured 7 Group Cast Showcase */}
                    <div className="lg:col-span-5 bg-[#12101a] border border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-amber-300">Featured Documentary Cast</p>
                        <h2 className="text-lg font-bold text-white">
                          The Empire Coalition &amp; Full Franchise Roster
                        </h2>
                        <p className="text-xs text-slate-400">
                          Click any featured cast member to open their 21-point backstory dossier and playable uncut confessional.
                        </p>
                      </div>

                      <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-4 gap-3">
                        {FEATURED_GROUP_CAST_IDS.map((cid) => {
                          const dossier = getBtsDossierByCharacterId(cid);
                          return (
                            <button
                              key={cid}
                              type="button"
                              onClick={() => dossier && setSelectedDossier(dossier)}
                              className="group text-center space-y-1.5 cursor-pointer"
                            >
                              <div className="aspect-[3/4] rounded-xl overflow-hidden bg-[#0a0812] border border-white/10 group-hover:border-[#ec4899]/70 transition-colors">
                                <BtsPortrait
                                  characterId={cid}
                                  alt={getNameForBtsCharacter(cid)}
                                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                              <div className="text-[11px] font-semibold text-slate-200 group-hover:text-white truncate">
                                {getNameForBtsCharacter(cid).split(' ')[0]}
                              </div>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => setSection('dossiers')}
                          className="aspect-[3/4] rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 flex flex-col items-center justify-center p-2 text-center gap-1 transition-colors cursor-pointer"
                        >
                          <Users className="w-5 h-5 text-amber-300" />
                          <span className="text-[11px] font-semibold text-white">
                            All {ALL_BTS_CHARACTER_DOSSIERS.length} Cast
                          </span>
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Full-Width 4-Column Documentary Archive Metrics Strip */}
                  <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-[#12101a] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl font-bold font-mono tabular-nums text-white">
                        {watchedSet.size} / {BTS_SCENES.length}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Exclusive Scenes Watched</div>
                    </div>
                    <div className="bg-[#12101a] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl font-bold font-mono tabular-nums text-white">
                        {ALL_BTS_CHARACTER_DOSSIERS.length}
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Cast Dossiers &amp; Confessionals</div>
                    </div>
                    <div className="bg-[#12101a] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl font-bold font-mono tabular-nums text-amber-300 flex items-center gap-2">
                        <KeyRound className="w-5 h-5" />
                        <span>{progress.vaultKeys}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Vault Keys Available (+1 per scene)</div>
                    </div>
                    <div className="bg-[#12101a] border border-white/10 rounded-xl p-5">
                      <div className="text-2xl font-bold font-mono tabular-nums text-[#f472b6]">
                        {progress.unlockedSecretEndingIds.length} / 3
                      </div>
                      <div className="text-xs text-slate-400 mt-1">Secret Archive Tapes Unlocked</div>
                    </div>
                  </section>

                  {/* All 10 Exclusive Vault Categories Directory */}
                  <section className="space-y-5">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                          All 10 Exclusive Documentary Categories
                        </h2>
                        <p className="text-sm text-slate-400 mt-1">
                          Select any category to watch voiced, animated scenes and uncut character interviews.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                      {BTS_CATEGORIES.map((cat) => {
                        const count =
                          cat.id === 'confessionals'
                            ? ALL_BTS_CHARACTER_DOSSIERS.length + 1
                            : BTS_SCENES.filter((s) => s.categoryId === cat.id).length;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => {
                              if (cat.id === 'confessionals') {
                                setSelectedCategory('confessionals');
                                setSection('categories');
                              } else {
                                setSelectedCategory(cat.id);
                                setSection('categories');
                              }
                            }}
                            className="text-left p-5 rounded-xl bg-[#12101a] hover:bg-[#191625] border border-white/10 hover:border-amber-400/50 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
                          >
                            <div className="space-y-1.5">
                              <div className="text-xs font-mono tabular-nums text-amber-300">
                                {String(cat.order).padStart(2, '0')}.
                              </div>
                              <h3 className="text-sm font-bold text-white">{cat.title}</h3>
                              <p className="text-xs text-slate-400 leading-relaxed">{cat.tagline}</p>
                            </div>
                            <div className="flex items-center justify-between text-xs text-slate-300 pt-2 border-t border-white/5">
                              <span className="tabular-nums">{count} {count === 1 ? 'entry' : 'entries'}</span>
                              <ChevronRight className="w-3.5 h-3.5 text-amber-300" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Featured Premiere Episodes */}
                  <section className="space-y-5">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <h2 className="text-2xl font-bold text-white tracking-tight">
                          Start Watching: Featured Untold Episodes
                        </h2>
                        <p className="text-sm text-slate-400 mt-1">
                          Immediate access across the Featured Seven group, founding rivalries, and interactive multi-perspective scenes.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCategory('all');
                          setSection('categories');
                        }}
                        className="text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap cursor-pointer"
                      >
                        View all {BTS_SCENES.length} episodes →
                      </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {BTS_SCENES.slice(0, 6).map(renderSceneCard)}
                    </div>
                  </section>
                </div>
              )}

              {/* =============================================================== */}
              {/* VIEW C: ALL 10 CATEGORIES EXPLORER                              */}
              {/* =============================================================== */}
              {section === 'categories' && (
                <div className="space-y-6">
                  <div className="space-y-1">
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Exclusive Categories Archive
                    </h1>
                    <p className="text-sm text-slate-400">
                      Filter across all 10 Behind The Scenes categories. Every scene clearly labels established canon versus supplemental expansions.
                    </p>
                  </div>

                  {/* Interactive Category Filter Bar */}
                  <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#12101a] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedCategory('all')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        selectedCategory === 'all'
                          ? 'bg-[#ec4899] text-white'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      All ({BTS_SCENES.length})
                    </button>
                    {BTS_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          selectedCategory === cat.id
                            ? 'bg-[#ec4899] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {cat.order}. {cat.shortTitle}
                      </button>
                    ))}
                  </div>

                  {selectedCategory !== 'all' && (
                    <div className="pb-2 border-b border-white/10">
                      <h2 className="text-lg font-bold text-white">
                        {BTS_CATEGORIES.find((c) => c.id === selectedCategory)?.title}
                      </h2>
                      <p className="text-sm text-slate-400 mt-0.5">
                        {BTS_CATEGORIES.find((c) => c.id === selectedCategory)?.description}
                      </p>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredScenes.map(renderSceneCard)}
                  </div>

                  {/* Individual Cast Confessionals Shelf when Confessionals is selected */}
                  {selectedCategory === 'confessionals' && (
                    <section className="pt-6 border-t border-white/10 space-y-4">
                      <div>
                        <h2 className="text-xl font-bold text-white">
                          Individual Uncut Character Confessionals ({ALL_BTS_CHARACTER_DOSSIERS.length})
                        </h2>
                        <p className="text-sm text-slate-400 mt-0.5">
                          Launch any cast member’s solo private documentary interview right from the Confessional Chair.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {ALL_BTS_CHARACTER_DOSSIERS.map((d) => (
                          <div
                            key={d.characterId}
                            className="p-4 rounded-xl bg-[#12101a] border border-white/10 flex items-center justify-between gap-4"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-14 h-14 rounded-xl overflow-hidden bg-[#0a0812] border border-white/10 shrink-0">
                                <BtsPortrait
                                  characterId={d.characterId}
                                  alt={d.displayName}
                                  className="w-full h-full object-cover object-top"
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-bold text-white truncate">{d.displayName}</div>
                                <div className="text-xs text-amber-300 truncate">{d.confessionalTitle}</div>
                                <div className="text-[11px] text-slate-400 truncate">{d.confessionalSeasonRef}</div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleLaunchConfessional(d)}
                              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {watchedConfSet.has(d.characterId) ? 'Replay' : 'Watch'}
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* =============================================================== */}
              {/* VIEW D: FULL CAST DOSSIERS & CONFESSIONALS                      */}
              {/* =============================================================== */}
              {section === 'dossiers' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                        Cast Dossiers &amp; Private Confessionals
                      </h1>
                      <p className="text-sm text-slate-400 mt-1">
                        Every main character across all 4 generations plus the Featured Seven—each with a 21-point profile and voiced confessional interview.
                      </p>
                    </div>
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={dossierSearch}
                        onChange={(e) => setDossierSearch(e.target.value)}
                        placeholder="Search cast, city, or title..."
                        className="w-full min-h-[42px] pl-9 pr-3 py-2 rounded-lg bg-[#12101a] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                      />
                    </div>
                  </div>

                  {/* Era Filter Controls */}
                  <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#12101a] border border-white/10">
                    {(
                      [
                        { id: 'all', label: `All Cast (${ALL_BTS_CHARACTER_DOSSIERS.length})` },
                        { id: 'featured', label: 'Featured 7 Group' },
                        { id: 1, label: 'Generation 1' },
                        { id: 2, label: 'Generation 2' },
                        { id: 3, label: 'Generation 3' },
                        { id: 4, label: 'Generation 4 · Next Chapter' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={String(tab.id)}
                        type="button"
                        onClick={() => setDossierEraFilter(tab.id)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          dossierEraFilter === tab.id
                            ? 'bg-[#ec4899] text-white'
                            : 'text-slate-300 hover:bg-white/5 hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* 3-Column Editorial Profile Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredDossiers.map((dossier) => {
                      const sceneCount = getBtsScenesByCharacter(dossier.characterId).length;
                      return (
                        <article
                          key={dossier.characterId}
                          className="bg-[#12101a] border border-white/10 hover:border-white/25 rounded-2xl p-5 flex flex-col justify-between gap-5 transition-colors"
                        >
                          <div className="flex items-start gap-4">
                            <div className="w-24 h-24 rounded-xl overflow-hidden bg-[#0a0812] border border-white/10 shrink-0">
                              <BtsPortrait
                                characterId={dossier.characterId}
                                alt={dossier.displayName}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div className="min-w-0 space-y-1">
                              <div className="text-[11px] text-amber-300 font-semibold">
                                Gen {dossier.generation} · {dossier.hometown}
                              </div>
                              <h3 className="text-lg font-bold text-white truncate">
                                {dossier.displayName}
                              </h3>
                              <p className="text-xs text-slate-300">{dossier.moniker}</p>
                              <p className="text-[11px] text-slate-400">
                                {sceneCount} exclusive {sceneCount === 1 ? 'scene' : 'scenes'} · Uncut Confessional
                              </p>
                            </div>
                          </div>

                          <p className="text-xs text-slate-300 italic leading-relaxed line-clamp-2">
                            {dossier.confessionalQuotePreview}
                          </p>

                          <div className="pt-3 border-t border-white/10 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedDossier(dossier)}
                              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                              <span>Read Dossier</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleLaunchConfessional(dossier)}
                              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Mic className="w-3.5 h-3.5" />
                              <span>Confessional</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* VIEW E: TIMELINE BY SEASON (SEASONS 1–25)                       */}
              {/* =============================================================== */}
              {section === 'seasons' && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                        Timeline Across Seasons 1–25
                      </h1>
                      <p className="text-sm text-slate-400 mt-1">
                        Every exclusive story is anchored to its exact season and labeled Before, During, or After the main episode.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleSpoilerShield}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      {progress.spoilerShieldEnabled ? (
                        <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                      ) : (
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                      )}
                      <span>
                        Spoiler Warnings: {progress.spoilerShieldEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 p-2 rounded-xl bg-[#12101a] border border-white/10">
                    <button
                      type="button"
                      onClick={() => setSelectedSeasonFilter('all')}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        selectedSeasonFilter === 'all'
                          ? 'bg-[#ec4899] text-white'
                          : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      All Seasons
                    </button>
                    {availableSeasons.map((sn) => (
                      <button
                        key={sn}
                        type="button"
                        onClick={() => setSelectedSeasonFilter(sn)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold font-mono tabular-nums whitespace-nowrap cursor-pointer ${
                          selectedSeasonFilter === sn
                            ? 'bg-[#ec4899] text-white'
                            : 'text-slate-300 hover:bg-white/5'
                        }`}
                      >
                        S{String(sn).padStart(2, '0')}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {BTS_SCENES.filter(
                      (s) => selectedSeasonFilter === 'all' || s.seasonNumber === selectedSeasonFilter
                    ).map(renderSceneCard)}
                  </div>
                </div>
              )}

              {/* =============================================================== */}
              {/* VIEW F: CURATED RELATIONSHIP & MAJOR EVENT COLLECTIONS          */}
              {/* =============================================================== */}
              {section === 'collections' && (
                <div className="space-y-10">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                      Curated Story Collections
                    </h1>
                    <p className="text-sm text-slate-400 mt-1">
                      Explore episodes grouped by featured coalitions, rivalries, founding families, and off-camera turning points.
                    </p>
                  </div>

                  {BTS_CURATED_COLLECTIONS.map((col) => {
                    const colScenes = BTS_SCENES.filter(col.filterFn);
                    return (
                      <section key={col.id} className="space-y-4">
                        <div className="pb-2 border-b border-white/10">
                          <h2 className="text-xl font-bold text-white">{col.title}</h2>
                          <p className="text-sm text-slate-400 mt-0.5">{col.subtitle}</p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                          {colScenes.map(renderSceneCard)}
                        </div>
                      </section>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Spoiler Warning Confirmation Dialog */}
      {spoilerConfirmScene && (
        <div className="fixed inset-0 z-[125] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#12101a] border border-amber-400/40 rounded-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Future Season Spoiler Warning</span>
                </div>
                <h3 className="text-lg font-bold text-white">{spoilerConfirmScene.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSpoilerConfirmScene(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              This exclusive episode references events from{' '}
              <strong className="text-white">Season {spoilerConfirmScene.spoilerSeason}</strong>,
              which is ahead of your current Season {highestPlayerSeason} progress. Watching it will not change or spoil your main game save.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSpoilerConfirmScene(null)}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
              >
                Go Back
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = spoilerConfirmScene;
                  setSpoilerConfirmScene(null);
                  setPlayingConfessional(null);
                  setPlayingScene(target);
                }}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-[#ec4899] hover:bg-[#db2777] text-xs font-bold text-white cursor-pointer"
              >
                Watch Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Animated Cinematic Documentary Player */}
      {(playingScene || playingConfessional) && (
        <BehindTheScenesPlayer
          scene={playingScene}
          confessionalDossier={playingConfessional}
          isMuted={isMuted}
          subtitlesEnabled={subtitlesEnabled}
          exploredPerspectiveIds={
            playingScene ? progress.exploredPerspectives[playingScene.id] || [] : []
          }
          onToggleMute={onToggleMute}
          onToggleSubtitles={onToggleSubtitles}
          onCompleteScene={handleCompleteScene}
          onCompleteConfessional={handleCompleteConfessional}
          onExplorePerspective={handleExplorePerspective}
          onUnlockSecretEnding={handleUnlockSecretEnding}
          onClose={() => {
            setPlayingScene(null);
            setPlayingConfessional(null);
          }}
        />
      )}
    </div>
  );
};
