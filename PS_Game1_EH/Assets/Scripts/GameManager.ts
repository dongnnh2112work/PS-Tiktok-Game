
@component()
export class GameManager extends APJS.BasicScriptComponent {
  @serializeProperty
  @tooltip('Force KEYWORD + fixed T/S/M for phone QA')
  public useTestConfig: boolean = true;

  @serializeProperty
  @tooltip('Allow timed play only after mic/keyword unavailable')
  public allowTimedFallback: boolean = true;

  @serializeProperty
  @tooltip('Never show technical debug overlay on camera')
  public showDebugOverlay: boolean = false;

  @serializeProperty texPending!: APJS.Texture;
  @serializeProperty texActive!: APJS.Texture;
  @serializeProperty texDone!: APJS.Texture;

  @serializeProperty readyScreen!: APJS.SceneObject;
  @serializeProperty playScreen!: APJS.SceneObject;
  @serializeProperty resultScreen!: APJS.SceneObject;
  @serializeProperty titleText!: APJS.SceneObject;
  @serializeProperty startButton!: APJS.SceneObject;
  @serializeProperty modeLabel!: APJS.SceneObject;
  @serializeProperty timerText!: APJS.SceneObject;
  @serializeProperty promptLetter!: APJS.SceneObject;
  @serializeProperty marker0!: APJS.SceneObject;
  @serializeProperty marker1!: APJS.SceneObject;
  @serializeProperty marker2!: APJS.SceneObject;
  @serializeProperty markerLetter0!: APJS.SceneObject;
  @serializeProperty markerLetter1!: APJS.SceneObject;
  @serializeProperty markerLetter2!: APJS.SceneObject;
  @serializeProperty tooth!: APJS.SceneObject;
  @serializeProperty resultLabel!: APJS.SceneObject;
  @serializeProperty replayButton!: APJS.SceneObject;
  @serializeProperty debugText!: APJS.SceneObject;
  @serializeProperty expectHint!: APJS.SceneObject;
  @serializeProperty heardPopup!: APJS.SceneObject;
  @serializeProperty hatRoot!: APJS.SceneObject;
  @serializeProperty envelope0!: APJS.SceneObject;
  @serializeProperty envelope1!: APJS.SceneObject;
  @serializeProperty envelope2!: APJS.SceneObject;
  @serializeProperty envelope3!: APJS.SceneObject;
  @serializeProperty envelope4!: APJS.SceneObject;
  @serializeProperty envelope5!: APJS.SceneObject;

  private readonly durationSec = 15;
  private readonly roundSec = 5;
  private readonly keywords: Record<string, string[]> = {
    P: ['phát', 'phúc', 'phú'],
    S: ['sức', 'sung', 'sống'],
    T: ['tài', 'tết', 'tiền', 'tấn'],
    A: ['an'],
    M: ['may', 'mạnh', 'mừng'],
  };
  private readonly markerYs = [164, -7, -177];
  private readonly toothX = -174;

  private state: 'READY' | 'PLAY' | 'RESULT' = 'READY';
  private mode: 'TIMED' | 'KEYWORD' = 'KEYWORD';
  private letters: string[] = ['T', 'S', 'M'];
  private matches = [false, false, false];
  private elapsed = 0;
  private sessionId = 0;
  private roundId = -1;
  private listenToken = 0;
  private roundStartMs = 0;
  private roundEndMs = 0;
  private touchLocked = false;
  private keywordDetector: APJS.KeywordDetector | null = null;
  private volumeDetector: APJS.VolumeDetector | null = null;
  private keywordReady = false;
  private micDenied = false;
  private timedNoticeShown = false;
  private playClockMs = 0;
  private volumeBaseline = 0;
  private volumeSamples = 0;
  private volumeSum = 0;
  private volSampleAcc = 0;
  private lastVol = 0;
  private lastEnvelopeAt = -1;
  private envelopeIdx = 0;
  private envelopeLife = [0, 0, 0, 0, 0, 0];
  private pulseT = 1;
  private toothFromY = -7;
  private toothToY = -7;
  private toothAnim = 1;
  private popupLife = 0;
  private popupHideAt = 0;
  private popupScaleT = 1;
  private popupBaseW = 560;
  private popupBaseH = 90;
  private lastWord = '';
  private lastWordMs = -Infinity;
  private roundPassed = false;
  private wordToLetter: Map<string, string> = new Map();
  private markerImgs: Array<APJS.Image | null> = [null, null, null];
  private envelopes: APJS.SceneObject[] = [];
  private lastShownSec = -1;
  private statusIdle = true;

