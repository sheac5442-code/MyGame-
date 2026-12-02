/**
 * Game-Wide Dialogue Originality & Uniqueness Tracking Database
 *
 * Maintains a searchable record of every dialogue line, phone call, group call,
 * dual call, voicemail, text message, group chat, cutscene line, confessional,
 * reunion beat, and behind-the-scenes entry across Baddies to Boardrooms.
 *
 * Detects exact duplicates, near-duplicates (word Jaccard similarity), and
 * name-swapped structural clones before new lines are committed or emitted.
 */

export type DialogueCommunicationType =
  | 'main_episode'
  | 'cutscene'
  | 'narration'
  | 'phone_call'
  | 'dual_call'
  | 'group_call'
  | 'voicemail'
  | 'text_message'
  | 'group_chat'
  | 'private_dm'
  | 'confessional'
  | 'reunion'
  | 'bonus'
  | 'behind_the_scenes'
  | 'social_post';

export interface DialogueUniquenessRecord {
  conversationId: string;
  text: string;
  normalizedText: string;
  structuralSkeleton: string;
  characterId: string;
  episodeCode: string;
  sceneLabel: string;
  communicationType: DialogueCommunicationType;
  situation: string;
  recordedAt: number;
}

export interface OriginalityCheckResult {
  isUnique: boolean;
  reason: 'unique' | 'exact_duplicate' | 'structural_clone' | 'near_duplicate';
  similarity: number;
  matchedRecord?: DialogueUniquenessRecord;
}

const KNOWN_CAST_NAMES_PATTERN =
  /\b(carmen|jayda|saige|nyx|amara|nylah|nyny|monique|tyshea|shea|keisha|priya|zena|valentina|diamond|lexi|tiana|zuri|chanel|brielle|roxie|roxy|tatiana|darius|khalil|trey|malik|julian|nasir|zari|kenya|gisele|sasha|taliyah|celeste|simone|devon|phoenix|jordan|nia|cayla|miles|camille|kory|monae|zora|marcus|peter|axel|jaden|praise|sky|arthur|holloway|sterling|vance|veronica|ty|mary|dezi|letta)\b/gi;

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'and',
  'or',
  'but',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'this',
  'that',
  'it',
  'you',
  'your',
  'my',
  'me',
  'we',
  'they',
  'them',
  'her',
  'his',
  'she',
  'he',
  'just',
  'so',
  'not',
]);

