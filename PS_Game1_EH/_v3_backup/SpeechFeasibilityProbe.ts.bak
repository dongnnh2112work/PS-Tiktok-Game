
@component()
export class SpeechFeasibilityProbe extends APJS.BasicScriptComponent {
  @serializeProperty letterText!: APJS.SceneObject;
  @serializeProperty debugText!: APJS.SceneObject;
  @serializeProperty startButton!: APJS.SceneObject;
  @serializeProperty statusText!: APJS.SceneObject;

  private keywordDetector: APJS.KeywordDetector | null = null;
  private volumeDetector: APJS.VolumeDetector | null = null;
  private listening = false;
  private listenTimer = 0;
  private targetLetter = 'P';
  private keywords = ['phát', 'phúc', 'phú'];
  private lastVolume = -1;
  private lastHit = '-';
  private hitCount = 0;
  private missCount = 0;
  private micOk = 'unknown';
  private keywordApi = 'unknown';
  private volumeApi = 'unknown';
  private initialApi = 'UNSUPPORTED';
  private touchLocked = false;
  private sessionId = 0;
  private roundId = 0;
  private resultLocked = false;

  private onKeywordHit = (event: APJS.IEvent) => {
    if (!this.listening || this.resultLocked) return;
    const words = (event.args && event.args[0] ? event.args[0] : []) as string[];
    this.lastHit = words.join(',');
    this.hitCount += 1;
    this.resultLocked = true;
    this.setStatus('HIT round=' + this.roundId + ' words=' + this.lastHit);
    this.refreshDebug();
  };

  private onKeywordMiss = (_event: APJS.IEvent) => {
    if (!this.listening) return;
    this.missCount += 1;
    this.refreshDebug();
  };

  private onTouch = (event: APJS.IEvent) => {
    const touch = event.args[0] as APJS.TouchData;
    if (touch.phase !== APJS.TouchPhase.Began) return;
    if (this.touchLocked || this.listening) return;
    this.startListen();
  };

  onInit(): void {
    try {
      const kBuilder = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(
        APJS.AudioDetectionType.Keyword,
      ) as APJS.KeywordDetectorBuilder | null;
      if (kBuilder) {
        kBuilder.setDetectorSource(APJS.AudioSourceType.Microphone, null);
        this.keywordDetector = kBuilder.build();
        this.keywordApi = this.keywordDetector ? 'KeywordDetector OK' : 'build() returned null';
      } else {
        this.keywordApi = 'builder null';
      }
      if (this.keywordDetector) {
        this.keywordDetector.targetKeywords = this.keywords;
        this.keywordDetector.enabled = false;
        this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
        this.keywordDetector.eventEmitter.on(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
        this.micOk = 'KeywordDetector created (mic source set)';
      }
    } catch (e) {
      this.keywordApi = 'ERROR ' + String(e);
    }

    try {
      const vBuilder = APJS.AudioDetectionModule.getOrCreateAudioDetectionBuilder(
        APJS.AudioDetectionType.Volume,
      ) as APJS.VolumeDetectorBuilder | null;
      if (vBuilder) {
        vBuilder.setDetectorSource(APJS.AudioSourceType.Microphone, null);
        this.volumeDetector = vBuilder.build();
        this.volumeApi = this.volumeDetector ? 'VolumeDetector OK' : 'build() returned null';
      } else {
        this.volumeApi = 'builder null';
      }
      if (this.volumeDetector) {
        this.volumeDetector.enabled = false;
      }
    } catch (e) {
      this.volumeApi = 'ERROR ' + String(e);
    }

    this.initialApi = 'NO STT API in APJS 5.17.0';
    this.refreshDebug();
    this.setStatus('READY tap to listen 5s');
    console.log('[SpeechProbe] keyword=' + this.keywordApi + ' volume=' + this.volumeApi + ' initial=' + this.initialApi);
  }

  onStart(): void {
    APJS.EventManager.getGlobalEmitter().on(APJS.EventType.Touch, this.onTouch);
    this.setLetter(this.targetLetter);
  }

  onUpdate(dt: number): void {
    if (this.volumeDetector && this.volumeDetector.enabled) {
      const v = this.volumeDetector.getResult();
      if (typeof v === 'number') this.lastVolume = v;
    }
    if (!this.listening) return;
    this.listenTimer -= dt;
    if (this.listenTimer <= 0) {
      this.stopListen(this.resultLocked ? 'DONE with hit' : 'TIMEOUT no hit');
    } else {
      this.refreshDebug();
    }
  }

  onDestroy(): void {
    APJS.EventManager.getGlobalEmitter().off(APJS.EventType.Touch, this.onTouch);
    if (this.keywordDetector) {
      this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordHit, this.onKeywordHit);
      this.keywordDetector.eventEmitter.off(APJS.KeywordEventType.KeywordMiss, this.onKeywordMiss);
    }
  }

  private startListen(): void {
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
    if (this.volumeDetector) this.volumeDetector.enabled = true;
    this.setStatus('LISTENING 5s session=' + this.sessionId);
    this.refreshDebug();
    console.log('[SpeechProbe] listen start session=' + this.sessionId + ' keywords=' + this.keywords.join(','));
  }

  private stopListen(reason: string): void {
    this.listening = false;
    this.listenTimer = 0;
    if (this.keywordDetector) this.keywordDetector.enabled = false;
    if (this.volumeDetector) this.volumeDetector.enabled = false;
    this.touchLocked = false;
    this.setStatus(reason + ' hits=' + this.hitCount + ' last=' + this.lastHit);
    this.refreshDebug();
    console.log('[SpeechProbe] stop ' + reason + ' hits=' + this.hitCount + ' miss=' + this.missCount + ' vol=' + this.lastVolume);
  }

  private setLetter(letter: string): void {
    if (!this.letterText) return;
    const t = this.letterText.getComponent('Text') as APJS.Text;
    if (t) t.text = letter;
  }

  private setStatus(msg: string): void {
    if (!this.statusText) return;
    const t = this.statusText.getComponent('Text') as APJS.Text;
    if (t) t.text = msg;
  }

  private refreshDebug(): void {
    if (!this.debugText) return;
    const t = this.debugText.getComponent('Text') as APJS.Text;
    if (!t) return;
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
}
