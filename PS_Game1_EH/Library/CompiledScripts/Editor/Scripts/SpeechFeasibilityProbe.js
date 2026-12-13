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
/**
 * Voice QA helper — does NOT own a KeywordDetector.
 * Attach only for VOICE_TEST / lab UI. Prefer GameManager.voiceTestMode
 * so a single detector owner stays in GameManager (V3 §4).
 */
let SpeechFeasibilityProbe = class SpeechFeasibilityProbe extends APJS.BasicScriptComponent {
    constructor() {
        super(...arguments);
        this.letters = ['T', 'S', 'M'];
        this.keywords = {
            T: ['tài', 'tết', 'tiền', 'tấn'],
            S: ['sức', 'sung', 'sống'],
            M: ['may', 'mạnh', 'mừng'],
        };
        this.letterIdx = 0;
        this.note = 'Probe không tạo KeywordDetector riêng. Bật GameManager.voiceTestMode để QA giọng nói.';
        this.onTouch = (event) => {
            const touch = event.args[0];
            if (touch.phase !== APJS.TouchPhase.Began)
                return;
            this.letterIdx = (this.letterIdx + 1) % this.letters.length;
            this.refresh();
        };
    }
    onInit() {
        console.log('[SpeechProbe] ' + this.note);
    }
    onStart() {
        APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
        this.refresh();
    }
    onDestroy() {
        APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
    }
    refresh() {
        const letter = this.letters[this.letterIdx];
        const list = this.keywords[letter] || [];
        this.setText(this.letterText, letter);
        this.setText(this.statusText, 'Chữ ' + letter + ' · ' + list.join(' · '));
        this.setText(this.debugText, [
            'VOICE QA UI ONLY',
            'Không build detector song song',
            'Dùng GameManager.voiceTestMode',
            'arm ALL_RUN | ACTIVE_ROUND',
            'target: ' + letter + ' [' + list.join(',') + ']',
            this.note,
        ].join('\n'));
    }
    setText(obj, value) {
        if (!obj)
            return;
        const t = obj.getComponent('Text');
        if (t)
            t.text = value;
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
