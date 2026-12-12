const fs=require('fs'),{execFileSync:run}=require('child_process');
const blue='#082c85',g='url(#gold)',b='url(#blue)';
function sprite(n,w,h,c){
let svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="gold" x2="0%" y2="100%"><stop stop-color="#fffbea"/><stop offset=".5" stop-color="#ffdf73"/><stop offset="1" stop-color="#efa024"/></linearGradient><linearGradient id="blue" x2="0%" y2="100%"><stop stop-color="#165be3"/><stop offset="1" stop-color="#041955"/></linearGradient></defs>${c}</svg>`;
fs.writeFileSync('reference/'+n+'.svg',svg);run('inkscape',['reference/'+n+'.svg','-o','assets/'+n+'.png'],{stdio:'ignore'})}
const txt=(x,y,s,t,f=blue)=>`<text x="${x}" y="${y}" font-family="Noto Sans" font-weight="bold" font-size="${s}" text-anchor="middle" fill="${f}">${t}</text>`;
const box=(w,h,r,f,k)=>`<rect x="6" y="6" width="${w-12}" height="${h-12}" rx="${r}" fill="${f}" stroke="${k}" stroke-width="6"/>`;
const star='<path d="M48 0Q52 44 96 48Q52 52 48 96Q44 52 0 48Q44 44 48 0" fill="url(#gold)"/>';
sprite('spark',96,96,star);
for(let [n,t] of [['start','CHẠM ĐỂ BẮT ĐẦU'],['replay','CHƠI LẠI']])sprite(n,548,112,box(548,112,52,g,'#ffffff')+txt(274,71,40,t));
for(let [n,f,k] of [['active',g,'#fff'],['done',b,'#ffe194'],['pending','#304366','#fff']])sprite(n,144,144,box(144,144,66,f,k)+(n==='pending'?txt(72,98,75,'?','#fff'):''));
sprite('rail',24,512,box(24,512,6,g,'#fff'));
sprite('brand_temp',160,96,txt(80,73,73,'P/S'));
sprite('prompt',840,112,box(840,112,50,b,'#ffdf85')+txt(420,69,35,'CHÚC TẾT BẮT ĐẦU BẰNG CHỮ','#fff'));
sprite('clock',214,96,box(214,96,42,b,'#ffdf85'));
sprite('result',860,436,box(860,436,64,b,'#ffc854')+'<rect x="21" y="21" width="818" height="394" rx="53" stroke="#ffebac" stroke-width="2" fill="none"/>'+txt(430,98,36,'P/S   TẾT RỘN RÀNG','#fff')+txt(430,202,79,'DẺO MIỆNG',g)+txt(430,302,82,'ĂN TẾT!',g)+txt(430,376,33,'ĐÃ HOÀN THÀNH 3 LƯỢT','#fff'));
let files=fs.readdirSync('assets').filter(x=>x.endsWith('.png')).sort();
let m=files.map(file=>{let a=fs.readFileSync('assets/'+file);return {file,width:a.readUInt32BE(16),height:a.readUInt32BE(20),bytes:a.length}});fs.writeFileSync('manifest.json',JSON.stringify(m,null,2));
