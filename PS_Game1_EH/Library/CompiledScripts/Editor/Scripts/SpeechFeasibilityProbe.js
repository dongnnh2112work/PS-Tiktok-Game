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
exports.SpeechFeasibilityProbe = void 0;
let SpeechFeasibilityProbe = class SpeechFeasibilityProbe extends APJS.BasicScriptComponent {
    constructor() {
        super(...arguments);
        this.keywordDetector = null;
        this.volumeDetector = null;
        this.listening = false;
        this.listenTimer = 0;
        this.targetLetter = 'P';
        this.keywords = ['phát', 'phúc', 'phú'];
        this.lastVolume = -1;
        this.lastHit = '-';
        this.hitCount = 0;
        this.missCount = 0;
        this.micOk = 'unknown';
        this.keywordApi = 'unknown';
        this.volumeApi = 'unknown';
        this.initialApi = 'UNSUPPORTED';
        this.touchLocked = false;
        this.sessionId = 0;
        this.roundId = 0;
        this.resultLocked = false;
        this.onKeywordHit = (event) => {
            if (!this.listening || this.resultLocked)
                return;
            const words = (event.args && event.args[0] ? event.args[0] : []);
            this.lastHit = words.join(',');
            this.hitCount += 1;
            this.resultLocked = true;
            this.setStatus('HIT round=' + this.roundId + ' words=' + this.lastHit);
            this.refreshDebug();
        };
        this.onKeywordMiss = (_event) => {
            if (!this.listening)
                return;
            this.missCount += 1;
            this.refreshDebug();
        };
        this.onTouch = (event) => {
            const touch = event.args[0];
            if (touch.phase !== APJS.TouchPhase.Began)
                return;
            if (this.touchLocked || this.listening)
                return;
            this.startListen();
        };
    }
    onInit() {
        try {
            const kBuilder = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Keyword);
            if (kBuilder) {
                kBuilder.setDetectorSource(APJS.AudioSourceType.Microphone, null);
                this.keywordDetector = kBuilder.build();
                this.keywordApi = this.keywordDetector ? 'KeywordDetector OK' : 'build() returned null';
            }
            else {
                this.keywordApi = 'builder null';
            }
            if (this.keywordDetector) {
                this.keywordDetector.targetKeywords = this.keywords;
                this.keywordDetector.enabled = false;
                this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
                this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
                this.micOk = 'KeywordDetector created (mic source set)';
            }
        }
        catch (e) {
            this.keywordApi = 'ERROR ' + String(e);
        }
        try {
            const vBuilder = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(APJS.AudioDetectionType.Volume);
            if (vBuilder) {
                vBuilder.setDetectorSource(APJS.AudioSourceType.Microphone, null);
                this.volumeDetector = vBuilder.build();
                this.volumeApi = this.volumeDetector ? 'VolumeDetector OK' : 'build() returned null';
            }
            else {
                this.volumeApi = 'builder null';
            }
            if (this.volumeDetector) {
                this.volumeDetector.enabled = false;
            }
        }
        catch (e) {
            this.volumeApi = 'ERROR ' + String(e);
        }
        this.initialApi = 'NO STT API in APJS 5.17.0';
        this.refreshDebug();
        this.setStatus('READY tap to listen 5s');
        console.log('[SpeechProbe] keyword=' + this.keywordApi + ' volume=' + this.volumeApi + ' initial=' + this.initialApi);
    }
    onStart() {
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
        this.setLetter(this.targetLetter);
    }
    onUpdate(dt) {
        if (this.volumeDetector && this.volumeDetector.enabled) {
            const v = this.volumeDetector.getResult();
            if (typeof v === 'number')
                this.lastVolume = v;
        }
        if (!this.listening)
            return;
        this.listenTimer -= dt;
        if (this.listenTimer <= 0) {
            this.stopListen(this.resultLocked ? 'DONE with hit' : 'TIMEOUT no hit');
        }
        else {
            this.refreshDebug();
        }
    }
    onDestroy() {
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
        if (this.keywordDetector) {
            this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
            this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
        }
    }
    startListen() {
        this.touchLocked = true;
        this.sessionId += 1;
        this.roundId = this.sessionId;
        this.listening = true;
        this.listenTimer = 5;
        this.resultLocked = false;
        this.hitCount = 0;
        this.missCount = 0;
        this.lastHit = '-';
        if (this.keywordDetector) {
            this.keywordDetector.targetKeywords = this.keywords;
            this.keywordDetector.enabled = true;
        }
        if (this.volumeDetector)
            this.volumeDetector.enabled = true;
        this.setStatus('LISTENING 5s session=' + this.sessionId);
        this.refreshDebug();
        console.log('[SpeechProbe] listen start session=' + this.sessionId + ' keywords=' + this.keywords.join(','));
    }
    stopListen(reason) {
        this.listening = false;
        this.listenTimer = 0;
        if (this.keywordDetector)
            this.keywordDetector.enabled = false;
        if (this.volumeDetector)
            this.volumeDetector.enabled = false;
        this.touchLocked = false;
        this.setStatus(reason + ' hits=' + this.hitCount + ' last=' + this.lastHit);
        this.refreshDebug();
        console.log('[SpeechProbe] stop ' + reason + ' hits=' + this.hitCount + ' miss=' + this.missCount + ' vol=' + this.lastVolume);
    }
    setLetter(letter) {
        if (!this.letterText)
            return;
        const t = this.letterText.getComponent('Text');
        if (t)
            t.text = letter;
    }
    setStatus(msg) {
        if (!this.statusText)
            return;
        const t = this.statusText.getComponent('Text');
        if (t)
            t.text = msg;
    }
    refreshDebug() {
        if (!this.debugText)
            return;
        const t = this.debugText.getComponent('Text');
        if (!t)
            return;
        const lines = [
            'INITIAL: ' + this.initialApi,
            'KEYWORD: ' + this.keywordApi,
            'VOLUME: ' + this.volumeApi,
            'mic: ' + this.micOk,
            'target: ' + this.targetLetter + ' [' + this.keywords.join(',') + ']',
            'signal: hit=' + this.lastHit + ' vol=' + (Math.round(this.lastVolume * 1000) / 1000),
            't=' + (Math.max(0, this.listenTimer)).toFixed(1) + 's hits=' + this.hitCount + ' miss=' + this.missCount,
            'result: ' + (this.resultLocked ? 'MATCH keyword' : (this.listening ? 'listening' : 'idle')),
        ];
        t.text = lines.join('\n');
    }
};
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], SpeechFeasibilityProbe.prototype, "letterText", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], SpeechFeasibilityProbe.prototype, "debugText", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], SpeechFeasibilityProbe.prototype, "startButton", void 0);
__decorate([
    serializeSceneObjectFlag,
    serializeProperty
], SpeechFeasibilityProbe.prototype, "statusText", void 0);
SpeechFeasibilityProbe = __decorate([
    component()
], SpeechFeasibilityProbe);
exports.SpeechFeasibilityProbe = SpeechFeasibilityProbe;
