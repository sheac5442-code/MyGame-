import React, { useEffect, useState } from 'react';
import {
  Flame,
  Heart,
  MessageCircle,
  RotateCcw,
  Send,
  Swords,
  Video,
  X,
} from 'lucide-react';
import {
  CAST_IDS,
  CAST_ROSTER,
  PERSONALITY_PROFILES,
  pickContextualCharacterLine,
  VOICE_PROFILES,
} from '../data/charactersAndVoices';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import { audioEngine } from '../services/audioAndVoice';
import {
  CharacterId,
  CharacterRelationshipState,
  FightRecord,
  SocialPost,
} from '../types/game';
import { getEffectivePortrait } from '../services/customPortraitStorage';
import { enforceMildProfanityFilter } from '../utils/dialogueContentFilter';
import { CastPortraitImg } from './CastPortraitImg';
import { CurseStyledText } from './AnimatedDialogueText';

interface SocialShadeFeedProps {
  posts: SocialPost[];
  relationships: Record<CharacterId, CharacterRelationshipState>;
  fightHistory?: FightRecord[];
  activeSeason?: number;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, authorId: CharacterId | 'player', authorName: string, avatar: string, text: string) => void;
  onCreatePlayerPost: (caption: string, platformStyle: SocialPost['platformStyle'], targetGirl: CharacterId) => void;
  onReplayFight?: (fight: FightRecord, slowMo: boolean) => void;
  onClose: () => void;
}

