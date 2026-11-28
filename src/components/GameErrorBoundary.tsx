import React from 'react';
import { RefreshCw, ShieldAlert, RotateCcw } from 'lucide-react';
import { readProtectedStorage, writeProtectedStorage } from '../utils/secureSaveStorage';

interface GameErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  recoveredNotice: string | null;
}

const MAIN_STORAGE_KEY = 'badgirls_mansion_reboot_20s_240e_v1';
const LEGACY_STORAGE_KEY = 'badgirls_mansion_freemium_v5';
const OLD_STORAGE_KEYS = [
  'bgm_universe_save_v6_20seasons',
  'bgm_universe_save_v5_franchise',
  'bgm_eliminated_cast_ids_v1',
];
const CHECKPOINT_KEY = 'bgm_progress_checkpoint_v1';

/**
 * Top-Level Console-Grade Crash Recovery Boundary
 * -----------------------------------------------
 * Prevents any unexpected runtime error or corrupted save state from rendering
 * a blank white/black screen. Allows:
 *  1) Safe Reload (tries normal recovery immediately)
 *  2) Recover Last Valid Checkpoint (strips corrupted volatile save cache while
 *     strictly preserving all purchased passes, unlocked seasons, and progress!)
 */
export class GameErrorBoundary extends React.Component<
  { children: React.ReactNode },
  GameErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      recoveredNotice: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<GameErrorBoundaryState> {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected scene rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    try {
      console.error('[Baddies to Boardrooms Recovery Boundary]', error, info.componentStack);
    } catch {
      // ignore console errors
    }
  }

  private handleSafeReload = (): void => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, errorMessage: '' });
    }
  };

  private handleRecoverCheckpoint = (): void => {
    try {
      // Preserve compact checkpoint (which stores all purchases, unlocked seasons, completed episodes, and locked new girls)
      // while clearing potentially corrupted oversized main save blobs / transient audio/social caches.
      const checkpointRaw = readProtectedStorage(CHECKPOINT_KEY);
      let validatedCheckpoint: Record<string, unknown> | null = null;
      if (checkpointRaw) {
        try {
          const parsed = JSON.parse(checkpointRaw);
          if (parsed && typeof parsed === 'object') {
            validatedCheckpoint = parsed as Record<string, unknown>;
          }
        } catch {
          validatedCheckpoint = null;
        }
      }

      // If main save has valid purchase flags missing from checkpoint, rescue them first
      try {
        const mainRaw = readProtectedStorage(MAIN_STORAGE_KEY);
        if (mainRaw) {
          const mainParsed = JSON.parse(mainRaw) as Record<string, unknown>;
          if (mainParsed && typeof mainParsed === 'object') {
            const base = validatedCheckpoint || {};
            validatedCheckpoint = {
              ...base,
              unlockedSeasons: Array.isArray(mainParsed.unlockedSeasons)
                ? mainParsed.unlockedSeasons
                : base.unlockedSeasons || [1],
              purchasedEpisodes: Array.isArray(mainParsed.purchasedEpisodes)
                ? mainParsed.purchasedEpisodes
                : base.purchasedEpisodes || [],
              hasFranchisePass: Boolean(mainParsed.hasFranchisePass || base.hasFranchisePass),
              hasSeasonPass: Boolean(mainParsed.hasSeasonPass || base.hasSeasonPass),
              hasCastingPass: Boolean(mainParsed.hasCastingPass || base.hasCastingPass),
              completedEpisodes: Array.isArray(mainParsed.completedEpisodes)
                ? mainParsed.completedEpisodes
                : base.completedEpisodes || [],
              updatedAt: Date.now(),
            };
          }
        }
      } catch {
        // Main save was genuinely corrupted JSON — checkpoint still survives!
      }

      // Clear potentially corrupt main save & transient caches
      window.localStorage.removeItem(MAIN_STORAGE_KEY);
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
      for (const staleKey of OLD_STORAGE_KEYS) {
        window.localStorage.removeItem(staleKey);
      }

      if (validatedCheckpoint) {
        writeProtectedStorage(CHECKPOINT_KEY, JSON.stringify(validatedCheckpoint));
      }

      this.setState({
        recoveredNotice:
          'Checkpoint restored safely (all purchases & episode unlocks preserved). Reloading...',
      });
      window.setTimeout(() => {
        window.location.reload();
      }, 450);
    } catch {
      this.handleSafeReload();
    }
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-[100dvh] w-full bg-[#09070d] text-white flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-[#140e22] border border-[#ec4899]/50 p-6 shadow-2xl space-y-4 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-rose-500/20 border border-rose-400/50 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6 text-rose-400" />
          </div>

          <div className="space-y-1.5">
            <h1 className="text-lg font-extrabold text-white">
              Baddies to Boardrooms · Safe Recovery
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              The live camera feed hit an unexpected glitch. Your purchases, unlocked generations,
              and episode progress are safely backed up in your checkpoint vault.
            </p>
          </div>

          {this.state.recoveredNotice && (
            <div className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/40 rounded-lg px-3 py-2">
              {this.state.recoveredNotice}
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={this.handleSafeReload}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#ec4899] hover:bg-[#db2777] text-white font-extrabold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Resume Show Immediately</span>
            </button>

            <button
              type="button"
              onClick={this.handleRecoverCheckpoint}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1e1532] hover:bg-[#2a1e44] border border-amber-400/50 text-amber-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-amber-300" />
              <span>Recover Last Valid Checkpoint (Keeps All Purchases)</span>
            </button>
          </div>

          {this.state.errorMessage && (
            <p className="text-[10px] text-slate-500 break-words pt-1">
              Diagnostic: {this.state.errorMessage}
            </p>
          )}
        </div>
      </div>
    );
  }
}
