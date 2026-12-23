import {
  ACCESSORY_OPTIONS,
  BREEDING_RECIPES,
  COLLECTION_MILESTONES,
  COMMON_FLOWERS,
  CUSTOMER_ARCHETYPES,
  DECORS,
  FERTILIZER_PRICE,
  FLOWER_LIST,
  FLOWERS,
  HAIR_COLORS,
  HAT_OPTIONS,
  HYBRID_FLOWERS,
  KEEPSAKE_DECOR_LIST,
  KEEPSAKE_DECORS,
  MYTHIC_FLOWERS,
  OUTFIT_STYLES,
  PET_OPTIONS,
  POT_PRICE,
  POTION_PRICE,
  QUALITY_CONFIG,
  RARE_FLOWERS,
  RARITY_CONFIG,
  SHOP_DECORS,
  SHOP_UPGRADE_LIST,
  SIGNATURE_BOUQUETS,
  UNCOMMON_FLOWERS,
  WRAPPINGS,
} from '../config';
import {
  getAffinityRank,
  getChapterById,
  getChaptersByCharacter,
  STORY_CHARACTER_LIST,
  STORY_CHARACTERS,
} from '../story';
import { gameState } from '../state';
import { shopAudio } from '../audio';
import {
  drawShopkeeperAvatar,
  FACE_ACCESSORY_SPRITE_SPECS,
  HAT_SPRITE_SPECS,
} from '../shopkeeperAvatar';
import type {
  BouquetQuality,
  DaySummary,
  DecorType,
  FlowerId,
  KeepsakeDecorType,
  ShopkeeperConfig,
  StoryCharacterId,
  StoryChoice,
} from '../types';

type ModalId =
  | 'craft'
  | 'goals'
  | 'story'
  | 'story_event'
  | 'shop'
  | 'potion'
  | 'book'
  | 'custom'
  | 'manual'
  | 'day_summary'
  | null;
type ShopTab = 'decor' | 'keepsakes' | 'upgrade';
type CustomTab = 'hair' | 'outfit' | 'hat' | 'pet';
type ManualTab = 'hours' | 'grow' | 'craft' | 'stamina' | 'decor';
type BookTab = 'flowers' | 'recipes' | 'customers';

interface StoryEventSession {
  chapterId: string;
  beatIndex: number;
  replayMode: boolean;
  resolvedChoice?: StoryChoice;
  rewardLines?: string[];
}

interface WrappingSession {
  flowers: FlowerId[];
  wrapId: string;
  targetOrderId?: string;
  step: 1 | 2 | 3 | 4; // 1=arrange stems, 2=fold paper rhythm, 3=tie ribbon rhythm, 4=result
  placedCount: number;
  mistakes: number;
  score: number; // 0..100
  cursorPos: number; // 0..100
  cursorDir: number;
  stepFeedback: string;
  finalQuality?: BouquetQuality;
  rafId: number | null;
  lastTs: number;
}

export class HudController {
  private activeModal: ModalId = null;
  private shopTab: ShopTab = 'decor';
  private customTab: CustomTab = 'hair';
  private manualTab: ManualTab = 'hours';
  private bookTab: BookTab = 'flowers';
  private storyCharTab: StoryCharacterId = 'grandma';
  private craftSelection: FlowerId[] = [];
  private selectedWrapId = WRAPPINGS[0].id;
  private toastTimer: number | null = null;

  // Draft state for live-preview shopkeeper customization (only saved on confirm!)
  private draftShopkeeper: ShopkeeperConfig | null = null;
  private previewRafId: number | null = null;
  private previewBounce = 0;

  // Active bouquet wrapping mini-game session & active story dialogue session
  private wrapSession: WrappingSession | null = null;
  private storySession: StoryEventSession | null = null;

  private elLevelDay = document.getElementById('hud-level-day')!;
  private elStaminaFill = document.getElementById('hud-stamina-fill')!;
  private elStaminaText = document.getElementById('hud-stamina-text')!;
  private elPillStamina = document.getElementById('pill-stamina')!;
  private elCoins = document.getElementById('hud-coins')!;
  private elPillTime = document.getElementById('pill-time')!;
  private elTimeIcon = document.getElementById('hud-time-icon')!;
  private elTimeText = document.getElementById('hud-time-text')!;
  private elPausedBadge = document.getElementById('hud-paused-badge');
  private elBtnPause = document.getElementById('btn-pause') as HTMLButtonElement | null;
  private elPauseIcon = document.getElementById('hud-pause-icon');
  private elPauseLabel = document.getElementById('hud-pause-label');
  private elBtnEndDay = document.getElementById('btn-end-day') as HTMLButtonElement | null;
  private elPillCombo = document.getElementById('pill-combo')!;
  private elComboText = document.getElementById('hud-combo-text')!;
  private elBadgeBouquets = document.getElementById('badge-bouquets')!;
  private elBadgeGoals = document.getElementById('badge-goals')!;
  private elBadgeStory = document.getElementById('badge-story');
  private elBadgeShop = document.getElementById('badge-shop');
  private elBadgePotions = document.getElementById('badge-potions')!;
  private elBadgeBook = document.getElementById('badge-book')!;
  private elSeedStrip = document.getElementById('seed-strip')!;
  private elPlacementBar = document.getElementById('placement-bar')!;
  private elBtnToggleGrid = document.getElementById('btn-toggle-grid')!;
  private elBtnMute = document.getElementById('btn-mute') as HTMLButtonElement | null;
  private elMuteIcon = document.getElementById('mute-icon')!;
  private elMuteLabel = document.getElementById('mute-label');

  private elDialogueSpeaker = document.getElementById('dialogue-speaker')!;
  private elDialogueText = document.getElementById('dialogue-text')!;
  private elDialogueActions = document.getElementById('dialogue-actions')!;
  private elDialoguePortrait = document.getElementById('dialogue-portrait-img') as HTMLImageElement;
  private elTitleBadge = document.getElementById('title-badge');
  private elTitleSub = document.getElementById('title-sub');
  private elTitleSaveChip = document.getElementById('title-save-chip');
  private elStartBtn = document.getElementById('start-btn') as HTMLButtonElement | null;
  private elTitleResetRow = document.getElementById('title-reset-row');
  private elBtnTitleNewGame = document.getElementById('btn-title-newgame') as HTMLButtonElement | null;
  private elTitleShopkeeper = document.getElementById('title-shopkeeper-img') as HTMLImageElement | null;
  private elTitlePet = document.getElementById('title-pet-img') as HTMLImageElement | null;
  private resetConfirmTimer: number | null = null;
  private confirmingReset = false;

  private elUiRoot = document.getElementById('ui-root')!;
  private elTitleOverlay = document.getElementById('title-overlay')!;
  private elModalBackdrop = document.getElementById('modal-backdrop')!;
  private elModalPanel = document.getElementById('modal-panel')!;
  private elModalTitle = document.getElementById('modal-title')!;
  private elModalBody = document.getElementById('modal-body')!;
  private elToast = document.getElementById('toast-banner')!;
  private elBtnZoomIn = document.getElementById('btn-zoom-in') as HTMLButtonElement | null;
  private elBtnZoomOut = document.getElementById('btn-zoom-out') as HTMLButtonElement | null;
  private elBtnZoomReset = document.getElementById('btn-zoom-reset') as HTMLButtonElement | null;
  private elZoomReadout = document.getElementById('zoom-readout');

  constructor() {
    this.bindButtons();
    this.bindEvents();
    this.renderAll();
  }

  private clearResetConfirm(): void {
    this.confirmingReset = false;
    if (this.resetConfirmTimer !== null) {
      window.clearTimeout(this.resetConfirmTimer);
      this.resetConfirmTimer = null;
    }
    if (this.elBtnTitleNewGame) {
      this.elBtnTitleNewGame.classList.remove('confirming');
      this.elBtnTitleNewGame.textContent = '🔄 重新开店（清空存档）';
    }
  }

