import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  Crown,
  HelpCircle,
  Play,
  Save,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';

export type HelpCategoryId =
  | 'all'
  | 'audio_playback'
  | 'progress_saves'
  | 'gameplay_clout'
  | 'features_modes';

interface HelpFaqItem {
  id: string;
  category: Exclude<HelpCategoryId, 'all'>;
  categoryLabel: string;
  question: string;
  answer: string;
}

const HELP_CATEGORIES: Array<{
  id: HelpCategoryId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'all',
    label: 'All Topics',
    shortLabel: 'All',
    icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'audio_playback',
    label: 'Audio & Playback',
    shortLabel: 'Audio & Playback',
    icon: <Volume2 className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'progress_saves',
    label: 'Progress & Saves',
    shortLabel: 'Progress & Saves',
    icon: <Save className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'gameplay_clout',
    label: 'Gameplay & Clout',
    shortLabel: 'Gameplay & Clout',
    icon: <Crown className="w-3.5 h-3.5 shrink-0" />,
  },
  {
    id: 'features_modes',
    label: 'Features & Modes',
    shortLabel: 'Features & Modes',
    icon: <Sparkles className="w-3.5 h-3.5 shrink-0" />,
  },
];

const HELP_FAQ_ITEMS: HelpFaqItem[] = [
  {
    id: 'q1',
    category: 'audio_playback',
    categoryLabel: 'Audio & Playback',
    question: "How do I fix the dialogue if I can't hear the characters speaking?",
    answer:
      'First, make sure your device is not on Silent/Mute mode and your media volume is turned up. Next, check the in-game audio controls to ensure Voice/TTS is toggled ON, then tap anywhere on the screen or hit Replay on the current line—mobile browsers require a screen tap before unlocking voice audio.',
  },
  {
    id: 'q2',
    category: 'audio_playback',
    categoryLabel: 'Audio & Playback',
    question: 'Why did a character repeat a line twice or cut off early?',
    answer:
      'Tapping Next Line rapidly while Auto Play is active can overlap speech playback. Tap Replay once to hear the line cleanly from the start, or toggle Auto Play off when reading at your own pace.',
  },
  {
    id: 'q3',
    category: 'audio_playback',
    categoryLabel: 'Audio & Playback',
    question: 'How do I speed up or pause the story dialogue?',
    answer:
      'Use the Auto Play toggle in the dialogue bar to let scenes play hands-free, or turn it off to tap Next Line manually. You can also use Prev or Replay anytime if you missed dramatic tea.',
  },
  {
    id: 'q4',
    category: 'progress_saves',
    categoryLabel: 'Progress & Saves',
    question: 'How is my season and episode progress saved?',
    answer:
      "Your progress, Cash, Clout, relationships, and unlocked outfits save automatically to your browser's local storage after every scene and choice. Avoid clearing your browser cache/site data or playing in Incognito/Private mode so your save file stays intact.",
  },
  {
    id: 'q5',
    category: 'progress_saves',
    categoryLabel: 'Progress & Saves',
    question: 'What happens if my game freezes or gets stuck between episodes?',
    answer:
      'Refresh your browser page—your last completed scene is saved automatically. If a screen ever stalls, open the Menu and re-select your current Season and Episode to jump right back in.',
  },
  {
    id: 'q6',
    category: 'gameplay_clout',
    categoryLabel: 'Gameplay & Clout',
    question: 'How do I earn more Cash and Clout?',
    answer:
      'You earn Cash and Clout by completing episodes, making bold drama or boss-move choices, winning house challenges, and building your alliances and fanbase on the Baddies to Boardrooms Social Network.',
  },
  {
    id: 'q7',
    category: 'gameplay_clout',
    categoryLabel: 'Gameplay & Clout',
    question: 'Do my dialogue choices actually change the storyline and relationships?',
    answer:
      'Yes! Every choice impacts your Clout score, alliance meter, and rivalries with other cast members—unlocking different reactions, secret confessionals, and season finale outcomes.',
  },
  {
    id: 'q8',
    category: 'gameplay_clout',
    categoryLabel: 'Gameplay & Clout',
    question: 'How do I unlock and change seasonal outfits for my character?',
    answer:
      'Tap the Wardrobe / Closet icon to browse casual, party, reunion, and seasonal looks. You can unlock new outfits using earned Cash or Clout and switch styles between scenes.',
  },
  {
    id: 'q9',
    category: 'gameplay_clout',
    categoryLabel: 'Gameplay & Clout',
    question: 'How does the Baddies to Boardrooms Social Network menu work?',
    answer:
      'Open the Baddies to Boardrooms Social Network menu to track your fanbase growth, cast alliances, viral Boardroom Tea threads, and rival house standings across every season.',
  },
  {
    id: 'q10',
    category: 'features_modes',
    categoryLabel: 'Features & Modes',
    question: "What is The Poet's Corner and how do I play it?",
    answer:
      "The Poet's Corner is a special spotlight mode where cast members perform spoken-word pieces and duets. Choose your vibe and delivery style to win crowd reactions and bonus Clout.",
  },
  {
    id: 'q11',
    category: 'features_modes',
    categoryLabel: 'Features & Modes',
    question: 'How do Confessionals work during episodes?',
    answer:
      'Confessionals let characters step away from the main house drama to share unfiltered commentary, secret strategies, and reactions to recent fights or alliances.',
  },
  {
    id: 'q12',
    category: 'features_modes',
    categoryLabel: 'Features & Modes',
    question: 'Why do character images or backgrounds sometimes take a second to load?',
    answer:
      'High-resolution 3D character sprites and mansion scenes load dynamically based on your internet connection. Give the scene a moment to finish rendering, or check your Wi-Fi/cellular signal if textures appear delayed.',
  },
];

