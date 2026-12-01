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

class DialogueUniquenessDatabase {
  private records: DialogueUniquenessRecord[] = [];
  private byExactNormalized = new Map<string, DialogueUniquenessRecord>();
  private byStructuralSkeleton = new Map<string, DialogueUniquenessRecord>();
  private tokenSetsByConversationId = new Map<string, Set<string>>();
  private usedScenarioIds = new Set<string>();

  public checkOriginality(
    text: string,
    options?: {
      nearDuplicateThreshold?: number;
      ignoreShortUnderWords?: number;
    }
  ): OriginalityCheckResult {
    const normalized = normalizeDialogueForComparison(text);
    const skeleton = buildDialogueStructuralSkeleton(text);
    const threshold = options?.nearDuplicateThreshold ?? 0.78;
    const minWords = options?.ignoreShortUnderWords ?? 6;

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
        // Compare against recent and same-length-band records for fast O(N) checks
        const total = this.records.length;
        const startIdx = Math.max(0, total - 2500);
        for (let i = startIdx; i < total; i++) {
          const rec = this.records[i];
          const existingTokens = this.tokenSetsByConversationId.get(rec.conversationId);
          if (!existingTokens || existingTokens.size < 4) continue;
          const sizeRatio =
            Math.min(candidateTokens.size, existingTokens.size) /
            Math.max(candidateTokens.size, existingTokens.size);
          if (sizeRatio < 0.55) continue;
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
    const record: DialogueUniquenessRecord = {
      conversationId: entry.conversationId,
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
    return record;
  }

  public markScenarioUsed(scenarioId: string): void {
    this.usedScenarioIds.add(scenarioId);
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
