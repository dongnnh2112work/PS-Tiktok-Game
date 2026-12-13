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
        this.voiceTestMode = false;
        this.keywordArmMode = 'ALL_RUN';
        this.voiceTestHideDecor = false;
        this.durationSec = 15;
        this.roundSec = 5;
        /** Baseline keyword lists — keep accents, lowercase at match time */
        this.keywords = {
            T: ['tài', 'tết', 'tiền', 'tấn'],
            S: ['sức', 'sung', 'sống'],
            M: ['may', 'mạnh', 'mừng'],
            P: ['phát', 'phúc', 'phú'],
            A: ['an'],
        };
        this.markerYs = [164, -7, -177];
        this.toothX = -174;
        this.readyTimeoutSec = 1.2;
        this.state = 'READY';
        this.mode = 'KEYWORD';
        this.letters = ['T', 'S', 'M'];
        this.matches = [false, false, false];
        this.missed = [false, false, false];
        this.elapsed = 0;
        this.sessionId = 0;
        this.roundId = -1;
        this.listenToken = 0;
        this.callbackGen = 0;
        this.roundStartMs = 0;
        this.roundEndMs = 0;
        this.touchLocked = false;
        this.keywordDetector = null;
        this.volumeDetector = null;
        this.keywordBuilt = false;
        this.keywordEnabled = false;
        this.keywordObserved = false;
        this.keywordError = '';
        this.keywordReady = false;
        this.micDenied = false;
        this.timedNoticeShown = false;
        this.detectorWaiting = false;
        this.detectorWaitAcc = 0;
        this.playClockMs = 0;
        this.frameCount = 0;
        this.lastEnvelopeAt = -1;
        this.envelopeIdx = 0;
        this.envelopeLife = [0, 0, 0, 0, 0, 0];
        this.pulseT = 1;
        this.toothFromY = -7;
        this.toothToY = -7;
        this.toothAnim = 1;
        this.mascotPulse = 0;
        this.popupLife = 0;
        this.popupHideAt = 0;
        this.popupScaleT = 1;
        this.popupBaseW = 493;
        this.popupBaseH = 75;
        this.popupSizeCaptured = false;
        this.lastWord = '';
        this.lastWordMs = -Infinity;
        this.roundPassed = false;
        this.roundPhase = 'idle';
        this.wordToLetter = new Map();
        this.armedWords = [];
        this.armedSet = new Map();
        this.markerImgs = [null, null, null];
        this.envelopes = [];
        this.lastShownSec = -1;
        this.missTotal = 0;
        this.voiceTestLetterIdx = 0;
        this.qaHits = [];
        this.onKeywordHit = (event) => {
            const receiveGen = this.callbackGen;
            const receiveMs = this.playClockMs;
            const receiveFrame = this.frameCount;
            const token = this.listenToken;
            const raw = event.args && event.args[0] != null ? event.args[0] : null;
            this.keywordObserved = true;
            if (this.detectorWaiting)
                this.finishDetectorWait(true);
            const fb = this.applyDetected(token, raw, receiveMs, receiveGen);
            if (!fb)
                return;
            this.commitFeedback(fb, receiveMs, receiveFrame);
        };
        this.onKeywordMiss = (_event) => {
            this.keywordObserved = true;
            if (this.detectorWaiting)
                this.finishDetectorWait(true);
            this.missTotal += 1;
        };
        this.onTouch = (event) => {
            const touch = event.args[0];
            if (touch.phase !== APJS.TouchPhase.Began)
                return;
            if (this.touchLocked)
                return;
            const p = touch.position;
            if (this.voiceTestMode && this.state === 'PLAY') {
                if (p.y > 0.08 && p.y < 0.18)
                    this.voiceTestCycleLetter();
                return;
            }
            if (this.state === 'READY') {
                if (this.isPrimaryButtonTouch(p.y))
                    this.onStartPressed();
            }
            else if (this.state === 'RESULT') {
                if (this.isPrimaryButtonTouch(p.y))
                    this.resetToReady();
            }
        };
        /** Do not wipe an in-progress round when recording begins */
        this.onRecordStart = () => {
            if (this.state === 'PLAY' || this.state === 'PREPARE') {
                console.log('[Game] RecordStart ignored during active round session=' + this.sessionId);
                return;
            }
            if (this.state === 'RESULT')
                this.resetToReady();
        };
    }
    onInit() {
        this.rebuildWordIndex();
        this.keywordBuilt = false;
        this.keywordEnabled = false;
        this.keywordObserved = false;
        this.keywordError = '';
        this.keywordReady = false;
        try {
            const kb = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Keyword);
            if (kb) {
                kb.setDetectorSource(APJS.AudioSourceType.Microphone, null);
                this.keywordDetector = kb.build();
            }
            if (this.keywordDetector) {
                this.keywordDetector.enabled = false;
                this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
                this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
                this.keywordBuilt = true;
                this.keywordReady = true;
                console.log('[Game] mode_reason=keyword_detector_built');
            }
            else {
                this.keywordError = 'build_null';
                console.log('[Game] mode_reason=keyword_build_null');
            }
        }
        catch (e) {
            this.keywordError = String(e);
            console.log('[Game] mode_reason=keyword_error ' + this.keywordError);
        }
        // Volume only for optional ambient — disabled by default after V3 (rewards on match)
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
        this.capturePopupSize();
        this.hideDebug();
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(false);
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.RecordStart, this.onRecordStart);
        this.applyStartupMode();
        this.resetToReady();
        console.log('[Game] boot mode=' + this.mode + ' test=' + this.useTestConfig + ' built=' + this.keywordBuilt + ' voiceTest=' + this.voiceTestMode + ' arm=' + this.keywordArmMode);
    }
    onUpdate(dt) {
        this.frameCount += 1;
        if (dt > 0.25)
            dt = 0.25;
        if (this.detectorWaiting) {
            this.detectorWaitAcc += dt;
            if (this.detectorWaitAcc >= this.readyTimeoutSec)
                this.finishDetectorWait(false);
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
            if (!this.voiceTestMode) {
                this.elapsed += dt;
                this.playClockMs += dt * 1000;
                if (this.elapsed >= this.durationSec) {
                    this.markTrailingMisses();
                    this.showResult();
                    return;
                }
                const ri = this.currentRound();
                if (ri !== this.roundId && ri >= 0 && ri < 3)
                    this.enterRound(ri);
            }
            this.updateTimer();
            this.updateTooth(dt);
            this.updatePulse(dt);
            this.updateEnvelopes(dt);
            this.updateMascot(dt);
        }
    }
    onDestroy() {
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.RecordStart, this.onRecordStart);
        if (this.keywordDetector) {
            this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
            this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
            this.keywordDetector.enabled = false;
        }
        if (this.volumeDetector)
            this.volumeDetector.enabled = false;
    }
    applyStartupMode() {
        if (this.useTestConfig) {
            this.mode = 'KEYWORD';
            this.letters = ['T', 'S', 'M'];
            console.log('[Game] mode_reason=useTestConfig_force_KEYWORD_TSM');
            return;
        }
        if (this.keywordBuilt) {
            this.mode = 'KEYWORD';
            console.log('[Game] mode_reason=keyword_built_default');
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
        if (this.mode === 'KEYWORD' || this.useTestConfig) {
            if (!this.keywordBuilt) {
                if (this.allowTimedFallback) {
                    if (!this.timedNoticeShown) {
                        this.setText(this.modeLabel, 'Không dùng được mic — chơi theo giờ, không chấm giọng nói');
                        this.timedNoticeShown = true;
                        console.log('[Game] timed_notice_before_fallback');
                        return;
                    }
                    this.mode = 'TIMED';
                    this.beginPlay();
                    return;
                }
                this.setText(this.modeLabel, 'Không khởi tạo được nhận từ khóa');
                console.log('[Game] start_blocked keyword_error=' + this.keywordError);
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
        this.frameCount = 0;
        this.matches = [false, false, false];
        this.missed = [false, false, false];
        this.roundId = -1;
        this.listenToken += 1;
        this.callbackGen += 1;
        this.lastWord = '';
        this.lastWordMs = -Infinity;
        this.lastEnvelopeAt = -1;
        this.lastShownSec = -1;
        this.popupLife = 0;
        this.missTotal = 0;
        this.qaHits = [];
        this.roundPassed = false;
        this.roundPhase = 'idle';
        this.mascotPulse = 0;
        if (this.useTestConfig || this.voiceTestMode)
            this.letters = ['T', 'S', 'M'];
        else if (this.mode === 'TIMED')
            this.letters = this.shuffleTake(['T', 'S', 'M', 'P', 'A'], 3);
        else
            this.letters = this.shuffleTake(['T', 'S', 'M', 'P', 'A'], 3);
        this.applyDecorVisibility();
        this.armKeywordsForRun();
        this.showScreen('PLAY');
        this.state = 'PREPARE';
        if (this.mode === 'KEYWORD' && this.keywordBuilt) {
            this.detectorWaiting = true;
            this.detectorWaitAcc = 0;
            this.setText(this.modeLabel, 'Đang bật mic…');
            if (this.modeLabel)
                this.modeLabel.setEnabledInHierarchy(true);
            this.setDetectorEnabled(true);
            this.touchLocked = false;
            console.log('[Game] PREPARE wait detector session=' + this.sessionId);
        }
        else {
            this.startGameplayClock();
        }
    }
    finishDetectorWait(observed) {
        if (!this.detectorWaiting)
            return;
        this.detectorWaiting = false;
        if (!observed) {
            console.log('[Game] detector_wait_timeout — starting clock without observed event');
        }
        this.startGameplayClock();
    }
    startGameplayClock() {
        this.state = 'PLAY';
        this.elapsed = 0;
        this.playClockMs = 0;
        this.enterRound(0);
        this.touchLocked = false;
        console.log('[Game] PLAY session=' +
            this.sessionId +
            ' mode=' +
            this.mode +
            ' letters=' +
            this.letters.join(',') +
            ' enabled=' +
            this.keywordEnabled +
            ' observed=' +
            this.keywordObserved +
            ' arm=' +
            this.keywordArmMode);
    }
    setDetectorEnabled(on) {
        if (!this.keywordDetector) {
            this.keywordEnabled = false;
            return;
        }
        this.keywordDetector.enabled = on;
        this.keywordEnabled = on;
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
        this.armedWords = all.slice();
        this.armedSet = new Map();
        for (let i = 0; i < all.length; i++)
            this.armedSet.set(this.norm(all[i]), true);
        this.keywordDetector.targetKeywords = all;
        const shouldEnable = this.mode === 'KEYWORD' && this.keywordBuilt;
        this.setDetectorEnabled(shouldEnable);
        console.log('[Game] arm_keywords mode=' + this.keywordArmMode + ' count=' + all.length + ' list=' + all.join('|'));
    }
    armActiveRoundKeywords() {
        if (!this.keywordDetector || this.keywordArmMode !== 'ACTIVE_ROUND')
            return;
        if (this.roundId < 0 || this.roundId > 2)
            return;
        const letter = this.letters[this.roundId];
        const list = (this.keywords[letter] || []).slice();
        this.armedWords = list;
        this.armedSet = new Map();
        for (let i = 0; i < list.length; i++)
            this.armedSet.set(this.norm(list[i]), true);
        this.keywordDetector.targetKeywords = list;
        console.log('[Game] arm_active_round letter=' + letter + ' list=' + list.join('|'));
    }
    enterRound(ri) {
        if (this.roundId >= 0 && this.roundId < 3 && !this.matches[this.roundId] && !this.voiceTestMode) {
            this.missed[this.roundId] = true;
        }
        this.listenToken += 1;
        this.callbackGen += 1;
        this.roundId = ri;
        this.roundPassed = false;
        this.roundPhase = 'listening';
        this.roundStartMs = this.voiceTestMode ? 0 : ri * this.roundSec * 1000;
        this.roundEndMs = this.voiceTestMode ? Number.POSITIVE_INFINITY : (ri + 1) * this.roundSec * 1000;
        this.lastWord = '';
        this.lastWordMs = -Infinity;
        this.popupLife = 0;
        this.setText(this.promptLetter, this.letters[ri]);
        this.toothFromY = this.toothToY;
        this.toothToY = this.markerYs[ri];
        this.toothAnim = 0;
        this.pulseT = 0;
        this.refreshMarkers();
        this.armActiveRoundKeywords();
        if (this.mode === 'KEYWORD' && this.keywordBuilt) {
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
        // Only claim listening when detector is enabled (enabled applies next update)
        if (this.keywordEnabled) {
            this.setText(this.heardPopup, 'Đang nghe…');
            this.heardPopup.setEnabledInHierarchy(true);
        }
        else {
            this.setText(this.heardPopup, 'Đang bật mic…');
            this.heardPopup.setEnabledInHierarchy(true);
        }
        if (this.expectHint) {
            const list = this.keywords[this.letters[this.roundId]] || [];
            this.setText(this.expectHint, 'Chúc Tết với một trong các từ sau: ' + list.join(' · '));
            this.expectHint.setEnabledInHierarchy(true);
        }
        if (this.modeLabel) {
            this.modeLabel.setEnabledInHierarchy(true);
            this.setText(this.modeLabel, 'Chữ ' + this.letters[this.roundId]);
        }
        this.popupLife = 0;
    }
    /**
     * KEYWORD rule: any armed word in the hit list scores at most 1 point for the round.
     * Prefer a word belonging to the current letter when several match.
     * Does not verify first letter of a free-form sentence.
     */
    applyDetected(id, raw, nowMs, gen) {
        if (this.state !== 'PLAY' || this.mode !== 'KEYWORD') {
            this.pushQa(nowMs, raw, '', false, 'ignored_state');
            return null;
        }
        if (gen !== this.callbackGen) {
            this.pushQa(nowMs, raw, '', false, 'stale_generation');
            return null;
        }
        if (id !== this.listenToken || this.roundPassed) {
            this.pushQa(nowMs, raw, '', false, id !== this.listenToken ? 'stale_token' : 'already_matched');
            return null;
        }
        if (!this.voiceTestMode) {
            if (!Number.isFinite(nowMs) || nowMs < this.roundStartMs || nowMs >= this.roundEndMs) {
                this.pushQa(nowMs, raw, '', false, 'outside_round_window');
                return null;
            }
        }
        const list = Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [];
        const rawWords = [];
        for (let i = 0; i < list.length; i++) {
            if (typeof list[i] !== 'string')
                continue;
            rawWords.push(list[i]);
        }
        const words = [];
        for (let i = 0; i < rawWords.length; i++) {
            const w = this.norm(rawWords[i]);
            if (!w)
                continue;
            if (!this.armedSet.has(w))
                continue;
            if (words.indexOf(w) < 0)
                words.push(w);
        }
        if (!words.length) {
            this.pushQa(nowMs, rawWords, '', false, 'no_armed_keyword');
            return null;
        }
        const letter = this.letters[this.roundId];
        let word = words[0];
        for (let i = 0; i < words.length; i++) {
            if (this.wordToLetter.get(words[i]) === letter) {
                word = words[i];
                break;
            }
        }
        if (word === this.lastWord && nowMs - this.lastWordMs < 650) {
            this.pushQa(nowMs, rawWords, word, false, 'debounce_same_word');
            return null;
        }
        this.lastWord = word;
        this.lastWordMs = nowMs;
        const match = this.wordToLetter.get(word) === letter;
        if (match) {
            this.roundPassed = true;
            this.roundPhase = 'matched';
            this.matches[this.roundId] = true;
            this.missed[this.roundId] = false;
            this.spawnRewardEnvelope();
            this.mascotPulse = 0.45;
        }
        const label = match ? '✓ ' + this.capitalizeWord(word) : 'Nghe được “' + word + '” · Thử lại với ' + letter;
        const hint = match ? 'Chuẩn rồi!' : '';
        const hideAt = this.voiceTestMode ? nowMs + 1100 : Math.min(nowMs + 1100, this.roundEndMs);
        this.pushQa(nowMs, rawWords, word, match, match ? 'accepted_match' : 'accepted_retry');
        return { word, match, label, hint, hideAt, rawWords, reason: match ? 'accepted_match' : 'accepted_retry' };
    }
    commitFeedback(fb, receiveMs, receiveFrame) {
        const line = fb.hint ? fb.label + String.fromCharCode(10) + fb.hint : fb.label;
        this.setText(this.heardPopup, line);
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(true);
        if (this.expectHint && fb.match)
            this.expectHint.setEnabledInHierarchy(false);
        this.popupHideAt = fb.hideAt;
        this.popupLife = Math.max(0.05, (fb.hideAt - this.playClockMs) / 1000);
        this.popupScaleT = 0;
        this.updatePopupScale();
        if (fb.match)
            this.refreshMarkers();
        console.log('[Game] ui_commit word=' +
            fb.word +
            ' match=' +
            fb.match +
            ' recvMs=' +
            receiveMs.toFixed(1) +
            ' frame=' +
            receiveFrame +
            ' session=' +
            this.sessionId +
            ' round=' +
            this.roundId);
    }
    pushQa(nowMs, raw, chosen, accepted, reason) {
        const rawStr = Array.isArray(raw) ? raw.join('|') : String(raw == null ? '' : raw);
        this.qaHits.push({
            t: nowMs,
            session: this.sessionId,
            round: this.roundId,
            armed: this.armedWords.join('|'),
            raw: rawStr,
            chosen: chosen,
            accepted: accepted,
            reason: reason,
        });
        if (this.qaHits.length > 5)
            this.qaHits.shift();
        if (this.showDebugOverlay || this.voiceTestMode)
            this.refreshQaOverlay();
    }
    refreshQaOverlay() {
        if (!this.debugText)
            return;
        if (!(this.showDebugOverlay || this.voiceTestMode)) {
            this.hideDebug();
            return;
        }
        this.debugText.setEnabledInHierarchy(true);
        const lines = [
            'QA arm=' + this.keywordArmMode + ' miss=' + this.missTotal,
            'built=' + this.keywordBuilt + ' en=' + this.keywordEnabled + ' obs=' + this.keywordObserved,
        ];
        for (let i = 0; i < this.qaHits.length; i++) {
            const h = this.qaHits[i];
            lines.push('#' +
                i +
                ' t=' +
                Math.round(h.t) +
                ' r' +
                h.round +
                ' ' +
                (h.accepted ? 'OK' : 'NO') +
                ' ' +
                h.chosen +
                ' [' +
                h.raw +
                '] ' +
                h.reason);
        }
        this.setText(this.debugText, lines.join(String.fromCharCode(10)));
    }
    capturePopupSize() {
        if (this.popupSizeCaptured || !this.heardPopup)
            return;
        const st = this.heardPopup.getComponent('ScreenTransform');
        if (st && st.sizeDelta) {
            this.popupBaseW = st.sizeDelta.x;
            this.popupBaseH = st.sizeDelta.y;
            this.popupSizeCaptured = true;
        }
    }
    updatePopupScale() {
        if (!this.heardPopup)
            return;
        this.capturePopupSize();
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
    markTrailingMisses() {
        for (let i = 0; i < 3; i++) {
            if (!this.matches[i])
                this.missed[i] = true;
        }
        this.refreshMarkers();
    }
    showResult() {
        this.listenToken += 1;
        this.callbackGen += 1;
        this.setDetectorEnabled(false);
        if (this.volumeDetector)
            this.volumeDetector.enabled = false;
        if (this.heardPopup)
            this.heardPopup.setEnabledInHierarchy(false);
        if (this.expectHint)
            this.expectHint.setEnabledInHierarchy(false);
        this.state = 'RESULT';
        if (this.mode === 'KEYWORD') {
            const n = this.matches.filter(Boolean).length;
            this.setText(this.resultLabel, this.resultCopy(n));
            if (this.resultLabel)
                this.resultLabel.setEnabledInHierarchy(true);
        }
        else if (this.resultLabel) {
            this.setText(this.resultLabel, 'Hết 15 giây');
            this.resultLabel.setEnabledInHierarchy(true);
        }
        if (this.modeLabel)
            this.modeLabel.setEnabledInHierarchy(false);
        this.showScreen('RESULT');
        console.log('[Game] RESULT mode=' + this.mode + ' matches=' + this.matches.map((m) => (m ? 1 : 0)).join('') + ' missEvents=' + this.missTotal);
    }
    resultCopy(n) {
        if (n >= 3)
            return 'Dẻo miệng hết ý! · 3/3';
        if (n === 2)
            return 'Khéo chúc quá! · 2/3';
        if (n === 1)
            return 'Thử thêm lần nữa! · 1/3';
        return 'Chưa nhận được từ khóa · 0/3';
    }
    resetToReady() {
        this.listenToken += 1;
        this.callbackGen += 1;
        this.detectorWaiting = false;
        this.setDetectorEnabled(false);
        if (this.volumeDetector)
            this.volumeDetector.enabled = false;
        this.state = 'READY';
        this.elapsed = 0;
        this.playClockMs = 0;
        this.roundId = -1;
        this.matches = [false, false, false];
        this.missed = [false, false, false];
        this.touchLocked = false;
        this.roundPassed = false;
        this.roundPhase = 'idle';
        this.popupLife = 0;
        this.lastWord = '';
        this.lastWordMs = -Infinity;
        this.qaHits = [];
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
        this.applyDecorVisibility();
        this.setText(this.titleText, 'DẺO MIỆNG ĂN TẾT!');
        // StartButton texture already carries CTA — do not duplicate on ModeLabel
        if (this.modeLabel) {
            this.modeLabel.setEnabledInHierarchy(false);
            this.setText(this.modeLabel, '');
        }
        this.showScreen('READY');
    }
    applyDecorVisibility() {
        const show = !(this.voiceTestMode && this.voiceTestHideDecor);
        if (this.hatRoot)
            this.hatRoot.setEnabledInHierarchy(show);
        if (this.tooth)
            this.tooth.setEnabledInHierarchy(show);
    }
    voiceTestCycleLetter() {
        this.voiceTestLetterIdx = (this.voiceTestLetterIdx + 1) % 3;
        this.letters = ['T', 'S', 'M'];
        this.enterRound(this.voiceTestLetterIdx);
        console.log('[Game] voice_test letter=' + this.letters[this.voiceTestLetterIdx]);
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
        if (this.voiceTestMode) {
            this.setText(this.timerText, 'TEST');
            return;
        }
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
    updateMascot(dt) {
        if (this.mascotPulse <= 0 || !this.tooth)
            return;
        this.mascotPulse -= dt;
        const st = this.tooth.getComponent('ScreenTransform');
        if (!st)
            return;
        const u = Math.max(0, this.mascotPulse / 0.45);
        const bounce = Math.sin((1 - u) * Math.PI) * 12;
        st.anchoredPosition = new APJS.Vector2f(this.toothX, this.toothToY + bounce);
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
    spawnRewardEnvelope() {
        if (this.elapsed - this.lastEnvelopeAt < 0.2 && this.lastEnvelopeAt >= 0)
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
            const visited = i < this.roundId || (i === this.roundId && this.state === 'PLAY') || this.matches[i] || this.missed[i];
            if (this.matches[i])
                img.texture = this.texDone;
            else if (i === this.roundId && this.state === 'PLAY' && !this.roundPassed)
                img.texture = this.texActive;
            else if (i === this.roundId && this.roundPassed)
                img.texture = this.texDone;
            else
                img.texture = this.texPending;
            const letterObj = [this.markerLetter0, this.markerLetter1, this.markerLetter2][i];
            if (visited)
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
    capitalizeWord(w) {
        if (!w)
            return w;
        return w.charAt(0).toUpperCase() + w.slice(1);
    }
    isPrimaryButtonTouch(y) {
        // Start/Replay at anchoredY≈-324 on 1280 canvas → ~0.70–0.86 from top
        return y > 0.68 && y < 0.88;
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
    tooltip('Force KEYWORD + fixed T/S/M for phone QA (not a debug overlay)')
], GameManager.prototype, "useTestConfig", void 0);
__decorate([
    serializeProperty,
    tooltip('Allow timed play only after explicit notice when keyword unavailable')
], GameManager.prototype, "allowTimedFallback", void 0);
__decorate([
    serializeProperty,
    tooltip('Never show technical debug overlay on camera in play build')
], GameManager.prototype, "showDebugOverlay", void 0);
__decorate([
    serializeProperty,
    tooltip('VOICE_TEST_MODE: continuous listen, manual T/S/M, no timer (off by default)')
], GameManager.prototype, "voiceTestMode", void 0);
__decorate([
    serializeProperty,
    tooltip('ALL_RUN (default) arms all round keywords; ACTIVE_ROUND swaps targetKeywords per round')
], GameManager.prototype, "keywordArmMode", void 0);
__decorate([
    serializeProperty,
    tooltip('Hide hat / lì xì / mascot in VOICE_TEST_MODE')
], GameManager.prototype, "voiceTestHideDecor", void 0);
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