interface HelpCenterModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpCenterModal: React.FC<HelpCenterModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<HelpCategoryId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    q1: true,
  });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return HELP_FAQ_ITEMS.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.question.toLowerCase().includes(normalizedQuery) ||
        item.answer.toLowerCase().includes(normalizedQuery) ||
        item.categoryLabel.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [activeCategory, normalizedQuery]);

  if (!isOpen) return null;

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bgm-help-center-title"
    >
      {/* Click-away backdrop */}
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />

      {/* Main Luxury Y2K / Reality-TV Help Center Modal */}
      <div className="relative z-10 w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-gradient-to-b from-[#1a0f2b] via-[#120a20] to-[#0c0716] border border-[#ec4899]/45 shadow-[0_0_40px_rgba(236,72,153,0.22)] flex flex-col overflow-hidden text-white">
        {/* Top Accent Glow Line */}
        <div className="h-1 w-full bg-gradient-to-r from-[#ec4899] via-amber-400 to-[#a855f7] shrink-0" />

        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/10 bg-white/[0.03] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#ec4899] to-amber-400 flex items-center justify-center shadow-lg shadow-[#ec4899]/25 shrink-0">
              <HelpCircle className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2
                id="bgm-help-center-title"
                className="font-display font-black text-base sm:text-lg tracking-tight text-white leading-tight truncate"
              >
                Baddies to Boardrooms Help Center
              </h2>
              <p className="text-[11px] font-semibold text-[#f472b6] truncate">
                Quick Troubleshooting &amp; Gameplay FAQ · Game Paused
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Help Center and Resume Game"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-slate-200 hover:text-white transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search Bar & Category Tabs */}
        <div className="px-4 sm:px-5 pt-3.5 pb-3 border-b border-white/10 bg-[#140b24]/90 space-y-3 shrink-0">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#f472b6] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search audio, saves, clout, outfits, Poet's Corner..."
              aria-label="Search Help Center FAQ"
              className="w-full h-10 pl-9 pr-9 rounded-xl bg-[#0b0614] border border-white/15 focus:border-[#ec4899] focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-400 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter Tabs */}
          <div
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
            role="tablist"
            aria-label="Help Center Categories"
          >
            {HELP_CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-all ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#ec4899] to-[#db2777] border-[#f472b6] text-white shadow-md shadow-[#ec4899]/25'
                      : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {cat.icon}
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Accordion Q&A List */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3.5 space-y-2.5 custom-scrollbar">
          {filteredItems.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
              <p className="text-sm font-bold text-white">
                No matching help topics found for &ldquo;{searchQuery}&rdquo;
              </p>
              <p className="text-xs text-slate-400">
                Try searching for audio, Auto Play, save, Cash, Clout, outfits, or Confessionals.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                }}
                className="px-4 py-2 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-xs font-extrabold text-white transition-colors"
              >
                Show All 12 FAQs
              </button>
            </div>
          ) : (
            filteredItems.map((item) => {
              const isExpanded = Boolean(normalizedQuery) || Boolean(expandedIds[item.id]);
              return (
                <div
                  key={item.id}
                  className={`rounded-xl border transition-all overflow-hidden ${
                    isExpanded
                      ? 'bg-[#1d1132]/90 border-[#ec4899]/50 shadow-md shadow-black/30'
                      : 'bg-white/[0.04] hover:bg-white/[0.07] border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item.id)}
                    aria-expanded={isExpanded}
                    className="w-full px-3.5 sm:px-4 py-3 text-left flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider text-amber-300/90">
                        {item.categoryLabel}
                      </span>
                      <div className="text-xs sm:text-sm font-bold text-white leading-snug">
                        {item.question}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#f472b6] shrink-0 mt-1 transition-transform duration-200 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {isExpanded && (
                    <div className="px-3.5 sm:px-4 pb-3.5 pt-0.5 border-t border-white/10">
                      <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed pt-2.5">
                        {item.answer}
                      </p>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Sticky Footer with Clear Close / Resume Game Button */}
        <div className="px-4 sm:px-5 py-3 border-t border-white/10 bg-[#0d0718]/95 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-semibold text-slate-400">
            Showing {filteredItems.length} of {HELP_FAQ_ITEMS.length} FAQs
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 sm:px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:brightness-110 text-xs sm:text-sm font-extrabold text-white flex items-center gap-2 shadow-lg shadow-[#ec4899]/30 transition-all"
          >
            <Play className="w-3.5 h-3.5 fill-white shrink-0" />
            <span>Close / Resume Game</span>
          </button>
        </div>
      </div>
    </div>
  );
};