  private bindButtons(): void {
    document.getElementById('start-btn')?.addEventListener('click', () => {
      this.clearResetConfirm();
      gameState.startGame();
      this.elTitleOverlay.classList.add('hidden');
      this.elUiRoot.classList.remove('hidden');
    });

    document.getElementById('btn-title-custom')?.addEventListener('click', () => {
      this.clearResetConfirm();
      shopAudio.unlockAndStartBgm();
      shopAudio.playTap();
      this.openModal('custom');
    });

    this.elBtnTitleNewGame?.addEventListener('click', () => {
      shopAudio.playTap();
      if (!this.confirmingReset) {
        this.confirmingReset = true;
        if (this.elBtnTitleNewGame) {
          this.elBtnTitleNewGame.classList.add('confirming');
          this.elBtnTitleNewGame.textContent = '⚠️ 再次点击确认重新开店（将重置进度）';
        }
        if (this.resetConfirmTimer !== null) window.clearTimeout(this.resetConfirmTimer);
        this.resetConfirmTimer = window.setTimeout(() => this.clearResetConfirm(), 4000);
        return;
      }
      this.clearResetConfirm();
      void gameState.resetNewGame();
      this.elTitleOverlay.classList.add('hidden');
      this.elUiRoot.classList.remove('hidden');
    });

    document.getElementById('btn-craft')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('craft');
    });
    document.getElementById('btn-goals')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('goals');
    });
    document.getElementById('btn-story')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('story');
    });
    document.getElementById('btn-shop')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('shop');
    });
    document.getElementById('btn-potion')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('potion');
    });
    document.getElementById('btn-book')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('book');
    });
    document.getElementById('btn-custom')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('custom');
    });
    document.getElementById('btn-manual')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.openModal('manual');
    });

    this.elBtnMute?.addEventListener('click', () => {
      const muted = shopAudio.toggleMute();
      this.renderMuteState(muted);
      gameState.toast(muted ? '🔇 已关闭背景音乐与音效' : '🔊 已开启背景音乐与音效');
    });

    this.elBtnPause?.addEventListener('click', () => {
      if (gameState.screen !== 'playing') return;
      shopAudio.playTap();
      const nowManualPaused = gameState.toggleManualPause();
      if (nowManualPaused) {
        gameState.toast('⏸ 游戏已暂停，时间、鲜花成长与客人耐心已冻结，仍可使用各功能面板～');
      } else if (gameState.isAutoPaused) {
        gameState.toast('▶ 已取消手动暂停，退出当前界面后将自动恢复营业～');
      } else {
        gameState.toast('▶ 营业继续！');
      }
    });

    this.elBtnEndDay?.addEventListener('click', () => {
      if (gameState.screen !== 'playing') return;
      if (gameState.isLastOrderOvertime && gameState.customers.length > 0) {
        shopAudio.playWarning();
        gameState.toast('🌙 还有最后一单未完成哦，招待完客人再下班吧！');
        return;
      }
      gameState.closeDay(false, '提前拉上木门休息，养足精神迎接明天的阳光！');
    });

    this.elBtnZoomIn?.addEventListener('click', () => {
      if (gameState.screen !== 'playing') return;
      shopAudio.playTap();
      gameState.emit('camera-zoom-step', 0.35);
    });
    this.elBtnZoomOut?.addEventListener('click', () => {
      if (gameState.screen !== 'playing') return;
      shopAudio.playTap();
      gameState.emit('camera-zoom-step', -0.35);
    });
    this.elBtnZoomReset?.addEventListener('click', () => {
      if (gameState.screen !== 'playing') return;
      shopAudio.playTap();
      gameState.emit('camera-reset');
    });

    this.elBtnToggleGrid.addEventListener('click', () => {
      gameState.togglePlacementMode();
    });

    document.getElementById('btn-exit-decor')?.addEventListener('click', () => {
      gameState.setDecorateMode(false);
    });

    document.getElementById('modal-close')?.addEventListener('click', () => {
      shopAudio.playTap();
      this.closeModal();
    });

    this.elModalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.elModalBackdrop && this.activeModal !== 'day_summary') {
        shopAudio.playTap();
        this.closeModal();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.activeModal && this.activeModal !== 'day_summary') {
        shopAudio.playTap();
        this.closeModal();
        return;
      }
      if ((e.key === 'p' || e.key === 'P') && gameState.screen === 'playing' && !this.activeModal) {
        const tag = (document.activeElement as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        shopAudio.playTap();
        const nowManualPaused = gameState.toggleManualPause();
        gameState.toast(nowManualPaused ? '⏸ 游戏已暂停，时间、鲜花成长与客人耐心已冻结～' : '▶ 营业继续！');
      }
    });
  }

  private bindEvents(): void {
    gameState.on('state-changed', () => {
      this.renderHud();
      this.syncTitlePreview();
      // Do not clobber active wrapping minigame, story VN session, draft customization, or static manual modal on background ticks
      if (
        this.activeModal &&
        this.activeModal !== 'day_summary' &&
        this.activeModal !== 'custom' &&
        this.activeModal !== 'manual' &&
        this.activeModal !== 'story_event' &&
        !this.wrapSession
      ) {
        this.renderModalContent();
      }
    });
    gameState.on('pause-changed', () => this.renderPauseState());
    gameState.on('tick', () => this.renderClock());
    gameState.on('dialogue-changed', () => this.renderDialogue());
    gameState.on('customers-changed', () => this.renderDialogue());
    gameState.on('toast', (msg: string) => this.showToast(msg));
    gameState.on('open-craft-for-order', () => this.openModal('craft'));
    gameState.on('open-story-event', (chapterId: string) => {
      this.startStoryEvent(chapterId, false);
    });
    gameState.on('day-ended', (summary: DaySummary) => {
      this.stopWrapSession();
      this.openModal('day_summary', summary);
    });
    gameState.on('returned-to-rest', () => {
      this.closeModal();
      this.clearResetConfirm();
      this.elUiRoot.classList.add('hidden');
      this.elTitleOverlay.classList.remove('hidden');
      this.syncTitlePreview();
    });
    gameState.on('game-started', () => {
      this.elTitleOverlay.classList.add('hidden');
      this.elUiRoot.classList.remove('hidden');
      this.renderAll();
    });
    gameState.on('camera-changed', (payload: { zoom: number; minZoom: number; maxZoom: number }) => {
      this.renderZoomControls(payload.zoom, payload.minZoom, payload.maxZoom);
    });
  }

  public startStoryEvent(chapterId: string, replayMode = false): void {
    const ch = getChapterById(chapterId);
    if (!ch) return;
    this.storySession = {
      chapterId,
      beatIndex: 0,
      replayMode,
    };
    this.openModal('story_event');
  }

  private syncTitlePreview(): void {
    if (this.elTitleShopkeeper && gameState.shopkeeperPortraitUrl) {
      this.elTitleShopkeeper.src = gameState.shopkeeperPortraitUrl;
    }
    if (this.elTitlePet) {
      const pet = PET_OPTIONS.find((p) => p.type === gameState.shopkeeper.petType);
      if (pet) this.elTitlePet.src = pet.imagePath;
    }

    const isRest = gameState.savedRestMode;
    const hasSave = gameState.hasSavedGame;

    if (this.elTitleBadge) {
      this.elTitleBadge.classList.toggle('rest-badge', isRest);
      this.elTitleBadge.textContent = isRest
        ? '🌙 已保存 · 期待下次光临'
        : hasSave
          ? '🌿 欢迎回来 · 花店存档已就绪'
          : '🌿 温馨手绘风花店经营';
    }

    if (this.elTitleSub) {
      this.elTitleSub.innerHTML = isRest
        ? '今日营业记录已妥善收好，小花店已挂上晚安木牌。<br>现在可以安心离开，或随时点击下方继续营业～'
        : hasSave
          ? `主理人「${gameState.shopkeeper.name}」的木质小花店正沐浴在晨光中，<br>随时准备迎接新的鲜花与客人～`
          : '培育稀有花卉、亲手体验包扎花束，<br>招待上门客人，装扮属于你的木质小花店。';
    }

    if (this.elTitleSaveChip) {
      if (isRest || hasSave) {
        this.elTitleSaveChip.style.display = 'block';
        this.elTitleSaveChip.classList.toggle('rest-confirmed', isRest);
        this.elTitleSaveChip.textContent = isRest
          ? `✅ 进度已保存 · 下次将从 第 ${gameState.day} 天 清晨开启（Lv.${gameState.level} · 🪙 ${gameState.coins}）`
          : `📔 存档记录：第 ${gameState.day} 天 · Lv.${gameState.level} · 🪙 ${gameState.coins} · 图鉴 ${gameState.discoveredFlowers.length}/${FLOWER_LIST.length}`;
      } else {
        this.elTitleSaveChip.style.display = 'none';
      }
    }

    if (this.elStartBtn) {
      if (isRest) {
        this.elStartBtn.textContent = `🌅 继续营业 · 第${gameState.day}天`;
        this.elStartBtn.setAttribute('aria-label', `继续营业 第${gameState.day}天 Continue`);
      } else if (hasSave) {
        this.elStartBtn.textContent = `🌸 继续营业 · 第${gameState.day}天`;
        this.elStartBtn.setAttribute('aria-label', `继续营业 第${gameState.day}天 Continue`);
      } else {
        this.elStartBtn.textContent = '🌸 开始营业';
        this.elStartBtn.setAttribute('aria-label', '开始营业 Start');
      }
    }

    if (this.elTitleResetRow) {
      this.elTitleResetRow.style.display = hasSave || isRest ? 'flex' : 'none';
    }
  }

  private renderZoomControls(zoom: number, minZoom: number, maxZoom: number): void {
    const pct = Math.round(zoom * 100);
    if (this.elZoomReadout) {
      this.elZoomReadout.textContent = `${pct}%`;
    }
    if (this.elBtnZoomIn) {
      this.elBtnZoomIn.disabled = zoom >= maxZoom - 0.01;
    }
    if (this.elBtnZoomOut) {
      this.elBtnZoomOut.disabled = zoom <= minZoom + 0.01;
    }
    if (this.elBtnZoomReset) {
      this.elBtnZoomReset.classList.toggle('zoomed', Math.abs(zoom - 1) > 0.03);
    }
  }

  public showToast(msg: string): void {
    this.elToast.textContent = msg;
    this.elToast.classList.add('show');
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.elToast.classList.remove('show');
    }, 3200);
  }

  private stopWrapSession(): void {
    if (this.wrapSession?.rafId != null) {
      cancelAnimationFrame(this.wrapSession.rafId);
    }
    this.wrapSession = null;
  }

  private stopPreviewLoop(): void {
    if (this.previewRafId != null) {
      cancelAnimationFrame(this.previewRafId);
      this.previewRafId = null;
    }
  }

  public openModal(modal: ModalId, extra?: unknown): void {
    this.stopWrapSession();
    this.stopPreviewLoop();
    if (modal !== 'story_event') {
      this.storySession = null;
    }
    this.activeModal = modal;
    gameState.setActiveModal(modal);
    this.elModalPanel.classList.toggle('receipt-mode', modal === 'day_summary');
    this.elModalPanel.classList.toggle(
      'wide-panel',
      modal === 'custom' ||
        modal === 'shop' ||
        modal === 'book' ||
        modal === 'manual' ||
        modal === 'story' ||
        modal === 'story_event'
    );
    this.elModalBackdrop.classList.add('open');

    if (modal === 'custom') {
      this.draftShopkeeper = { ...gameState.shopkeeper };
    } else {
      this.draftShopkeeper = null;
    }

    const closeBtn = document.getElementById('modal-close');
    if (closeBtn) {
      closeBtn.style.display = modal === 'day_summary' ? 'none' : 'flex';
    }
    this.renderModalContent(extra);
  }

  public closeModal(): void {
    this.stopWrapSession();
    this.stopPreviewLoop();
    this.draftShopkeeper = null;
    this.storySession = null;
    this.activeModal = null;
    gameState.setActiveModal(null);
    this.elModalPanel.classList.remove('receipt-mode');
    this.elModalBackdrop.classList.remove('open');
  }

  private renderMuteState(muted = shopAudio.isMuted()): void {
    this.elMuteIcon.textContent = muted ? '🔇' : '🔊';
    if (this.elMuteLabel) {
      this.elMuteLabel.textContent = muted ? '静音' : '音乐';
    }
    if (this.elBtnMute) {
      this.elBtnMute.classList.toggle('is-muted', muted);
      this.elBtnMute.setAttribute('aria-pressed', String(muted));
      this.elBtnMute.title = muted ? '音乐已关闭（点击重新开启）' : '点击关闭背景音乐与音效';
    }
  }

  private renderAll(): void {
    this.renderHud();
    this.renderClock();
    this.renderPauseState();
    this.renderDialogue();
    this.syncTitlePreview();
    this.renderMuteState();
  }

  private renderPauseState(): void {
    const isPaused = gameState.paused;
    const isManual = gameState.manualPaused;

    this.elPillTime.classList.toggle('paused-pill', isPaused);
    if (this.elPausedBadge) {
      this.elPausedBadge.style.display = isPaused ? 'inline-flex' : 'none';
      this.elPausedBadge.textContent = '已暂停';
    }

    if (this.elBtnPause) {
      this.elBtnPause.classList.toggle('is-paused', isManual);
      this.elBtnPause.setAttribute('aria-pressed', String(isManual));
      this.elBtnPause.setAttribute('aria-label', isManual ? '继续游戏' : '暂停游戏');
      this.elBtnPause.title = isManual
        ? '点击继续营业（快捷键 P）'
        : '暂停时间流逝、鲜花成长、小店员移动与客人耐心（快捷键 P）';
    }
    if (this.elPauseIcon) {
      this.elPauseIcon.textContent = isManual ? '▶' : '⏸';
    }
    if (this.elPauseLabel) {
      this.elPauseLabel.textContent = isManual ? '继续' : '暂停';
    }
  }

  private renderClock(): void {
    const { icon, text } = gameState.getFormattedClock();
    this.elTimeIcon.textContent = icon;
    this.elTimeText.textContent = text;
    this.elPillTime.classList.toggle('overtime-pill', gameState.isLastOrderOvertime);
    this.renderPauseState();
  }

  private renderHud(): void {
    this.elLevelDay.textContent = `Lv.${gameState.level} · 第${gameState.day}天`;
    const pct = Math.max(0, Math.min(100, (gameState.stamina / gameState.maxStamina) * 100));
    this.elStaminaFill.style.width = `${pct}%`;
    this.elStaminaText.textContent = `${gameState.stamina}/${gameState.maxStamina}`;
    this.elPillStamina.classList.toggle('low-stamina', gameState.stamina <= 25);
    this.elCoins.textContent = String(gameState.coins);
    this.renderClock();
    this.renderMuteState();

    // End-day button visual cue during Last Order overtime
    if (this.elBtnEndDay) {
      const overtimeLocked = gameState.isLastOrderOvertime && gameState.customers.length > 0;
      this.elBtnEndDay.classList.toggle('overtime-locked', overtimeLocked);
      this.elBtnEndDay.title = overtimeLocked ? '完成最后一单即可下班' : '结束今日营业';
      this.elBtnEndDay.innerHTML = overtimeLocked
        ? `<span class="door-icon">🌙</span><span>最后一单</span>`
        : `<span class="door-icon">🚪</span><span>打烊休息</span>`;
    }

    // Combo pill
    if (gameState.combo >= 1) {
      const tipPct = gameState.getComboBonusPct();
      this.elComboText.textContent = tipPct > 0 ? `连击 ×${gameState.combo} (+${tipPct}%)` : `连击 ×${gameState.combo}`;
      this.elPillCombo.style.display = 'flex';
    } else {
      this.elPillCombo.style.display = 'none';
    }

    // Action badges
    this.elBadgeBouquets.textContent = String(gameState.bouquets.length);
    this.elBadgeBouquets.style.display = gameState.bouquets.length > 0 ? 'flex' : 'none';

    const claimGoals = gameState.getClaimableGoalCount();
    this.elBadgeGoals.textContent = String(claimGoals);
    this.elBadgeGoals.style.display = claimGoals > 0 ? 'flex' : 'none';

    const pendingStories = gameState.getPendingStoryCount();
    if (this.elBadgeStory) {
      this.elBadgeStory.textContent = String(pendingStories);
      this.elBadgeStory.style.display = pendingStories > 0 ? 'flex' : 'none';
    }

    const unplacedKeepsakes = gameState.getUnplacedKeepsakeCount();
    if (this.elBadgeShop) {
      this.elBadgeShop.textContent = String(unplacedKeepsakes);
      this.elBadgeShop.style.display = unplacedKeepsakes > 0 ? 'flex' : 'none';
    }

    this.elBadgePotions.textContent = String(gameState.potions);
    this.elBadgePotions.style.display = gameState.potions > 0 ? 'flex' : 'none';

    const claimMilestones = gameState.getClaimableMilestoneCount();
    this.elBadgeBook.style.display = claimMilestones > 0 ? 'flex' : 'none';

    // Placement bar
    this.elPlacementBar.classList.toggle('visible', gameState.decorateMode);
    this.elBtnToggleGrid.textContent =
      gameState.placementMode === 'grid' ? '📐 当前：网格对齐' : '✋ 当前：自由拖动';

    // Seed selector strip (Common seeds + Fertilizer toggle + Unlocked Hybrid seeds)
    this.elSeedStrip.innerHTML = `<span class="seed-strip-title">🌱 选种:</span>`;

    // Magic fertilizer quick chip
    const fertBtn = document.createElement('button');
    fertBtn.className = `seed-chip fert-chip${gameState.fertilizerMode ? ' selected' : ''}`;
    fertBtn.innerHTML = `<span>✨ 培育肥</span><span>(${gameState.fertilizers})</span>`;
    fertBtn.title = '点击后撒在成长中的花盆，加速并大幅提升稀有变异率';
    fertBtn.addEventListener('click', () => gameState.toggleFertilizerMode());
    this.elSeedStrip.appendChild(fertBtn);

    const plantableFlowers = [
      ...COMMON_FLOWERS,
      ...(gameState.canPlantRareSeeds()
        ? HYBRID_FLOWERS.filter((hf) => gameState.discoveredFlowers.includes(hf.id))
        : []),
    ];

    for (const f of plantableFlowers) {
      const owned = gameState.inventory[f.id] ?? 0;
      const btn = document.createElement('button');
      const isSelected = !gameState.fertilizerMode && gameState.selectedSeed === f.id;
      const rCfg = RARITY_CONFIG[f.rarity];
      btn.className = `seed-chip${f.rarity !== 'common' ? ' rare-chip' : ''}${isSelected ? ' selected' : ''}`;
      btn.innerHTML = `<img src="${f.imagePath}" alt="${f.name}" /><span>${f.rarity !== 'common' ? rCfg.icon : ''}${f.name}</span><span class="price">${f.seedCost}🪙</span><span style="color:#4d7c0f">(${owned})</span>`;
      btn.addEventListener('click', () => gameState.setSelectedSeed(f.id));
      this.elSeedStrip.appendChild(btn);
    }
  }

  private renderDialogue(): void {
    this.elDialogueSpeaker.textContent = gameState.dialogue.speaker;
    this.elDialogueText.textContent = gameState.dialogue.text;
    this.elDialoguePortrait.src = gameState.dialogue.portrait;

    this.elDialogueActions.innerHTML = '';
    const activeCustomer = gameState.customers[0];
    if (activeCustomer) {
      const match = gameState.findMatchingBouquet(activeCustomer);
      if (match) {
        const qCfg = QUALITY_CONFIG[match.quality];
        const btn = document.createElement('button');
        btn.className = 'storybook-btn primary';
        btn.style.minHeight = '32px';
        btn.style.padding = '4px 10px';
        btn.style.fontSize = '12px';
        btn.textContent = `💐 交付[${qCfg.label}]给 ${activeCustomer.customerName}`;
        btn.addEventListener('click', () => gameState.serveCustomer(activeCustomer.id, match.id));
        this.elDialogueActions.appendChild(btn);
      } else {
        const btn = document.createElement('button');
        btn.className = 'storybook-btn warm';
        btn.style.minHeight = '32px';
        btn.style.padding = '4px 10px';
        btn.style.fontSize = '12px';
        btn.textContent = `🎀 包扎「${activeCustomer.requestedFlowers.map((f) => FLOWERS[f].name).join('+')}」`;
        btn.addEventListener('click', () => this.openModal('craft'));
        this.elDialogueActions.appendChild(btn);
      }
    }
  }

  private renderModalContent(extra?: unknown): void {
    if (this.activeModal === 'craft') {
      this.renderCraftModal();
    } else if (this.activeModal === 'goals') {
      this.renderGoalsModal();
    } else if (this.activeModal === 'story') {
      this.renderStoryJournalModal();
    } else if (this.activeModal === 'story_event') {
      this.renderStoryEventModal();
    } else if (this.activeModal === 'shop') {
      this.renderShopModal();
    } else if (this.activeModal === 'potion') {
      this.renderPotionModal();
    } else if (this.activeModal === 'book') {
      this.renderBookModal();
    } else if (this.activeModal === 'custom') {
      this.renderCustomModal();
    } else if (this.activeModal === 'manual') {
      this.renderManualModal();
    } else if (this.activeModal === 'day_summary') {
      this.renderDaySummaryModal((extra as DaySummary) ?? gameState.pendingDaySummary);
    }
  }

  // =========================================================
  // 1. BOUQUET CRAFTING & INTERACTIVE WRAPPING MINI-GAME
  // =========================================================
  private startWrappingMinigame(flowers: FlowerId[], wrapId: string, targetOrderId?: string): void {
    if (!gameState.hasFlowersInInventory(flowers)) {
      shopAudio.playWarning();
      gameState.toast('鲜花数量不足，快去采收对应的鲜花吧！');
      return;
    }
    this.stopWrapSession();
    this.wrapSession = {
      flowers: [...flowers],
      wrapId,
      targetOrderId,
      step: 1,
      placedCount: 0,
      mistakes: 0,
      score: 40, // base score from arranging stems cleanly
      cursorPos: 15,
      cursorDir: 1,
      stepFeedback: '按编号顺序依次点击花朵，把花束码放整齐！',
      rafId: null,
      lastTs: performance.now(),
    };
    this.renderWrappingMinigame();
  }

  private startRhythmLoop(): void {
    const sess = this.wrapSession;
    if (!sess) return;
    sess.lastTs = performance.now();
    const tick = (now: number) => {
      if (!this.wrapSession || (this.wrapSession.step !== 2 && this.wrapSession.step !== 3)) return;
      const dt = Math.min(0.05, (now - this.wrapSession.lastTs) / 1000);
      this.wrapSession.lastTs = now;
      const speed = this.wrapSession.step === 2 ? 96 : 118;
      this.wrapSession.cursorPos += this.wrapSession.cursorDir * speed * dt;
      if (this.wrapSession.cursorPos >= 96) {
        this.wrapSession.cursorPos = 96;
        this.wrapSession.cursorDir = -1;
      } else if (this.wrapSession.cursorPos <= 4) {
        this.wrapSession.cursorPos = 4;
        this.wrapSession.cursorDir = 1;
      }
      const cursorEl = document.getElementById('wrap-rhythm-cursor');
      if (cursorEl) {
        cursorEl.style.left = `${this.wrapSession.cursorPos}%`;
      }
      this.wrapSession.rafId = requestAnimationFrame(tick);
    };
    sess.rafId = requestAnimationFrame(tick);
  }

  private renderWrappingMinigame(): void {
    const sess = this.wrapSession;
    if (!sess) return;

    this.elModalTitle.textContent = '🎀 花束包扎小游戏';
    const body = this.elModalBody;
    body.innerHTML = '';

    const box = document.createElement('div');
    box.className = 'wrap-game-box';

    const stepsHtml = `
      <div class="wrap-step-row">
        <span class="wrap-step-pill ${sess.step === 1 ? 'active' : sess.step > 1 ? 'done' : ''}">① 排列花材</span>
        <span class="wrap-step-pill ${sess.step === 2 ? 'active' : sess.step > 2 ? 'done' : ''}">② 折叠包装纸</span>
        <span class="wrap-step-pill ${sess.step === 3 ? 'active' : sess.step > 3 ? 'done' : ''}">③ 系紧蝴蝶结</span>
      </div>
      <div style="font-size:14px;font-weight:800;color:var(--ink);">${sess.stepFeedback}</div>
    `;
    box.innerHTML = stepsHtml;

    if (sess.step === 1) {
      // Step 1: Click flowers in 1..N order
      const stage = document.createElement('div');
      stage.className = 'wrap-stage-flowers';
      sess.flowers.forEach((fid, idx) => {
        const cfg = FLOWERS[fid];
        const placed = idx < sess.placedCount;
        const isNext = idx === sess.placedCount;
        const btn = document.createElement('button');
        btn.className = `wrap-stem-btn${placed ? ' placed' : isNext ? ' target-next' : ''}`;
        btn.disabled = placed;
        btn.innerHTML = `
          <span class="wrap-order-num">${placed ? '✓' : idx + 1}</span>
          <img src="${cfg.imagePath}" alt="${cfg.name}" />
          <span style="font-size:11px;font-weight:800;">${cfg.name}</span>
        `;
        btn.addEventListener('click', () => {
          if (idx === sess.placedCount) {
            shopAudio.playRibbon();
            sess.placedCount += 1;
            if (sess.placedCount >= sess.flowers.length) {
              sess.step = 2;
              sess.cursorPos = 12;
              sess.cursorDir = 1;
              sess.stepFeedback = '看准金色「完美区」，点击折叠包装纸！';
              this.renderWrappingMinigame();
              this.startRhythmLoop();
            } else {
              sess.stepFeedback = `摆放得真整齐！请继续点击第 ${sess.placedCount + 1} 支花～`;
              this.renderWrappingMinigame();
            }
          } else {
            shopAudio.playWarning();
            sess.mistakes += 1;
            sess.score = Math.max(15, sess.score - 12);
            sess.stepFeedback = `哎呀顺序错啦！请先点击编号 ${sess.placedCount + 1} 的花朵～`;
            this.renderWrappingMinigame();
          }
        });
        stage.appendChild(btn);
      });
      box.appendChild(stage);
    } else if (sess.step === 2 || sess.step === 3) {
      // Visual bouquet preview
      const preview = document.createElement('div');
      preview.className = 'wrap-stage-flowers';
      preview.innerHTML = sess.flowers
        .map(
          (fid, i) =>
            `<img src="${FLOWERS[fid].imagePath}" style="width:54px;height:54px;object-fit:contain;transform:rotate(${(i - (sess.flowers.length - 1) / 2) * 14}deg);" />`
        )
        .join('');
      box.appendChild(preview);

      const track = document.createElement('div');
      track.className = 'wrap-rhythm-track';
      track.innerHTML = `
        <div class="wrap-zone-good"></div>
        <div class="wrap-zone-perfect"></div>
        <div class="wrap-cursor" id="wrap-rhythm-cursor" style="left:${sess.cursorPos}%"></div>
      `;
      box.appendChild(track);

      const legend = document.createElement('div');
      legend.style.fontSize = '12px';
      legend.style.color = 'var(--ink-soft)';
      legend.innerHTML = `🟡 金色中心 = 完美 (+30分) · 🟢 绿色区域 = 精致 (+18分)`;
      box.appendChild(legend);

      const tapBtn = document.createElement('button');
      tapBtn.className = 'storybook-btn primary';
      tapBtn.style.width = '100%';
      tapBtn.style.fontSize = '16px';
      tapBtn.textContent = sess.step === 2 ? '📜 折叠包装纸！' : '🎀 系上蝴蝶结！';
      tapBtn.addEventListener('click', () => {
        if (sess.rafId != null) cancelAnimationFrame(sess.rafId);
        sess.rafId = null;
        const pos = sess.cursorPos;
        let gained = 8;
        let note = '稍微偏了一点～';
        if (pos >= 42 && pos <= 58) {
          gained = 30;
          note = '✨ 完美时机！手感绝佳！';
          shopAudio.playPerfect();
        } else if (pos >= 28 && pos <= 72) {
          gained = 18;
          note = '🌿 很精致的手法！';
          shopAudio.playRibbon();
        } else {
          shopAudio.playTap();
        }
        sess.score += gained;

        if (sess.step === 2) {
          sess.step = 3;
          sess.cursorPos = 10;
          sess.cursorDir = 1;
          sess.stepFeedback = `${note} 最后一步：看准时机系紧丝带！`;
          this.renderWrappingMinigame();
          this.startRhythmLoop();
        } else {
          // Determine quality & finalize craft!
          const quality: BouquetQuality =
            sess.score >= 88 ? 'perfect' : sess.score >= 66 ? 'exquisite' : 'normal';
          sess.finalQuality = quality;
          sess.step = 4;

          const bouquet = gameState.craftBouquet(sess.flowers, sess.wrapId, quality);
          if (bouquet) {
            this.craftSelection = [];
            if (sess.targetOrderId) {
              gameState.serveCustomer(sess.targetOrderId, bouquet.id);
            }
          }
          const qCfg = QUALITY_CONFIG[quality];
          sess.stepFeedback = `${qCfg.icon} 包扎完成！品质判定：【${qCfg.label}】`;
          this.renderWrappingMinigame();
        }
      });
      box.appendChild(tapBtn);
    } else if (sess.step === 4) {
      const q = sess.finalQuality ?? 'normal';
      const qCfg = QUALITY_CONFIG[q];
      const result = document.createElement('div');
      result.style.display = 'flex';
      result.style.flexDirection = 'column';
      result.style.alignItems = 'center';
      result.style.gap = '10px';
      result.innerHTML = `
        <div style="font-size:46px;line-height:1;">${q === 'perfect' ? '💐👑' : q === 'exquisite' ? '💐✨' : '💐🌿'}</div>
        <div class="quality-badge" style="font-size:15px;padding:5px 14px;color:${qCfg.color};background:${qCfg.bg};">
          ${qCfg.icon} ${qCfg.label}品质（售价 ×${qCfg.valueMult.toFixed(2)}）
        </div>
        <div style="font-size:13px;color:var(--ink-soft);">
          ${sess.targetOrderId ? '已直接交付给等候的客人并收下金币与好评！' : '已放入花束展示台，可直接交付给客人或柜台寄售！'}
        </div>
      `;
      box.appendChild(result);

      const backBtn = document.createElement('button');
      backBtn.className = 'storybook-btn primary';
      backBtn.style.width = '100%';
      backBtn.textContent = '✓ 返回花束工坊';
      backBtn.addEventListener('click', () => {
        shopAudio.playTap();
        this.stopWrapSession();
        this.renderCraftModal();
      });
      box.appendChild(backBtn);
    }

    if (sess.step < 4) {
      const cancelBtn = document.createElement('button');
      cancelBtn.className = 'storybook-btn';
      cancelBtn.style.fontSize = '12px';
      cancelBtn.style.minHeight = '32px';
      cancelBtn.textContent = '取消包扎';
      cancelBtn.addEventListener('click', () => {
        shopAudio.playTap();
        this.stopWrapSession();
        this.renderCraftModal();
      });
      box.appendChild(cancelBtn);
    }

    body.appendChild(box);
  }

  private renderCraftModal(): void {
    if (this.wrapSession) {
      this.renderWrappingMinigame();
      return;
    }

    this.elModalTitle.textContent = '💐 花束工坊';
    const body = this.elModalBody;
    body.innerHTML = '';

    // 1. Waiting Customers Section (with patience bar!)
    const orderSec = document.createElement('div');
    orderSec.innerHTML = `<div class="section-label">🛎️ 正在等候的客人订单 (${gameState.customers.length})${gameState.combo >= 1 ? ` · 🔥当前连击 ×${gameState.combo}` : ''}</div>`;
    if (gameState.customers.length === 0) {
      orderSec.innerHTML += `<div style="font-size:13px;color:var(--ink-soft);padding:6px 0;">暂时没有等候的客人，你可以提前包扎花束或寄售赚金币～</div>`;
    } else {
      for (const order of gameState.customers) {
        const card = document.createElement('div');
        card.className = 'order-card';
        const match = gameState.findMatchingBouquet(order);
        const canCraft = gameState.canQuickCraftForOrder(order);
        const patiencePct = Math.max(0, Math.min(100, Math.round((order.patience / Math.max(1, order.maxPatience)) * 100)));
        const pColor = patiencePct > 50 ? '#65a30d' : patiencePct > 25 ? '#f59e0b' : '#dc2626';

        const flowersHtml = order.requestedFlowers
          .map((fid) => `<span class="flower-pill"><img src="${FLOWERS[fid].imagePath}" />${FLOWERS[fid].name}</span>`)
          .join('');

        const tipBonusPct = Math.round((order.fastTipMult - 1) * 100);
        const tempClass = order.temperament;
        const storyTagHtml = order.isStoryOrder ? `<span class="temperament-pill story-order">📖 剧情委托</span>` : '';
        const fastTipHtml =
          order.temperament === 'impatient'
            ? `<span style="font-size:11px;font-weight:800;color:#c2410c;">⚡速达+${tipBonusPct}%赏金</span>`
            : '';

        card.innerHTML = `
          <div style="flex:1;min-width:170px;">
            <div style="font-weight:800;font-size:14px;margin-bottom:4px;display:flex;align-items:center;gap:5px;flex-wrap:wrap;">
              <span>${order.customerName}</span>
              ${storyTagHtml}
              <span class="temperament-pill ${tempClass}">${order.temperamentLabel}</span>
              <span style="font-size:12px;color:#b45309;">[${order.rewardCoins}🪙]</span>
            </div>
            <div class="order-flowers">${flowersHtml}</div>
            <div style="display:flex;align-items:center;gap:6px;margin-top:6px;flex-wrap:wrap;">
              <span style="font-size:11px;font-weight:800;color:${pColor};">耐心 ${patiencePct}%</span>
              <div class="progress-track" style="height:7px;max-width:110px;">
                <div class="progress-fill" style="width:${patiencePct}%;background:${pColor};"></div>
              </div>
              ${fastTipHtml}
            </div>
          </div>
        `;

        const actionBtn = document.createElement('button');
        if (match) {
          const qCfg = QUALITY_CONFIG[match.quality];
          actionBtn.className = 'storybook-btn primary';
          actionBtn.textContent = `✓ 交付 [${qCfg.label}]`;
          actionBtn.addEventListener('click', () => {
            gameState.serveCustomer(order.id, match.id);
          });
        } else {
          actionBtn.className = 'storybook-btn warm';
          actionBtn.textContent = canCraft ? '🎀 亲手包扎并交付' : '鲜花不足';
          actionBtn.disabled = !canCraft;
          actionBtn.addEventListener('click', () => {
            shopAudio.playTap();
            this.startWrappingMinigame(order.requestedFlowers, this.selectedWrapId, order.id);
          });
        }
        card.appendChild(actionBtn);
        orderSec.appendChild(card);
      }
    }
    body.appendChild(orderSec);

    // 2. Free-form Crafting Bench
    const bench = document.createElement('div');
    bench.innerHTML = `<div class="section-label">🎀 自由搭配花束（选择 1~3 支鲜花，凑出招牌配方还有额外加成！）</div>`;

    const slots = document.createElement('div');
    slots.className = 'craft-slots';
    for (let i = 0; i < 3; i++) {
      const slot = document.createElement('div');
      slot.className = 'craft-slot';
      const fid = this.craftSelection[i];
      if (fid) {
        slot.innerHTML = `<img src="${FLOWERS[fid].imagePath}" alt="${FLOWERS[fid].name}" />`;
        slot.title = '点击移除';
        slot.addEventListener('click', () => {
          this.craftSelection.splice(i, 1);
          shopAudio.playTap();
          this.renderCraftModal();
        });
      } else {
        slot.innerHTML = `<span style="color:#a89078;font-size:20px;">+</span>`;
      }
      slots.appendChild(slot);
    }
    bench.appendChild(slots);

    // Signature preview hint if current selection matches a signature bouquet
    const matchedSig = this.craftSelection.length > 0 ? gameState.findSignatureBouquet(this.craftSelection) : undefined;
    if (matchedSig) {
      const sigHint = document.createElement('div');
      sigHint.style.cssText =
        'margin-top:6px;padding:5px 10px;background:#fef3c7;border:2px solid #b45309;border-radius:10px;font-size:12px;font-weight:800;color:#92400e;text-align:center;';
      sigHint.textContent = `✨ 触发招牌花束配方：「${matchedSig.name}」（售价额外 +${matchedSig.bonusPct}%）`;
      bench.appendChild(sigHint);
    }

    // Basket flowers picker (common + any discovered/owned hybrid flowers)
    const picker = document.createElement('div');
    picker.style.display = 'flex';
    picker.style.flexWrap = 'wrap';
    picker.style.gap = '6px';
    picker.style.marginTop = '8px';

    for (const f of FLOWER_LIST) {
      const owned = gameState.inventory[f.id] ?? 0;
      if (f.rarity !== 'common' && owned === 0 && !gameState.discoveredFlowers.includes(f.id)) continue;
      const used = this.craftSelection.filter((x) => x === f.id).length;
      const avail = owned - used;
      const rCfg = RARITY_CONFIG[f.rarity];
      const btn = document.createElement('button');
      btn.className = 'storybook-btn';
      btn.style.padding = '5px 9px';
      btn.style.fontSize = '12px';
      btn.disabled = avail <= 0 || this.craftSelection.length >= 3;
      btn.innerHTML = `<img src="${f.imagePath}" style="width:20px;height:20px;object-fit:contain;" /> ${f.rarity !== 'common' ? rCfg.icon : ''}${f.name} (${avail})`;
      btn.addEventListener('click', () => {
        if (this.craftSelection.length < 3 && avail > 0) {
          this.craftSelection.push(f.id);
          shopAudio.playTap();
          this.renderCraftModal();
        }
      });
      picker.appendChild(btn);
    }
    bench.appendChild(picker);

    // Wrapping paper selector
    const wrapRow = document.createElement('div');
    wrapRow.style.display = 'flex';
    wrapRow.style.alignItems = 'center';
    wrapRow.style.gap = '8px';
    wrapRow.style.marginTop = '10px';
    wrapRow.style.flexWrap = 'wrap';
    wrapRow.innerHTML = `<span style="font-size:12px;font-weight:800;">包装纸：</span>`;
    for (const w of WRAPPINGS) {
      const wb = document.createElement('button');
      wb.className = `storybook-btn${this.selectedWrapId === w.id ? ' primary' : ''}`;
      wb.style.minHeight = '32px';
      wb.style.padding = '4px 10px';
      wb.style.fontSize = '12px';
      wb.textContent = `${w.name} (+${w.bonus}🪙)`;
      wb.addEventListener('click', () => {
        this.selectedWrapId = w.id;
        shopAudio.playTap();
        this.renderCraftModal();
      });
      wrapRow.appendChild(wb);
    }
    bench.appendChild(wrapRow);

    const craftBtn = document.createElement('button');
    craftBtn.className = 'storybook-btn primary';
    craftBtn.style.marginTop = '10px';
    craftBtn.style.width = '100%';
    craftBtn.disabled = this.craftSelection.length === 0;
    craftBtn.textContent = `🎀 开始包扎花束（消耗 6 体力 · 可获完美品质）`;
    craftBtn.addEventListener('click', () => {
      shopAudio.playTap();
      this.startWrappingMinigame(this.craftSelection, this.selectedWrapId);
    });
    bench.appendChild(craftBtn);
    body.appendChild(bench);

    // 3. Ready Bouquets
    if (gameState.bouquets.length > 0) {
      const readySec = document.createElement('div');
      readySec.innerHTML = `<div class="section-label">📦 已包好的花束 (${gameState.bouquets.length})</div>`;
      for (const b of gameState.bouquets) {
        const qCfg = QUALITY_CONFIG[b.quality ?? 'normal'];
        const row = document.createElement('div');
        row.className = 'order-card';
        row.innerHTML = `
          <div>
            <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span>${b.name}</span>
              <span class="quality-badge" style="color:${qCfg.color};background:${qCfg.bg};">${qCfg.icon} ${qCfg.label}</span>
            </div>
            <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">${b.wrapName} · 估值 ${b.value}🪙</div>
          </div>
        `;
        const sellBtn = document.createElement('button');
        sellBtn.className = 'storybook-btn';
        sellBtn.textContent = `柜台寄售 +${b.value}🪙`;
        sellBtn.addEventListener('click', () => gameState.sellFreeBouquet(b.id));
        row.appendChild(sellBtn);
        readySec.appendChild(row);
      }
      body.appendChild(readySec);
    }
  }

  // =========================================================
  // 2. DAILY GOALS MODAL
  // =========================================================
  private renderGoalsModal(): void {
    this.elModalTitle.textContent = `🎯 第 ${gameState.day} 天 · 每日目标`;
    const body = this.elModalBody;
    body.innerHTML = `
      <div style="font-size:13px;color:var(--ink-soft);">
        完成今日营业目标可领取丰厚金币与培育道具，每天早晨都会刷新新的挑战！
      </div>
    `;

    for (const g of gameState.dailyGoals) {
      const pct = Math.min(100, Math.round((g.progress / Math.max(1, g.target)) * 100));
      const done = g.progress >= g.target;
      const rewards: string[] = [`${g.rewardCoins}🪙`];
      if (g.rewardFertilizer) rewards.push(`${g.rewardFertilizer}×培育肥`);
      if (g.rewardPotions) rewards.push(`${g.rewardPotions}×药水`);

      const card = document.createElement('div');
      card.className = 'order-card';
      card.innerHTML = `
        <div style="flex:1;min-width:190px;">
          <div style="font-weight:800;font-size:14px;margin-bottom:4px;">${done ? '✅' : '🌱'} ${g.label}</div>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="progress-track" style="flex:1;">
              <div class="progress-fill" style="width:${pct}%;"></div>
            </div>
            <span style="font-size:12px;font-weight:800;">${Math.min(g.progress, g.target)}/${g.target}</span>
          </div>
          <div style="font-size:12px;color:#a86416;margin-top:4px;font-weight:700;">奖励：${rewards.join(' + ')}</div>
        </div>
      `;

      const btn = document.createElement('button');
      if (g.claimed) {
        btn.className = 'storybook-btn';
        btn.disabled = true;
        btn.textContent = '✓ 已领取';
      } else if (done) {
        btn.className = 'storybook-btn primary';
        btn.textContent = '🎁 领取奖励';
        btn.addEventListener('click', () => gameState.claimDailyGoal(g.id));
      } else {
        btn.className = 'storybook-btn';
        btn.disabled = true;
        btn.textContent = '进行中';
      }
      card.appendChild(btn);
      body.appendChild(card);
    }

    const comboBox = document.createElement('div');
    comboBox.className = 'order-card';
    comboBox.style.background = '#fff3d6';
    comboBox.innerHTML = `
      <div>
        <div style="font-weight:800;font-size:13px;">🔥 今日连击记录</div>
        <div style="font-size:12px;color:var(--ink-soft);">当前连击：×${gameState.combo} · 今日最高：×${gameState.maxComboToday} · 历史最佳：×${gameState.bestCombo}</div>
      </div>
    `;
    body.appendChild(comboBox);
  }

  // =========================================================
  // 3. SHOP DECOR, STORY KEEPSAKES & UPGRADES MODAL (THREE TABS)
  // =========================================================
  private renderShopModal(): void {
    this.elModalTitle.textContent = '🏡 店铺装饰与升级';
    const body = this.elModalBody;
    body.innerHTML = '';

    const unlockedCount = gameState.story.keepsakes.filter((k) => Boolean(KEEPSAKE_DECORS[k.id as KeepsakeDecorType])).length;
    const unplacedCount = gameState.getUnplacedKeepsakeCount();

    // Tabs
    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs';

    const tabDecor = document.createElement('button');
    tabDecor.className = `modal-tab-btn${this.shopTab === 'decor' ? ' active' : ''}`;
    tabDecor.textContent = '🏡 家具与花盆';
    tabDecor.addEventListener('click', () => {
      shopAudio.playTap();
      this.shopTab = 'decor';
      this.renderShopModal();
    });

    const tabKeepsakes = document.createElement('button');
    tabKeepsakes.className = `modal-tab-btn${this.shopTab === 'keepsakes' ? ' active' : ''}`;
    tabKeepsakes.textContent = `🎁 故事信物 (${unlockedCount}/${KEEPSAKE_DECOR_LIST.length})${unplacedCount > 0 ? ' ✨' : ''}`;
    tabKeepsakes.addEventListener('click', () => {
      shopAudio.playTap();
      this.shopTab = 'keepsakes';
      this.renderShopModal();
    });

    const tabUp = document.createElement('button');
    tabUp.className = `modal-tab-btn${this.shopTab === 'upgrade' ? ' active' : ''}`;
    tabUp.textContent = '⬆️ 店铺升级';
    tabUp.addEventListener('click', () => {
      shopAudio.playTap();
      this.shopTab = 'upgrade';
      this.renderShopModal();
    });

    tabs.append(tabDecor, tabKeepsakes, tabUp);
    body.appendChild(tabs);

    const appendPlacementModeCard = (subtitle: string) => {
      const modeBox = document.createElement('div');
      modeBox.className = 'order-card';
      modeBox.innerHTML = `
        <div>
          <div style="font-weight:800;font-size:14px;">🪴 自由布置你的小花店</div>
          <div style="font-size:12px;color:var(--ink-soft);">${subtitle}</div>
        </div>
      `;
      const modeBtns = document.createElement('div');
      modeBtns.style.display = 'flex';
      modeBtns.style.gap = '8px';

      const toggleSnap = document.createElement('button');
      toggleSnap.className = 'storybook-btn';
      toggleSnap.textContent = gameState.placementMode === 'grid' ? '切至自由拖动' : '切至网格对齐';
      toggleSnap.addEventListener('click', () => gameState.togglePlacementMode());

      const enterDecor = document.createElement('button');
      enterDecor.className = 'storybook-btn primary';
      enterDecor.textContent = '✋ 开始拖动摆放';
      enterDecor.addEventListener('click', () => {
        gameState.setDecorateMode(true);
        this.closeModal();
      });

      modeBtns.append(toggleSnap, enterDecor);
      modeBox.appendChild(modeBtns);
      body.appendChild(modeBox);
    };

    if (this.shopTab === 'decor') {
      const maxPots = gameState.getMaxPots();
      appendPlacementModeCard(
        `当前模式：${gameState.placementMode === 'grid' ? '📐 网格对齐' : '✋ 自由拖动'} · 总售价加成 +${Math.round((gameState.getCharmMultiplier() - 1) * 100)}%`
      );

      const grid = document.createElement('div');
      grid.className = 'card-grid';

      const potCard = document.createElement('div');
      potCard.className = 'item-card';
      potCard.innerHTML = `
        <div style="font-size:38px;line-height:52px;">🪴</div>
        <div class="item-card-title">新陶土花盆</div>
        <div class="item-card-desc">扩充种植位（已有 ${gameState.pots.length}/${maxPots} 盆，可在「店铺升级」扩容）</div>
      `;
      const buyPotBtn = document.createElement('button');
      buyPotBtn.className = 'storybook-btn warm';
      buyPotBtn.style.width = '100%';
      buyPotBtn.textContent = gameState.pots.length >= maxPots ? '已达当前上限' : `${POT_PRICE} 🪙 购买`;
      buyPotBtn.disabled = gameState.coins < POT_PRICE || gameState.pots.length >= maxPots;
      buyPotBtn.addEventListener('click', () => gameState.buyPot());
      potCard.appendChild(buyPotBtn);
      grid.appendChild(potCard);

      for (const d of Object.values(SHOP_DECORS)) {
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
          <img src="${d.imagePath}" alt="${d.name}" />
          <div class="item-card-title">${d.name}</div>
          <div class="item-card-desc">${d.description}</div>
        `;
        const btn = document.createElement('button');
        btn.className = 'storybook-btn warm';
        btn.style.width = '100%';
        btn.textContent = `${d.cost} 🪙 购买`;
        btn.disabled = gameState.coins < d.cost;
        btn.addEventListener('click', () => gameState.buyDecor(d.type as DecorType));
        card.appendChild(btn);
        grid.appendChild(card);
      }

      body.appendChild(grid);
    } else if (this.shopTab === 'keepsakes') {
      const placedCount = gameState.getPlacedKeepsakeCount();
      appendPlacementModeCard(
        `已收集 ${unlockedCount}/${KEEPSAKE_DECOR_LIST.length} 件故事信物 · 已摆放 ${placedCount} 件 · 可沿地板前缘或任意空地自由装扮`
      );

      const grid = document.createElement('div');
      grid.className = 'card-grid';

      // Show unlocked keepsakes first, then locked ones
      const sortedKeepsakes = [...KEEPSAKE_DECOR_LIST].sort((a, b) => {
        const aUnlocked = gameState.hasUnlockedKeepsake(a.type as KeepsakeDecorType) ? 1 : 0;
        const bUnlocked = gameState.hasUnlockedKeepsake(b.type as KeepsakeDecorType) ? 1 : 0;
        return bUnlocked - aUnlocked;
      });

      for (const k of sortedKeepsakes) {
        const kId = k.type as KeepsakeDecorType;
        const unlocked = gameState.hasUnlockedKeepsake(kId);
        const placed = gameState.isKeepsakePlaced(kId);
        const charCfg = k.storyCharId ? STORY_CHARACTERS[k.storyCharId] : undefined;

        const card = document.createElement('div');
        card.className = 'item-card';
        if (placed) {
          card.style.background = '#eef7e2';
          card.style.borderColor = '#5e7a48';
        } else if (unlocked) {
          card.style.background = '#fff7e2';
        }

        const tagText = placed
          ? '✓ 已摆放'
          : unlocked
            ? `💌 ${charCfg?.name ?? '居民'}赠礼`
            : `🔒 未解锁`;
        const tagBg = placed ? '#dff0d0' : unlocked ? '#fef3c7' : '#efe3cd';
        const tagColor = placed ? '#3f6212' : unlocked ? '#b45309' : '#7a5a44';

        card.innerHTML = `
          <span class="rarity-tag" style="color:${tagColor};background:${tagBg};border-color:${tagColor};">${tagText}</span>
          <img src="${k.imagePath}" alt="${k.name}" style="${unlocked ? '' : 'filter:brightness(0.45) sepia(0.55);opacity:0.8;'}" />
          <div class="item-card-title">${k.name}</div>
          <div class="item-card-desc">${unlocked ? k.description : `${k.unlockHint ?? '推进小镇故事剧情即可获赠'}（摆放可享售价+${k.charmBonus}%）`}</div>
        `;

        if (!unlocked) {
          const lockBtn = document.createElement('button');
          lockBtn.className = 'storybook-btn';
          lockBtn.style.width = '100%';
          lockBtn.disabled = true;
          lockBtn.textContent = '🔒 推进剧情解锁';
          card.appendChild(lockBtn);
        } else if (!placed) {
          const placeBtn = document.createElement('button');
          placeBtn.className = 'storybook-btn primary';
          placeBtn.style.width = '100%';
          placeBtn.textContent = `✨ 摆放进花店 (+${k.charmBonus}%)`;
          placeBtn.addEventListener('click', () => gameState.placeKeepsake(kId));
          card.appendChild(placeBtn);
        } else {
          const btnRow = document.createElement('div');
          btnRow.style.display = 'flex';
          btnRow.style.gap = '6px';
          btnRow.style.width = '100%';

          const moveBtn = document.createElement('button');
          moveBtn.className = 'storybook-btn primary';
          moveBtn.style.flex = '1';
          moveBtn.style.padding = '5px 8px';
          moveBtn.style.fontSize = '12px';
          moveBtn.textContent = '✋ 移动';
          moveBtn.addEventListener('click', () => {
            gameState.setDecorateMode(true);
            this.closeModal();
          });

          const storeBtn = document.createElement('button');
          storeBtn.className = 'storybook-btn';
          storeBtn.style.flex = '1';
          storeBtn.style.padding = '5px 8px';
          storeBtn.style.fontSize = '12px';
          storeBtn.textContent = '📦 收回';
          storeBtn.addEventListener('click', () => gameState.removeKeepsake(kId));

          btnRow.append(moveBtn, storeBtn);
          card.appendChild(btnRow);
        }

        grid.appendChild(card);
      }

      body.appendChild(grid);
    } else {
      // Upgrades tab
      for (const u of SHOP_UPGRADE_LIST) {
        const lv = gameState.upgrades[u.id] ?? 0;
        const isMax = lv >= u.maxLevel;
        const nextCost = isMax ? 0 : u.costs[lv];

        const pipsHtml = Array.from({ length: u.maxLevel })
          .map((_, i) => `<span class="level-pip${i < lv ? ' filled' : ''}"></span>`)
          .join('');

        const card = document.createElement('div');
        card.className = 'order-card';
        card.innerHTML = `
          <div style="flex:1;min-width:200px;">
            <div style="font-weight:800;font-size:15px;">${u.icon} ${u.name} <span style="font-size:12px;color:#637950;">Lv.${lv}/${u.maxLevel}</span></div>
            <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">${u.description}</div>
            <div style="font-size:12px;font-weight:700;color:#9a3412;margin-top:4px;">
              当前：${u.levelLabels[lv]}${!isMax ? ` → 下一级：${u.levelLabels[lv + 1]}` : '（已满级 ✨）'}
            </div>
            <div class="level-pips">${pipsHtml}</div>
          </div>
        `;

        const btn = document.createElement('button');
        btn.className = isMax ? 'storybook-btn' : 'storybook-btn warm';
        btn.disabled = isMax || gameState.coins < nextCost;
        btn.textContent = isMax ? '已满级' : `⬆️ ${nextCost} 🪙`;
        btn.addEventListener('click', () => gameState.buyUpgrade(u.id));
        card.appendChild(btn);
        body.appendChild(card);
      }
    }
  }

  // =========================================================
  // 4. POTIONS & MAGIC FERTILIZER MODAL
  // =========================================================
  private renderPotionModal(): void {
    this.elModalTitle.textContent = '🧪 魔法药水与培育肥';
    const body = this.elModalBody;
    body.innerHTML = `
      <div class="order-card">
        <div>
          <div style="font-weight:800;font-size:15px;">当前体力：${gameState.stamina} / ${gameState.maxStamina}</div>
          <div style="font-size:12px;color:var(--ink-soft);">体力不足时浇水变慢，耗尽则会提前打烊哦～</div>
        </div>
        <div style="font-weight:800;color:#b45309;font-size:13px;">药水 ${gameState.potions} 瓶 · 培育肥 ${gameState.fertilizers} 袋</div>
      </div>
    `;

    const grid = document.createElement('div');
    grid.className = 'card-grid';

    // Drink owned potion
    const c1 = document.createElement('div');
    c1.className = 'item-card';
    c1.innerHTML = `
      <img src="assets/sprites/potion_icon.png" alt="蜂蜜药水" />
      <div class="item-card-title">饮用蜂蜜药水</div>
      <div class="item-card-desc">立即恢复 48 点体力（剩余 ${gameState.potions} 瓶）</div>
    `;
    const b1 = document.createElement('button');
    b1.className = 'storybook-btn primary';
    b1.style.width = '100%';
    b1.textContent = '🍯 立即饮用';
    b1.disabled = gameState.potions <= 0 || gameState.stamina >= gameState.maxStamina;
    b1.addEventListener('click', () => gameState.usePotion());
    c1.appendChild(b1);

    // Buy honey potion
    const c2 = document.createElement('div');
    c2.className = 'item-card';
    c2.innerHTML = `
      <img src="assets/sprites/potion_icon.png" alt="购买药水" />
      <div class="item-card-title">购买蜂蜜药水</div>
      <div class="item-card-desc">存入背包随时恢复体力</div>
    `;
    const b2 = document.createElement('button');
    b2.className = 'storybook-btn warm';
    b2.style.width = '100%';
    b2.textContent = `${POTION_PRICE} 🪙 购买`;
    b2.disabled = gameState.coins < POTION_PRICE;
    b2.addEventListener('click', () => gameState.buyPotion(false));
    c2.appendChild(b2);

    // Buy magic fertilizer
    const c4 = document.createElement('div');
    c4.className = 'item-card';
    c4.innerHTML = `
      <div style="font-size:38px;line-height:52px;">✨</div>
      <div class="item-card-title">魔法培育肥</div>
      <div class="item-card-desc">撒在成长中的花盆，加速生长并大幅提高稀有变异概率！</div>
    `;
    const b4 = document.createElement('button');
    b4.className = 'storybook-btn warm';
    b4.style.width = '100%';
    b4.textContent = `${FERTILIZER_PRICE} 🪙 购买`;
    b4.disabled = gameState.coins < FERTILIZER_PRICE;
    b4.addEventListener('click', () => gameState.buyFertilizer());
    c4.appendChild(b4);

    // Buy & drink starlight potion
    const c3 = document.createElement('div');
    c3.className = 'item-card';
    c3.innerHTML = `
      <img src="assets/sprites/potion_icon.png" alt="星光药水" style="filter:hue-rotate(190deg);" />
      <div class="item-card-title">星光精力药水</div>
      <div class="item-card-desc">体力全满 + 35秒鲜花加速生长</div>
    `;
    const b3 = document.createElement('button');
    b3.className = 'storybook-btn warm';
    b3.style.width = '100%';
    b3.textContent = `60 🪙 购买并饮用`;
    b3.disabled = gameState.coins < 60;
    b3.addEventListener('click', () => gameState.buyPotion(true));
    c3.appendChild(b3);

    grid.append(c1, c2, c4, c3);
    body.appendChild(grid);
  }

  // =========================================================
  // 5. EXPANDED COMPENDIUM (3 TABS: FLOWERS, RECIPES, CUSTOMERS)
  // =========================================================
  private renderBookModal(): void {
    this.elModalTitle.textContent = '📖 花店图鉴百科';
    const body = this.elModalBody;
    body.innerHTML = '';

    // 3 Compendium Tabs
    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs';
    const tabDefs: Array<{ id: BookTab; label: string }> = [
      { id: 'flowers', label: `🌸 花卉图鉴 (${gameState.discoveredFlowers.length}/${FLOWER_LIST.length})` },
      { id: 'recipes', label: `💐 花束与配方 (${gameState.discoveredBouquets.length}/${SIGNATURE_BOUQUETS.length})` },
      { id: 'customers', label: `👥 客人与故事 (${CUSTOMER_ARCHETYPES.length}位)` },
    ];
    for (const t of tabDefs) {
      const tb = document.createElement('button');
      tb.className = `modal-tab-btn${this.bookTab === t.id ? ' active' : ''}`;
      tb.textContent = t.label;
      tb.addEventListener('click', () => {
        shopAudio.playTap();
        this.bookTab = t.id;
        this.renderBookModal();
      });
      tabs.appendChild(tb);
    }
    body.appendChild(tabs);

    if (this.bookTab === 'flowers') {
      // Care Mode Selector
      const careBox = document.createElement('div');
      careBox.className = 'order-card';
      careBox.innerHTML = `
        <div style="width:100%;">
          <div style="font-weight:800;font-size:14px;margin-bottom:6px;">🌿 植物照料方式（随时切换）</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button id="care-gentle" class="storybook-btn${gameState.careMode === 'gentle' ? ' primary' : ''}" style="flex:1;">🌸 细心照料（省体力·高变异率·25%双倍）</button>
            <button id="care-quick" class="storybook-btn${gameState.careMode === 'quick' ? ' primary' : ''}" style="flex:1;">💧 快速浇灌（生长速度大幅提升）</button>
          </div>
        </div>
      `;
      body.appendChild(careBox);
      careBox.querySelector('#care-gentle')?.addEventListener('click', () => gameState.setCareMode('gentle'));
      careBox.querySelector('#care-quick')?.addEventListener('click', () => gameState.setCareMode('quick'));

      // Collection Progress & 5 Milestones
      const discCount = gameState.discoveredFlowers.length;
      const totalCount = FLOWER_LIST.length;
      const milestoneBox = document.createElement('div');
      milestoneBox.className = 'order-card';
      milestoneBox.style.flexDirection = 'column';
      milestoneBox.style.alignItems = 'stretch';
      milestoneBox.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:14px;">
          <span>🏆 花卉收集里程碑</span>
          <span>${discCount} / ${totalCount} 种</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill" style="width:${Math.round((discCount / totalCount) * 100)}%;background:linear-gradient(90deg,#a855f7,#eab308);"></div>
        </div>
      `;
      const mRow = document.createElement('div');
      mRow.style.display = 'flex';
      mRow.style.gap = '6px';
      mRow.style.flexWrap = 'wrap';
      mRow.style.marginTop = '4px';

      for (const m of COLLECTION_MILESTONES) {
        const claimed = gameState.claimedMilestones.includes(m.count);
        const ready = discCount >= m.count && !claimed;
        const btn = document.createElement('button');
        btn.className = `storybook-btn${ready ? ' primary' : ''}`;
        btn.style.flex = '1';
        btn.style.minWidth = '106px';
        btn.style.fontSize = '12px';
        btn.style.minHeight = '34px';
        btn.disabled = !ready;
        btn.textContent = claimed
          ? `✓ ${m.count}种`
          : ready
            ? `🎁 领${m.count}种 (+${m.rewardCoins}🪙)`
            : `${m.count}种 (+${m.rewardCoins}🪙)`;
        btn.addEventListener('click', () => gameState.claimCollectionMilestone(m.count));
        mRow.appendChild(btn);
      }
      milestoneBox.appendChild(mRow);
      body.appendChild(milestoneBox);

      // Render 4 Tiered Flower Sections
      const sections: Array<{ title: string; list: typeof FLOWER_LIST }> = [
        { title: '✨ 传说级秘宝花（2种 · 杂交培育或撒培育肥）', list: MYTHIC_FLOWERS },
        { title: '🌟 稀有杂交品种（6种 · 相邻花盆杂交）', list: RARE_FLOWERS },
        { title: '💠 珍稀花房品种（3种 · 常见花相邻培育）', list: UNCOMMON_FLOWERS },
        { title: '🌼 常见基础花卉（8种 · 选种条直接种植）', list: COMMON_FLOWERS },
      ];

      for (const sec of sections) {
        const header = document.createElement('div');
        header.className = 'section-label';
        header.textContent = sec.title;
        body.appendChild(header);

        const grid = document.createElement('div');
        grid.className = 'card-grid';
        for (const f of sec.list) {
          const discovered = gameState.discoveredFlowers.includes(f.id);
          const rCfg = RARITY_CONFIG[f.rarity];
          const card = document.createElement('div');
          card.className = 'item-card';
          card.style.background = discovered ? rCfg.bg : '#fffaf0';
          card.style.borderColor = discovered ? rCfg.border : 'var(--ink)';
          card.innerHTML = `
            <span class="rarity-tag" style="color:${rCfg.color};background:${rCfg.bg};border-color:${rCfg.border};">${rCfg.icon} ${rCfg.label}</span>
            <img src="${f.imagePath}" alt="${f.name}" style="${discovered ? '' : 'filter:brightness(0.45) sepia(0.5);'}" />
            <div class="item-card-title">${f.name} ${discovered ? '✓' : '(未发现)'}</div>
            <div class="item-card-desc">
              价值 <b>${f.baseValue}🪙</b> · 种子 ${f.seedCost}🪙<br/>
              <span style="color:#6f4e37;font-style:italic;">花语：${f.flowerLanguage}</span><br/>
              ${
                f.breedHint
                  ? `<span style="color:${rCfg.color};font-weight:700;">培育：${f.breedHint}</span>`
                  : f.description
              }
            </div>
          `;
          grid.appendChild(card);
        }
        body.appendChild(grid);
      }
    } else if (this.bookTab === 'recipes') {
      // Signature Bouquet Recipes
      const sigTitle = document.createElement('div');
      sigTitle.className = 'section-label';
      sigTitle.textContent = `💐 招牌花束配方（${gameState.discoveredBouquets.length}/${SIGNATURE_BOUQUETS.length} · 在工坊搭配对应花材解锁并获额外售价加成）`;
      body.appendChild(sigTitle);

      for (const sig of SIGNATURE_BOUQUETS) {
        const unlocked = gameState.discoveredBouquets.includes(sig.id);
        const card = document.createElement('div');
        card.className = 'order-card';
        card.style.background = unlocked ? '#fff7e2' : '#fffaf0';
        const flowersHtml = sig.flowers
          .map((fid) => `<span class="flower-pill"><img src="${FLOWERS[fid].imagePath}" />${FLOWERS[fid].name}</span>`)
          .join('<span style="font-weight:800;">+</span>');
        card.innerHTML = `
          <div style="flex:1;min-width:200px;">
            <div style="font-weight:800;font-size:14px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span>${unlocked ? '💐' : '🔒'} 「${sig.name}」</span>
              <span class="rarity-tag" style="background:#fef3c7;color:#b45309;border-color:#d97706;">售价 +${sig.bonusPct}%</span>
              ${unlocked ? '<span style="font-size:11px;color:#4d7c0f;">✓ 已收录</span>' : ''}
            </div>
            <div class="order-flowers" style="margin-top:6px;">${flowersHtml}</div>
            <div style="font-size:12px;color:var(--ink-soft);margin-top:5px;">${sig.description}</div>
            <div style="font-size:11px;color:#8c3b16;margin-top:2px;">📜 ${sig.lore}</div>
          </div>
        `;
        body.appendChild(card);
      }

      // Hybrid Breeding Recipes
      const breedTitle = document.createElement('div');
      breedTitle.className = 'section-label';
      breedTitle.textContent = '🌱 全部杂交培育配方（11种 · 相邻陶盆种植或撒魔法培育肥）';
      body.appendChild(breedTitle);

      const recipeGrid = document.createElement('div');
      recipeGrid.className = 'manual-recipe-grid';
      for (const r of BREEDING_RECIPES) {
        const res = FLOWERS[r.result];
        const p1 = FLOWERS[r.parents[0]];
        const p2 = FLOWERS[r.parents[1]];
        const rCfg = RARITY_CONFIG[res.rarity];
        const discovered = gameState.discoveredFlowers.includes(res.id);
        const pill = document.createElement('div');
        pill.className = 'manual-recipe-pill';
        pill.style.background = discovered ? rCfg.bg : '#fffaf0';
        pill.innerHTML = `
          <img src="${res.imagePath}" alt="${res.name}" style="${discovered ? '' : 'filter:brightness(0.5);'}" />
          <div>
            <div style="color:${rCfg.color};font-weight:800;">${rCfg.icon} ${res.name} (${res.baseValue}🪙)</div>
            <div style="color:var(--ink-soft);font-size:11px;">${p1.name} + ${p2.name}</div>
          </div>
        `;
        recipeGrid.appendChild(pill);
      }
      body.appendChild(recipeGrid);
    } else {
      // Tab 3: Customers & Story Characters
      const custTitle = document.createElement('div');
      custTitle.className = 'section-label';
      custTitle.textContent = '👥 镇上访客图鉴（不同客人耐心时长与速达小费各不相同！）';
      body.appendChild(custTitle);

      for (const arch of CUSTOMER_ARCHETYPES) {
        const servedCount = gameState.servedArchetypes[arch.id] ?? 0;
        const patiencePct = Math.round(arch.patienceMult * 100);
        const tipPct = Math.round((arch.fastTipMult - 1) * 100);
        const card = document.createElement('div');
        card.className = 'story-char-card';
        card.innerHTML = `
          <img src="${arch.imagePath}" alt="${arch.name}" />
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span style="font-weight:800;font-size:15px;">${arch.name}</span>
              <span style="font-size:12px;color:var(--ink-soft);font-weight:700;">${arch.title}</span>
              <span class="temperament-pill ${arch.temperament}">${arch.temperamentLabel}</span>
            </div>
            <div style="font-size:12px;color:var(--ink-soft);margin-top:4px;line-height:1.4;">${arch.bio}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:5px;font-size:11px;font-weight:800;color:#8c3b16;">
              <span>⏱️ 耐心时长 ${patiencePct}%</span>
              <span>⚡ 速达小费 +${tipPct}%</span>
              <span>💐 已招待 ${servedCount} 次</span>
            </div>
          </div>
        `;
        body.appendChild(card);
      }

      const goStoryBtn = document.createElement('button');
      goStoryBtn.className = 'storybook-btn primary';
      goStoryBtn.style.width = '100%';
      goStoryBtn.textContent = '💌 前往「故事日志」查看角色剧情与羁绊';
      goStoryBtn.addEventListener('click', () => {
        shopAudio.playTap();
        this.openModal('story');
      });
      body.appendChild(goStoryBtn);
    }
  }

  // =========================================================
  // 5B. STORY JOURNAL MODAL & INTERACTIVE VISUAL-NOVEL EVENT
  // =========================================================
  private renderStoryJournalModal(): void {
    this.elModalTitle.textContent = '💌 小镇故事日志';
    const body = this.elModalBody;
    body.innerHTML = '';

    // 1. Pending Story Alert Banner
    const pendingIds = gameState.story.pendingChapterIds.filter((id) => !gameState.story.completedChapters[id]);
    if (pendingIds.length > 0) {
      const nextCh = getChapterById(pendingIds[0]);
      if (nextCh) {
        const charCfg = STORY_CHARACTERS[nextCh.characterId];
        const banner = document.createElement('div');
        banner.className = 'order-card';
        banner.style.background = 'linear-gradient(180deg, #fff5dc 0%, #f5d8a5 100%)';
        banner.style.borderColor = '#c2410c';
        banner.innerHTML = `
          <div style="flex:1;min-width:190px;">
            <div style="font-weight:800;font-size:14px;color:#9a3412;">✨ 新剧情等待开启（共 ${pendingIds.length} 章）</div>
            <div style="font-size:13px;font-weight:700;margin-top:2px;">${charCfg.name} · 第${nextCh.chapterNum}章《${nextCh.title}》</div>
          </div>
        `;
        const playBtn = document.createElement('button');
        playBtn.className = 'storybook-btn primary';
        playBtn.textContent = '📖 立即开启剧情';
        playBtn.addEventListener('click', () => {
          shopAudio.playTap();
          this.startStoryEvent(nextCh.id, false);
        });
        banner.appendChild(playBtn);
        body.appendChild(banner);
      }
    }

    // 2. Character Selector Tabs
    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs';
    for (const ch of STORY_CHARACTER_LIST) {
      const hasPending = pendingIds.some((pid) => getChapterById(pid)?.characterId === ch.id);
      const tb = document.createElement('button');
      tb.className = `modal-tab-btn${this.storyCharTab === ch.id ? ' active' : ''}`;
      tb.textContent = `${ch.name}${hasPending ? ' ❗' : ''}`;
      tb.addEventListener('click', () => {
        shopAudio.playTap();
        this.storyCharTab = ch.id;
        this.renderStoryJournalModal();
      });
      tabs.appendChild(tb);
    }
    body.appendChild(tabs);

    // 3. Selected Character Dossier + Affinity
    const charCfg = STORY_CHARACTERS[this.storyCharTab];
    const affinity = gameState.story.affinities[charCfg.id] ?? 0;
    const rank = getAffinityRank(affinity);
    const favFlower = FLOWERS[charCfg.favoriteFlower];

    const charCard = document.createElement('div');
    charCard.className = 'story-char-card';
    charCard.innerHTML = `
      <img src="${charCfg.imagePath}" alt="${charCfg.name}" />
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-weight:800;font-size:16px;">${charCfg.name}</span>
          <span class="temperament-pill ${charCfg.temperament}">${charCfg.temperamentLabel}</span>
          <span style="font-size:12px;font-weight:800;color:#b45309;">${rank.hearts} ${rank.label}</span>
        </div>
        <div style="font-size:12px;font-weight:700;color:#8c3b16;margin-top:2px;">${charCfg.role} · 偏爱：${favFlower.name}</div>
        <div style="font-size:12px;color:var(--ink-soft);margin-top:4px;line-height:1.4;">${charCfg.bio}</div>
        <div class="affinity-row">
          <span style="font-size:11px;font-weight:800;color:#c2410c;">羁绊 ${affinity}/100</span>
          <div class="affinity-track"><div class="affinity-fill" style="width:${Math.min(100, affinity)}%;"></div></div>
        </div>
      </div>
    `;
    body.appendChild(charCard);

    // 4. Chapters List for Selected Character
    const chapters = getChaptersByCharacter(charCfg.id);
    const chSecTitle = document.createElement('div');
    chSecTitle.className = 'section-label';
    chSecTitle.textContent = `📚 故事章节（共 ${chapters.length} 章 · 你的选择会改变剧情分支与奖励）`;
    body.appendChild(chSecTitle);

    for (const ch of chapters) {
      const record = gameState.story.completedChapters[ch.id];
      const isPending = pendingIds.includes(ch.id);
      const card = document.createElement('div');
      card.className = 'order-card';
      card.style.background = isPending ? '#fff5dc' : record ? '#f4f9ec' : '#fffaf0';
      card.innerHTML = `
        <div style="flex:1;min-width:190px;">
          <div style="font-weight:800;font-size:14px;">
            ${record ? '✅' : isPending ? '✨' : '🔒'} 第${ch.chapterNum}章 · 《${ch.title}》
          </div>
          <div style="font-size:12px;color:var(--ink-soft);margin-top:2px;">
            ${
              record
                ? `第 ${record.dayCompleted} 天达成 · 分支路线：【${record.branchTag}】`
                : isPending
                  ? `已满足触发条件！点击开启互动对话与选择～`
                  : `触发条件：${ch.triggerHint}`
            }
          </div>
        </div>
      `;

      const btn = document.createElement('button');
      if (isPending) {
        btn.className = 'storybook-btn primary';
        btn.textContent = '✨ 开启剧情';
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          this.startStoryEvent(ch.id, false);
        });
      } else if (record) {
        btn.className = 'storybook-btn';
        btn.textContent = '📖 回顾回忆';
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          this.startStoryEvent(ch.id, true);
        });
      } else {
        btn.className = 'storybook-btn';
        btn.disabled = true;
        btn.textContent = '未解锁';
      }
      card.appendChild(btn);
      body.appendChild(card);
    }

    // 5. Keepsakes Showcase (clickable to decorate shop!)
    const ksHeader = document.createElement('div');
    ksHeader.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;';
    ksHeader.innerHTML = `<div class="section-label">🎁 已收藏的故事信物 (${gameState.story.keepsakes.length}/${KEEPSAKE_DECOR_LIST.length})</div>`;
    if (gameState.story.keepsakes.length > 0) {
      const goDecorBtn = document.createElement('button');
      goDecorBtn.className = 'storybook-btn primary';
      goDecorBtn.style.minHeight = '30px';
      goDecorBtn.style.padding = '3px 10px';
      goDecorBtn.style.fontSize = '12px';
      goDecorBtn.textContent = '🏡 前往装扮小店';
      goDecorBtn.addEventListener('click', () => {
        shopAudio.playTap();
        this.shopTab = 'keepsakes';
        this.openModal('shop');
      });
      ksHeader.appendChild(goDecorBtn);
    }
    body.appendChild(ksHeader);

    if (gameState.story.keepsakes.length === 0) {
      const emptyKs = document.createElement('div');
      emptyKs.style.cssText = 'font-size:12px;color:var(--ink-soft);padding:4px 0;';
      emptyKs.textContent = '推进居民剧情故事即可获赠独一无二的纪念信物，解锁后还能免费摆进花店装扮小店！';
      body.appendChild(emptyKs);
    } else {
      const ksWrap = document.createElement('div');
      ksWrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;';
      for (const k of gameState.story.keepsakes) {
        const kId = k.id as KeepsakeDecorType;
        const kCfg = KEEPSAKE_DECORS[kId];
        const placed = kCfg ? gameState.isKeepsakePlaced(kId) : false;
        const chip = document.createElement('button');
        chip.className = 'keepsake-chip';
        chip.style.cursor = 'pointer';
        chip.title = `${k.desc}（点击前往装饰面板摆放）`;
        chip.innerHTML = kCfg
          ? `<img src="${kCfg.imagePath}" alt="${k.name}" style="width:24px;height:24px;object-fit:contain;" /><span>${k.name}</span><span style="font-size:11px;color:${placed ? '#4d7c0f' : '#b45309'};">${placed ? '✓已摆放' : '去装扮'}</span>`
          : `<span>${k.icon}</span><span>${k.name}</span>`;
        chip.addEventListener('click', () => {
          shopAudio.playTap();
          this.shopTab = 'keepsakes';
          this.openModal('shop');
        });
        ksWrap.appendChild(chip);
      }
      body.appendChild(ksWrap);
    }
  }

  private renderStoryEventModal(): void {
    const sess = this.storySession;
    if (!sess) {
      this.closeModal();
      return;
    }
    const ch = getChapterById(sess.chapterId);
    if (!ch) {
      this.closeModal();
      return;
    }
    const charCfg = STORY_CHARACTERS[ch.characterId];
    const affinity = gameState.story.affinities[ch.characterId] ?? 0;
    const rank = getAffinityRank(affinity);

    this.elModalTitle.textContent = `💌 ${charCfg.name} · 第${ch.chapterNum}章《${ch.title}》`;
    const body = this.elModalBody;
    body.innerHTML = '';

    const stage = document.createElement('div');
    stage.className = 'vn-stage';

    // Scene atmosphere banner
    const banner = document.createElement('div');
    banner.className = 'vn-banner';
    banner.textContent = ch.sceneBanner;
    stage.appendChild(banner);

    // If choice was resolved, show branching reaction + rewards!
    if (sess.resolvedChoice) {
      const c = sess.resolvedChoice;
      const portraitStage = document.createElement('div');
      portraitStage.className = 'vn-portrait-stage';
      portraitStage.innerHTML = `
        <img class="vn-portrait-img" src="${charCfg.imagePath}" alt="${charCfg.name}" />
        <div class="vn-dialogue-area">
          <div class="vn-speaker-tag">${c.responseSpeaker} · 【${c.branchTag}】</div>
          <div class="vn-text">${c.responseText}</div>
        </div>
      `;
      stage.appendChild(portraitStage);

      if (sess.rewardLines && sess.rewardLines.length > 0) {
        const rewRow = document.createElement('div');
        rewRow.className = 'vn-reward-row';
        rewRow.innerHTML = sess.rewardLines.map((line) => `<span class="vn-reward-chip">${line}</span>`).join('');
        stage.appendChild(rewRow);
      }

      const finishBtn = document.createElement('button');
      finishBtn.className = 'storybook-btn primary';
      finishBtn.style.width = '100%';
      finishBtn.style.fontSize = '15px';
      finishBtn.textContent = '✓ 收下心意，返回花店';
      finishBtn.addEventListener('click', () => {
        shopAudio.playTap();
        this.closeModal();
      });
      stage.appendChild(finishBtn);
      body.appendChild(stage);
      return;
    }

    // Active narrative beat
    const beat = ch.beats[Math.min(sess.beatIndex, ch.beats.length - 1)];
    const portraitStage = document.createElement('div');
    portraitStage.className = 'vn-portrait-stage';
    portraitStage.innerHTML = `
      <img class="vn-portrait-img" src="${beat.portrait}" alt="${beat.speaker}" />
      <div class="vn-dialogue-area">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
          <span class="vn-speaker-tag">${beat.speaker}</span>
          <span style="font-size:12px;font-weight:800;color:#b45309;">${rank.hearts} 羁绊 ${affinity}</span>
        </div>
        <div class="vn-text">${beat.text}</div>
      </div>
    `;
    stage.appendChild(portraitStage);

    const isLastBeat = sess.beatIndex >= ch.beats.length - 1;
    if (!isLastBeat) {
      const nextBtn = document.createElement('button');
      nextBtn.className = 'storybook-btn primary';
      nextBtn.style.width = '100%';
      nextBtn.style.fontSize = '15px';
      nextBtn.textContent = `继续对话 (${sess.beatIndex + 1}/${ch.beats.length}) ▶`;
      nextBtn.addEventListener('click', () => {
        shopAudio.playTap();
        sess.beatIndex += 1;
        this.renderStoryEventModal();
      });
      stage.appendChild(nextBtn);
    } else {
      const promptLbl = document.createElement('div');
      promptLbl.className = 'section-label';
      promptLbl.textContent = sess.replayMode
        ? '📖 回顾模式：可任选不同分支查看回应（奖励仅首次领取）'
        : '✨ 请做出你的选择（将影响好感度、奖励与剧情分支）：';
      stage.appendChild(promptLbl);

      const choicesWrap = document.createElement('div');
      choicesWrap.className = 'vn-choice-list';
      for (const choice of ch.choices) {
        const btn = document.createElement('button');
        btn.className = 'vn-choice-btn';
        btn.innerHTML = `
          <span class="vn-choice-title">${choice.label}</span>
          <span class="vn-choice-hint">${choice.hint}</span>
        `;
        btn.addEventListener('click', () => {
          shopAudio.playPerfect();
          const res = gameState.chooseStoryOption(ch.id, choice.id);
          if (res) {
            sess.resolvedChoice = res.choice;
            sess.rewardLines = sess.replayMode
              ? ['📖 回忆重温完成（首次奖励已领取）']
              : res.rewardLines;
            this.renderStoryEventModal();
          }
        });
        choicesWrap.appendChild(btn);
      }
      stage.appendChild(choicesWrap);
    }

    body.appendChild(stage);
  }

  // =========================================================
  // 6. SHOPKEEPER DRESS-UP STUDIO WITH LIVE VISUAL PREVIEW
  // =========================================================
  private triggerPreviewBounce(): void {
    this.previewBounce = 1;
  }

  private startLivePreviewLoop(canvas: HTMLCanvasElement): void {
    this.stopPreviewLoop();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = 132 * dpr;
    canvas.height = 142 * dpr;

    const renderFrame = (now: number) => {
      if (this.activeModal !== 'custom' || !this.draftShopkeeper) return;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.clearRect(0, 0, 132, 142);

        const idleBob = Math.sin(now * 0.004) * 2.0;
        if (this.previewBounce > 0.01) {
          this.previewBounce *= 0.86;
        } else {
          this.previewBounce = 0;
        }
        const bounceY = -Math.sin(this.previewBounce * Math.PI) * 8;

        drawShopkeeperAvatar(ctx, this.draftShopkeeper, 66, 136, 0.43, idleBob + bounceY);

        // Sparkle burst when switching outfits
        if (this.previewBounce > 0.15) {
          ctx.fillStyle = `rgba(245, 190, 75, ${this.previewBounce})`;
          for (let i = 0; i < 6; i++) {
            const ang = (i * Math.PI * 2) / 6 + now * 0.004;
            const r = 30 + (1 - this.previewBounce) * 22;
            ctx.beginPath();
            ctx.arc(66 + Math.cos(ang) * r, 76 + Math.sin(ang) * r, 3.2 * this.previewBounce, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
      this.previewRafId = requestAnimationFrame(renderFrame);
    };
    this.previewRafId = requestAnimationFrame(renderFrame);
  }

  private renderCustomModal(): void {
    if (!this.draftShopkeeper) {
      this.draftShopkeeper = { ...gameState.shopkeeper };
    }
    const draft = this.draftShopkeeper;

    this.elModalTitle.textContent = '🎀 主理人装扮试衣间（实时预览）';
    const body = this.elModalBody;
    body.innerHTML = '';

    // 1. LIVE VISUAL PREVIEW STAGE (Always visible at top!)
    const previewStage = document.createElement('div');
    previewStage.className = 'custom-preview-stage';

    const canvas = document.createElement('canvas');
    canvas.className = 'custom-preview-canvas';
    previewStage.appendChild(canvas);

    const side = document.createElement('div');
    side.className = 'custom-preview-side';

    const petObj = PET_OPTIONS.find((p) => p.type === draft.petType) ?? PET_OPTIONS[0];
    const hairColorObj =
      HAIR_COLORS.find((c) => c.hex.toLowerCase() === (draft.hairColor || '').toLowerCase()) ?? HAIR_COLORS[0];
    const outfitObj = OUTFIT_STYLES.find((o) => o.id === draft.outfitStyle) ?? OUTFIT_STYLES[0];
    const hatObj = HAT_OPTIONS.find((h) => h.id === draft.hatStyle) ?? HAT_OPTIONS[0];

    side.innerHTML = `
      <div class="custom-preview-nameplate" id="preview-nameplate">主理人 · ${draft.name}</div>
      <img class="custom-preview-pet" id="preview-pet-img" src="${petObj.imagePath}" alt="${petObj.name}" />
      <div class="custom-preview-meta" id="preview-meta">
        ${hairColorObj.name} · ${outfitObj.name}<br/>
        ${hatObj.name} · ${petObj.name}
      </div>
    `;

    const randBtn = document.createElement('button');
    randBtn.className = 'storybook-btn';
    randBtn.style.minHeight = '32px';
    randBtn.style.padding = '3px 10px';
    randBtn.style.fontSize = '12px';
    randBtn.textContent = '🎲 随机穿搭';
    randBtn.addEventListener('click', () => {
      shopAudio.playRibbon();
      draft.hairStyle = 'curly';
      draft.hairColor = HAIR_COLORS[Math.floor(Math.random() * HAIR_COLORS.length)].hex;
      draft.outfitStyle = OUTFIT_STYLES[Math.floor(Math.random() * OUTFIT_STYLES.length)].id;
      draft.hatStyle = HAT_OPTIONS[Math.floor(Math.random() * HAT_OPTIONS.length)].id;
      draft.accessory = ACCESSORY_OPTIONS[Math.floor(Math.random() * ACCESSORY_OPTIONS.length)].id;
      draft.petType = PET_OPTIONS[Math.floor(Math.random() * PET_OPTIONS.length)].type;
      this.triggerPreviewBounce();
      this.renderCustomModal();
    });
    side.appendChild(randBtn);
    previewStage.appendChild(side);
    body.appendChild(previewStage);

    this.startLivePreviewLoop(canvas);

    // 2. Name Input
    const nameRow = document.createElement('div');
    nameRow.style.display = 'flex';
    nameRow.style.alignItems = 'center';
    nameRow.style.gap = '8px';
    nameRow.innerHTML = `<span style="font-size:13px;font-weight:800;white-space:nowrap;">✏️ 昵称:</span>`;
    const input = document.createElement('input');
    input.className = 'name-input';
    input.maxLength = 10;
    input.value = draft.name;
    input.placeholder = '输入花店店长名字';
    input.addEventListener('input', () => {
      draft.name = input.value.trim() || '小花';
      const np = document.getElementById('preview-nameplate');
      if (np) np.textContent = `主理人 · ${draft.name}`;
    });
    nameRow.appendChild(input);
    body.appendChild(nameRow);

    // 3. Category Tabs
    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs';
    const tabDefs: Array<{ id: CustomTab; label: string }> = [
      { id: 'hair', label: '🎨 染发发色' },
      { id: 'outfit', label: '👗 围裙与连衣裙' },
      { id: 'hat', label: '👒 头饰与配饰' },
      { id: 'pet', label: '🐾 小动物伙伴' },
    ];
    for (const t of tabDefs) {
      const tb = document.createElement('button');
      tb.className = `modal-tab-btn${this.customTab === t.id ? ' active' : ''}`;
      tb.textContent = t.label;
      tb.addEventListener('click', () => {
        shopAudio.playTap();
        this.customTab = t.id;
        this.renderCustomModal();
      });
      tabs.appendChild(tb);
    }
    body.appendChild(tabs);

    // 4. Category Option Controls (all update `draft` live!)
    const optionsWrap = document.createElement('div');
    optionsWrap.style.display = 'flex';
    optionsWrap.style.flexDirection = 'column';
    optionsWrap.style.gap = '10px';

    if (this.customTab === 'hair') {
      const cSec = document.createElement('div');
      cSec.innerHTML = `<div class="section-label">选择水彩发色（保留绘本手绘笔触，点击即时预览）</div>`;
      const cGrid = document.createElement('div');
      cGrid.className = 'option-chip-grid';
      for (const c of HAIR_COLORS) {
        const btn = document.createElement('button');
        btn.className = `option-chip${draft.hairColor.toLowerCase() === c.hex.toLowerCase() ? ' active' : ''}`;
        btn.innerHTML = `<span class="outfit-dot" style="background:${c.hex}"></span><span>${c.name}</span>`;
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          draft.hairColor = c.hex;
          this.triggerPreviewBounce();
          this.renderCustomModal();
        });
        cGrid.appendChild(btn);
      }
      cSec.appendChild(cGrid);
      optionsWrap.appendChild(cSec);
    } else if (this.customTab === 'outfit') {
      const oSec = document.createElement('div');
      oSec.innerHTML = `<div class="section-label">选择围裙与连衣裙款式（点击即时试穿）</div>`;
      const oGrid = document.createElement('div');
      oGrid.className = 'option-chip-grid';
      oGrid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(150px, 1fr))';
      for (const o of OUTFIT_STYLES) {
        const btn = document.createElement('button');
        btn.className = `option-chip${draft.outfitStyle === o.id ? ' active' : ''}`;
        btn.style.flexDirection = 'column';
        btn.style.padding = '8px';
        btn.innerHTML = `
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="outfit-dot-pair">
              <span class="outfit-dot" style="background:${o.dressColor}"></span>
              <span class="outfit-dot" style="background:${o.apronColor}"></span>
            </span>
            <span>${o.name}</span>
          </div>
          <span style="font-size:11px;font-weight:600;color:var(--ink-soft);">${o.desc}</span>
        `;
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          draft.outfitStyle = o.id;
          this.triggerPreviewBounce();
          this.renderCustomModal();
        });
        oGrid.appendChild(btn);
      }
      oSec.appendChild(oGrid);
      optionsWrap.appendChild(oSec);
    } else if (this.customTab === 'hat') {
      const hatSec = document.createElement('div');
      hatSec.innerHTML = `<div class="section-label">👒 帽子与发卡</div>`;
      const hatGrid = document.createElement('div');
      hatGrid.className = 'option-chip-grid';
      for (const h of HAT_OPTIONS) {
        const btn = document.createElement('button');
        btn.className = `option-chip${draft.hatStyle === h.id ? ' active' : ''}`;
        const spec = HAT_SPRITE_SPECS[h.id];
        if (spec) {
          btn.innerHTML = `<img class="option-chip-thumb" src="${spec.path}" alt="${h.name}" /><span>${h.name}</span>`;
        } else {
          btn.textContent = `${h.icon} ${h.name}`;
        }
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          draft.hatStyle = h.id;
          this.triggerPreviewBounce();
          this.renderCustomModal();
        });
        hatGrid.appendChild(btn);
      }
      hatSec.appendChild(hatGrid);
      optionsWrap.appendChild(hatSec);

      const accSec = document.createElement('div');
      accSec.innerHTML = `<div class="section-label">✨ 面部与随身配饰</div>`;
      const accGrid = document.createElement('div');
      accGrid.className = 'option-chip-grid';
      for (const a of ACCESSORY_OPTIONS) {
        const btn = document.createElement('button');
        btn.className = `option-chip${draft.accessory === a.id ? ' active' : ''}`;
        const spec = FACE_ACCESSORY_SPRITE_SPECS[a.id];
        if (spec) {
          btn.innerHTML = `<img class="option-chip-thumb" src="${spec.path}" alt="${a.name}" /><span>${a.name}</span>`;
        } else {
          btn.textContent = `${a.icon} ${a.name}`;
        }
        btn.addEventListener('click', () => {
          shopAudio.playTap();
          draft.accessory = a.id;
          this.triggerPreviewBounce();
          this.renderCustomModal();
        });
        accGrid.appendChild(btn);
      }
      accSec.appendChild(accGrid);
      optionsWrap.appendChild(accSec);
    } else if (this.customTab === 'pet') {
      const petSec = document.createElement('div');
      petSec.innerHTML = `<div class="section-label">🐾 选择陪伴你的小动物伙伴（共 5 只）</div>`;
      const petGrid = document.createElement('div');
      petGrid.className = 'card-grid';
      for (const p of PET_OPTIONS) {
        const card = document.createElement('div');
        card.className = 'item-card';
        card.style.cursor = 'pointer';
        if (draft.petType === p.type) {
          card.style.background = '#dff0d0';
          card.style.boxShadow = '0 2px 0 var(--ink)';
        }
        card.innerHTML = `
          <img src="${p.imagePath}" alt="${p.name}" />
          <div class="item-card-title">${p.name}</div>
          <div class="item-card-desc">${p.desc}</div>
        `;
        card.addEventListener('click', () => {
          shopAudio.playTap();
          draft.petType = p.type;
          this.triggerPreviewBounce();
          this.renderCustomModal();
        });
        petGrid.appendChild(card);
      }
      petSec.appendChild(petGrid);
      optionsWrap.appendChild(petSec);
    }

    body.appendChild(optionsWrap);

    // 5. Confirm / Cancel Action Row (changes are only saved on confirm!)
    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.gap = '10px';
    footer.style.marginTop = '4px';

    const cancelBtn = document.createElement('button');
    cancelBtn.className = 'storybook-btn';
    cancelBtn.style.flex = '1';
    cancelBtn.textContent = '取消更改';
    cancelBtn.addEventListener('click', () => {
      shopAudio.playTap();
      this.closeModal();
    });

    const saveBtn = document.createElement('button');
    saveBtn.className = 'storybook-btn primary';
    saveBtn.style.flex = '2';
    saveBtn.textContent = gameState.screen === 'title' ? '🌸 确认装扮并开始营业' : '✓ 确认保存装扮';
    saveBtn.addEventListener('click', () => {
      shopAudio.playPerfect();
      gameState.updateShopkeeper({ ...draft });
      gameState.toast(`🎀 已换上新装扮！主理人「${draft.name}」闪亮登场～`);
      this.closeModal();
      if (gameState.screen === 'title') {
        gameState.startGame();
      }
    });

    footer.append(cancelBtn, saveBtn);
    body.appendChild(footer);
  }

  // =========================================================
  // 7. SHOP MANUAL / GUIDEBOOK MODAL
  // =========================================================
  private renderManualModal(): void {
    this.elModalTitle.textContent = '📜 花店说明书 · 店长手册';
    const body = this.elModalBody;
    body.innerHTML = '';

    const tabs = document.createElement('div');
    tabs.className = 'modal-tabs';
    const tabDefs: Array<{ id: ManualTab; label: string }> = [
      { id: 'hours', label: '🕰️ 营业时间' },
      { id: 'grow', label: '🌱 种植培育' },
      { id: 'craft', label: '💐 花束连击' },
      { id: 'stamina', label: '🧪 体力药水' },
      { id: 'decor', label: '🏡 装饰升级' },
    ];
    for (const t of tabDefs) {
      const tb = document.createElement('button');
      tb.className = `modal-tab-btn${this.manualTab === t.id ? ' active' : ''}`;
      tb.textContent = t.label;
      tb.addEventListener('click', () => {
        shopAudio.playTap();
        this.manualTab = t.id;
        this.renderManualModal();
      });
      tabs.appendChild(tb);
    }
    body.appendChild(tabs);

    const content = document.createElement('div');
    content.style.display = 'flex';
    content.style.flexDirection = 'column';
    content.style.gap = '10px';

    if (this.manualTab === 'hours') {
      content.innerHTML = `
        <div class="manual-banner">
          <div style="font-weight:800;font-size:14px;">🏡 《花瓣与陶盆》每日营业时刻表</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <span class="manual-time-chip">🌅 开门 08:00</span>
            <span class="manual-time-chip">🌇 停客 18:50</span>
            <span class="manual-time-chip">🌙 打烊 20:00</span>
          </div>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>🌙</span><span>打烊与「最后一单」必做规则</span></div>
          <ul class="manual-list">
            <li><b>自然日夜循环</b>：每天从 <b>08:00</b> 营业至 <b>20:00</b>（现实约 2 分 30 秒），光线会随清晨 🌅、晴昼 ☀️、黄昏 🌇 与夜幕 🌙 自然变化。</li>
            <li><b>停止接单时间</b>：约 <b>18:50</b> 起门口挂上休息牌，不再有新客人进店。</li>
            <li><b>最后一单才能下班</b>：到达 <b>20:00</b> 打烊时间时，若店内仍有等候中的客人，花店会进入<b>「🌙 营业加时 · 最后一单」</b>状态——必须完成剩余客人的订单（或等客人耐心耗尽离开）才能正式下班结算！</li>
            <li><b>准时打烊</b>：若 20:00 时店内已无客人，则会直接进入今日营业结算。</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>⏸</span><span>随时暂停与自动暂停</span></div>
          <ul class="manual-list">
            <li><b>手动暂停</b>：点击顶部时钟旁的<b>「⏸ 暂停」</b>按钮（或按快捷键 <b>P</b>），可随时暂停时间流逝、鲜花成长、客人到访与耐心消耗、小店员与小宠物移动，再次点击<b>「▶ 继续」</b>恢复。</li>
            <li><b>使用功能自动暂停</b>：打开说明书、图鉴、装扮试衣间、店铺升级、药水、花束工坊、每日目标或进入家具摆放模式时，游戏会自动暂停，关闭界面后自动恢复（若已开启手动暂停则保持暂停）。</li>
            <li><b>暂停期间规则</b>：暂停期间无法对花盆进行种植、浇水、施肥或采收，鲜花也会暂停生长；但仍可自由使用花束工坊、图鉴、试衣间、店铺、说明书、家具摆放与缩放拖动视角。</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>🚪</span><span>主动打烊与提前休息</span></div>
          <ul class="manual-list">
            <li><b>提前打烊</b>：平时点击左下角「🚪 打烊休息」可提前结束营业（处于「最后一单」加时状态时需先招待完客人）。</li>
            <li><b>体力耗尽强制打烊</b>：若店员体力归零，无论是否还有客人都会强制提前关门休息。</li>
            <li><b>次日晨露加成</b>：每天清晨开门时，体力自动回满、每日目标刷新，未盛开的花盆还会获得 <b>+20%</b> 晨露成长进度。</li>
          </ul>
        </div>
      `;
    } else if (this.manualTab === 'grow') {
      const recipesHtml = BREEDING_RECIPES.map((r) => {
        const res = FLOWERS[r.result];
        const p1 = FLOWERS[r.parents[0]];
        const p2 = FLOWERS[r.parents[1]];
        const rCfg = RARITY_CONFIG[res.rarity];
        return `
          <div class="manual-recipe-pill">
            <img src="${res.imagePath}" alt="${res.name}" />
            <div>
              <div style="color:${rCfg.color};">${rCfg.icon} ${res.name}（${res.baseValue}🪙）</div>
              <div style="color:var(--ink-soft);font-size:11px;">相邻培育：${p1.name} + ${p2.name}</div>
            </div>
          </div>
        `;
      }).join('');

      content.innerHTML = `
        <div class="manual-card">
          <div class="manual-card-title"><span>🌱</span><span>基础种植与两种照料方式</span></div>
          <ul class="manual-list">
            <li><b>种植流程</b>：在上方选种条选择种子 → 点击空陶盆种下 → 点击幼苗/花苞浇水 → 盛开后点击收获入篮。</li>
            <li><b>🌸 细心照料</b>（在「📖 图鉴」切换）：更省体力（种花 -3 / 浇水 -4），收获有 <b>25%</b> 概率双倍掉落，稀有变异率额外 <b>+12%</b>。</li>
            <li><b>💧 快速浇灌</b>（在「📖 图鉴」切换）：略耗体力（种花 -4 / 浇水 -6），鲜花自然成长与每次浇水进度大幅加快。</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>🌟</span><span>19 种花卉图鉴与杂交培育</span></div>
          <ul class="manual-list">
            <li><b>四大稀有度</b>：常见（8种）· 珍稀（3种）· 稀有（6种）· 传说（2种），收集 5/9/13/16/19 种均可领取里程碑大奖。</li>
            <li><b>相邻杂交</b>：把对应的两种常见花种在<b>相邻花盆</b>里，盛开时即有概率触发杂交变异！</li>
            <li><b>✨ 魔法培育肥（25🪙）</b>：点击选种条左侧「培育肥」并撒在成长中的花盆上，成长速度 <b>×1.35</b>，且大幅提高变异概率。</li>
            <li><b>直接种植杂交花</b>：在「🏡 店铺 → 店铺升级」解锁<b>「稀有育种温室 Lv.1」</b>后，已发现的珍稀/稀有/传说花可直接选种种植。</li>
          </ul>
          <div class="manual-recipe-grid">${recipesHtml}</div>
        </div>
      `;
    } else if (this.manualTab === 'craft') {
      content.innerHTML = `
        <div class="manual-card">
          <div class="manual-card-title"><span>🎀</span><span>花束包扎、招牌配方与品质加成</span></div>
          <ul class="manual-list">
            <li>在「💐 花束工坊」挑选 <b>1~3 支</b>鲜花与包装纸，凑出<b>招牌花束配方</b>可获 <b>+16%~+30%</b> 额外售价加成并收录进图鉴！</li>
            <li>依次完成 <b>① 按编号顺序排列花材 → ② 折叠包装纸 → ③ 系紧蝴蝶结</b>；指针停在<b>🟡 金色中心</b>为完美，<b>🟢 绿色区域</b>为精致。</li>
            <li><b>🌿 普通</b>（×1.00）· <b>✨ 精致</b>（×1.28 · 小费+15%）· <b>👑 完美</b>（×1.55 · 小费+30%）。</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>⏳</span><span>差异化客人耐心、连击与小镇剧情</span></div>
          <ul class="manual-list">
            <li><b>⏳ 急性子客人</b>（如信使阿风、甜点师阿麦、舞台总监薇薇安）：耐心只有正常的 <b>64%~74%</b> 且消耗更快，但在耐心 ≥ 50% 时迅速交付可获得 <b>+26%~+38%</b> 高额速达赏金！</li>
            <li><b>🍃 慢条斯理客人</b>（如桂花婆婆、画家苏禾、星语旅人诺亚）：耐心长达 <b>138%~158%</b>，从容不迫，还常带来专属剧情与故事委托！</li>
            <li><b>💌 小镇故事日志</b>：达成条件或招待剧情角色将触发多分支互动剧情（剧情期间时间自动暂停），不同选择会影响好感度、剧情路线、专属委托与纪念信物！</li>
            <li><b>🔥 连击加成</b>：连续交付完全匹配的花束累积连击，最高额外 <b>+60%</b> 收入。</li>
          </ul>
          <div class="manual-note">💡 提示：优先招待头顶标有「⏳ 急性子」的客人，既能保住连击，又能赚取丰厚速达小费！</div>
        </div>
      `;
    } else if (this.manualTab === 'stamina') {
      content.innerHTML = `
        <div class="manual-card">
          <div class="manual-card-title"><span>❤️</span><span>体力消耗与疲劳提醒</span></div>
          <ul class="manual-list">
            <li><b>日常消耗</b>：种花 <b>3~4</b> 点 · 浇水 <b>4~6</b> 点 · 收获 <b>2</b> 点 · 包扎花束 <b>6</b> 点 · 交付订单 <b>4</b> 点。</li>
            <li><b>低体力预警</b>：体力 <b>≤ 25</b> 时顶部体力条会闪烁提醒；体力 <b>≤ 15</b> 时进入疲惫状态，浇水成长效率降低至 65%。</li>
            <li><b>体力归零</b>：店员力竭会导致小店<b>强制提前打烊</b>，请留意及时补充体力！</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>🧪</span><span>魔法药水与夜间省力秘诀</span></div>
          <ul class="manual-list">
            <li><b>🍯 蜂蜜魔法药水（35🪙）</b>：可在「🧪 药水」购买并存入背包，随时饮用恢复 <b>48 点体力</b>。</li>
            <li><b>✨ 星光精力药水（60🪙）</b>：购买后立即饮用，<b>回满全部体力</b>并让全店鲜花在 <b>35 秒内</b>以 1.85 倍速绽放！</li>
            <li><b>💡 暖光落地灯</b>：在店铺中摆放落地灯后，傍晚（16:40 后）所有操作的体力消耗减少 <b>1 点</b>。</li>
            <li><b>提升上限</b>：花店升级（Lv. 提升）每次 +10 上限，升级「☕ 元气茶歇角」也可永久提高体力上限。</li>
          </ul>
        </div>
      `;
    } else if (this.manualTab === 'decor') {
      content.innerHTML = `
        <div class="manual-card">
          <div class="manual-card-title"><span>🪴</span><span>网格对齐、自由拖动与故事信物</span></div>
          <ul class="manual-list">
            <li>进入「🏡 装饰 → 家具与花盆」或「🎁 故事信物」，点击<b>「✋ 开始拖动摆放」</b>即可自由挪动任意陶土花盆、家具与故事信物。</li>
            <li>摆放模式下可随时点击顶部按钮，在<b>「📐 网格对齐」</b>（等距整齐吸附）与<b>「✋ 自由拖动」</b>（随心精细微调）之间自由切换，整个木地板区域（包含前缘展示区）均可摆放。</li>
            <li><b>🎁 故事信物装扮</b>：推进小镇故事获赠的纪念信物解锁后可免费摆进花店，不仅展现温暖手绘造型，还能叠加魅力售价加成（星纹黄铜提灯还能在傍晚发光省体力）！</li>
            <li><b>装饰魅力加成</b>：拼布暖毯（+5%）、圆木茶桌（+8%）、暖光落地灯（+10% · 夜间省体力）、木质双层花架（+12% · 更易吸引稀客），与故事信物最高可叠加 <b>+80%</b> 售价加成！</li>
          </ul>
        </div>

        <div class="manual-card">
          <div class="manual-card-title"><span>⬆️</span><span>店铺升级、每日目标与图鉴奖励</span></div>
          <ul class="manual-list">
            <li><b>五大升级项目</b>：扩建花架空间（最多 16 盆）、精品花艺招牌（售价最高 +55%）、元气茶歇角（提升体力上限）、温润花房喷雾（提升客人耐心与花朵成长）、稀有育种温室（解锁稀有直种与高变异率）。</li>
            <li><b>🎯 每日目标</b>：每天刷新 3 项经营小目标，达成后记得前往「目标」手动领取金币、培育肥或药水奖励。</li>
            <li><b>📖 鲜花图鉴</b>：集满 5 / 7 / 9 种花卉可分别领取阶段里程碑大奖！</li>
          </ul>
        </div>
      `;
    }

    body.appendChild(content);

    const footer = document.createElement('div');
    footer.style.display = 'flex';
    footer.style.justifyContent = 'flex-end';
    footer.style.marginTop = '2px';
    const okBtn = document.createElement('button');
    okBtn.className = 'storybook-btn primary';
    okBtn.style.minWidth = '130px';
    okBtn.textContent = '✓ 我明白了';
    okBtn.addEventListener('click', () => {
      shopAudio.playTap();
      this.closeModal();
    });
    footer.appendChild(okBtn);
    body.appendChild(footer);
  }

  // =========================================================
  // 8. END-OF-DAY RECEIPT MODAL (打烊小票)
  // =========================================================
  private renderDaySummaryModal(summary: DaySummary | null): void {
    const s: DaySummary = summary ?? {
      day: gameState.day,
      shopkeeperName: gameState.shopkeeper.name,
      closingTimeText: '20:00',
      closingTag: '正常打烊',
      coinsEarned: gameState.dayCoinsEarned,
      bonusCoinsEarned: gameState.dayBonusCoinsEarned,
      bouquetsSold: gameState.dayBouquetsSold,
      customersServed: gameState.dayCustomersServed,
      perfectCrafted: gameState.dayPerfectCrafted,
      maxCombo: gameState.maxComboToday,
      flowersHarvested: gameState.dayFlowersHarvested,
      rareHarvested: gameState.dayRareHarvested,
      newFlowersDiscovered: [...gameState.dayNewFlowersDiscovered],
      goalsCompleted: gameState.dailyGoals.filter((g) => g.progress >= g.target).length,
      goalsTotal: gameState.dailyGoals.length,
      totalCoins: gameState.coins,
      shopLevel: gameState.level,
      charmBonusPct: gameState.getCharmBonusPct() + gameState.getUpgradePriceBonusPct(),
      earlyClose: false,
      reason: '夜幕降临，温暖的小花店圆满结束今日营业！',
    };

    this.elModalTitle.textContent = '今日打烊小票';
    const body = this.elModalBody;
    body.innerHTML = '';

    const isExhausted = s.closingTag === '体力耗尽提前打烊';
    const isEarly = s.earlyClose || s.closingTag !== '正常打烊';
    const statusClass = isExhausted ? 'exhausted' : isEarly ? 'early' : 'normal';
    const statusIcon = isExhausted ? '⚡' : isEarly ? '🚪' : '🌙';

    const achievedGoodDay = !isExhausted && (s.bouquetsSold >= 2 || s.coinsEarned >= 80 || s.goalsCompleted >= 1);
    const stampText = achievedGoodDay ? '✿ 今日营业达成' : isExhausted ? '明日继续加油' : '✿ 温馨打烊';
    const stampClass = achievedGoodDay ? 'receipt-stamp achieved' : 'receipt-stamp';

    // Sublines for richer itemized details
    const perfParts: string[] = [];
    if (s.maxCombo >= 2) perfParts.push(`🔥 最高连击 ×${s.maxCombo}`);
    if (s.perfectCrafted > 0) perfParts.push(`👑 完美花束 ${s.perfectCrafted} 束`);
    const customerSubHtml =
      perfParts.length > 0 ? `<div class="receipt-subline">${perfParts.join(' · ')}</div>` : '';

    const bonusSubHtml =
      s.bonusCoinsEarned > 0
        ? `<div class="receipt-subline">含小费、连击与魅力/品质加成约 +${s.bonusCoinsEarned} 金币</div>`
        : '';

    const harvestChips: string[] = [];
    if (s.rareHarvested > 0) {
      harvestChips.push(`<span class="receipt-highlight-chip">🌟 稀有品种 ×${s.rareHarvested}</span>`);
    }
    if (s.newFlowersDiscovered.length > 0) {
      const names = s.newFlowersDiscovered.map((fid) => FLOWERS[fid]?.name ?? fid).join('、');
      harvestChips.push(`<span class="receipt-highlight-chip new-unlock">📖 新解锁：${names}</span>`);
    }
    const harvestHighlightHtml =
      harvestChips.length > 0 ? `<div class="receipt-highlight-row">${harvestChips.join('')}</div>` : '';

    const serialNo = String(s.day).padStart(4, '0');
    const paper = document.createElement('div');
    paper.className = 'receipt-paper';
    paper.setAttribute('role', 'region');
    paper.setAttribute('aria-label', '今日打烊小票');

    paper.innerHTML = `
      <div class="receipt-head">
        <div class="receipt-ornament">✿ ┈┈┈┈┈┈┈┈┈┈ ✿</div>
        <h2 class="receipt-shop-title">花瓣与陶盆 · 营业小票</h2>
        <div class="receipt-meta">
          <span>📅 第 ${s.day} 天</span>
          <span>·</span>
          <span>🎀 主理人：${s.shopkeeperName}</span>
          <span>·</span>
          <span>🕰️ ${s.closingTimeText}</span>
        </div>
        <div class="receipt-status-pill ${statusClass}">${statusIcon} ${s.closingTag}</div>
        <div class="receipt-reason">${s.reason}</div>
      </div>

      <hr class="receipt-divider" />

      <div class="receipt-body-wrap">
        <div class="receipt-items">
          <div class="receipt-item-block">
            <div class="receipt-row">
              <span class="receipt-label">👥 今日接待客人</span>
              <span class="receipt-dots"></span>
              <span class="receipt-val">${s.customersServed} 位</span>
            </div>
            ${customerSubHtml}
          </div>

          <div class="receipt-item-block">
            <div class="receipt-row">
              <span class="receipt-label">💐 售出花束数量</span>
              <span class="receipt-dots"></span>
              <span class="receipt-val">${s.bouquetsSold} 束</span>
            </div>
          </div>

          <div class="receipt-item-block">
            <div class="receipt-row">
              <span class="receipt-label">🪙 今日营业收入</span>
              <span class="receipt-dots"></span>
              <span class="receipt-val gold">+${s.coinsEarned} 金币</span>
            </div>
            ${bonusSubHtml}
          </div>

          <div class="receipt-item-block">
            <div class="receipt-row">
              <span class="receipt-label">🌱 采收培育鲜花</span>
              <span class="receipt-dots"></span>
              <span class="receipt-val">${s.flowersHarvested} 朵</span>
            </div>
            ${harvestHighlightHtml}
          </div>

          <div class="receipt-item-block">
            <div class="receipt-row">
              <span class="receipt-label">🎯 每日目标完成</span>
              <span class="receipt-dots"></span>
              <span class="receipt-val">${s.goalsCompleted} / ${s.goalsTotal} 项</span>
            </div>
          </div>
        </div>

        <hr class="receipt-divider" />

        <div class="receipt-total-box">
          <div class="receipt-row">
            <span class="receipt-label">💰 当前总金币</span>
            <span class="receipt-dots"></span>
            <span class="receipt-val gold">${s.totalCoins} 🪙</span>
          </div>
          <div class="receipt-row">
            <span class="receipt-label">🏡 店铺等级与魅力</span>
            <span class="receipt-dots"></span>
            <span class="receipt-val">Lv.${s.shopLevel} · 魅力 +${s.charmBonusPct}%</span>
          </div>
        </div>
      </div>

      <div class="receipt-footer-row">
        <div class="receipt-footer-note">
          <span>感谢每一朵用心照料的花，晚安好梦～ 🌙</span>
          <span class="receipt-barcode">||| || |||| | ||| || |||| · NO.${serialNo}</span>
        </div>
        <div class="${stampClass}">${stampText}</div>
      </div>
    `;

    const actions = document.createElement('div');
    actions.className = 'receipt-actions';

    const nextBtn = document.createElement('button');
    nextBtn.id = 'btn-receipt-next-day';
    nextBtn.className = 'storybook-btn primary';
    nextBtn.textContent = `🌅 开始新的一天（第 ${s.day + 1} 天）`;
    nextBtn.addEventListener('click', () => {
      this.closeModal();
      gameState.startNextDay();
    });

    const saveRestBtn = document.createElement('button');
    saveRestBtn.id = 'btn-receipt-save-rest';
    saveRestBtn.className = 'storybook-btn warm';
    saveRestBtn.textContent = '💾 保存记录，下次来玩';
    saveRestBtn.addEventListener('click', () => {
      saveRestBtn.disabled = true;
      nextBtn.disabled = true;
      saveRestBtn.textContent = '💾 正在保存记录...';
      void gameState.saveAndRestForNextTime();
    });

    actions.append(nextBtn, saveRestBtn);
    paper.appendChild(actions);
    body.appendChild(paper);
  }
}