export const SocialShadeFeed: React.FC<SocialShadeFeedProps> = ({
  posts,
  relationships,
  fightHistory = [],
  activeSeason = 1,
  onToggleLike,
  onAddComment,
  onCreatePlayerPost,
  onReplayFight,
  onClose,
}) => {
  const [filter, setFilter] = useState<'all' | SocialPost['platformStyle'] | 'fight_history'>('all');
  const [newPostText, setNewPostText] = useState('');
  const [newPostPlatform, setNewPostPlatform] = useState<SocialPost['platformStyle']>('tiktok_reel');
  const [taggedGirl, setTaggedGirl] = useState<CharacterId>('carmen');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [stirringPostId, setStirringPostId] = useState<string | null>(null);

  const filteredPosts = posts.filter((p) => (filter === 'all' ? true : p.platformStyle === filter));

  useEffect(() => {
    return () => {
      audioEngine.stopSpeechIfOwner('social_shade_feed');
    };
  }, []);

  // Automatically have the top post's housemate read her viral post with attitude & pre-load next posts
  useEffect(() => {
    const topPost = filteredPosts[0];
    if (!topPost) return;

    filteredPosts.slice(1, 3).forEach((p) => {
      const pCid: CharacterId = p.authorId === 'player' ? 'jayda' : p.authorId;
      const pRel = relationships[pCid];
      const pEntry = CAST_ROSTER[pCid] || CAST_ROSTER.carmen;
      const pVp =
        (pRel?.voiceProfileId && VOICE_PROFILES[pRel.voiceProfileId]) ||
        (pEntry?.voiceProfileId && VOICE_PROFILES[pEntry.voiceProfileId]) ||
        VOICE_PROFILES.voice_the_boss_f;
      audioEngine.prefetchCharacterLine({
        speakerId: pCid,
        text: p.caption,
        voiceProfile: pVp,
        voiceDirection: 'Reading viral social post out loud with urban street attitude',
      });
    });

    const cid: CharacterId = topPost.authorId === 'player' ? 'jayda' : topPost.authorId;
    const rel = relationships[cid];
    const cEntry = CAST_ROSTER[cid] || CAST_ROSTER.carmen;
    const vp =
      (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
      (cEntry?.voiceProfileId && VOICE_PROFILES[cEntry.voiceProfileId]) ||
      VOICE_PROFILES.voice_the_boss_f;
    audioEngine.speakCharacterLine({
      speakerId: cid,
      text: topPost.caption,
      voiceProfile: vp,
      voiceDirection: 'Reading viral social post out loud with urban street attitude',
      ownerKey: 'social_shade_feed',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const handleStirThePot = (post: SocialPost) => {
    setStirringPostId(post.id);
    const candidates = CAST_IDS.filter(
      (id) => id !== post.authorId && !relationships[id]?.eliminated
    );
    const rivalId = candidates[Math.floor(Math.random() * candidates.length)] || 'jayda';
    const rival = CAST_ROSTER[rivalId];
    const rel = relationships[rivalId];
    const voiceProfile = VOICE_PROFILES[rel.voiceProfileId] || VOICE_PROFILES[rival.voiceProfileId];

    const reactionModes = [
      'meetRival',
      'funnyCommentReaction',
      'unexpectedSurprise',
      'eliminationReaction',
      'winChallenge',
    ] as const;
    const chosenMode = reactionModes[Math.floor(Math.random() * reactionModes.length)];
    const localClapback = pickContextualCharacterLine(
      rivalId,
      rel.personalityId,
      chosenMode
    );

    onAddComment(post.id, rivalId, rival.name, rival.portraitUrl, localClapback);
    audioEngine.speakCharacterLine({
      speakerId: rivalId,
      text: localClapback,
      voiceProfile,
      voiceDirection: 'Dropping a viral clapback in the comments',
      ownerKey: 'social_shade_feed',
    });
    setStirringPostId(null);
  };

  const handleSubmitPlayerPost = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = enforceMildProfanityFilter(newPostText.trim());
    if (!trimmed) return;
    onCreatePlayerPost(trimmed, newPostPlatform, taggedGirl);
    setNewPostText('');
    audioEngine.playCashChime();

    // Immediately trigger the tagged housemate's spoken reaction to being @-mentioned!
    const girl = CAST_ROSTER[taggedGirl] || CAST_ROSTER.carmen;
    const rel = relationships[taggedGirl];
    const vp =
      (rel?.voiceProfileId && VOICE_PROFILES[rel.voiceProfileId]) ||
      (girl?.voiceProfileId && VOICE_PROFILES[girl.voiceProfileId]) ||
      VOICE_PROFILES.voice_the_boss_f;
    const reactionLine = pickContextualCharacterLine(
      taggedGirl,
      rel?.personalityId || girl.personalityId,
      'funnyCommentReaction'
    );
    audioEngine.speakCharacterLine({
      speakerId: taggedGirl,
      text: reactionLine,
      voiceProfile: vp,
      voiceDirection: `Reacting live to being tagged on ShadeFeed`,
      ownerKey: 'social_shade_feed',
    });
  };

  const platformLabel = (style: SocialPost['platformStyle']) => {
    if (style === 'tiktok_reel') return 'B2B Vertical Clip';
    if (style === 'insta_snap') return 'Boardroom Gram';
    return 'House Timeline';
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#09070d]/92 flex items-center justify-center p-2 sm:p-4">
      <div className="w-full max-w-4xl h-[92dvh] bg-[#110d19] border border-white/15 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-white/10 bg-[#0c0913]">
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
              B2B ShadeFeed · Boardroom Tea &amp; Social Timeline
            </h2>
            <p className="text-xs text-slate-400">
              Scroll viral clips, Boardroom Gram snaps &amp; messy statuses from the mansion to the C-suite
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              audioEngine.stopSpeechIfOwner('social_shade_feed');
              onClose();
            }}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1c1529] border border-white/10 text-slate-300 hover:bg-rose-600 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Fictional Social Media Non-Affiliation Disclaimer Banner */}
        <div className="px-5 py-2 bg-[#08050e] border-b border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
          <span className="px-2 py-0.5 rounded bg-pink-500/20 text-pink-300 font-extrabold text-[10px] shrink-0 border border-pink-500/30">
            DISCLAIMER
          </span>
          <p className="leading-snug">
            <span className="font-bold text-slate-300">100% Fictional In-Game Simulation:</span> No affiliation, connection, or endorsement with TikTok, ByteDance, Instagram, Meta, or any social media platform. All posts, handles, and comments are completely fictional.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="px-5 py-2.5 border-b border-white/10 bg-[#130e1d] flex items-center gap-2 overflow-x-auto">
          {(
            [
              { id: 'all', label: 'All Boardroom Tea' },
              { id: 'tiktok_reel', label: 'Vertical Clips' },
              { id: 'insta_snap', label: 'Boardroom Gram' },
              { id: 'fb_status', label: 'House Statuses' },
              { id: 'fight_history', label: '🥊 Fight History' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-[#ec4899] text-white'
                  : 'bg-[#1d162b] text-slate-300 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Feed */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {filter === 'fight_history' ? (
            /* Fight History Log View */
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                    <Swords className="w-4 h-4 text-rose-500" />
                    <span>Mansion Fight History & Confrontation Logs</span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Scroll through past dramatic physical altercations, room showdowns & confessional tea
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-rose-400 px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/30">
                  {fightHistory.length} Fights Logged
                </span>
              </div>

              {fightHistory.length === 0 ? (
                <div className="text-center py-12 space-y-2 bg-[#181224] rounded-2xl border border-white/10 p-6">
                  <Swords className="w-8 h-8 text-slate-500 mx-auto" />
                  <div className="text-sm font-bold text-white">No Fights Logged Yet</div>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    Confrontations occur naturally throughout season episodes when drama, jealousy, and betrayal boil over!
                  </p>
                </div>
              ) : (
                fightHistory.map((fight) => {
                  const f1 = CAST_ROSTER[fight.fighter1Id] || CAST_ROSTER.carmen;
                  const f2 = CAST_ROSTER[fight.fighter2Id] || CAST_ROSTER.jayda;
                  return (
                    <div
                      key={fight.id}
                      className="bg-[#171124] border border-white/15 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-xl hover:border-rose-500/40 transition-all"
                    >
                      {/* Top Matchup Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                        <div className="flex items-center gap-2.5">
                          {/* Fighter 1 */}
                          <div className="flex items-center gap-1.5">
                            <CastPortraitImg
                              characterId={f1.id}
                              alt={f1.name}
                              seasonNumber={fight.seasonNumber || activeSeason}
                              venueId={fight.venueId}
                              equippedOutfitId={relationships[f1.id]?.activeOutfitId}
                              isFightScene={true}
                              fallbackSrc={f1.portraitUrl}
                              className="w-8 h-8 rounded-full object-cover object-top border border-rose-500"
                            />
                            <span className="text-xs font-extrabold text-rose-400">
                              {f1.name}
                            </span>
                          </div>

                          <span className="text-xs font-black text-amber-400">VS</span>

                          {/* Fighter 2 */}
                          <div className="flex items-center gap-1.5">
                            <CastPortraitImg
                              characterId={f2.id}
                              alt={f2.name}
                              seasonNumber={fight.seasonNumber || activeSeason}
                              venueId={fight.venueId}
                              equippedOutfitId={relationships[f2.id]?.activeOutfitId}
                              isFightScene={true}
                              fallbackSrc={f2.portraitUrl}
                              className="w-8 h-8 rounded-full object-cover object-top border border-amber-400"
                            />
                            <span className="text-xs font-extrabold text-amber-300">
                              {f2.name}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-400">
                          <span className="px-2 py-0.5 rounded bg-white/10">
                            S{fight.seasonNumber} E{fight.episodeNumber}
                          </span>
                          <span>{fight.timestamp}</span>
                        </div>
                      </div>

                      {/* Headline & Cause */}
                      <div>
                        <h4 className="text-sm sm:text-base font-extrabold text-white">
                          {fight.headline}
                        </h4>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-semibold text-rose-300 bg-rose-500/10 px-2 py-0.5 rounded-full border border-rose-500/20">
                            Trigger: {fight.cause}
                          </span>
                          <span className="text-[10px] font-semibold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                            Venue: {fight.venueId.replace('_', ' ').toUpperCase()}
                          </span>
                        </div>
                      </div>

                      {/* Intervention Outcome */}
                      <div className="bg-[#100b1a] rounded-xl p-3 border border-white/10 text-xs text-slate-300">
                        <span className="font-bold text-emerald-400 mr-1.5">OUTCOME:</span>
                        {fight.outcome}
                      </div>

                      {/* Confessional Quotes Preview */}
                      {(fight.confessional1Text || fight.confessional2Text) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs italic text-slate-300">
                          {fight.confessional1Text && (
                            <div className="bg-black/40 p-2.5 rounded-xl border border-white/5">
                              <span className="font-extrabold not-italic text-rose-400 block mb-0.5">
                                {f1.name}:
                              </span>
                              “{fight.confessional1Text}”
                            </div>
                          )}
                          {fight.confessional2Text && (
                            <div className="bg-black/40 p-2.5 rounded-xl border border-white/5">
                              <span className="font-extrabold not-italic text-amber-300 block mb-0.5">
                                {f2.name}:
                              </span>
                              “{fight.confessional2Text}”
                            </div>
                          )}
                        </div>
                      )}

                      {/* Rewatch Actions */}
                      {onReplayFight && (
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => onReplayFight(fight, false)}
                            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>▶ Rewatch Fight</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onReplayFight(fight, true)}
                            className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-black text-white flex items-center gap-1.5 transition-colors shadow-md"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>🎬 Slow-Mo Replay (0.5x)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <>
              {/* Post Composer */}
              <form
                onSubmit={handleSubmitPlayerPost}
                className="bg-[#181224] border border-white/10 rounded-2xl p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">
                    Drop Boardroom Tea on the Timeline (+$8,500 Viral Bonus)
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={newPostPlatform}
                      onChange={(e) =>
                        setNewPostPlatform(e.target.value as SocialPost['platformStyle'])
                      }
                      className="bg-[#0e0a16] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      <option value="tiktok_reel">Vertical Clip</option>
                      <option value="insta_snap">Boardroom Gram</option>
                      <option value="fb_status">House Status</option>
                    </select>
                    <select
                      value={taggedGirl}
                      onChange={(e) => setTaggedGirl(e.target.value as CharacterId)}
                      className="bg-[#0e0a16] border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                    >
                      {CAST_IDS.map((cid) => (
                        <option key={cid} value={cid}>
                          Tag @{CAST_ROSTER[cid]?.name || cid}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newPostText}
                    onChange={(e) => setNewPostText(e.target.value)}
                    placeholder="Spill what just happened in VIP or call out a secret alliance..."
                    className="flex-1 bg-[#0e0a16] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-bold text-xs flex items-center gap-1.5 transition-colors shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Post</span>
                  </button>
                </div>
              </form>

              {/* Feed Cards */}
              {filteredPosts.map((post) => (
              <article
                key={post.id}
              className="bg-[#161021] border border-white/10 rounded-2xl overflow-hidden"
            >
              {/* Author Row */}
              <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  {post.authorId && post.authorId !== 'player' && CAST_ROSTER[post.authorId] ? (
                    <CastPortraitImg
                      characterId={post.authorId}
                      alt={post.authorName}
                      seasonNumber={activeSeason}
                      equippedOutfitId={relationships[post.authorId]?.activeOutfitId}
                      fallbackSrc={getEffectivePortrait(
                        post.authorId,
                        post.authorAvatar
                      )}
                      className="w-11 h-11 rounded-full object-cover object-top border border-[#ec4899]/60 shrink-0"
                    />
                  ) : (
                    <img
                      src={getEffectivePortrait(
                        post.authorId || (post.authorHandle?.toLowerCase().includes('player') ? 'player' : post.authorName.toLowerCase()),
                        post.authorAvatar
                      )}
                      alt={post.authorName}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.style.opacity = '0';
                      }}
                      className="w-11 h-11 rounded-full object-cover object-top border border-[#ec4899]/60 shrink-0 bg-[#1a1128]"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-bold text-white truncate">
                      <span>{post.authorName}</span>
                      <span className="text-xs font-normal text-slate-400">{post.authorHandle}</span>
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      {platformLabel(post.platformStyle)} · {post.venueTag} · {post.timestampLabel}
                    </div>
                  </div>
                </div>
              </div>

              {/* Media Frame */}
              {post.mediaUrl && (
                <div className="relative aspect-[16/10] w-full bg-[#0c0913] overflow-hidden border-y border-white/10">
                  <img
                    src={post.mediaUrl}
                    alt={post.venueTag}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.style.opacity = '0';
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#09070d]/85 via-transparent to-transparent" />
                  <div className="absolute bottom-3 left-4 right-4 text-xs text-slate-200 font-medium">
                    {post.hashtags.join('  ')}
                  </div>
                </div>
              )}

              {/* Caption & Actions */}
              <div className="p-4 space-y-3">
                <p className="text-sm sm:text-base text-slate-100 leading-relaxed">
                  <CurseStyledText text={post.caption} />
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleLike(post.id)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
                        post.likedByPlayer
                          ? 'bg-[#ec4899]/20 text-[#f472b6] border border-[#ec4899]/50'
                          : 'bg-[#1f172f] text-slate-300 hover:text-white'
                      }`}
                    >
                      <Heart className="w-4 h-4" />
                      <span className="font-mono-num">{post.likes.toLocaleString()}</span>
                    </button>

                    <span className="text-xs text-slate-400 flex items-center gap-1 px-2">
                      <MessageCircle className="w-4 h-4" />
                      <span className="font-mono-num">{post.comments.length}</span>
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={stirringPostId === post.id}
                    onClick={() => handleStirThePot(post)}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-300 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>
                      {stirringPostId === post.id ? 'Rival Typing...' : 'Stir the Pot (Rival Reply)'}
                    </span>
                  </button>
                </div>

                {/* Comments Thread */}
                <div className="space-y-2 pt-1">
                  {post.comments.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-start gap-2.5 bg-[#110c1a] rounded-xl p-2.5 border border-white/5"
                    >
                      <img
                        src={getEffectivePortrait(c.authorId || 'player', c.authorAvatar)}
                        alt={c.authorName}
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          e.currentTarget.style.opacity = '0';
                        }}
                        className="w-7 h-7 rounded-full object-cover object-top shrink-0 bg-[#1a1128]"
                      />
                      <div className="min-w-0 flex-1 text-xs">
                        <span className="font-bold text-white mr-1.5">{c.authorName}</span>
                        <span className="text-slate-300">
                          <CurseStyledText text={c.text} />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Add Comment Input */}
                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={commentDrafts[post.id] || ''}
                    onChange={(e) =>
                      setCommentDrafts((d) => ({ ...d, [post.id]: e.target.value }))
                    }
                    placeholder="Write a messy comment..."
                    className="flex-1 bg-[#0e0a16] border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#ec4899]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const txt = (commentDrafts[post.id] || '').trim();
                      if (!txt) return;
                      onAddComment(
                        post.id,
                        'player',
                        'You (House VIP)',
                        ILLUSTRATED_2D_SPRITES.priya,
                        txt
                      );
                      setCommentDrafts((d) => ({ ...d, [post.id]: '' }));
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#241b35] hover:bg-[#ec4899] text-xs font-bold text-white transition-colors"
                  >
                    Reply
                  </button>
                </div>
              </div>
            </article>
          ))}
        </>
      )}
      </div>

      {/* Social Media Non-Affiliation Legal Footer */}
        <div className="px-5 py-2.5 bg-[#090610] border-t border-white/10 text-center shrink-0">
          <p className="text-[10px] text-slate-400 leading-relaxed">
            <span className="font-extrabold text-slate-300 uppercase tracking-wider">Social Media Platform Disclaimer:</span>{' '}
            BGM ShadeFeed is a simulated in-game creative mechanic. This game has <span className="font-bold text-slate-200">NO affiliation, connection, endorsement, or partnership</span> with TikTok, ByteDance, Instagram, Meta, or any real-world social media network. All in-game profiles, clips, handles, and comments are entirely fictional creative entertainment.
          </p>
        </div>
      </div>
    </div>
  );
};
