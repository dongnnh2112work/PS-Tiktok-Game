const APJS = globalThis.orion['@orion/orion-sdk/EditorFramework'].APJS;

const {BasicScriptNode} = require('../BasicScriptNode');
const {
  customNode,
  component,
  input,
  output,
  serializeSceneObjectFlag,
  serializeProperty,
  label, readOnly, slider, spinBox, dropDown,
  textArea, header, showIf, tooltip, separator,
  space, groupBegin, groupEnd, disablePin,
} = require('../OrionDecorators');

"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.GameManager = void 0;
let GameManager = class GameManager extends APJS.BasicScriptComponent {
    constructor() {
        super(...arguments);
        this.useTestConfig = true;
        this.allowTimedFallback = true;
        this.showDebugOverlay = false;
        this.durationSec = 15;
        this.roundSec = 5;
        this.keywords = {
            P: ['phát', 'phúc', 'phú'],
            S: ['sức', 'sung', 'sống'],
            T: ['tài', 'tết', 'tiền', 'tấn'],
            A: ['an'],
            M: ['may', 'mạnh', 'mừng'],
        };
        this.markerYs = [164, -7, -177];
        this.toothX = -174;
        this.state = 'READY';
        this.mode = 'KEYWORD';
        this.letters = ['T', 'S', 'M'];
        this.matches = [false, false, false];
        this.elapsed = 0;
        this.sessionId = 0;
        this.roundId = -1;
        this.listenToken = 0;
        this.roundStartMs = 0;
        this.roundEndMs = 0;
        this.touchLocked = false;
        this.keywordDetector = null;
        this.volumeDetector = null;
        this.keywordReady = false;
        this.micDenied = false;
        this.timedNoticeShown = false;
        this.playClockMs = 0;
        this.volumeBaseline = 0;
        this.volumeSamples = 0;
        this.volumeSum = 0;
        this.volSampleAcc = 0;
        this.lastVol = 0;
        this.lastEnvelopeAt = -1;
        this.envelopeIdx = 0;
        this.envelopeLife = [0, 0, 0, 0, 0, 0];
        this.pulseT = 1;
        this.toothFromY = -7;
        this.toothToY = -7;
        this.toothAnim = 1;
        this.popupLife = 0;
        this.popupHideAt = 0;
        this.popupScaleT = 1;
        this.popupBaseW = 560;
        this.popupBaseH = 90;
        this.lastWord = '';
        this.lastWordMs = -Infinity;
        this.roundPassed = false;
        this.wordToLetter = new Map();
        this.markerImgs = [null, null, null];
        this.envelopes = [];
        this.lastShownSec = -1;
        this.statusIdle = true;
        this.onKeywordHit = (event) => {
            const nowMs = this.playClockMs;
            const token = this.listenToken;
            const raw = event.args && event.args[0] ? event.args[0] : null;
            const fb = this.applyDetected(token, raw, nowMs);
            if (!fb)
                return;
            this.commitFeedback(fb);
        };
        this.onTouch = (event) => {
            const touch = event.args[0];
            if (touch.phase !== APJS.TouchPhase.Began)
                return;
            if (this.touchLocked)
                return;
            const p = touch.position;
            if (this.state === 'READY') {
                if (p.y > 0.70 && p.y < 0.86)
                    this.onStartPressed();
            }
            else if (this.state === 'RESULT') {
                if (p.y > 0.70 && p.y < 0.86)
                    this.resetToReady();
            }
        };
        this.onRecordStart = () => {
            this.resetToReady();
        };
    }
    onInit() {
        this.rebuildWordIndex();
        try {
            const kb = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Keyword);
            if (kb) {
                kb.setDetectorSource(APJS.AudioSourceType.Microphone, null);
                this.keywordDetector = kb.build();
            }
            if (this.keywordDetector) {
                this.keywordDetector.enabled = false;
                this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
                this.keywordReady = true;
                console.log('[Game] mode_reason=keyword_detector_built');
            }
            else {
                this.keywordReady = false;
                console.log('[Game] mode_reason=keyword_build_null');
            }
        }
        catch (e) {
            this.keywordReady = false;
            console.log('[Game] mode_reason=keyword_error ' + String(e));
        }
        try {
            const vb = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Volume);
            if (vb) {
                vb.setDetectorSource(APJS.AudioSourceType.Microphone, null);
                this.volumeDetector = vb.build();
            }
            if (this.volumeDetector)
                this.volumeDetector.enabled = false;
        }
        catch (e) {
            console.log('[Game] volume unavailable ' + String(e));
        }
    }
    onStart() {
        this.markerImgs = [
            this.marker0 ? this.marker0.getComponent('Image') : null,
            this.marker1 ? this.marker1.getComponent('Image') : null,
            this.marker2 ? this.marker2.getComponent('Image') : null,
        ];
        this.envelopes = [this.envelope0, this.envelope1, this.envelope2, this.envelope3, this.envelope4, this.envelope5].filter(Boolean);
        for (const e of this.envelopes)
            e.setEnabledInHierarchy(false);
        this.hideDebug();
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(false);
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.RecordStart, this.onRecordStart);
        this.applyStartupMode();
        this.resetToReady();
        console.log('[Game] boot mode=' + this.mode + ' test=' + this.useTestConfig + ' keywordReady=' + this.keywordReady);
    }
    onUpdate(dt) {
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
                    if (this.expectHint)
                        this.expectHint.setEnabledInHierarchy(false);
                    if (this.heardPopup)
                        this.heardPopup.setEnabledInHierarchy(false);
                }
                else if (this.state === 'PLAY' && this.mode === 'KEYWORD') {
                    this.setListeningStatus();
                }
                else if (this.heardPopup) {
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
            if (ri !== this.roundId && ri >= 0 && ri < 3)
                this.enterRound(ri);
            this.updateTimer();
            this.updateTooth(dt);
            this.updatePulse(dt);
            this.updateEnvelopes(dt);
            this.maybeSpawnEnvelope();
        }
    }
    onDestroy() {
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.RecordStart, this.onRecordStart);
        if (this.keywordDetector) {
            this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
        }
    }
    applyStartupMode() {
        if (this.useTestConfig) {
            this.mode = 'KEYWORD';
            this.letters = ['T', 'S', 'M'];
            console.log('[Game] mode_reason=useTestConfig_force_KEYWORD_TSM');
            return;
        }
        if (this.keywordReady) {
            this.mode = 'KEYWORD';
            console.log('[Game] mode_reason=keyword_ready_default');
        }
        else if (this.allowTimedFallback) {
            this.mode = 'TIMED';
            console.log('[Game] mode_reason=fallback_timed_no_keyword_api');
        }
        else {
            this.mode = 'KEYWORD';
            console.log('[Game] mode_reason=keyword_required_but_unavailable');
        }
    }
    onStartPressed() {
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
    beginPlay() {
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
        if (this.useTestConfig)
            this.letters = ['T', 'S', 'M'];
        else if (this.mode === 'TIMED')
            this.letters = this.shuffleTake(Object.keys(this.keywords), 3);
        else
            this.letters = this.shuffleTake(Object.keys(this.keywords), 3);
        if (this.volumeSamples > 5)
            this.volumeBaseline = this.volumeSum / this.volumeSamples;
        this.armKeywordsForRun();
        if (this.volumeDetector)
            this.volumeDetector.enabled = true;
        this.showScreen('PLAY');
        this.state = 'PLAY';
        this.enterRound(0);
        this.touchLocked = false;
        console.log('[Game] PLAY session=' + this.sessionId + ' mode=' + this.mode + ' letters=' + this.letters.join(',') + ' keywordOn=' + !!(this.keywordDetector && this.keywordDetector.enabled));
    }
    armKeywordsForRun() {
        if (!this.keywordDetector)
            return;
        const all = [];
        for (let i = 0; i < this.letters.length; i++) {
            const list = this.keywords[this.letters[i]] || [];
            for (let j = 0; j < list.length; j++) {
                if (all.indexOf(list[j]) < 0)
                    all.push(list[j]);
            }
        }
        // Single detector for the whole run — map word→letter for cross-round display
        this.keywordDetector.targetKeywords = all;
        this.keywordDetector.enabled = this.mode === 'KEYWORD' && this.keywordReady;
        console.log('[Game] arm_keywords count=' + all.length + ' enabled=' + this.keywordDetector.enabled);
    }
    enterRound(ri) {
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
        }
        else {
            if (this.expectHint)
                this.expectHint.setEnabledInHierarchy(false);
            if (this.heardPopup)
                this.heardPopup.setEnabledInHierarchy(false);
            this.setText(this.modeLabel, '');
            if (this.modeLabel)
                this.modeLabel.setEnabledInHierarchy(false);
        }
    }
    setListeningStatus() {
        if (!this.heardPopup)
            return;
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
    applyDetected(id, raw, nowMs) {
        if (this.state !== 'PLAY' || this.mode !== 'KEYWORD')
            return null;
        if (id !== this.listenToken || this.roundPassed)
            return null;
        if (!Number.isFinite(nowMs) || nowMs < this.roundStartMs || nowMs >= this.roundEndMs)
            return null;
        const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
        const words = [];
        for (let i = 0; i < list.length; i++) {
            if (typeof list[i] !== 'string')
                continue;
            const w = this.norm(list[i]);
            if (this.wordToLetter.has(w))
                words.push(w);
        }
        if (!words.length)
            return null; // never invent tokens
        const letter = this.letters[this.roundId];
        const word = words.find((w) => this.wordToLetter.get(w) === letter) || words[0];
        if (word === this.lastWord && nowMs - this.lastWordMs < 650)
            return null;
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
    commitFeedback(fb) {
        const t0 = this.playClockMs;
        this.setText(this.heardPopup, fb.label + String.fromCharCode(10) + fb.hint);
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(true);
        if (this.expectHint)
            this.expectHint.setEnabledInHierarchy(false);
        this.popupHideAt = fb.hideAt;
        this.popupLife = Math.max(0.05, (fb.hideAt - this.playClockMs) / 1000);
        this.popupScaleT = 0;
        this.updatePopupScale();
        if (fb.match)
            this.refreshMarkers();
        const tUi = this.playClockMs;
        console.log('[Game] ui_commit word=' + fb.word + ' match=' + fb.match + ' dtMs=' + (tUi - t0).toFixed(1) + ' session=' + this.sessionId + ' round=' + this.roundId);
    }
    updatePopupScale() {
        if (!this.heardPopup)
            return;
        const st = this.heardPopup.getComponent('ScreenTransform');
        if (!st)
            return;
        let s = 1;
        if (this.popupScaleT < 0.09) {
            const u = this.popupScaleT / 0.09;
            s = 0.96 + 0.04 * u;
        }
        st.sizeDelta = new APJS.Vector2f(this.popupBaseW * s, this.popupBaseH * s);
    }
    showResult() {
        this.listenToken += 1;
        if (this.keywordDetector)
            this.keywordDetector.enabled = false;
        if (this.volumeDetector)
            this.volumeDetector.enabled = false;
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(false);
        if (this.expectHint)
            this.expectHint.setEnabledInHierarchy(false);
        this.state = 'RESULT';
        if (this.mode === 'KEYWORD') {
            const n = this.matches.filter(Boolean).length;
            this.setText(this.resultLabel, 'Khớp từ khóa ' + n + '/3');
            if (this.resultLabel)
                this.resultLabel.setEnabledInHierarchy(true);
        }
        else if (this.resultLabel) {
            this.resultLabel.setEnabledInHierarchy(false);
        }
        if (this.modeLabel)
            this.modeLabel.setEnabledInHierarchy(false);
        this.showScreen('RESULT');
        console.log('[Game] RESULT mode=' + this.mode + ' matches=' + this.matches.map((m) => (m ? 1 : 0)).join(''));
    }
    resetToReady() {
        this.listenToken += 1;
        if (this.keywordDetector)
            this.keywordDetector.enabled = false;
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
        for (let i = 0; i < this.envelopeLife.length; i++)
            this.envelopeLife[i] = 0;
        for (const e of this.envelopes)
            e.setEnabledInHierarchy(false);
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(false);
        if (this.expectHint)
            this.expectHint.setEnabledInHierarchy(false);
        this.hideDebug();
        this.applyStartupMode();
        this.setText(this.titleText, 'DẺO MIỆNG ĂN TẾT');
        if (this.modeLabel) {
            this.modeLabel.setEnabledInHierarchy(true);
            if (this.mode === 'KEYWORD' && this.keywordReady)
                this.setText(this.modeLabel, 'Chạm để bắt đầu');
            else if (this.mode === 'TIMED')
                this.setText(this.modeLabel, 'Chơi theo giờ, không chấm giọng nói');
            else
                this.setText(this.modeLabel, 'Đang chuẩn bị mic…');
        }
        this.showScreen('READY');
    }
    hideDebug() {
        if (this.debugText) {
            this.debugText.setEnabledInHierarchy(false);
            this.setText(this.debugText, '');
        }
    }
    showScreen(name) {
        if (this.readyScreen)
            this.readyScreen.setEnabledInHierarchy(name === 'READY');
        if (this.playScreen)
            this.playScreen.setEnabledInHierarchy(name === 'PLAY');
        if (this.resultScreen)
            this.resultScreen.setEnabledInHierarchy(name === 'RESULT');
    }
    currentRound() {
        if (this.elapsed >= this.durationSec)
            return 3;
        return Math.min(2, Math.floor(this.elapsed / this.roundSec));
    }
    updateTimer() {
        const left = Math.ceil(Math.max(0, this.durationSec - this.elapsed));
        if (left === this.lastShownSec)
            return;
        this.lastShownSec = left;
        this.setText(this.timerText, (left < 10 ? '0' : '') + left + 's');
    }
    updateTooth(dt) {
        if (!this.tooth || this.toothAnim >= 1)
            return;
        this.toothAnim = Math.min(1, this.toothAnim + dt / 0.22);
        const y = this.toothFromY + (this.toothToY - this.toothFromY) * this.toothAnim;
        const st = this.tooth.getComponent('ScreenTransform');
        if (st)
            st.anchoredPosition = new APJS.Vector2f(this.toothX, y);
    }
    updatePulse(dt) {
        if (this.pulseT >= 0.25)
            return;
        this.pulseT += dt;
        const ri = this.roundId;
        if (ri < 0 || ri > 2)
            return;
        const obj = [this.marker0, this.marker1, this.marker2][ri];
        if (!obj)
            return;
        const st = obj.getComponent('ScreenTransform');
        if (!st)
            return;
        let scale = 1;
        if (this.pulseT < 0.25) {
            const u = this.pulseT / 0.25;
            scale = u < 0.5 ? 1 + 0.12 * (u * 2) : 1.12 - 0.12 * ((u - 0.5) * 2);
        }
        st.sizeDelta = new APJS.Vector2f(96 * scale, 96 * scale);
    }
    maybeSpawnEnvelope() {
        if (!this.volumeDetector || this.micDenied)
            return;
        const thr = this.volumeBaseline + 0.05;
        if (this.lastVol <= thr)
            return;
        if (this.elapsed - this.lastEnvelopeAt < 0.25 && this.lastEnvelopeAt >= 0)
            return;
        const idx = this.envelopeIdx % this.envelopes.length;
        const e = this.envelopes[idx];
        if (!e)
            return;
        this.envelopeIdx += 1;
        this.lastEnvelopeAt = this.elapsed;
        this.envelopeLife[idx] = 0.9;
        const side = idx % 2 === 0 ? -280 : 280;
        const st = e.getComponent('ScreenTransform');
        if (st)
            st.anchoredPosition = new APJS.Vector2f(side, -40);
        e.setEnabledInHierarchy(true);
    }
    updateEnvelopes(dt) {
        for (let i = 0; i < this.envelopes.length; i++) {
            if (this.envelopeLife[i] <= 0)
                continue;
            this.envelopeLife[i] -= dt;
            const e = this.envelopes[i];
            const st = e.getComponent('ScreenTransform');
            if (st) {
                const p = st.anchoredPosition;
                st.anchoredPosition = new APJS.Vector2f(p.x, p.y + 180 * dt);
            }
            if (this.envelopeLife[i] <= 0)
                e.setEnabledInHierarchy(false);
        }
    }
    refreshMarkers() {
        for (let i = 0; i < 3; i++) {
            const img = this.markerImgs[i];
            if (!img)
                continue;
            if (i < this.roundId || (i === this.roundId && this.matches[i]))
                img.texture = this.texDone;
            else if (i === this.roundId)
                img.texture = this.texActive;
            else
                img.texture = this.texPending;
            const letterObj = [this.markerLetter0, this.markerLetter1, this.markerLetter2][i];
            if (i <= this.roundId)
                this.setText(letterObj, this.letters[i]);
            else
                this.setText(letterObj, '?');
        }
    }
    rebuildWordIndex() {
        this.wordToLetter = new Map();
        const keys = Object.keys(this.keywords);
        for (let i = 0; i < keys.length; i++) {
            const letter = keys[i];
            const words = this.keywords[letter];
            for (let j = 0; j < words.length; j++)
                this.wordToLetter.set(this.norm(words[j]), letter);
        }
    }
    norm(s) {
        if (s == null)
            return '';
        let t = String(s).trim().toLowerCase();
        try {
            if (typeof t.normalize === 'function')
                t = t.normalize('NFC');
        }
        catch (_e) { }
        return t;
    }
    setText(obj, value) {
        if (!obj)
            return;
        const t = obj.getComponent('Text');
        if (t)
            t.text = value;
    }
    shuffleTake(items, count) {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy.slice(0, count);
    }
};
__decorate([
    serializeProperty,
    tooltip('Force KEYWORD + fixed T/S/M for phone QA')
], GameManager.prototype, "useTestConfig", void 0);
__decorate([
    serializeProperty,
    tooltip('Allow timed play only after mic/keyword unavailable')
], GameManager.prototype, "allowTimedFallback", void 0);
__decorate([
    serializeProperty,
    tooltip('Never show technical debug overlay on camera')
], GameManager.prototype, "showDebugOverlay", void 0);
__decorate([
    serializeProperty
], GameManager.prototype, "texPending", void 0);
__decorate([
    serializeProperty
], GameManager.prototype, "texActive", void 0);
__decorate([
    serializeProperty
], GameManager.prototype, "texDone", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "readyScreen", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "playScreen", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "resultScreen", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "titleText", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "startButton", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "modeLabel", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "timerText", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "promptLetter", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "marker0", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "marker1", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "marker2", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "markerLetter0", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "markerLetter1", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "markerLetter2", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "tooth", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "resultLabel", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "replayButton", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "debugText", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "expectHint", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "heardPopup", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "hatRoot", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope0", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope1", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope2", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope3", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope4", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], GameManager.prototype, "envelope5", void 0);
GameManager = __decorate([
    component()
], GameManager);
exports.GameManager = GameManager;
