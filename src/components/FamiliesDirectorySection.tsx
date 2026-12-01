import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Heart,
  Home,
  Image as ImageIcon,
  MapPin,
  Search,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { CAST_ROSTER } from '../data/charactersAndVoices';
import {
  FAMILY_HOUSEHOLDS,
  FamilyHousehold,
  FamilyMemberSlot,
} from '../data/familiesDirectoryData';
import { normalizeLocalImagePath } from '../services/localAssetLoader';
import { CharacterId, CharacterRelationshipState } from '../types/game';

interface FamiliesDirectorySectionProps {
  relationships: Record<CharacterId, CharacterRelationshipState>;
  onJumpToRosterCharacter?: (characterId: CharacterId) => void;
}

const ROLE_BADGE_STYLES: Record<string, string> = {
  Mother: 'bg-[#ec4899]/15 border-[#ec4899]/50 text-[#be185d]',
  Father: 'bg-sky-500/15 border-sky-500/45 text-sky-800',
  Partner: 'bg-violet-500/15 border-violet-500/45 text-violet-800',
  'Next-Gen Kid': 'bg-amber-500/20 border-amber-500/50 text-amber-900',
  Daughter: 'bg-fuchsia-500/15 border-fuchsia-500/45 text-fuchsia-800',
  Son: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-800',
  Aunt: 'bg-purple-500/15 border-purple-500/45 text-purple-800',
};

const MODAL_ROLE_BADGE_STYLES: Record<string, string> = {
  Mother: 'bg-[#ec4899]/20 border-[#ec4899]/50 text-[#f9a8d4]',
  Father: 'bg-sky-500/20 border-sky-400/50 text-sky-200',
  Partner: 'bg-violet-500/20 border-violet-400/50 text-violet-200',
  'Next-Gen Kid': 'bg-amber-500/20 border-amber-400/50 text-amber-200',
  Daughter: 'bg-fuchsia-500/20 border-fuchsia-400/50 text-fuchsia-200',
  Son: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
  Aunt: 'bg-purple-500/20 border-purple-400/50 text-purple-200',
};

function resolveSwapFallbackUrl(swapFileName?: string): string | null {
  if (!swapFileName) return null;
  const cleaned = swapFileName.trim().replace(/^public\//i, '/');
  if (!cleaned.startsWith('/images/characters/')) return null;
  // Only return known canonical existing fallback files (char_2d_* / char_3d_* / fam_3d_*)
  if (
    cleaned.includes('char_2d_') ||
    cleaned.includes('char_3d_') ||
    cleaned.includes('fam_3d_')
  ) {
    return `${cleaned}?v=fam2`;
  }
  return null;
}

interface FamilyPortraitImgProps {
  src: string;
  alt: string;
  swapFileName?: string;
  className: string;
}

const FamilyPortraitImg: React.FC<FamilyPortraitImgProps> = ({
  src,
  alt,
  swapFileName,
  className,
}) => {
  const primarySrc = normalizeLocalImagePath(src);
  const swapFallback = resolveSwapFallbackUrl(swapFileName);
  const [resolvedSrc, setResolvedSrc] = useState<string>(primarySrc);
  const [retryStep, setRetryStep] = useState<0 | 1 | 2>(0);
  const mountedRef = React.useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setResolvedSrc(primarySrc);
    setRetryStep(0);
  }, [primarySrc]);

  useEffect(() => {
    return () => {
      if (resolvedSrc.startsWith('blob:')) {
        URL.revokeObjectURL(resolvedSrc);
      }
    };
  }, [resolvedSrc]);

  const handleError = () => {
    if (retryStep === 0) {
      setRetryStep(1);
      const cleanPath = primarySrc.split('?')[0];
      const reloadUrl = `${cleanPath}?v=fam_reload_${Date.now()}`;
      if (typeof fetch !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
        fetch(reloadUrl, { cache: 'reload' })
          .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('HTTP error'))))
          .then((blob) => {
            if (!mountedRef.current) return;
            const isValidImageBlob =
              blob && blob.size > 0 && !blob.type.toLowerCase().startsWith('text/');
            if (isValidImageBlob) {
              setResolvedSrc(URL.createObjectURL(blob));
            } else if (swapFallback) {
              setRetryStep(2);
              setResolvedSrc(swapFallback);
            }
          })
          .catch(() => {
            if (!mountedRef.current) return;
            if (swapFallback) {
              setRetryStep(2);
              setResolvedSrc(swapFallback);
            } else {
              setResolvedSrc(reloadUrl);
            }
          });
      } else if (swapFallback) {
        setRetryStep(2);
        setResolvedSrc(swapFallback);
      } else {
        setResolvedSrc(reloadUrl);
      }
      return;
    }

    if (retryStep === 1 && swapFallback && resolvedSrc !== swapFallback) {
      setRetryStep(2);
      setResolvedSrc(swapFallback);
    }
  };

  const isExternalHttp =
    resolvedSrc.startsWith('http://') || resolvedSrc.startsWith('https://');

  return (
    <img
      src={resolvedSrc}
      alt=""
      aria-label={alt}
      draggable={false}
      referrerPolicy={isExternalHttp ? 'no-referrer' : undefined}
      onError={handleError}
      className={`${className} text-transparent select-none`}
    />
  );
};

