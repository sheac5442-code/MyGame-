import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  ClipboardCopy,
  Loader2,
  Play,
  RotateCcw,
  ShieldCheck,
  Square,
  X,
  XCircle,
} from 'lucide-react';
import { getCharacterVoiceProfile } from '../data/characterVoiceRegistry';
import { CAST_ROSTER, COMEDIANS_ROSTER, POETS_ROSTER } from '../data/charactersAndVoices';
import {
  CINEMATIC_CUTSCENES,
  CUTSCENE_CAST_META,
  CUTSCENE_VISUAL_ASSETS,
} from '../data/cinematicCutscenesData';
import { getAllFranchiseEpisodes } from '../data/episodes';
import { SEASONS_CATALOG } from '../data/franchiseCatalog';
import { ILLUSTRATED_2D_SPRITES } from '../data/illustratedCharacterSprites';
import { VENUE_ACTION_SCENES, VENUES } from '../data/venuesAndStore';
import { CharacterId, CharacterRelationshipState, DialogueBeat, EpisodeChoiceBranch } from '../types/game';
import { sanitizeCurrency } from '../utils/qaFailsafes';
import { LEGAL_ACCEPTANCE_STORAGE_KEY } from './LegalAgreementModal';

export type QATabTarget =
  | 'home'
  | 'menu'
  | 'episodes'
  | 'showdowns'
  | 'shade'
  | 'network'
  | 'tea';

export interface QARunnerSnapshot {
  cash: number;
  shadeTokens: number;
  teaTokens: number;
  dramaMeter: number;
  popularityMeter: number;
  influenceMeter: number;
  relationships: Record<CharacterId, CharacterRelationshipState>;
  legalAcceptedAt: string | null;
}

interface PrePublishQARunnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  getLiveSnapshot: () => QARunnerSnapshot;
  onNavigateTab: (tab: QATabTarget) => void;
  onRestoreOriginalView: () => void;
  onCaptureOriginalView: () => void;
}

interface QAIssueItem {
  category: 'broken_image' | 'missing_speaker' | 'stuck_state' | 'console_error' | 'save_integrity';
  source: string;
  message: string;
}

interface QASectionResult {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'pass' | 'fail';
  detail: string;
  issueCount: number;
}

interface QALaunchReport {
  verdict: 'PASS' | 'FAIL';
  startedAt: string;
  durationMs: number;
  seasonsChecked: number;
  episodesChecked: number;
  beatsChecked: number;
  choicesChecked: number;
  cutscenesChecked: number;
  cutsceneBeatsChecked: number;
  tabsChecked: number;
  imagesChecked: number;
  sections: QASectionResult[];
  issues: QAIssueItem[];
}

const QA_TABS_SEQUENCE: Array<{ id: QATabTarget; label: string }> = [
  { id: 'home', label: 'Home' },
  { id: 'menu', label: 'Menu' },
  { id: 'episodes', label: 'Episodes' },
  { id: 'showdowns', label: 'Showdowns' },
  { id: 'shade', label: 'Shade' },
  { id: 'network', label: 'Network' },
  { id: 'tea', label: 'Tea' },
];

const INITIAL_SECTIONS: QASectionResult[] = [
  { id: 'tabs', label: '7 Navigation Tabs Live UI Sweep', status: 'pending', detail: 'Home · Menu · Episodes · Showdowns · Shade · Network · Tea', issueCount: 0 },
  { id: 'episodes', label: 'Seasons 1–25 & Episodes E01–E12', status: 'pending', detail: '300 episodes, all beats, choices & showdowns', issueCount: 0 },
  { id: 'cutscenes', label: 'Cinematic Cutscenes & Triggers', status: 'pending', detail: 'Core milestone cutscenes, cast, voices & transitions', issueCount: 0 },
  { id: 'assets', label: 'Live Browser Image Asset Check', status: 'pending', detail: 'Sprites, venues & cutscene backdrops', issueCount: 0 },
  { id: 'storage', label: 'Currency, Relationships & Save Safety', status: 'pending', detail: 'Cash/Diamonds, Clout, stats, legal flag & localStorage', issueCount: 0 },
];

function nextFrameDelay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.setTimeout(resolve, ms);
    });
  });
}