export function normalizeDialogueForComparison(text: string): string {
  return (text || '')
    .toLowerCase()
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Strips character names, episode codes, and numbers so name-swapped recycled
 * scripts collapse to the same structural skeleton and are immediately flagged.
 */
export function buildDialogueStructuralSkeleton(text: string): string {
  return normalizeDialogueForComparison(text)
    .replace(KNOWN_CAST_NAMES_PATTERN, '<cast>')
    .replace(/\bs\d+e\d+\b/gi, '<ep>')
    .replace(/\b\d+\b/g, '<num>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractSignificantTokenSet(skeleton: string): Set<string> {
  const words = skeleton.split(' ').filter((w) => w.length > 2 && !STOP_WORDS.has(w) && !w.startsWith('<'));
  return new Set(words);
}

function computeJaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const w of a) {
    if (b.has(w)) intersection += 1;
  }
  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

const USED_DIALOGUE_REGISTRY_STORAGE_KEY = 'b2b_used_dialogue_registry_v1';
const MAX_PERSISTED_DIALOGUE_RECORDS = 2200;
const MAX_PERSISTED_SCENARIO_IDS = 1200;

interface PersistedDialogueRegistryPayload {
  records: DialogueUniquenessRecord[];
  usedScenarioIds: string[];
  resolvedBySlotKey?: Record<string, string>;
}

class DialogueUniquenessDatabase {
  private records: DialogueUniquenessRecord[] = [];
  private byExactNormalized = new Map<string, DialogueUniquenessRecord>();
  private byStructuralSkeleton = new Map<string, DialogueUniquenessRecord>();
  private tokenSetsByConversationId = new Map<string, Set<string>>();
  private usedScenarioIds = new Set<string>();
  private resolvedBySlotKey = new Map<string, string>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    this.hydrateFromStorage();
  }

  private hydrateFromStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const raw = window.localStorage.getItem(USED_DIALOGUE_REGISTRY_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<PersistedDialogueRegistryPayload>;
      if (Array.isArray(parsed.usedScenarioIds)) {
        parsed.usedScenarioIds.forEach((id) => {
          if (typeof id === 'string' && id.trim()) {
            this.usedScenarioIds.add(id);
          }
        });
      }
      if (parsed.resolvedBySlotKey && typeof parsed.resolvedBySlotKey === 'object') {
        Object.entries(parsed.resolvedBySlotKey).forEach(([slot, text]) => {
          if (typeof slot === 'string' && typeof text === 'string' && text.trim()) {
            this.resolvedBySlotKey.set(slot, text);
          }
        });
      }
      if (Array.isArray(parsed.records)) {
        parsed.records.slice(-MAX_PERSISTED_DIALOGUE_RECORDS).forEach((rec) => {
          if (!rec || typeof rec.text !== 'string') return;
          const normalizedText =
            rec.normalizedText || normalizeDialogueForComparison(rec.text);
          const structuralSkeleton =
            rec.structuralSkeleton || buildDialogueStructuralSkeleton(rec.text);
          const hydrated: DialogueUniquenessRecord = {
            conversationId:
              rec.conversationId || `hydrated_${this.records.length}_${Date.now()}`,
            text: rec.text,
            normalizedText,
            structuralSkeleton,
            characterId: rec.characterId || 'unknown',
            episodeCode: rec.episodeCode || 'LIVE',
            sceneLabel: rec.sceneLabel || 'scene',
            communicationType: rec.communicationType || 'main_episode',
            situation: rec.situation || 'general',
            recordedAt: typeof rec.recordedAt === 'number' ? rec.recordedAt : Date.now(),
          };
          this.records.push(hydrated);
          if (normalizedText && !this.byExactNormalized.has(normalizedText)) {
            this.byExactNormalized.set(normalizedText, hydrated);
          }
          if (structuralSkeleton && !this.byStructuralSkeleton.has(structuralSkeleton)) {
            this.byStructuralSkeleton.set(structuralSkeleton, hydrated);
          }
          this.tokenSetsByConversationId.set(
            hydrated.conversationId,
            extractSignificantTokenSet(structuralSkeleton)
          );
        });
      }
    } catch {
      // Ignore malformed storage entries
    }
  }

  private schedulePersist(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    if (this.saveTimer !== null) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.persistNow();
    }, 120);
  }

  public persistNow(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    try {
      const recentRecords = this.records.slice(-MAX_PERSISTED_DIALOGUE_RECORDS);
      const recentScenarios = Array.from(this.usedScenarioIds).slice(
        -MAX_PERSISTED_SCENARIO_IDS
      );
      const slotEntries = Array.from(this.resolvedBySlotKey.entries()).slice(-900);
      const payload: PersistedDialogueRegistryPayload = {
        records: recentRecords,
        usedScenarioIds: recentScenarios,
        resolvedBySlotKey: Object.fromEntries(slotEntries),
      };
      window.localStorage.setItem(USED_DIALOGUE_REGISTRY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors in restricted storage environments
    }
  }

  public getResolvedForSlot(slotKey: string): string | undefined {
    return slotKey ? this.resolvedBySlotKey.get(slotKey) : undefined;
  }

  public setResolvedForSlot(slotKey: string, text: string): void {
    if (!slotKey || !text) return;
    this.resolvedBySlotKey.set(slotKey, text);
    if (this.resolvedBySlotKey.size > 1400) {
      const oldestKey = this.resolvedBySlotKey.keys().next().value;
      if (oldestKey) this.resolvedBySlotKey.delete(oldestKey);
    }
    this.schedulePersist();
  }

  public checkOriginality(
    text: string,
    options?: {
      nearDuplicateThreshold?: number;
      ignoreShortUnderWords?: number;
    }
  ): OriginalityCheckResult {
    const normalized = normalizeDialogueForComparison(text);
    const skeleton = buildDialogueStructuralSkeleton(text);
    const threshold = options?.nearDuplicateThreshold ?? 0.72;
    const minWords = options?.ignoreShortUnderWords ?? 5;

    const exactMatch = this.byExactNormalized.get(normalized);
    if (exactMatch) {
      return {
        isUnique: false,
        reason: 'exact_duplicate',
        similarity: 1,
        matchedRecord: exactMatch,
      };
    }

    const wordCount = normalized ? normalized.split(' ').length : 0;
    if (wordCount >= minWords) {
      const skeletonMatch = this.byStructuralSkeleton.get(skeleton);
      if (skeletonMatch) {
        return {
          isUnique: false,
          reason: 'structural_clone',
          similarity: 0.98,
          matchedRecord: skeletonMatch,
        };
      }

      const candidateTokens = extractSignificantTokenSet(skeleton);
      if (candidateTokens.size >= 4) {
        let highestSim = 0;
        let closest: DialogueUniquenessRecord | undefined;
        // Compare against recent records for fast O(N) checks
        const total = this.records.length;
        const startIdx = Math.max(0, total - 2500);
        for (let i = startIdx; i < total; i++) {
          const rec = this.records[i];
          const existingTokens = this.tokenSetsByConversationId.get(rec.conversationId);
          if (!existingTokens || existingTokens.size < 4) continue;
          const sizeRatio =
            Math.min(candidateTokens.size, existingTokens.size) /
            Math.max(candidateTokens.size, existingTokens.size);
          if (sizeRatio < 0.5) continue;
          const sim = computeJaccardSimilarity(candidateTokens, existingTokens);
          if (sim > highestSim) {
            highestSim = sim;
            closest = rec;
          }
          if (sim >= threshold) {
            return {
              isUnique: false,
              reason: 'near_duplicate',
              similarity: sim,
              matchedRecord: rec,
            };
          }
        }
        return {
          isUnique: true,
          reason: 'unique',
          similarity: highestSim,
          matchedRecord: closest,
        };
      }
    }

    return {
      isUnique: true,
      reason: 'unique',
      similarity: 0,
    };
  }

  public registerDialogue(entry: {
    conversationId: string;
    text: string;
    characterId: string;
    episodeCode: string;
    sceneLabel: string;
    communicationType: DialogueCommunicationType;
    situation: string;
  }): DialogueUniquenessRecord {
    const normalizedText = normalizeDialogueForComparison(entry.text);
    const structuralSkeleton = buildDialogueStructuralSkeleton(entry.text);
    const uniqueConvId = this.tokenSetsByConversationId.has(entry.conversationId)
      ? `${entry.conversationId}_${this.records.length}`
      : entry.conversationId;
    const record: DialogueUniquenessRecord = {
      conversationId: uniqueConvId,
      text: entry.text,
      normalizedText,
      structuralSkeleton,
      characterId: entry.characterId,
      episodeCode: entry.episodeCode,
      sceneLabel: entry.sceneLabel,
      communicationType: entry.communicationType,
      situation: entry.situation,
      recordedAt: Date.now(),
    };

    this.records.push(record);
    if (this.records.length > MAX_PERSISTED_DIALOGUE_RECORDS + 300) {
      this.records = this.records.slice(-MAX_PERSISTED_DIALOGUE_RECORDS);
    }
    if (normalizedText && !this.byExactNormalized.has(normalizedText)) {
      this.byExactNormalized.set(normalizedText, record);
    }
    if (structuralSkeleton && !this.byStructuralSkeleton.has(structuralSkeleton)) {
      this.byStructuralSkeleton.set(structuralSkeleton, record);
    }
    this.tokenSetsByConversationId.set(
      record.conversationId,
      extractSignificantTokenSet(structuralSkeleton)
    );
    this.schedulePersist();
    return record;
  }

  public markScenarioUsed(scenarioId: string): void {
    this.usedScenarioIds.add(scenarioId);
    this.schedulePersist();
  }

  public isScenarioUsed(scenarioId: string): boolean {
    return this.usedScenarioIds.has(scenarioId);
  }

  public search(query: {
    textContains?: string;
    characterId?: string;
    episodeCode?: string;
    communicationType?: DialogueCommunicationType;
    situation?: string;
  }): DialogueUniquenessRecord[] {
    const needle = query.textContains?.trim().toLowerCase();
    return this.records.filter((r) => {
      if (query.characterId && r.characterId.toLowerCase() !== query.characterId.toLowerCase()) {
        return false;
      }
      if (query.episodeCode && r.episodeCode.toLowerCase() !== query.episodeCode.toLowerCase()) {
        return false;
      }
      if (query.communicationType && r.communicationType !== query.communicationType) {
        return false;
      }
      if (query.situation && !r.situation.toLowerCase().includes(query.situation.toLowerCase())) {
        return false;
      }
      if (needle && !r.text.toLowerCase().includes(needle)) {
        return false;
      }
      return true;
    });
  }

  public getAuditSummary(): {
    totalRecordedLines: number;
    uniqueNormalizedLines: number;
    uniqueStructuralSkeletons: number;
    usedScenarioCount: number;
    byCommunicationType: Record<string, number>;
  } {
    const byCommunicationType: Record<string, number> = {};
    for (const rec of this.records) {
      byCommunicationType[rec.communicationType] =
        (byCommunicationType[rec.communicationType] || 0) + 1;
    }
    return {
      totalRecordedLines: this.records.length,
      uniqueNormalizedLines: this.byExactNormalized.size,
      uniqueStructuralSkeletons: this.byStructuralSkeleton.size,
      usedScenarioCount: this.usedScenarioIds.size,
      byCommunicationType,
    };
  }
}

export const dialogueUniquenessDb = new DialogueUniquenessDatabase();
export const usedDialogueRegistry = dialogueUniquenessDb;
