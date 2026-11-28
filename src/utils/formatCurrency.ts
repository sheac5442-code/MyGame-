/**
 * Formats in-game cash amounts into compact, readable HUD notation
 * (e.g., $850, $141.4K, $10.9M, $1.2B) so counters never overflow header bars.
 */
export function formatCompactCash(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000_000) {
    const val = Math.floor((abs / 1_000_000_000) * 10) / 10;
    return `${sign}$${val.toFixed(1)}B`;
  }
  if (abs >= 1_000_000) {
    const val = Math.floor((abs / 1_000_000) * 10) / 10;
    return `${sign}$${val.toFixed(1)}M`;
  }
  if (abs >= 1_000) {
    const val = Math.floor((abs / 1_000) * 10) / 10;
    return `${sign}$${val.toFixed(1)}K`;
  }
  return `${sign}$${Math.round(abs)}`;
}
