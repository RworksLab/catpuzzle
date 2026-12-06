const fs=require('fs');const path=require('path');const R=(...a)=>path.join(__dirname,'..',...a);
const st=JSON.parse(fs.readFileSync(R('data','stages50.json')));const Core=require('./core.js');
const H={
1:['まずは「いちばん遠い寝床」の希望から。窓からの歩数をそれぞれの寝床で数えてみよう。','壁ぎわの寝床は左右の2つだけ。1つがうまったら、残りは…？'],
2:['観葉植物からいちばん遠い寝床は、1つしかないよ。','時計から4マス以上はなれた寝床を数えてみよう。'],
3:['ここあは窓の近くが好き。窓から2マス以内の寝床に印をつけるつもりで見てみよう。','ここあの位置が分かると、ぷりんの「左」「下」がぐっとしぼれるよ。'],
4:['おもちは「ぷりんより左」。左の端の列から考えてみよう。','ぷりんとあずきは同じたての列。あずきは本棚の近くだよ。'],
5:['しらたまはランプの近く、あずきは暖炉の近く。まずは候補を書き出そう。','候補が2つまでしぼれたら、片方に仮置きして、だれかの希望がこわれないか試してみよう。'],
6:['みるくは暖炉の近く。さらに、みるくのとなりを希望している猫が2匹いるよ。','となりを希望する猫が多い場所は、空きマスがたくさん必要。寝床のつながり方に注目。'],
7:['「となり同士なら…」の条件は、その2匹がとなりにならなければ気にしなくてOK。','ここあは暖炉の近く、しらたまは本棚の近く。まずは下の段から考えよう。'],
8:['もなかはランプの近く、おもちは「もなかより左」。下の段から攻めよう。','あずきは時計の近く。おもちは「あずきのとなり」。ここから上の段がつながるよ。'],
};
function autoHint(s){
  const S=Core.parseStage(s);let best=null;
  for(const k of s.cats){const u=(s.conds[k]||[]).filter(c=>!c.c&&!c.a);if(!u.length)continue;
    const n=S.beds.filter(b=>u.every(c=>Core.evalCond(Object.assign({o:k},c),{[k]:b},S))).length;
    if(!best||n<best.n)best={k,n,c:u[0]};}
  const nm=Core.CATS;
  if(best&&best.n<=3)return [`まずは${nm[best.k].name}から。「${Core.condText(best.c)}」に合う寝床は${best.n}か所だけだよ。`];
  if(best)return [`${nm[best.k].name}の「${Core.condText(best.c)}」から候補をしぼってみよう。ほかの猫との関係も組み合わせてね。`];
  return ['まずは「となり」の希望が多い猫から考えてみよう。'];
}
const REN=[['しらたま','わたあめ'],['きなこ','みかん'],['あずき','のり'],['ぷりん','あられ'],['おもち','ごま']];
st.forEach(s=>s.hints=(s.oldId?H[s.oldId]:autoHint(s)).map(h=>REN.reduce((t,[a,b])=>t.split(a).join(b),h)));
const SP=R('assets','sprites')+'/', b64=f=>'data:image/webp;base64,'+fs.readFileSync(SP+f+'.webp').toString('base64');
const MAP={milk:['white_a','white_b'],cocoa:['siamese_b','siamese_a'],monaka:['calico_a','calico_b'],shiratama:['wata_a','fluffy_b'],kinako:['orange_b','orange_a'],azuki:['black_a','nori_s'],purin:['tabby_a','tabby_b'],omochi:['hachi_b','hachi_a']};
const IMG={curl:b64('curl_a'),bed:b64('donut'),bear:b64('bear'),mobile:b64('mobile'),furn:{}};for(const f of ['window','fireplace','clock','shelf','lamp','plant','heater'])IMG.furn[f]=b64(f);for(const k in MAP)IMG[k]={a:b64(MAP[k][0]),s:b64(MAP[k][1])};
let t=fs.readFileSync(R('src','template.html'),'utf8');
t=t.replace('/*CORE*/',()=>fs.readFileSync(R('src','core.js'),'utf8')).replace('/*STAGES*/',()=>JSON.stringify(st)).replace('/*IMAGES*/',()=>JSON.stringify(IMG));
const crypto=require('crypto');
const hash=crypto.createHash('sha256').update(t).digest('hex').slice(0,10);
// 内容が同じなら番号も同じ（変更があったときだけ「アップデートあり」になる）
let prev={};try{prev=JSON.parse(fs.readFileSync(R('version.json'),'utf8'))}catch(e){}
const now=new Date();const pad=n=>String(n).padStart(2,'0');
const date=prev.hash===hash&&prev.date?prev.date:`${now.getFullYear()}.${pad(now.getMonth()+1)}.${pad(now.getDate())}`;
const version=prev.hash===hash&&prev.version?prev.version:`${date}-${hash.slice(0,6)}`;
t=t.split('/*VERSION*/').join(JSON.stringify(version));
fs.writeFileSync(R('index.html'),t);
fs.writeFileSync(R('version.json'),JSON.stringify({version,hash,date},null,2)+'\n');
console.log('ok',t.length,version);
