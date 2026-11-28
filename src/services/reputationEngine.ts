import { CharacterId, CharacterRelationshipState, EpisodeChoiceBranch } from '../types/game';
import { CAST_ROSTER } from '../data/charactersAndVoices';

export type ReputationTierId =
  | 'hostile_rival'
  | 'suspicious_foe'
  | 'neutral_housemate'
  | 'respected_ally'
  | 'ride_or_die_boss';

export interface ReputationTierInfo {
  tier: ReputationTierId;
  label: string;
  badgeColor: string;
  badgeBg: string;
  textColor: string;
  minScore: number;
  maxScore: number;
  perkDescription: string;
  dialogueTone: string;
  standingIcon: string;
}

export const REPUTATION_TIERS: Record<ReputationTierId, ReputationTierInfo> = {
  hostile_rival: {
    tier: 'hostile_rival',
    label: 'Hostile Rival',
    badgeColor: '#ef4444',
    badgeBg: 'rgba(239, 68, 68, 0.2)',
    textColor: '#fca5a5',
    minScore: 0,
    maxScore: 24,
    perkDescription: 'Active enemy. Will attempt to blindside vote you, leak secrets, and provoke confrontations.',
    dialogueTone: 'Hostile, dismissive, and confrontational. Refuses cooperative deals.',
    standingIcon: '⚔️',
  },
  suspicious_foe: {
    tier: 'suspicious_foe',
    label: 'Suspicious Foe',
    badgeColor: '#f97316',
    badgeBg: 'rgba(249, 115, 22, 0.2)',
    textColor: '#fdba74',
    minScore: 25,
    maxScore: 44,
    perkDescription: 'Guarded. Questions your motives in house meetings and throws shade in confessionals.',
    dialogueTone: 'Skeptical, sarcastic, and calculating. Requires receipts before trusting you.',
    standingIcon: '👀',
  },
  neutral_housemate: {
    tier: 'neutral_housemate',
    label: 'Neutral Housemate',
    badgeColor: '#94a3b8',
    badgeBg: 'rgba(148, 163, 184, 0.2)',
    textColor: '#cbd5e1',
    minScore: 45,
    maxScore: 64,
    perkDescription: 'Strictly business. Will trade votes or collaborate only if it benefits her bottom line.',
    dialogueTone: 'Polite, transactional, and watchful. Keeps personal cards close to her chest.',
    standingIcon: '⚖️',
  },
  respected_ally: {
    tier: 'respected_ally',
    label: 'Respected Ally',
    badgeColor: '#10b981',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
    textColor: '#6ee7b7',
    minScore: 65,
    maxScore: 84,
    perkDescription: 'Trusted partner. Warns you about elimination plots, backs you in arguments, and shares intel.',
    dialogueTone: 'Warm, respectful, and loyal. Offers tactical advice and protects your back.',
    standingIcon: '🛡️',
  },
  ride_or_die_boss: {
    tier: 'ride_or_die_boss',
    label: 'Ride-or-Die Boss',
    badgeColor: '#f59e0b',
    badgeBg: 'rgba(245, 158, 11, 0.25)',
    textColor: '#fde68a',
    minScore: 85,
    maxScore: 100,
    perkDescription: 'Unbreakable sisterhood. Unlocks secret master bedroom alliances, veto votes, and shared finale crowns.',
    dialogueTone: 'Ten toes down ride-or-die. Treats you as house royalty and will fight to defend your honor.',
    standingIcon: '👑',
  },
};

/**
 * Main House Icons tracked explicitly for storyline reputation
 * Carmen (OG Boss), Jayda (Bronx Truth-Teller), Saige (D.C. Legal), Nylah "Nyny" (Detroit Mogul)
 */
export const MAIN_HOUSE_CHARACTERS: CharacterId[] = ['carmen', 'jayda', 'saige', 'amara'];

export function getReputationTier(score: number): ReputationTierInfo {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (clamped <= 24) return REPUTATION_TIERS.hostile_rival;
  if (clamped <= 44) return REPUTATION_TIERS.suspicious_foe;
  if (clamped <= 64) return REPUTATION_TIERS.neutral_housemate;
  if (clamped <= 84) return REPUTATION_TIERS.respected_ally;
  return REPUTATION_TIERS.ride_or_die_boss;
}

/**
 * Calculates effective reputation score from a character relationship state,
 * integrating friendship, respect, loyalty, and subtracting rivalry.
 */