function testBrowserImageLoad(url: string, timeoutMs = 5500): Promise<boolean> {
  return new Promise((resolve) => {
    if (!url || typeof url !== 'string') {
      resolve(false);
      return;
    }
    let settled = false;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      img.onload = null;
      img.onerror = null;
      resolve(ok);
    };
    const timer = window.setTimeout(() => done(false), timeoutMs);
    img.onload = () => done(img.naturalWidth > 0);
    img.onerror = () => done(false);
    img.src = url;
  });
}

export const PrePublishQARunnerModal: React.FC<PrePublishQARunnerModalProps> = ({
  isOpen,
  onClose,
  getLiveSnapshot,
  onNavigateTab,
  onRestoreOriginalView,
  onCaptureOriginalView,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [activeStatusText, setActiveStatusText] = useState('Ready to run automated Pre-Publish QA sweep.');
  const [sections, setSections] = useState<QASectionResult[]>(INITIAL_SECTIONS);
  const [report, setReport] = useState<QALaunchReport | null>(null);
  const [showIssuesList, setShowIssuesList] = useState(true);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef(false);

  useEffect(() => {
    return () => {
      abortRef.current = true;
    };
  }, []);

  const updateSection = useCallback(
    (id: string, patch: Partial<QASectionResult>) => {
      setSections((prev) =>
        prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec))
      );
    },
    []
  );

  const runFullGamePlaytest = useCallback(async () => {
    if (isRunning) return;
    abortRef.current = false;
    setIsRunning(true);
    setReport(null);
    setProgressPct(2);
    setSections(INITIAL_SECTIONS.map((s) => ({ ...s, status: 'pending', issueCount: 0 })));
    setActiveStatusText('Capturing current session snapshot & attaching console error monitors...');

    const startedAtMs = Date.now();
    const startedAtIso = new Date(startedAtMs).toISOString();
    const issues: QAIssueItem[] = [];
    const seenBrokenImgUrls = new Set<string>();

    // Attach temporary runtime console.error, window.error, and unhandledrejection traps
    const originalConsoleError = console.error;
    const captureConsoleError = (...args: unknown[]) => {
      const msg = args
        .map((a) => (a instanceof Error ? a.message : typeof a === 'string' ? a : JSON.stringify(a)))
        .join(' ')
        .slice(0, 260);
      // Ignore Vite HMR WebSocket closed noise in iframe dev environment
      if (!msg.includes('WebSocket closed without opened') && !msg.includes('@vite/client')) {
        issues.push({
          category: 'console_error',
          source: 'console.error',
          message: msg || 'Unknown console.error',
        });
      }
      originalConsoleError.apply(console, args);
    };
    console.error = captureConsoleError;

    const onWindowError = (ev: ErrorEvent) => {
      const msg = ev.message || String(ev.error || 'Runtime error');
      if (!msg.includes('WebSocket closed without opened')) {
        issues.push({
          category: 'console_error',
          source: 'window.onerror',
          message: msg.slice(0, 260),
        });
      }
    };
    const onUnhandledRejection = (ev: PromiseRejectionEvent) => {
      const reason =
        ev.reason instanceof Error ? ev.reason.message : String(ev.reason || 'Unhandled rejection');
      if (!reason.includes('WebSocket closed without opened')) {
        issues.push({
          category: 'console_error',
          source: 'unhandledrejection',
          message: reason.slice(0, 260),
        });
      }
    };
    window.addEventListener('error', onWindowError);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    let tabsChecked = 0;
    let seasonsChecked = 0;
    let episodesChecked = 0;
    let beatsChecked = 0;
    let choicesChecked = 0;
    let cutscenesChecked = 0;
    let cutsceneBeatsChecked = 0;
    let imagesChecked = 0;

    onCaptureOriginalView();

    try {
      // =========================================================================
      // PHASE 1: LIVE 9-TAB NAVIGATION & DOM INTEGRITY SWEEP
      // =========================================================================
      updateSection('tabs', { status: 'running', detail: 'Cycling live UI tabs & checking DOM...' });
      const tabIssuesStart = issues.length;

      for (let tIdx = 0; tIdx < QA_TABS_SEQUENCE.length; tIdx++) {
        if (abortRef.current) break;
        const tab = QA_TABS_SEQUENCE[tIdx];
        setActiveStatusText(`Tab ${tIdx + 1}/${QA_TABS_SEQUENCE.length}: Verifying ${tab.label}...`);
        onNavigateTab(tab.id);
        await nextFrameDelay(135);

        // Scan rendered DOM images for zero naturalWidth (404 / broken images)
        const domImgs = Array.from(document.querySelectorAll('img'));
        for (const imgEl of domImgs) {
          const src = imgEl.getAttribute('src') || '';
          if (
            src &&
            imgEl.complete &&
            imgEl.naturalWidth === 0 &&
            imgEl.style.opacity !== '0' &&
            !seenBrokenImgUrls.has(src)
          ) {
            seenBrokenImgUrls.add(src);
            issues.push({
              category: 'broken_image',
              source: `Tab:${tab.label}`,
              message: `Broken rendered image: ${src.slice(0, 120)}`,
            });
          }
        }

        // Check if error boundary fallback text appeared
        const bodyText = document.body.innerText || '';
        if (
          (bodyText.includes('Safe Recovery') && bodyText.includes('Recover Last Valid Checkpoint')) ||
          (bodyText.includes('Recovery Mode') && bodyText.includes('Something unexpected happened'))
        ) {
          issues.push({
            category: 'stuck_state',
            source: `Tab:${tab.label}`,
            message: 'ErrorBoundary fallback rendered while navigating tab.',
          });
        }

        tabsChecked++;
        setProgressPct(4 + Math.round(((tIdx + 1) / QA_TABS_SEQUENCE.length) * 18));
      }

      onRestoreOriginalView();
      await nextFrameDelay(60);

      const tabIssueDelta = issues.length - tabIssuesStart;
      updateSection('tabs', {
        status: tabIssueDelta === 0 ? 'pass' : 'fail',
        detail: `${tabsChecked}/7 tabs rendered cleanly (${tabIssueDelta} issues)`,
        issueCount: tabIssueDelta,
      });

      // =========================================================================
      // PHASE 2: SEASONS 1–25, EPISODES E01–E12, BEATS, CHOICES & SHOWDOWNS
      // =========================================================================
      if (!abortRef.current) {
        updateSection('episodes', { status: 'running', detail: 'Stepping through Seasons 1–25...' });
        const epIssuesStart = issues.length;

        const allEpisodes = getAllFranchiseEpisodes();
        const knownCast = new Set<string>([
          ...Object.keys(CAST_ROSTER),
          ...Object.keys(COMEDIANS_ROSTER),
          ...Object.keys(POETS_ROSTER),
          'narrator',
          'nylah',
          'shea',
          'tyshea',
          'roxanne',
          'india',
          'sienna',
        ]);
        const knownVenues = new Set<string>(Object.keys(VENUES));

        const verifyBeat = (beat: DialogueBeat | undefined, ctx: string) => {
          beatsChecked++;
          if (!beat || !beat.text || !beat.text.trim()) {
            issues.push({
              category: 'stuck_state',
              source: ctx,
              message: 'Empty dialogue text beat detected.',
            });
            return;
          }
          if (!beat.speakerId || !knownCast.has(beat.speakerId)) {
            issues.push({
              category: 'missing_speaker',
              source: ctx,
              message: `Unregistered speakerId "${beat.speakerId}"`,
            });
          } else if (beat.speakerId !== 'narrator' && !getCharacterVoiceProfile(beat.speakerId)) {
            issues.push({
              category: 'missing_speaker',
              source: ctx,
              message: `Missing voice profile for "${beat.speakerId}"`,
            });
          }
          if (beat.venueOverride && !knownVenues.has(beat.venueOverride)) {
            issues.push({
              category: 'stuck_state',
              source: ctx,
              message: `Unknown venueOverride "${beat.venueOverride}"`,
            });
          }
        };

        const verifyBranch = (branch: EpisodeChoiceBranch | undefined, ctx: string) => {
          if (!branch) return;
          choicesChecked++;
          if (!branch.title?.trim() || !branch.actionText?.trim()) {
            issues.push({
              category: 'stuck_state',
              source: ctx,
              message: 'Choice option missing label/actionText (dead button hazard).',
            });
          }
          if (!Array.isArray(branch.resolutionBeats) || branch.resolutionBeats.length === 0) {
            issues.push({
              category: 'stuck_state',
              source: ctx,
              message: 'Choice branch has 0 resolutionBeats (soft-lock hazard).',
            });
          } else {
            branch.resolutionBeats.forEach((b, i) => verifyBeat(b, `${ctx}.res[${i}]`));
          }
        };

        for (let s = 1; s <= 25; s++) {
          if (abortRef.current) break;
          seasonsChecked++;
          const seasonMeta = SEASONS_CATALOG.find((sm) => sm.seasonNumber === s);
          if (!seasonMeta) {
            issues.push({
              category: 'stuck_state',
              source: `Season ${s}`,
              message: `Missing SEASONS_CATALOG metadata for Season ${s}.`,
            });
          }
          const seasonEps = allEpisodes.filter((ep) => ep.season === s);
          if (seasonEps.length !== 12) {
            issues.push({
              category: 'stuck_state',
              source: `Season ${s}`,
              message: `Expected 12 episodes, found ${seasonEps.length}.`,
            });
          }

          for (const ep of seasonEps) {
            episodesChecked++;
            if (!knownVenues.has(ep.venueId)) {
              issues.push({
                category: 'stuck_state',
                source: ep.code,
                message: `Unknown episode venueId "${ep.venueId}".`,
              });
            }
            if (!Array.isArray(ep.openingBeats) || ep.openingBeats.length === 0) {
              issues.push({
                category: 'stuck_state',
                source: ep.code,
                message: 'Episode has 0 openingBeats.',
              });
            } else {
              ep.openingBeats.forEach((b, i) => verifyBeat(b, `${ep.code}.open[${i}]`));
            }

            if (Array.isArray(ep.decisionCheckpoints)) {
              for (const cp of ep.decisionCheckpoints) {
                (cp.leadBeats || []).forEach((b, i) =>
                  verifyBeat(b, `${ep.code}.${cp.checkpointId}[${i}]`)
                );
                if (!Array.isArray(cp.options) || cp.options.length < 2) {
                  issues.push({
                    category: 'stuck_state',
                    source: `${ep.code}.${cp.checkpointId}`,
                    message: 'Checkpoint has fewer than 2 selectable options.',
                  });
                } else {
                  cp.options.forEach((opt) =>
                    verifyBranch(opt, `${ep.code}.${cp.checkpointId}.${opt.optionCode}`)
                  );
                }
              }
            }

            if (!ep.choiceA || !ep.choiceB) {
              issues.push({
                category: 'stuck_state',
                source: ep.code,
                message: 'Missing choiceA or choiceB progression branch.',
              });
            }
            verifyBranch(ep.choiceA, `${ep.code}.A`);
            verifyBranch(ep.choiceB, `${ep.code}.B`);
            if (ep.choiceC) verifyBranch(ep.choiceC, `${ep.code}.C`);
          }

          setActiveStatusText(
            `Season ${s}/25 verified (${episodesChecked} eps · ${beatsChecked.toLocaleString()} beats · ${choicesChecked.toLocaleString()} choices)`
          );
          setProgressPct(22 + Math.round((s / 25) * 30));
          await nextFrameDelay(10);
        }

        // Also audit all Showdown venue scenes
        for (const sc of Object.values(VENUE_ACTION_SCENES)) {
          if (!sc) continue;
          if (!knownVenues.has(sc.venueId)) {
            issues.push({
              category: 'stuck_state',
              source: `Showdown:${sc.venueId}`,
              message: `Unknown venueId "${sc.venueId}".`,
            });
          }
          if (!Array.isArray(sc.beats) || sc.beats.length === 0) {
            issues.push({
              category: 'stuck_state',
              source: `Showdown:${sc.venueId}`,
              message: 'Showdown scene has 0 beats.',
            });
          } else {
            sc.beats.forEach((b, i) => verifyBeat(b, `Showdown:${sc.venueId}[${i}]`));
          }
        }

        const epIssueDelta = issues.length - epIssuesStart;
        updateSection('episodes', {
          status: epIssueDelta === 0 ? 'pass' : 'fail',
          detail: `${seasonsChecked} seasons · ${episodesChecked} eps · ${beatsChecked.toLocaleString()} beats · ${choicesChecked.toLocaleString()} choices`,
          issueCount: epIssueDelta,
        });
      }

      // =========================================================================
      // PHASE 3: CINEMATIC CUTSCENES (ALL 6 CUTSCENES & 88 BEATS)
      // =========================================================================
      if (!abortRef.current) {
        updateSection('cutscenes', { status: 'running', detail: 'Auditing all 20 cinematic cutscenes...' });
        const csIssuesStart = issues.length;
        const knownCast = new Set<string>([
          ...Object.keys(CAST_ROSTER),
          ...Object.keys(COMEDIANS_ROSTER),
          ...Object.keys(POETS_ROSTER),
          'narrator',
          'nylah',
          'shea',
          'tyshea',
          'roxanne',
          'india',
          'sienna',
        ]);

        for (const cs of CINEMATIC_CUTSCENES) {
          cutscenesChecked++;
          setActiveStatusText(`Cutscene ${cutscenesChecked}/${CINEMATIC_CUTSCENES.length}: ${cs.title}`);
          if (!Array.isArray(cs.beats) || cs.beats.length === 0) {
            issues.push({
              category: 'stuck_state',
              source: `Cutscene:${cs.id}`,
              message: 'Cutscene has 0 beats.',
            });
            continue;
          }
          const validCutsceneSpeakers = new Set(Object.keys(CUTSCENE_CAST_META));
          for (let i = 0; i < cs.beats.length; i++) {
            const b = cs.beats[i];
            cutsceneBeatsChecked++;
            const spokenLine =
              b.text ||
              b.stageDirection ||
              (Array.isArray(b.titleCardLines) ? b.titleCardLines.join(' ') : '');
            if (!spokenLine || !spokenLine.trim()) {
              issues.push({
                category: 'stuck_state',
                source: `Cutscene:${cs.id}[${i}]`,
                message: 'Cutscene beat has no text, stage direction, or title card.',
              });
            }
            if (!b.speakerKey || !validCutsceneSpeakers.has(b.speakerKey)) {
              issues.push({
                category: 'missing_speaker',
                source: `Cutscene:${cs.id}[${i}]`,
                message: `Unknown cutscene speaker "${String(b.speakerKey)}".`,
              });
            }
            if (Array.isArray(b.actors)) {
              for (const actor of b.actors) {
                if (!actor.speakerKey || !validCutsceneSpeakers.has(actor.speakerKey)) {
                  issues.push({
                    category: 'missing_speaker',
                    source: `Cutscene:${cs.id}[${i}]`,
                    message: `Unknown cutscene actor "${String(actor.speakerKey)}".`,
                  });
                }
              }
            }
          }
          await nextFrameDelay(15);
        }

        const csIssueDelta = issues.length - csIssuesStart;
        setProgressPct(62);
        updateSection('cutscenes', {
          status: csIssueDelta === 0 ? 'pass' : 'fail',
          detail: `${cutscenesChecked} cutscenes · ${cutsceneBeatsChecked} beats verified`,
          issueCount: csIssueDelta,
        });
      }

      // =========================================================================
      // PHASE 4: LIVE BROWSER IMAGE ASSET VERIFICATION (ZERO 404s)
      // =========================================================================
      if (!abortRef.current) {
        updateSection('assets', { status: 'running', detail: 'Preloading live sprite & backdrop URLs...' });
        const assetIssuesStart = issues.length;

        const assetEntries = new Map<string, string>();
        Object.entries(ILLUSTRATED_2D_SPRITES).forEach(([k, u]) => {
          if (u) assetEntries.set(u, `Sprite:${k}`);
        });
        Object.entries(CAST_ROSTER).forEach(([k, m]) => {
          if (m.portraitUrl) assetEntries.set(m.portraitUrl, `Cast:${k}`);
        });
        Object.entries(VENUES).forEach(([k, v]) => {
          if (v.backgroundUrl) assetEntries.set(v.backgroundUrl, `Venue:${k}`);
          if (v.secondaryBgUrl) assetEntries.set(v.secondaryBgUrl, `VenueAlt:${k}`);
        });
        Object.entries(CUTSCENE_VISUAL_ASSETS).forEach(([k, u]) => {
          if (typeof u === 'string' && u) assetEntries.set(u, `CutsceneAsset:${k}`);
        });

        const urlList = Array.from(assetEntries.entries());
        const BATCH_SIZE = 12;

        for (let i = 0; i < urlList.length; i += BATCH_SIZE) {
          if (abortRef.current) break;
          const batch = urlList.slice(i, i + BATCH_SIZE);
          const results = await Promise.all(
            batch.map(async ([url, label]) => ({
              url,
              label,
              ok: await testBrowserImageLoad(url, 5500),
            }))
          );
          for (const res of results) {
            imagesChecked++;
            if (!res.ok) {
              issues.push({
                category: 'broken_image',
                source: res.label,
                message: `Failed to load image (404 or corrupt): ${res.url.slice(0, 120)}`,
              });
            }
          }
          setActiveStatusText(`Verifying live browser assets: ${imagesChecked}/${urlList.length}`);
          setProgressPct(72 + Math.round((imagesChecked / Math.max(1, urlList.length)) * 20));
        }

        const assetIssueDelta = issues.length - assetIssuesStart;
        updateSection('assets', {
          status: assetIssueDelta === 0 ? 'pass' : 'fail',
          detail: `${imagesChecked}/${urlList.length} live browser assets loaded cleanly`,
          issueCount: assetIssueDelta,
        });
      }

      // =========================================================================
      // PHASE 6: CURRENCY ($1.3M), RELATIONSHIPS, LEGAL FLAG & STORAGE ROUNDTRIP
      // =========================================================================
      if (!abortRef.current) {
        updateSection('storage', { status: 'running', detail: 'Testing currency, stats & save roundtrip...' });
        const storeIssuesStart = issues.length;
        setActiveStatusText('Testing Cash/Diamonds ($1.3M), Clout, relationships, legal flag & localStorage...');

        // 1. Test currency sanitizer boundaries including $1.3M
        if (
          sanitizeCurrency(1300000, 0) !== 1300000 ||
          sanitizeCurrency(NaN, 125000) !== 125000 ||
          sanitizeCurrency(-500, 0) !== 0 ||
          sanitizeCurrency(Infinity, 100) !== 100
        ) {
          issues.push({
            category: 'save_integrity',
            source: 'sanitizeCurrency',
            message: 'Currency sanitizer failed NaN/negative/$1.3M boundary check.',
          });
        }

        // 2. Test isolated localStorage read/write roundtrip (does not touch player's live save)
        const probeKey = 'b2b_qa_roundtrip_probe_v1';
        const probePayload = {
          cash: 1300000,
          clout: 98,
          shadeTokens: 25,
          teaTokens: 25,
          allianceSample: { friendship: 92, rivalry: 14 },
          legalAccepted: true,
        };
        try {
          window.localStorage.setItem(probeKey, JSON.stringify(probePayload));
          const readBackRaw = window.localStorage.getItem(probeKey);
          const parsedBack = readBackRaw ? JSON.parse(readBackRaw) : null;
          window.localStorage.removeItem(probeKey);
          if (!parsedBack || parsedBack.cash !== 1300000 || parsedBack.clout !== 98) {
            issues.push({
              category: 'save_integrity',
              source: 'localStorage',
              message: 'localStorage roundtrip payload mismatch.',
            });
          }
        } catch (err) {
          issues.push({
            category: 'save_integrity',
            source: 'localStorage',
            message: `localStorage unavailable or blocked: ${err instanceof Error ? err.message : String(err)}`,
          });
        }

        // 3. Audit live runtime currency, clout meters & relationship numbers
        const snap = getLiveSnapshot();
        if (!Number.isFinite(snap.cash) || snap.cash < 0) {
          issues.push({
            category: 'save_integrity',
            source: 'liveState.cash',
            message: `Invalid live cash balance: ${snap.cash}`,
          });
        }
        if (!Number.isFinite(snap.shadeTokens) || snap.shadeTokens < 0 || !Number.isFinite(snap.teaTokens) || snap.teaTokens < 0) {
          issues.push({
            category: 'save_integrity',
            source: 'liveState.tokens',
            message: `Invalid live token balance: ${snap.shadeTokens}S / ${snap.teaTokens}T`,
          });
        }
        for (const [mName, val] of [
          ['dramaMeter', snap.dramaMeter],
          ['popularityMeter', snap.popularityMeter],
          ['influenceMeter', snap.influenceMeter],
        ] as const) {
          if (!Number.isFinite(val) || val < 0 || val > 100) {
            issues.push({
              category: 'save_integrity',
              source: `liveState.${mName}`,
              message: `Out-of-bounds meter ${mName}=${val}`,
            });
          }
        }
        Object.entries(snap.relationships || {}).forEach(([cid, rel]) => {
          if (!rel || !Number.isFinite(rel.friendship) || !Number.isFinite(rel.rivalry)) {
            issues.push({
              category: 'save_integrity',
              source: `relationship:${cid}`,
              message: `Corrupted friendship/rivalry value for ${cid}`,
            });
          }
        });

        // 4. Verify legal acceptance key readable cleanly
        try {
          const legalRaw = window.localStorage.getItem(LEGAL_ACCEPTANCE_STORAGE_KEY);
          if (legalRaw !== null && legalRaw.trim().length === 0) {
            issues.push({
              category: 'save_integrity',
              source: LEGAL_ACCEPTANCE_STORAGE_KEY,
              message: 'Legal acceptance flag is empty string.',
            });
          }
        } catch {
          issues.push({
            category: 'save_integrity',
            source: LEGAL_ACCEPTANCE_STORAGE_KEY,
            message: 'Unable to read legal acceptance flag.',
          });
        }

        const storeIssueDelta = issues.length - storeIssuesStart;
        setProgressPct(100);
        updateSection('storage', {
          status: storeIssueDelta === 0 ? 'pass' : 'fail',
          detail:
            storeIssueDelta === 0
              ? `Cash $${snap.cash.toLocaleString()} · ${Object.keys(snap.relationships).length} cast stats · Legal & Save OK`
              : `${storeIssueDelta} storage/state integrity issues found`,
          issueCount: storeIssueDelta,
        });
      }
    } finally {
      console.error = originalConsoleError;
      window.removeEventListener('error', onWindowError);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
      onRestoreOriginalView();
    }

    const durationMs = Date.now() - startedAtMs;
    const verdict: 'PASS' | 'FAIL' = issues.length === 0 && !abortRef.current ? 'PASS' : 'FAIL';

    const finalReport: QALaunchReport = {
      verdict,
      startedAt: startedAtIso,
      durationMs,
      seasonsChecked,
      episodesChecked,
      beatsChecked,
      choicesChecked,
      cutscenesChecked,
      cutsceneBeatsChecked,
      tabsChecked,
      imagesChecked,
      sections: [],
      issues,
    };

    setSections((latest) => {
      finalReport.sections = latest;
      return latest;
    });
    setReport(finalReport);
    setIsRunning(false);
    setActiveStatusText(
      abortRef.current
        ? 'QA Playtest stopped early.'
        : verdict === 'PASS'
          ? `PASS — Launch Ready (${(durationMs / 1000).toFixed(1)}s · 0 issues)`
          : `FAIL — ${issues.length} issue(s) require attention`
    );
  }, [
    isRunning,
    getLiveSnapshot,
    onCaptureOriginalView,
    onNavigateTab,
    onRestoreOriginalView,
    updateSection,
  ]);

  const handleCopyReport = useCallback(() => {
    if (!report) return;
    const lines = [
      `BADDIES TO BOARDROOMS (B2B.TV) — PRE-PUBLISH QA REPORT`,
      `Verdict: ${report.verdict === 'PASS' ? 'PASS (LAUNCH READY)' : 'FAIL (ISSUES DETECTED)'}`,
      `Timestamp: ${report.startedAt} | Duration: ${(report.durationMs / 1000).toFixed(2)}s`,
      `Coverage: ${report.seasonsChecked}/25 Seasons · ${report.episodesChecked}/300 Episodes · ${report.beatsChecked.toLocaleString()} Beats · ${report.choicesChecked.toLocaleString()} Choices · ${report.cutscenesChecked} Cutscenes (${report.cutsceneBeatsChecked} beats) · ${report.tabsChecked}/7 Tabs · ${report.imagesChecked} Live Images`,
      `Issues (${report.issues.length}):`,
      ...report.issues.map((it) => `  - [${it.category}] ${it.source}: ${it.message}`),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }).catch(() => {
      // ignore clipboard restrictions
    });
  }, [report]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-label="Pre-Publish QA Test Runner"
      className="fixed bottom-3 right-3 z-[10000] w-[min(450px,calc(100vw-1.5rem))] rounded-2xl bg-[#0d0818]/96 border border-[#ec4899]/55 shadow-[0_18px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl text-white overflow-hidden flex flex-col max-h-[85dvh]"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#1d1033] via-[#170c29] to-[#11081f] border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <ShieldCheck className="w-4 h-4 text-[#f472b6] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-display font-black tracking-wide text-white truncate">
              B2B.TV Pre-Publish QA Runner
            </div>
            <div className="text-[10px] font-mono text-slate-400 truncate">
              Hidden Diagnostic Mode (?qa=true)
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            title={minimized ? 'Expand QA Panel' : 'Minimize QA Panel'}
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            {minimized ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              abortRef.current = true;
              onClose();
            }}
            title="Close QA Runner"
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-rose-500/30 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="p-3.5 space-y-3 overflow-y-auto">
          {/* Primary Action Bar */}
          <div className="flex items-center gap-2">
            {!isRunning ? (
              <button
                type="button"
                onClick={runFullGamePlaytest}
                className="flex-1 py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-[#ec4899] to-[#db2777] hover:from-[#f472b6] hover:to-[#ec4899] text-white text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-[#ec4899]/25 transition-all"
              >
                {report ? <RotateCcw className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-white" />}
                <span>{report ? 'Re-Run Full Game Playtest' : 'Run Full Game Playtest'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  abortRef.current = true;
                }}
                className="flex-1 py-2.5 px-3.5 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-all"
              >
                <Square className="w-3.5 h-3.5 fill-white" />
                <span>Stop Playtest</span>
              </button>
            )}

            {report && (
              <button
                type="button"
                onClick={handleCopyReport}
                title="Copy Launch Readiness Report"
                className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold text-slate-100 flex items-center gap-1.5 transition-colors shrink-0"
              >
                {copied ? (
                  <>
                    <ClipboardCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Live Progress Bar */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-300 truncate pr-2">{activeStatusText}</span>
              <span className="font-mono font-bold text-[#f472b6] shrink-0">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-200 ${
                  report?.verdict === 'FAIL'
                    ? 'bg-rose-500'
                    : report?.verdict === 'PASS'
                      ? 'bg-emerald-400'
                      : 'bg-gradient-to-r from-[#ec4899] to-amber-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Final Launch Readiness Verdict Banner */}
          {report && (
            <div
              className={`rounded-xl p-3 border flex items-start gap-2.5 ${
                report.verdict === 'PASS'
                  ? 'bg-emerald-500/15 border-emerald-400/50'
                  : 'bg-rose-500/15 border-rose-400/50'
              }`}
            >
              {report.verdict === 'PASS' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-xs font-display font-black uppercase tracking-wider ${
                      report.verdict === 'PASS' ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {report.verdict === 'PASS'
                      ? 'PASS — LAUNCH READY'
                      : `FAIL — ${report.issues.length} ISSUE(S) FOUND`}
                  </span>
                  <span className="text-[10px] font-mono text-slate-300">
                    {(report.durationMs / 1000).toFixed(1)}s
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-200 leading-relaxed font-mono">
                  {report.seasonsChecked} Seasons · {report.episodesChecked} Episodes ·{' '}
                  {report.beatsChecked.toLocaleString()} Beats · {report.choicesChecked.toLocaleString()} Choices ·{' '}
                  {report.cutscenesChecked} Cutscenes ·{' '}
                  {report.tabsChecked}/7 Tabs · {report.imagesChecked} Images
                </div>
              </div>
            </div>
          )}

          {/* Section-by-Section Checklist */}
          <div className="space-y-1.5">
            {sections.map((sec) => (
              <div
                key={sec.id}
                className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">{sec.label}</div>
                  <div className="text-[10.5px] text-slate-400 truncate">{sec.detail}</div>
                </div>
                <div className="shrink-0">
                  {sec.status === 'running' && (
                    <Loader2 className="w-4 h-4 text-[#f472b6] animate-spin" />
                  )}
                  {sec.status === 'pass' && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-[10px] font-mono font-bold text-emerald-300">
                      PASS
                    </span>
                  )}
                  {sec.status === 'fail' && (
                    <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-[10px] font-mono font-bold text-rose-300">
                      FAIL ({sec.issueCount})
                    </span>
                  )}
                  {sec.status === 'pending' && (
                    <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400">
                      IDLE
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Issue Breakdown Log */}
          {report && report.issues.length > 0 && (
            <div className="rounded-xl bg-rose-950/35 border border-rose-400/35 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowIssuesList((s) => !s)}
                className="w-full px-3 py-2 flex items-center justify-between text-xs font-bold text-rose-200 hover:bg-white/5"
              >
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span>Detailed Failure Log ({report.issues.length})</span>
                </span>
                {showIssuesList ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {showIssuesList && (
                <div className="max-h-44 overflow-y-auto px-3 pb-2.5 space-y-1.5 border-t border-rose-400/20 pt-2">
                  {report.issues.slice(0, 60).map((it, idx) => (
                    <div
                      key={idx}
                      className="text-[10.5px] font-mono text-rose-100/90 bg-black/35 rounded p-1.5 border border-rose-400/15 break-words"
                    >
                      <span className="text-rose-300 font-bold">[{it.category}]</span>{' '}
                      <span className="text-amber-200">{it.source}:</span> {it.message}
                    </div>
                  ))}
                  {report.issues.length > 60 && (
                    <div className="text-[10px] text-rose-300 font-mono text-center pt-1">
                      + {report.issues.length - 60} more issues (use Copy for full log)
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
