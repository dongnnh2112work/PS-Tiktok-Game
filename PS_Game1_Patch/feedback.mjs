// Reference logic for porting to the existing APJS project. No audio engine here.
// Input is the actual detector output, never the displayed prompt.
export function createFeedback(groups) {
  const index = new Map();
  const norm = s => s.trim().toLowerCase().normalize('NFC');
  for (const [letter,words] of Object.entries(groups))
    for (const word of words) index.set(norm(word),letter);
  let current=null, token=0;
  function begin(letter,startMs,endMs,mode) {
    current={letter,startMs,endMs,mode,pass:false,last:'',lastMs:-Infinity};
    return ++token;
  }
  function stop(){ current=null; ++token; }
  function detected(id,raw,nowMs){
    const r=current;
    if(!r || id!==token || r.mode!=='KEYWORD' || r.pass ||
       !Number.isFinite(nowMs) || nowMs<r.startMs || nowMs>=r.endMs) return null;
    const list=Array.isArray(raw)?raw:typeof raw==='string'?raw.split(','):[];
    const words=list.filter(w=>typeof w==='string').map(norm).filter(w=>index.has(w));
    if(!words.length) return null;
    const word=words.find(w=>index.get(w)===r.letter) || words[0];
    if(word===r.last && nowMs-r.lastMs<650) return null;
    r.last=word; r.lastMs=nowMs; r.pass=index.get(word)===r.letter;
    return {word,match:r.pass,scoreDelta:r.pass?1:0,
      label:'Nghe được “'+word+'”',hint:r.pass?'Khớp '+r.letter:'Thử lại với '+r.letter,
      hideAt:Math.min(nowMs+1100,r.endMs)};
  }
  return {begin,detected,stop};
}