export function calculateEffectiveReputation(rel?: CharacterRelationshipState): number {
  if (!rel) return 50;
  if (typeof rel.reputationScore === 'number') {
    return Math.max(0, Math.min(100, rel.reputationScore));
  }
  // Formula: 40% Respect + 30% Loyalty + 30% Friendship - 20% Rivalry scaled to 0..100
  const positive = (rel.respect || 50) * 0.4 + (rel.loyalty || 50) * 0.3 + (rel.friendship || 50) * 0.3;
  const negative = (rel.rivalry || 30) * 0.25;
  const raw = positive - negative + 12;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Evaluates whether player's current reputation with a character allows selecting a gated choice.
 */
export function checkChoiceReputationRequirement(
  choice: EpisodeChoiceBranch,
  relationships: Record<CharacterId, CharacterRelationshipState>
): { isAllowed: boolean; reason?: string; currentTier?: ReputationTierInfo } {
  if (!choice.requiredReputation) {
    return { isAllowed: true };
  }

  const { characterId, minScore, tierLabel } = choice.requiredReputation;
  const char = CAST_ROSTER[characterId];
  const charName = char?.name || (characterId === 'amara' ? 'Nylah NyNy' : characterId);
  const currentScore = calculateEffectiveReputation(relationships[characterId]);
  const currentTier = getReputationTier(currentScore);

  if (currentScore < minScore) {
    return {
      isAllowed: false,
      reason: `Requires ${tierLabel} with ${charName} (Current: ${currentTier.label} · ${currentScore}/100)`,
      currentTier,
    };
  }

  return { isAllowed: true, currentTier };
}

/**
 * Returns customized dialogue feedback based on character reputation standing.
 */
export function getReputationReactionDialogue(
  characterId: CharacterId,
  score: number,
  topic: string
): string {
  const tier = getReputationTier(score);
  const char = CAST_ROSTER[characterId];
  if (characterId === 'amara' || (characterId as string) === 'nylah') {
    // Nylah NyNy authentic Detroit mogul dialogue
    switch (tier.tier) {
      case 'hostile_rival':
        return `<gasp> Don't even look my way with that proposal! Nylah NyNy doesn't do business with snakes—take your fake contracts to another room!`;
      case 'suspicious_foe':
        return `I checked your numbers and things aren't adding up. If you want Nylah NyNy's support on ${topic}, bring real collateral to the table.`;
      case 'neutral_housemate':
        return `Strictly business on this one. You keep your side of the hallway clean, and I'll keep the sponsors paying on Friday.`;
      case 'respected_ally':
        return `You stood ten toes down when the house tried to short my check. Nylah NyNy remembers who stays solid—we got this locked!`;
      case 'ride_or_die_boss':
        return `<laugh> Big motion sisterhood right here! The whole mansion knows if they come for you, they gotta go through Detroit first!`;
    }
  }

  if (characterId === 'carmen') {
    switch (tier.tier) {
      case 'hostile_rival':
        return `You tried to play Carmen for a fool. Pack your bags because when elimination call drops, your name is at the top of my ballot!`;
      case 'suspicious_foe':
        return `Lower your tone and keep your eyes forward. I’m watching every move you make in this foyer.`;
      case 'neutral_housemate':
        return `I respect the hustle as long as nobody crosses my boundary. Let's see how you handle tonight's vote.`;
      case 'respected_ally':
        return `You earned your seat at this dining table. Carmen has your back when the cameras roll!`;
      case 'ride_or_die_boss':
        return `We run this mansion together. Nobody touches the crown while our alliance is standing ten toes down!`;
    }
  }

  if (characterId === 'jayda') {
    switch (tier.tier) {
      case 'hostile_rival':
        return `<laugh> The Bronx doesn't negotiate with phonies! You burned that bridge and now you're swimming with the sharks!`;
      case 'suspicious_foe':
        return `You talk loud in the confessional, but can you back it up when the heat turns on? I need to see real loyalty.`;
      case 'neutral_housemate':
        return `Fair trade for a fair vote. Keep it solid and we won't have any issues.`;
      case 'respected_ally':
        return `Now THAT'S how you handle a power move! You got real grit—I'm rolling with you tonight.`;
      case 'ride_or_die_boss':
        return `Ride or die, period! Anybody coming for you is picking a fight with the Bronx—and we don't lose brawls!`;
    }
  }

  if (characterId === 'saige') {
    switch (tier.tier) {
      case 'hostile_rival':
        return `Legally speaking, you have zero leverage in this house. I've already prepared the paperwork to vote you out.`;
      case 'suspicious_foe':
        return `Your public statements contradict your private actions. I’m withholding my vote until receipts are filed.`;
      case 'neutral_housemate':
        return `An equitable arrangement. As long as our mutual interests align, our pact remains active.`;
      case 'respected_ally':
        return `Your strategic insight is invaluable. Let's coordinate our votes before the other faction notices.`;
      case 'ride_or_die_boss':
        return `A partnership of true bosses. Together we control the narrative, the contracts, and the mansion finale!`;
    }
  }

  // Generic fallback
  switch (tier.tier) {
    case 'hostile_rival':
      return `I see right through you, and I won't hesitate to vote you out when the opportunity arrives.`;
    case 'suspicious_foe':
      return `You have a lot to prove in this house before I give you my trust.`;
    case 'neutral_housemate':
      return `Let's keep it civil and focus on surviving another week in Baddies to Boardrooms.`;
    case 'respected_ally':
      return `You've shown real loyalty, and I respect that. You can count on my vote.`;
    case 'ride_or_die_boss':
      return `You're family in this mansion now. We take the prize together, no matter what!`;
  }
}
