
/**
 * Voice QA helper — does NOT own a KeywordDetector.
 * Attach only for VOICE_TEST / lab UI. Prefer GameManager.voiceTestMode
 * so a single detector owner stays in GameManager (V3 §4).
 */
@component()
export class SpeechFeasibilityProbe extends APJS.BasicScriptComponent {
  @serializeProperty letterText!: APJS.SceneObject;
  @serializeProperty debugText!: APJS.SceneObject;
  @serializeProperty startButton!: APJS.SceneObject;
  @serializeProperty statusText!: APJS.SceneObject;

  private readonly letters = ['T', 'S', 'M'];
  private readonly keywords: Record<string, string[]> = {
    T: ['tài', 'tết', 'tiền', 'tấn'],
    S: ['sức', 'sung', 'sống'],
    M: ['may', 'mạnh', 'mừng'],
  };
  private letterIdx = 0;
  private note =
    'Probe không tạo KeywordDetector riêng. Bật GameManager.voiceTestMode để QA giọng nói.';

  private onTouch = (event: APJS.IEvent) => {
    const touch = event.args[0] as APJS.TouchData;
    if (touch.phase !== APJS.TouchPhase.Began) return;
    this.letterIdx = (this.letterIdx + 1) % this.letters.length;
    this.refresh();
  };

  onInit(): void {
    console.log('[SpeechProbe] ' + this.note);
  }

  onStart(): void {
    APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
    this.refresh();
  }

  onDestroy(): void {
    APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
  }

  private refresh(): void {
    const letter = this.letters[this.letterIdx];
    const list = this.keywords[letter] || [];
    this.setText(this.letterText, letter);
    this.setText(this.statusText, 'Chữ ' + letter + ' · ' + list.join(' · '));
    this.setText(
      this.debugText,
      [
        'VOICE QA UI ONLY',
        'Không build detector song song',
        'Dùng GameManager.voiceTestMode',
        'arm ALL_RUN | ACTIVE_ROUND',
        'target: ' + letter + ' [' + list.join(',') + ']',
        this.note,
      ].join('\n'),
    );
  }

  private setText(obj: APJS.SceneObject, value: string): void {
    if (!obj) return;
    const t = obj.getComponent('Text') as APJS.Text;
    if (t) t.text = value;
  }
}