export const FamiliesDirectorySection: React.FC<FamiliesDirectorySectionProps> = ({
  relationships,
  onJumpToRosterCharacter,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'has_sons'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEntry, setSelectedEntry] = useState<{
    household: FamilyHousehold;
    member: FamilyMemberSlot;
  } | null>(null);
  const [enlargedHousehold, setEnlargedHousehold] = useState<FamilyHousehold | null>(null);

  const filteredHouseholds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAMILY_HOUSEHOLDS.filter((hh) => {
      if (filterMode === 'has_sons' && !hh.hasSons) return false;
      if (!q) return true;
      const inTitle =
        hh.householdTitle.toLowerCase().includes(q) ||
        hh.bannerPairLabel.toLowerCase().includes(q) ||
        hh.hometown.toLowerCase().includes(q);
      const inMembers = hh.members.some(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.roleLabel.toLowerCase().includes(q) ||
          m.slotId.toLowerCase().includes(q)
      );
      return inTitle || inMembers;
    });
  }, [filterMode, searchQuery]);

  const totalMembers = useMemo(
    () => FAMILY_HOUSEHOLDS.reduce((sum, hh) => sum + hh.members.length, 0),
    []
  );
  const totalNextGenKids = useMemo(
    () =>
      FAMILY_HOUSEHOLDS.reduce(
        (sum, hh) =>
          sum +
          hh.members.filter(
            (m) =>
              m.roleCategory === 'Next-Gen Kid' ||
              m.roleCategory === 'Son' ||
              m.roleCategory === 'Daughter'
          ).length,
        0
      ),
    []
  );
  const withSonsCount = useMemo(
    () => FAMILY_HOUSEHOLDS.filter((hh) => hh.hasSons).length,
    []
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-br from-[#1b112c] via-[#140e22] to-[#0f1324] border border-[#ec4899]/35 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#f472b6]">
              <Home className="w-3.5 h-3.5" />
              <span>Baddies to Boardrooms · Official 8-Family Roster &amp; Tree</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-black text-white">
              Mansion Families, Husbands &amp; Next-Generation Kids
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-3xl">
              Browse all {FAMILY_HOUSEHOLDS.length} active households ({totalMembers} family members &amp; {totalNextGenKids} kids) matched to their Generation 1 parent palettes. Click any portrait for their profile, bio, and story relationships.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search family, mom, husband, kid..."
                className="pl-8 pr-3 py-2 rounded-xl bg-black/50 border border-white/15 focus:border-[#ec4899] focus:outline-none text-xs text-white placeholder:text-slate-500 w-56"
              />
            </div>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All ${FAMILY_HOUSEHOLDS.length} Families` },
              { id: 'has_sons', label: `With Sons (${withSonsCount})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilterMode(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                filterMode === f.id
                  ? 'bg-[#ec4899] border-[#ec4899] text-white'
                  : 'bg-black/40 border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Family Household Cards */}
      {filteredHouseholds.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#171222] p-8 text-center text-sm text-slate-400">
          No households matched &ldquo;{searchQuery}&rdquo;. Try clearing the search filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5">
          {filteredHouseholds.map((household) => (
            <section
              key={household.id}
              className="rounded-2xl bg-[#161122] border border-white/12 hover:border-white/25 transition-colors overflow-hidden shadow-lg"
            >
              {/* Household Card Header */}
              <div
                className="px-4 sm:px-5 py-3.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3"
                style={{
                  background: `linear-gradient(90deg, ${household.accentColor}26 0%, rgba(17,13,25,0.95) 65%)`,
                }}
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md text-white shadow-sm"
                      style={{ backgroundColor: household.accentColor }}
                    >
                      Family #{household.familyOrder}
                    </span>
                    <span className="text-[11px] font-bold text-[#f472b6]">
                      {household.bannerPairLabel}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-display font-black text-white">
                    {household.householdTitle}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10 text-slate-300 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#f472b6]" />
                    {household.hometown}
                  </span>
                  <span className="px-2.5 py-1 rounded-xl bg-black/40 border border-white/10 text-amber-300 font-bold">
                    {household.eraTag}
                  </span>
                </div>
              </div>

              {/* Household Body: Uniform Group Strip + Clean Uniform Lineup Member Portraits */}
              <div className="p-4 sm:p-5 flex flex-col lg:flex-row gap-5 items-stretch">
                {/* Unified Semi-Realistic 3D Family Group Lineup */}
                <div className="w-full lg:w-56 shrink-0 flex flex-col gap-2">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    3D Family Lineup
                  </div>
                  <button
                    type="button"
                    onClick={() => setEnlargedHousehold(household)}
                    className="group relative rounded-xl overflow-hidden border border-white/20 hover:border-[#ec4899] bg-gradient-to-b from-[#d9dde6] via-[#e2e5ec] to-[#cfd4df] w-full max-w-[280px] lg:max-w-none p-2 flex flex-col justify-between gap-2 transition-all"
                    title="Click to view full 3D family lineup"
                  >
                    <div className="w-full grid grid-cols-2 gap-1.5 items-stretch rounded-lg">
                      {household.members
                        .filter((m) => Boolean(m.portraitUrl))
                        .slice(0, 4)
                        .map((m) => (
                          <div
                            key={m.slotId}
                            className="relative w-full aspect-[3/4] rounded-md overflow-hidden bg-[#d8dce5] border border-white/60 flex items-center justify-center pt-1.5 px-1 pb-0.5"
                          >
                            <FamilyPortraitImg
                              src={m.portraitUrl!}
                              alt={m.name}
                              swapFileName={m.swapFileName}
                              className="w-full h-full object-contain object-center group-hover:scale-[1.03] transition-transform duration-300"
                            />
                          </div>
                        ))}
                    </div>
                    <span className="self-end px-2 py-0.5 rounded-lg bg-black/80 border border-white/15 text-[10px] font-bold text-white">
                      View 3D Lineup
                    </span>
                  </button>
                </div>

                {/* Member Slots & Summary */}
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {household.summary}
                  </p>

                  {/* Uniform Grid of Member Lineup Portraits with Clean Neutral Backgrounds & Bold Nameplates */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {household.members.map((member) => {
                      const roleBadgeClass =
                        ROLE_BADGE_STYLES[member.roleCategory] ||
                        'bg-slate-200 border-slate-300 text-slate-900';

                      return (
                        <button
                          key={member.slotId}
                          type="button"
                          onClick={() => setSelectedEntry({ household, member })}
                          className="group rounded-2xl bg-[#f5f5f7] hover:bg-white border-2 border-white/20 hover:border-[#ec4899] overflow-hidden flex flex-col items-stretch text-center transition-all shadow-md"
                        >
                          {/* Clean Neutral Studio Portrait Area */}
                          {member.portraitUrl ? (
                            <div className="relative w-full aspect-[3/4] bg-[#d8dce5] overflow-hidden border-b border-slate-200">
                              <FamilyPortraitImg
                                src={member.portraitUrl}
                                alt={member.name}
                                swapFileName={member.swapFileName}
                                className="w-full h-full object-cover object-top origin-top group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ) : (
                            <div className="relative w-full aspect-[3/4] bg-[#f1f2f6] border-b border-slate-200 p-2.5 flex flex-col items-center justify-center gap-1.5">
                              <div
                                className="w-12 h-12 rounded-full flex items-center justify-center border"
                                style={{
                                  backgroundColor: `${household.accentColor}22`,
                                  borderColor: `${household.accentColor}66`,
                                }}
                              >
                                <User
                                  className="w-6 h-6"
                                  style={{ color: household.accentColor }}
                                />
                              </div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-slate-800">
                                Photo Slot Ready
                              </span>
                              <span className="text-[9px] text-slate-700 font-mono-num px-1.5 py-0.5 rounded bg-white border border-slate-300">
                                {member.slotId}
                              </span>
                              <span className="text-[8.5px] text-slate-500 break-all leading-tight px-1">
                                {member.swapFileName}
                              </span>
                            </div>
                          )}

                          {/* Bold, High-Contrast Legible Character Nameplate */}
                          <div
                            className="px-2.5 py-2.5 bg-white flex-1 flex flex-col items-center justify-center gap-1 border-t-[3px]"
                            style={{ borderTopColor: household.accentColor }}
                          >
                            <div className="text-xs sm:text-sm font-black tracking-tight text-slate-950 truncate w-full uppercase">
                              {member.name}
                            </div>
                            <div
                              className={`inline-flex items-center justify-center px-2 py-0.5 rounded-md border text-[10px] font-extrabold leading-tight ${roleBadgeClass}`}
                            >
                              {member.roleLabel}
                            </div>
                            <div className="text-[10px] font-semibold text-slate-500 truncate w-full">
                              {member.ageOrLifeStage.split('·')[0].trim()}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Character Detail Modal */}
      {selectedEntry && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
          onClick={() => setSelectedEntry(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#140e21] border border-[#ec4899]/50 shadow-2xl custom-scrollbar"
          >
            {(() => {
              const { household, member } = selectedEntry;
              const castEntry = member.linkedCastId
                ? CAST_ROSTER[member.linkedCastId]
                : undefined;
              const liveRel = member.linkedCastId
                ? relationships[member.linkedCastId]
                : undefined;
              const friendNames = (castEntry?.initialFriends || [])
                .map((fid) => CAST_ROSTER[fid]?.name || fid)
                .filter(Boolean);
              const rivalNames = (castEntry?.initialEnemies || [])
                .map((eid) => CAST_ROSTER[eid]?.name || eid)
                .filter(Boolean);

              return (
                <>
                  {/* Modal Header */}
                  <div className="px-5 py-4 border-b border-white/10 bg-black/40 flex items-center justify-between gap-3 sticky top-0 z-10 backdrop-blur-md">
                    <div className="min-w-0">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#f472b6] truncate">
                        {household.householdTitle} · {household.bannerPairLabel}
                      </div>
                      <h3 className="text-lg sm:text-xl font-display font-black text-white truncate">
                        {member.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedEntry(null)}
                      className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Modal Body */}
                  <div className="p-5 space-y-5">
                    <div className="flex flex-col sm:flex-row gap-5 items-start">
                      {/* Full Portrait or Styled Neutral Placeholder */}
                      <div className="w-full sm:w-48 shrink-0 space-y-2">
                        {member.portraitUrl ? (
                          <div className="rounded-2xl overflow-hidden border-2 border-[#ec4899] bg-[#efefef] shadow-lg">
                            <div className="aspect-[3/4] bg-[#d8dce5] overflow-hidden">
                              <FamilyPortraitImg
                                src={member.portraitUrl}
                                alt={member.name}
                                swapFileName={member.swapFileName}
                                className="w-full h-full object-cover object-top"
                              />
                            </div>
                            <div
                              className="bg-white px-3 py-2 text-center border-t-[3px]"
                              style={{ borderTopColor: household.accentColor }}
                            >
                              <div className="text-xs font-black uppercase text-slate-950 truncate">
                                {member.name}
                              </div>
                              <div className="text-[10px] font-bold text-slate-600">
                                {member.roleLabel} · Family #{household.familyOrder}
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-2xl border-2 border-dashed border-[#ec4899]/60 bg-[#f4f4f6] p-4 aspect-[3/4] flex flex-col items-center justify-center text-center gap-2">
                            <div
                              className="w-16 h-16 rounded-full flex items-center justify-center border border-slate-300"
                              style={{ backgroundColor: `${household.accentColor}26` }}
                            >
                              <User
                                className="w-8 h-8"
                                style={{ color: household.accentColor }}
                              />
                            </div>
                            <div className="text-xs font-black text-slate-900">
                              Awaiting Solo Photo Upload
                            </div>
                            <div className="text-[10px] font-mono-num px-2 py-1 rounded-lg bg-white border border-slate-300 text-slate-800">
                              Slot ID: {member.slotId}
                            </div>
                            <div className="text-[10px] text-slate-600 break-all">
                              Swap File:{' '}
                              <span className="text-slate-900 font-semibold">
                                {member.swapFileName}
                              </span>
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setEnlargedHousehold(household)}
                          className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-slate-100 flex items-center justify-center gap-1.5"
                        >
                          <ImageIcon className="w-3.5 h-3.5 text-[#f472b6]" />
                          <span>View 3D Household Lineup</span>
                        </button>
                      </div>

                      {/* Profile Metadata, Bio & Story Relationships */}
                      <div className="flex-1 min-w-0 space-y-3.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-1 rounded-xl border text-xs font-extrabold ${
                              MODAL_ROLE_BADGE_STYLES[member.roleCategory] ||
                              'bg-white/10 border-white/20 text-white'
                            }`}
                          >
                            {member.roleLabel}
                          </span>
                          <span className="px-2.5 py-1 rounded-xl bg-white/10 border border-white/15 text-xs font-bold text-amber-200">
                            {member.ageOrLifeStage}
                          </span>
                        </div>

                        <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5 space-y-1.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#f472b6]">
                            Character Bio &amp; Identity
                          </div>
                          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                            {member.bio}
                          </p>
                          <p className="text-[11px] text-slate-400 pt-1">
                            <strong className="text-slate-200">Look &amp; Style:</strong>{' '}
                            {member.outfitVisualHint}
                          </p>
                        </div>

                        <div className="rounded-2xl bg-black/40 border border-white/10 p-3.5 space-y-2">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1.5">
                            <Heart className="w-3.5 h-3.5 text-[#ec4899]" />
                            <span>Story &amp; Family Relationship Status</span>
                          </div>
                          <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                            {member.relationshipStatus}
                          </p>

                          {liveRel && (
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 font-mono-num">
                              <div className="rounded-xl bg-[#161024] border border-white/10 p-2">
                                <div className="text-[10px] text-slate-400">Friendship</div>
                                <div className="text-xs font-bold text-emerald-400">
                                  {liveRel.friendship}/100
                                </div>
                              </div>
                              <div className="rounded-xl bg-[#161024] border border-white/10 p-2">
                                <div className="text-[10px] text-slate-400">Rivalry</div>
                                <div className="text-xs font-bold text-rose-400">
                                  {liveRel.rivalry}/100
                                </div>
                              </div>
                              <div className="rounded-xl bg-[#161024] border border-white/10 p-2">
                                <div className="text-[10px] text-slate-400">Trust</div>
                                <div className="text-xs font-bold text-sky-300">
                                  {liveRel.trust ?? 60}/100
                                </div>
                              </div>
                              <div className="rounded-xl bg-[#161024] border border-white/10 p-2">
                                <div className="text-[10px] text-slate-400">Family Bond</div>
                                <div className="text-xs font-bold text-violet-300">
                                  {liveRel.familyBond ?? 75}/100
                                </div>
                              </div>
                            </div>
                          )}

                          {(friendNames.length > 0 || rivalNames.length > 0) && (
                            <div className="pt-1 space-y-1 text-[11px] text-slate-300">
                              {friendNames.length > 0 && (
                                <div>
                                  <strong className="text-emerald-300">Allies &amp; Friends:</strong>{' '}
                                  {friendNames.join(', ')}
                                </div>
                              )}
                              {rivalNames.length > 0 && (
                                <div>
                                  <strong className="text-rose-300">Story Rivals:</strong>{' '}
                                  {rivalNames.join(', ')}
                                </div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Quick Jump to Other Members in This Household */}
                        <div className="space-y-1.5">
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                            <Users className="w-3 h-3 text-[#f472b6]" />
                            <span>Other Members in {household.householdTitle}</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {household.members.map((other) => {
                              const isCurrent = other.slotId === member.slotId;
                              return (
                                <button
                                  key={other.slotId}
                                  type="button"
                                  onClick={() => setSelectedEntry({ household, member: other })}
                                  className={`px-2.5 py-1 rounded-xl text-[11px] font-bold border transition-colors ${
                                    isCurrent
                                      ? 'bg-[#ec4899] border-[#ec4899] text-white'
                                      : 'bg-white/5 hover:bg-white/15 border-white/15 text-slate-200'
                                  }`}
                                >
                                  {other.name} · {other.roleLabel}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {castEntry && onJumpToRosterCharacter && (
                          <button
                            type="button"
                            onClick={() => {
                              const cid = castEntry.id;
                              setSelectedEntry(null);
                              onJumpToRosterCharacter(cid);
                            }}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#8b5cf6] hover:brightness-110 text-xs font-extrabold text-white shadow"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Open Full Cast Dossier ({castEntry.name})</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Enlarged 3D Family Lineup Lightbox */}
      {enlargedHousehold && (
        <div
          className="fixed inset-0 z-[80] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setEnlargedHousehold(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-3xl bg-[#110c1b] border border-[#ec4899]/50 overflow-hidden shadow-2xl"
          >
            <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between gap-3">
              <div>
                <h4 className="text-base sm:text-lg font-display font-black text-white">
                  {enlargedHousehold.householdTitle}
                </h4>
                <p className="text-xs text-[#f472b6] font-semibold">
                  {enlargedHousehold.bannerPairLabel} · Semi-Realistic 3D Family Lineup
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnlargedHousehold(null)}
                className="p-2 rounded-xl bg-white/10 hover:bg-rose-600 text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#d9dde6] grid grid-cols-2 sm:grid-cols-4 gap-3 max-h-[75dvh] overflow-y-auto">
              {enlargedHousehold.members
                .filter((m) => Boolean(m.portraitUrl))
                .map((m) => (
                  <div
                    key={m.slotId}
                    className="rounded-xl overflow-hidden bg-white border border-slate-300 shadow flex flex-col"
                  >
                    <div className="aspect-[3/4] bg-[#d8dce5] pt-2 px-1.5 pb-1 overflow-hidden flex items-center justify-center">
                      <FamilyPortraitImg
                        src={m.portraitUrl!}
                        alt={m.name}
                        swapFileName={m.swapFileName}
                        className="w-full h-full object-contain object-center"
                      />
                    </div>
                    <div className="px-2 py-2 text-center bg-white">
                      <div className="text-xs font-black uppercase text-slate-950 truncate">
                        {m.name}
                      </div>
                      <div className="text-[10px] font-bold text-slate-600 truncate">
                        {m.roleLabel}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
