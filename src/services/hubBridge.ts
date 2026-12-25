import { GAME_ID, GAME_VERSION } from '../data/board';
import { HubInitPayload } from '../types/game';

export const HUB_PROTOCOL = 'HUB_BRIDGE_V1';
export const ALLOWED_HUB_ORIGIN = 'https://gamehubtg-orinao-icjnvsl-e-pkwnd.karpenkoov32.workers.dev';

export interface HubEnvelope<T = Record<string, unknown>> {
  protocol: typeof HUB_PROTOCOL;
  type: string;
  requestId: string;
  payload: T;
}

export interface HubBridgeHandlers {
  onInit?: (payload: HubInitPayload) => void;
  onPause?: () => void;
  onResume?: () => void;
  onAudioToggle?: (soundEnabled: boolean) => void;
  onPurchaseGranted?: (payload: { itemId: string; grantedAt?: string }) => void;
  onPurchaseFailed?: (payload: { itemId: string; reason?: string }) => void;
  onAchievementUnlocked?: (payload: {
    achievementId: string;
    title?: string;
    rewardCoins?: number;
    rewardXp?: number;
    alreadyUnlocked?: boolean;
  }) => void;
}

export interface GameFinishTelemetry {
  cheatFlag: false;
  turns: number;
  finalNetWorth: number;
  monopoliesCount: number;
  eliminatedBots: number;
}

class HubBridgeService {
  private readonly isEmbedded: boolean;
  private targetOrigin: string = ALLOWED_HUB_ORIGIN;
  private sessionToken: string | null = null;
  private handlers: HubBridgeHandlers = {};
  private listenerAttached = false;
  private heartbeatTimer: number | null = null;
  private finishSentForSession: string | null = null;
  private requestCounter = 0;

  constructor() {
    let embedded = false;
    try {
      embedded = window.parent !== window;
    } catch {
      embedded = true;
    }
    this.isEmbedded = embedded;
    this.targetOrigin = this.resolveInitialTargetOrigin();
  }

  private resolveInitialTargetOrigin(): string {
    if (document.referrer) {
      try {
        const refOrigin = new URL(document.referrer).origin;
        if (this.isAllowedOrigin(refOrigin)) {
          return refOrigin;
        }
      } catch {
        // Fallback to production origin
      }
    }
    return ALLOWED_HUB_ORIGIN;
  }

  private isAllowedOrigin(origin: string): boolean {
    if (origin === ALLOWED_HUB_ORIGIN) return true;
    if (this.isLocalDevHost()) {
      try {
        const refOrigin = document.referrer ? new URL(document.referrer).origin : '';
        if (origin && refOrigin && origin === refOrigin) return true;
        const parsed = new URL(origin);
        if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') return true;
      } catch {
        return false;
      }
    }
    return false;
  }

  private isLocalDevHost(): boolean {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host.endsWith('.run.app');
  }

  public getIsInsideHub(): boolean {
    return this.isEmbedded;
  }

  public getSessionToken(): string | null {
    return this.sessionToken;
  }

  private makeRequestId(): string {
    this.requestCounter += 1;
    return `${GAME_ID}_${Date.now()}_${this.requestCounter}`;
  }

  private send<T extends Record<string, unknown>>(type: string, payload: T): void {
    if (!this.isEmbedded) return;
    const envelope: HubEnvelope<T> = {
      protocol: HUB_PROTOCOL,
      type,
      requestId: this.makeRequestId(),
      payload,
    };
    try {
      window.parent.postMessage(envelope, this.targetOrigin);
    } catch {
      // Ignore postMessage failure in restricted preview frames
    }
  }