  private onKeywordHit = (event: APJS.IEvent) => {
    const nowMs = this.playClockMs;
    const token = this.listenToken;
    const raw = event.args && event.args[0] ? event.args[0] : null;
    const fb = this.applyDetected(token, raw, nowMs);
    if (!fb) return;
    this.commitFeedback(fb);
  };

  private onTouch = (event: APJS.IEvent) => {
    const touch = event.args[0] as APJS.TouchData;
    if (touch.phase !== APJS.TouchPhase.Began) return;
    if (this.touchLocked) return;
    const p = touch.position;
    if (this.state === 'READY') {
      if (p.y > 0.70 && p.y < 0.86) this.onStartPressed();
    } else if (this.state === 'RESULT') {
      if (p.y > 0.70 && p.y < 0.86) this.resetToReady();
    }
  };

  private onRecordStart = () => {
    this.resetToReady();
  };

  onInit(): void {
    this.rebuildWordIndex();
    try {
      const kb = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Keyword) as APJS.KeywordDetectorBuilder | null;
      if (kb) {
        kb.setDetectorSource(APJS.AudioSourceType.Microphone, null);
        this.keywordDetector = kb.build();
      }
      if (this.keywordDetector) {
        this.keywordDetector.enabled = false;
        this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
        this.keywordReady = true;
        console.log('[Game] mode_reason=keyword_detector_built');
      } else {
        this.keywordReady = false;
        console.log('[Game] mode_reason=keyword_build_null');
      }
    } catch (e) {
      this.keywordReady = false;
      console.log('[Game] mode_reason=keyword_error ' + String(e));
    }
    try {
      const vb = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Volume) as APJS.VolumeDetectorBuilder | null;
      if (vb) {
        vb.setDetectorSource(APJS.AudioSourceType.Microphone, null);
        this.volumeDetector = vb.build();
      }
      if (this.volumeDetector) this.volumeDetector.enabled = false;
    } catch (e) {
      console.log('[Game] volume unavailable ' + String(e));
    }
  }

  onStart(): void {
    this.markerImgs = [
      this.marker0 ? (this.marker0.getComponent('Image') as APJS.Image) : null,
      this.marker1 ? (this.marker1.getComponent('Image') as APJS.Image) : null,
      this.marker2 ? (this.marker2.getComponent('Image') as APJS.Image) : null,
    ];
    this.envelopes = [this.envelope0, this.envelope1, this.envelope2, this.envelope3, this.envelope4, this.envelope5].filter(Boolean);
    for (const e of this.envelopes) e.setEnabledInHierarchy(false);
    this.hideDebug();
    if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(false);
    APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
    APJS.EventManager.getGlobalEmitter().on(APJS.EventType.RecordStart, this.onRecordStart);
    this.applyStartupMode();
    this.resetToReady();
    console.log('[Game] boot mode=' + this.mode + ' test=' + this.useTestConfig + ' keywordReady=' + this.keywordReady);
  }

  onUpdate(dt: number): void {
    if (this.volumeDetector && this.volumeDetector.enabled) {
      this.volSampleAcc += dt;
      if (this.volSampleAcc >= 0.05) {
        this.volSampleAcc = 0;
        const v = this.volumeDetector.getResult();
        if (typeof v === 'number' && v >= 0) {
          this.lastVol = v;
          if (this.state === 'READY') {
            this.volumeSum += v;
            this.volumeSamples += 1;
            this.volumeBaseline = this.volumeSum / this.volumeSamples;
          }
        }
      }
    }

    if (this.popupLife > 0) {
      this.popupLife -= dt;
      this.popupScaleT += dt;
      this.updatePopupScale();
      if (this.playClockMs >= this.popupHideAt || this.popupLife <= 0) {
        this.popupLife = 0;
        if (this.roundPassed) {
          if (this.expectHint) this.expectHint.setEnabledInHierarchy(false);
          if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(false);
        } else if (this.state === 'PLAY' && this.mode === 'KEYWORD') {
          this.setListeningStatus();
        } else if (this.heardPopup) {
          this.heardPopup.setEnabledInHierarchy(false);
        }
      }
    }

    if (this.state === 'PLAY') {
      this.elapsed += dt;
      this.playClockMs += dt * 1000;
      if (this.elapsed >= this.durationSec) {
        this.showResult();
        return;
      }
      const ri = this.currentRound();
      if (ri !== this.roundId && ri >= 0 && ri < 3) this.enterRound(ri);
      this.updateTimer();
      this.updateTooth(dt);
      this.updatePulse(dt);
      this.updateEnvelopes(dt);
      this.maybeSpawnEnvelope();
    }
  }

  onDestroy(): void {
    APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
    APJS.EventManager.getGlobalEmitter().off(APJS.EventType.RecordStart, this.onRecordStart);
    if (this.keywordDetector) {
      this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
    }
  }

  private applyStartupMode(): void {
    if (this.useTestConfig) {
      this.mode = 'KEYWORD';
      this.letters = ['T', 'S', 'M'];
      console.log('[Game] mode_reason=useTestConfig_force_KEYWORD_TSM');
      return;
    }
    if (this.keywordReady) {
      this.mode = 'KEYWORD';
      console.log('[Game] mode_reason=keyword_ready_default');
    } else if (this.allowTimedFallback) {
      this.mode = 'TIMED';
      console.log('[Game] mode_reason=fallback_timed_no_keyword_api');
    } else {
      this.mode = 'KEYWORD';
      console.log('[Game] mode_reason=keyword_required_but_unavailable');
    }
  }

  private onStartPressed(): void {
    if (this.useTestConfig || this.mode === 'KEYWORD') {
      if (!this.keywordReady) {
        this.setText(this.modeLabel, 'Đang chuẩn bị mic…');
        console.log('[Game] start_blocked mode_reason=keyword_not_ready');
        if (this.allowTimedFallback) {
          this.mode = 'TIMED';
          if (!this.timedNoticeShown) {
            this.setText(this.modeLabel, 'Chơi theo giờ, không chấm giọng nói');
            this.timedNoticeShown = true;
          }
          this.beginPlay();
        }
        return;
      }
    }
    this.beginPlay();
  }

  private beginPlay(): void {
    this.touchLocked = true;
    this.sessionId += 1;
    this.elapsed = 0;
    this.playClockMs = 0;
    this.matches = [false, false, false];
    this.roundId = -1;
    this.listenToken += 1;
    this.lastWord = '';
    this.lastWordMs = -Infinity;
    this.lastEnvelopeAt = -1;
    this.lastShownSec = -1;
    this.popupLife = 0;

    if (this.useTestConfig) this.letters = ['T', 'S', 'M'];
    else if (this.mode === 'TIMED') this.letters = this.shuffleTake(Object.keys(this.keywords), 3);
    else this.letters = this.shuffleTake(Object.keys(this.keywords), 3);

    if (this.volumeSamples > 5) this.volumeBaseline = this.volumeSum / this.volumeSamples;
    this.armKeywordsForRun();
    if (this.volumeDetector) this.volumeDetector.enabled = true;

    this.showScreen('PLAY');
    this.state = 'PLAY';
    this.enterRound(0);
    this.touchLocked = false;
    console.log('[Game] PLAY session=' + this.sessionId + ' mode=' + this.mode + ' letters=' + this.letters.join(',') + ' keywordOn=' + !!(this.keywordDetector && this.keywordDetector.enabled));
  }

  private armKeywordsForRun(): void {
    if (!this.keywordDetector) return;
    const all: string[] = [];
    for (let i = 0; i < this.letters.length; i++) {
      const list = this.keywords[this.letters[i]] || [];
      for (let j = 0; j < list.length; j++) {
        if (all.indexOf(list[j]) < 0) all.push(list[j]);
      }
    }
    // Single detector for the whole run — map word→letter for cross-round display
    this.keywordDetector.targetKeywords = all;
    this.keywordDetector.enabled = this.mode === 'KEYWORD' && this.keywordReady;
    console.log('[Game] arm_keywords count=' + all.length + ' enabled=' + this.keywordDetector.enabled);
  }

  private enterRound(ri: number): void {
    // Invalidate previous round listeners via token bump at boundary
    this.listenToken += 1;
    this.roundId = ri;
    this.roundPassed = false;
    this.roundStartMs = this.playClockMs;
    this.roundEndMs = (ri + 1) * this.roundSec * 1000;
    this.lastWord = '';
    this.lastWordMs = -Infinity;
    this.popupLife = 0;

    this.setText(this.promptLetter, this.letters[ri]);
    this.toothFromY = this.toothToY;
    this.toothToY = this.markerYs[ri];
    this.toothAnim = 0;
    this.pulseT = 0;
    this.refreshMarkers();

    if (this.mode === 'KEYWORD' && this.keywordReady) {
      this.setListeningStatus();
    } else {
      if (this.expectHint) this.expectHint.setEnabledInHierarchy(false);
      if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(false);
      this.setText(this.modeLabel, '');
      if (this.modeLabel) this.modeLabel.setEnabledInHierarchy(false);
    }
  }

  private setListeningStatus(): void {
    if (!this.heardPopup) return;
    this.setText(this.heardPopup, 'Đang nghe…');
    this.heardPopup.setEnabledInHierarchy(true);
    if (this.expectHint) {
      const list = this.keywords[this.letters[this.roundId]] || [];
      this.setText(this.expectHint, list.join(' · '));
      this.expectHint.setEnabledInHierarchy(true);
    }
    this.popupLife = 0;
    this.statusIdle = true;
  }

  private applyDetected(id: number, raw: any, nowMs: number): { word: string; match: boolean; label: string; hint: string; hideAt: number } | null {
    if (this.state !== 'PLAY' || this.mode !== 'KEYWORD') return null;
    if (id !== this.listenToken || this.roundPassed) return null;
    if (!Number.isFinite(nowMs) || nowMs < this.roundStartMs || nowMs >= this.roundEndMs) return null;

    const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
    const words: string[] = [];
    for (let i = 0; i < list.length; i++) {
      if (typeof list[i] !== 'string') continue;
      const w = this.norm(list[i]);
      if (this.wordToLetter.has(w)) words.push(w);
    }
    if (!words.length) return null; // never invent tokens

    const letter = this.letters[this.roundId];
    const word = words.find((w) => this.wordToLetter.get(w) === letter) || words[0];
    if (word === this.lastWord && nowMs - this.lastWordMs < 650) return null;
    this.lastWord = word;
    this.lastWordMs = nowMs;
    const match = this.wordToLetter.get(word) === letter;
    if (match) {
      this.roundPassed = true;
      this.matches[this.roundId] = true;
    }
    return {
      word,
      match,
      label: 'Nghe được “' + word + '”',
      hint: match ? 'Khớp ' + letter : 'Thử lại với ' + letter,
      hideAt: Math.min(nowMs + 1100, this.roundEndMs),
    };
  }

  private commitFeedback(fb: { word: string; match: boolean; label: string; hint: string; hideAt: number }): void {
    const t0 = this.playClockMs;
    this.setText(this.heardPopup, fb.label + String.fromCharCode(10) + fb.hint);
    if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(true);
    if (this.expectHint) this.expectHint.setEnabledInHierarchy(false);
    this.popupHideAt = fb.hideAt;
    this.popupLife = Math.max(0.05, (fb.hideAt - this.playClockMs) / 1000);
    this.popupScaleT = 0;
    this.updatePopupScale();
    if (fb.match) this.refreshMarkers();
    const tUi = this.playClockMs;
    console.log('[Game] ui_commit word=' + fb.word + ' match=' + fb.match + ' dtMs=' + (tUi - t0).toFixed(1) + ' session=' + this.sessionId + ' round=' + this.roundId);
  }

  private updatePopupScale(): void {
    if (!this.heardPopup) return;
    const st = this.heardPopup.getComponent('ScreenTransform') as APJS.ScreenTransform;
    if (!st) return;
    let s = 1;
    if (this.popupScaleT < 0.09) {
      const u = this.popupScaleT / 0.09;
      s = 0.96 + 0.04 * u;
    }
    st.sizeDelta = new APJS.Vector2f(this.popupBaseW * s, this.popupBaseH * s);
  }

  private showResult(): void {
    this.listenToken += 1;
    if (this.keywordDetector) this.keywordDetector.enabled = false;
    if (this.volumeDetector) this.volumeDetector.enabled = false;
    if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(false);
    if (this.expectHint) this.expectHint.setEnabledInHierarchy(false);
    this.state = 'RESULT';
    if (this.mode === 'KEYWORD') {
      const n = this.matches.filter(Boolean).length;
      this.setText(this.resultLabel, 'Khớp từ khóa ' + n + '/3');
      if (this.resultLabel) this.resultLabel.setEnabledInHierarchy(true);
    } else if (this.resultLabel) {
      this.resultLabel.setEnabledInHierarchy(false);
    }
    if (this.modeLabel) this.modeLabel.setEnabledInHierarchy(false);
    this.showScreen('RESULT');
    console.log('[Game] RESULT mode=' + this.mode + ' matches=' + this.matches.map((m) => (m ? 1 : 0)).join(''));
  }

  private resetToReady(): void {
    this.listenToken += 1;
    if (this.keywordDetector) this.keywordDetector.enabled = false;
    if (this.volumeDetector) {
      this.volumeDetector.enabled = true;
      this.volumeSum = 0;
      this.volumeSamples = 0;
    }
    this.state = 'READY';
    this.elapsed = 0;
    this.playClockMs = 0;
    this.roundId = -1;
    this.matches = [false, false, false];
    this.touchLocked = false;
    this.roundPassed = false;
    this.popupLife = 0;
    this.lastWord = '';
    this.lastWordMs = -Infinity;
    for (let i = 0; i < this.envelopeLife.length; i++) this.envelopeLife[i] = 0;
    for (const e of this.envelopes) e.setEnabledInHierarchy(false);
    if (this.heardPopup) this.heardPopup.setEnabledInHierarchy(false);
    if (this.expectHint) this.expectHint.setEnabledInHierarchy(false);
    this.hideDebug();
    this.applyStartupMode();
    this.setText(this.titleText, 'DẺO MIỆNG ĂN TẾT');
    if (this.modeLabel) {
      this.modeLabel.setEnabledInHierarchy(true);
      if (this.mode === 'KEYWORD' && this.keywordReady) this.setText(this.modeLabel, 'Chạm để bắt đầu');
      else if (this.mode === 'TIMED') this.setText(this.modeLabel, 'Chơi theo giờ, không chấm giọng nói');
      else this.setText(this.modeLabel, 'Đang chuẩn bị mic…');
    }
    this.showScreen('READY');
  }

  private hideDebug(): void {
    if (this.debugText) {
      this.debugText.setEnabledInHierarchy(false);
      this.setText(this.debugText, '');
    }
  }

  private showScreen(name: 'READY' | 'PLAY' | 'RESULT'): void {
    if (this.readyScreen) this.readyScreen.setEnabledInHierarchy(name === 'READY');
    if (this.playScreen) this.playScreen.setEnabledInHierarchy(name === 'PLAY');
    if (this.resultScreen) this.resultScreen.setEnabledInHierarchy(name === 'RESULT');
  }

  private currentRound(): number {
    if (this.elapsed >= this.durationSec) return 3;
    return Math.min(2, Math.floor(this.elapsed / this.roundSec));
  }

  private updateTimer(): void {
    const left = Math.ceil(Math.max(0, this.durationSec - this.elapsed));
    if (left === this.lastShownSec) return;
    this.lastShownSec = left;
    this.setText(this.timerText, (left < 10 ? '0' : '') + left + 's');
  }

  private updateTooth(dt: number): void {
    if (!this.tooth || this.toothAnim >= 1) return;
    this.toothAnim = Math.min(1, this.toothAnim + dt / 0.22);
    const y = this.toothFromY + (this.toothToY - this.toothFromY) * this.toothAnim;
    const st = this.tooth.getComponent('ScreenTransform') as APJS.ScreenTransform;
    if (st) st.anchoredPosition = new APJS.Vector2f(this.toothX, y);
  }

  private updatePulse(dt: number): void {
    if (this.pulseT >= 0.25) return;
    this.pulseT += dt;
    const ri = this.roundId;
    if (ri < 0 || ri > 2) return;
    const obj = [this.marker0, this.marker1, this.marker2][ri];
    if (!obj) return;
    const st = obj.getComponent('ScreenTransform') as APJS.ScreenTransform;
    if (!st) return;
    let scale = 1;
    if (this.pulseT < 0.25) {
      const u = this.pulseT / 0.25;
      scale = u < 0.5 ? 1 + 0.12 * (u * 2) : 1.12 - 0.12 * ((u - 0.5) * 2);
    }
    st.sizeDelta = new APJS.Vector2f(96 * scale, 96 * scale);
  }

  private maybeSpawnEnvelope(): void {
    if (!this.volumeDetector || this.micDenied) return;
    const thr = this.volumeBaseline + 0.05;
    if (this.lastVol <= thr) return;
    if (this.elapsed - this.lastEnvelopeAt < 0.25 && this.lastEnvelopeAt >= 0) return;
    const idx = this.envelopeIdx % this.envelopes.length;
    const e = this.envelopes[idx];
    if (!e) return;
    this.envelopeIdx += 1;
    this.lastEnvelopeAt = this.elapsed;
    this.envelopeLife[idx] = 0.9;
    const side = idx % 2 === 0 ? -280 : 280;
    const st = e.getComponent('ScreenTransform') as APJS.ScreenTransform;
    if (st) st.anchoredPosition = new APJS.Vector2f(side, -40);
    e.setEnabledInHierarchy(true);
  }

  private updateEnvelopes(dt: number): void {
    for (let i = 0; i < this.envelopes.length; i++) {
      if (this.envelopeLife[i] <= 0) continue;
      this.envelopeLife[i] -= dt;
      const e = this.envelopes[i];
      const st = e.getComponent('ScreenTransform') as APJS.ScreenTransform;
      if (st) {
        const p = st.anchoredPosition;
        st.anchoredPosition = new APJS.Vector2f(p.x, p.y + 180 * dt);
      }
      if (this.envelopeLife[i] <= 0) e.setEnabledInHierarchy(false);
    }
  }

  private refreshMarkers(): void {
    for (let i = 0; i < 3; i++) {
      const img = this.markerImgs[i];
      if (!img) continue;
      if (i < this.roundId || (i === this.roundId && this.matches[i])) img.texture = this.texDone;
      else if (i === this.roundId) img.texture = this.texActive;
      else img.texture = this.texPending;
      const letterObj = [this.markerLetter0, this.markerLetter1, this.markerLetter2][i];
      if (i <= this.roundId) this.setText(letterObj, this.letters[i]);
      else this.setText(letterObj, '?');
    }
  }

  private rebuildWordIndex(): void {
    this.wordToLetter = new Map();
    const keys = Object.keys(this.keywords);
    for (let i = 0; i < keys.length; i++) {
      const letter = keys[i];
      const words = this.keywords[letter];
      for (let j = 0; j < words.length; j++) this.wordToLetter.set(this.norm(words[j]), letter);
    }
  }

  private norm(s: string): string {
    if (s == null) return '';
    let t = String(s).trim().toLowerCase();
    try {
      if (typeof (t as any).normalize === 'function') t = t.normalize('NFC');
    } catch (_e) {}
    return t;
  }

  private setText(obj: APJS.SceneObject, value: string): void {
    if (!obj) return;
    const t = obj.getComponent('Text') as APJS.Text;
    if (t) t.text = value;
  }

  private shuffleTake(items: string[], count: number): string[] {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, count);
  }
}