  private handleMessage = (event: MessageEvent): void => {
    if (!this.isEmbedded) return;
    if (event.source !== window.parent) return;
    if (!this.isAllowedOrigin(event.origin)) return;

    const data = event.data as Partial<HubEnvelope<Record<string, unknown>>> | undefined;
    if (!data || data.protocol !== HUB_PROTOCOL || typeof data.type !== 'string') return;

    // Lock target origin to verified parent origin once validated
    this.targetOrigin = event.origin;
    const payload = (data.payload ?? {}) as Record<string, unknown>;

    switch (data.type) {
      case 'GAME_INIT': {
        const init = payload as unknown as HubInitPayload;
        if (typeof init.sessionToken === 'string') {
          this.sessionToken = init.sessionToken;
          this.finishSentForSession = null;
        }
        this.handlers.onInit?.(init);
        break;
      }
      case 'HUB_PAUSE':
        this.handlers.onPause?.();
        break;
      case 'HUB_RESUME':
        this.handlers.onResume?.();
        break;
      case 'AUDIO_TOGGLE':
        if (typeof payload.soundEnabled === 'boolean') {
          this.handlers.onAudioToggle?.(payload.soundEnabled);
        }
        break;
      case 'PURCHASE_GRANTED':
        this.handlers.onPurchaseGranted?.({
          itemId: String(payload.itemId ?? ''),
          grantedAt: payload.grantedAt ? String(payload.grantedAt) : undefined,
        });
        break;
      case 'PURCHASE_FAILED':
        this.handlers.onPurchaseFailed?.({
          itemId: String(payload.itemId ?? ''),
          reason: payload.reason ? String(payload.reason) : undefined,
        });
        break;
      case 'ACHIEVEMENT_UNLOCKED':
        this.handlers.onAchievementUnlocked?.({
          achievementId: String(payload.achievementId ?? ''),
          title: payload.title ? String(payload.title) : undefined,
          rewardCoins: typeof payload.rewardCoins === 'number' ? payload.rewardCoins : undefined,
          rewardXp: typeof payload.rewardXp === 'number' ? payload.rewardXp : undefined,
          alreadyUnlocked: Boolean(payload.alreadyUnlocked),
        });
        break;
      default:
        break;
    }
  };

  public init(handlers: HubBridgeHandlers): () => void {
    this.handlers = handlers;

    if (this.isEmbedded && !this.listenerAttached) {
      window.addEventListener('message', this.handleMessage);
      this.listenerAttached = true;
    }

    if (this.isEmbedded) {
      this.send('GAME_READY', { gameId: GAME_ID, version: GAME_VERSION });
    } else {
      // Standalone mode fallback for direct browser testing
      const localInit: HubInitPayload = {
        sessionToken: 'local_standalone_session',
        gameId: GAME_ID,
        user: {
          id: 10001,
          username: 'Вы',
          equippedSkins: [],
        },
        locale: 'ru',
        soundEnabled: true,
        theme: 'dark',
      };
      queueMicrotask(() => {
        this.sessionToken = localInit.sessionToken;
        this.handlers.onInit?.(localInit);
      });
    }

    return () => {
      this.stopHeartbeat();
      if (this.listenerAttached) {
        window.removeEventListener('message', this.handleMessage);
        this.listenerAttached = false;
      }
    };
  }

  public startHeartbeat(): void {
    this.stopHeartbeat();
    if (!this.isEmbedded) return;
    // 15 seconds satisfies both 15s and 25s hub keep-alive intervals
    this.heartbeatTimer = window.setInterval(() => {
      if (this.sessionToken) {
        this.send('GAME_HEARTBEAT', { sessionToken: this.sessionToken });
      }
    }, 15000);
  }

  public stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  public finishGame(params: {
    score: number;
    result: 'win' | 'loss' | 'abort';
    durationSec: number;
    telemetry: GameFinishTelemetry;
  }): void {
    this.stopHeartbeat();
    if (!this.isEmbedded || !this.sessionToken) return;
    if (this.finishSentForSession === this.sessionToken) return;

    const safeDuration = Math.max(1, Math.round(params.durationSec));
    // Cap score within anti-cheat envelope (~100 pts/sec max)
    const maxSafeScore = safeDuration * 100;
    const safeScore = params.result === 'abort'
      ? 0
      : Math.max(0, Math.min(Math.floor(params.score), maxSafeScore));

    this.finishSentForSession = this.sessionToken;

    this.send('GAME_FINISH', {
      sessionToken: this.sessionToken,
      score: safeScore,
      result: params.result,
      durationSec: safeDuration,
      telemetry: params.telemetry,
    });
  }

  public requestPurchase(itemId: string, context: string): void {
    if (!this.isEmbedded) return;
    this.send('REQUEST_PURCHASE', { itemId, context });
  }

  public unlockAchievement(achievementId: string): void {
    if (!this.isEmbedded) return;
    this.send('UNLOCK_ACHIEVEMENT', { achievementId });
  }

  public reportError(code: string, message: string): void {
    if (!this.isEmbedded) return;
    this.send('GAME_ERROR', { code, message });
  }

  public resetSessionForReplay(): void {
    if (!this.isEmbedded) {
      this.sessionToken = `local_session_${Date.now()}`;
      this.finishSentForSession = null;
      return;
    }
    this.send('GAME_READY', { gameId: GAME_ID, version: GAME_VERSION });
  }
}

export const hubBridge = new HubBridgeService();
