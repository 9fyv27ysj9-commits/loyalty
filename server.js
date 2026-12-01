// بطاقة ولاء العطور: خادم بدون أي مكتبات خارجية (Node 18+)
const http = require('http'), fs = require('fs'), crypto = require('crypto');
const PORT = process.env.PORT || 3000;
const PIN = String(process.env.ADMIN_PIN || '1234');
const FILE = process.env.DATA_FILE || './data.json';
const CFG = {
  shop: process.env.SHOP_NAME || 'اسم المتجر',
  total: Math.max(3, Math.min(20, parseInt(process.env.TOTAL, 10) || 8)),
  reward: process.env.REWARD || 'عطر مجاني'
};
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(db));
const view = c => ({ name: c.name, stamps: c.stamps, rewards: c.rewards, total: CFG.total, shop: CFG.shop, reward: CFG.reward });
const sha = s => crypto.createHash('sha256').update(String(s)).digest();
const fails = {};

const CSS = `
:root{--bg:#f6f1f3;--ink:#2b1220;--plum:#3a1230;--plum2:#5a1f48;--gold:#e3bf8a;--rose:#f1d3d6;--muted:#7a5d6e;--surface:#fff;--line:#e2d2da;color-scheme:light dark;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
@media (prefers-color-scheme:dark){:root{--bg:#170a14;--ink:#f3e6ec;--muted:#b8a0ae;--surface:#26111f;--line:#43243a}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:'Cairo',Tahoma,Arial,sans-serif;min-height:100vh;display:flex;justify-content:center;padding:20px 16px 32px}
main{width:100%;max-width:420px}
.card{background:radial-gradient(120% 90% at 100% 0%,var(--plum2),var(--plum));color:#fff;border-radius:24px;padding:24px 20px 20px;box-shadow:0 12px 34px rgba(58,18,48,.45);border:1px solid rgba(227,191,138,.45)}
h1{font:700 28px 'Amiri',Georgia,serif;color:var(--gold);text-align:center;margin:0 0 6px}
.sub{text-align:center;color:var(--rose);font-size:14px;margin:0 0 4px}
.grid{display:grid;gap:10px;margin:18px 0 14px}
.s{aspect-ratio:1;border-radius:50%;border:1.5px dashed rgba(227,191,138,.5);display:grid;place-items:center;color:rgba(227,191,138,.55)}
.s svg{width:62%;height:62%}
.s.on{background:linear-gradient(145deg,#f7e0b8,var(--gold));border:1.5px solid var(--gold);color:var(--plum)}
.s.gift{border-style:solid;color:var(--gold)}
.bar{height:6px;border-radius:6px;background:rgba(255,255,255,.15);overflow:hidden}
.bar i{display:block;height:100%;background:var(--gold);transition:width .3s}
.count{margin-top:8px;font-size:14px;color:var(--rose)}
.qr{background:#fff;padding:12px;border-radius:16px;width:max-content;margin:18px auto 0}
.msg{margin:16px 2px 10px;font-weight:700;text-align:center}
.note{font-size:13px;color:var(--muted);text-align:center;line-height:1.8;margin-top:12px}
input{width:100%;font:400 16px 'Cairo',Tahoma,sans-serif;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--surface);color:var(--ink);margin:10px 0}
button{font:700 17px 'Cairo',Tahoma,sans-serif;border:0;border-radius:14px;padding:14px;width:100%;cursor:pointer;background:var(--gold);color:var(--plum);margin-top:8px}
button.alt{background:transparent;color:var(--muted);border:1px solid var(--line)}
button:focus-visible,input:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
video{width:100%;border-radius:16px;background:#000;aspect-ratio:1;object-fit:cover}
.panel{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:16px;margin-top:12px;text-align:center}
.panel b{font-size:20px}
`;
const FONTS = '<link href="https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cairo:wght@400;700&display=swap" rel="stylesheet">';
const page = (title, body) => '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>' + title + '</title>' + FONTS + '<style>' + CSS + '</style></head><body><main id="app"></main>' + body + '</body></html>';

const COMMON_JS = String.raw`
var BOTTLE='<svg viewBox="0 0 24 24" fill="currentColor"><rect x="9" y="2" width="6" height="3" rx="1"/><rect x="10.5" y="5" width="3" height="2"/><path d="M7 9a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v10a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z"/><circle cx="12" cy="14.5" r="2.2" fill="#0000" stroke="#0006" stroke-width="1"/></svg>';
var GIFT='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="9" width="18" height="12" rx="1.5"/><path d="M3 13h18M12 9v12M12 9C9 9 8 4.5 10.5 4.5S12 9 12 9zm0 0c3 0 4-4.5 1.5-4.5S12 9 12 9z"/></svg>';
var app=document.getElementById('app');
function ar(n){return String(n).replace(/\d/g,function(d){return '٠١٢٣٤٥٦٧٨٩'[d]})}
function cols(n){return n<=5?n:(n%5===0||n>12?5:(n%4===0?4:(n%3===0?3:5)))}
function stampsHtml(c){var h='<div class="grid" style="grid-template-columns:repeat('+cols(c.total)+',1fr)">';
 for(var i=1;i<=c.total;i++){h+= i<=c.stamps?'<div class="s on">'+BOTTLE+'</div>':(i===c.total?'<div class="s gift">'+GIFT+'</div>':'<div class="s">'+BOTTLE+'</div>');}
 return h+'</div><div class="bar"><i style="width:'+(c.stamps/c.total*100)+'%"></i></div><div class="count">'+ar(c.stamps)+' من '+ar(c.total)+' أختام</div>';}
`;

const CUSTOMER = page('بطاقة الولاء', '<script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script><script>' + COMMON_JS + String.raw`
var id=(location.pathname.match(/^\/c\/([a-f0-9]{16})/)||[])[1];
try{id=id||localStorage.getItem('cid')}catch(e){}
var last=-1;
function form(){
 app.innerHTML='<div class="card"><h1 id="sh"></h1><p class="sub">أدخل اسمك لإنشاء بطاقتك</p><input id="nm" maxlength="30" placeholder="الاسم" aria-label="الاسم"><button id="go">إنشاء بطاقتي</button></div>';
 fetch('/api/config').then(function(r){return r.json()}).then(function(c){document.getElementById('sh').textContent=c.shop});
 document.getElementById('go').onclick=function(){var n=document.getElementById('nm').value.trim();if(!n)return;
  fetch('/api/register',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:n})}).then(function(r){return r.json()}).then(function(d){
   id=d.id;try{localStorage.setItem('cid',id)}catch(e){}history.replaceState(null,'','/c/'+id);load();});};
}
function draw(c){
 last=c.stamps;
 app.innerHTML='<div class="card"><h1 id="sh"></h1><p class="sub" id="nm"></p>'+stampsHtml(c)+'<div class="qr" id="qr"></div></div><div class="msg" id="msg"></div><p class="note">أرِ هذا الكود للموظف عند كل عملية شراء ليضيف لك الختم.<br>احفظ الصفحة في الشاشة الرئيسية لتفتحها بسرعة.</p>';
 document.getElementById('sh').textContent=c.shop;document.getElementById('nm').textContent=c.name;
 document.getElementById('msg').textContent=c.stamps>=c.total?'مبروك! هديتك: '+c.reward:'باقي '+ar(c.total-c.stamps)+' للحصول على '+c.reward;
 if(window.QRCode)new QRCode(document.getElementById('qr'),{text:id,width:160,height:160,colorDark:'#3a1230',colorLight:'#ffffff'});
}
function load(){fetch('/api/card/'+id).then(function(r){if(r.status===404){try{localStorage.removeItem('cid')}catch(e){}id=null;form();return null}return r.json()}).then(function(c){if(c&&c.stamps!==last)draw(c)});}
if(id){load();setInterval(function(){if(id)load()},4000);}else form();
</script>`);

const ADMIN = page('الموظف', '<script src="https://cdnjs.cloudflare.com/ajax/libs/jsQR/1.4.0/jsQR.min.js"></script><script>' + COMMON_JS + String.raw`
var pin=sessionStorage.getItem('pin')||'',busy=false,cur=null;
function api(u,m,b){return fetch(u,{method:m||'GET',headers:{'x-pin':pin,'content-type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().then(function(j){j.status=r.status;return j})});}
function login(err){
 app.innerHTML='<div class="card"><h1>دخول الموظف</h1><input id="p" type="password" inputmode="numeric" placeholder="الرمز السري" aria-label="الرمز السري"><button id="go">دخول</button><p class="sub" id="er"></p></div>';
 if(err)document.getElementById('er').textContent=err;
 document.getElementById('go').onclick=function(){pin=document.getElementById('p').value;api('/api/admin/check').then(function(r){if(r.ok){sessionStorage.setItem('pin',pin);scan()}else login(r.status===429?'محاولات كثيرة، انتظر دقيقة':'الرمز غير صحيح')})};
}
var stream=null;
function scan(){
 busy=false;cur=null;
 app.innerHTML='<div class="card"><h1>مسح بطاقة العميل</h1><video id="v" playsinline muted></video><p class="sub" id="st">وجّه الكاميرا نحو كود العميل</p></div><input id="mid" placeholder="أو أدخل كود العميل يدويًا" aria-label="كود العميل" dir="ltr"><button class="alt" id="mb">فتح</button><div id="out"></div>';
 document.getElementById('mb').onclick=function(){var v=document.getElementById('mid').value.trim();if(v)open(v)};
 navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(function(s){
  stream=s;var v=document.getElementById('v');v.srcObject=s;v.play();var c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  (function tick(){var v=document.getElementById('v');if(!v)return;
   if(!busy&&v.readyState===v.HAVE_ENOUGH_DATA){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);var d=x.getImageData(0,0,c.width,c.height),q=window.jsQR&&jsQR(d.data,d.width,d.height);if(q&&/^[a-f0-9]{16}$/.test(q.data))open(q.data);}
   requestAnimationFrame(tick);})();
 }).catch(function(){document.getElementById('st').textContent='تعذّر فتح الكاميرا، استخدم الإدخال اليدوي';});
}
function open(cid){busy=true;api('/api/admin/customer/'+cid).then(function(r){
 var o=document.getElementById('out');
 if(r.status===401){login('الرمز غير صحيح');return}
 if(r.status===404){o.innerHTML='<div class="panel">العميل غير موجود</div><button id="again">مسح آخر</button>';document.getElementById('again').onclick=scan;return}
 cur=cid;show(r,'');});}
function show(c,note){
 var o=document.getElementById('out'),full=c.stamps>=c.total;
 o.innerHTML='<div class="panel"><b id="n"></b><div class="count" style="color:var(--muted)">'+ar(c.stamps)+' من '+ar(c.total)+(full?' · مكتملة':'')+'</div><div class="msg" id="nt"></div></div>'+(full?'<button id="rd">تسليم الهدية: '+'</button>':'<button id="st">إضافة ختم</button>')+'<button class="alt" id="again">مسح عميل آخر</button>';
 document.getElementById('n').textContent=c.name;document.getElementById('nt').textContent=note;
 var b=document.getElementById('rd');if(b){b.textContent='تسليم الهدية: '+c.reward;b.onclick=function(){api('/api/admin/redeem','POST',{id:cur}).then(function(r){show(r,r.error?r.error:'تم تسليم الهدية وبدأت بطاقة جديدة')})}}
 b=document.getElementById('st');if(b)b.onclick=function(){api('/api/admin/stamp','POST',{id:cur}).then(function(r){show(r.name?r:Object.assign({},c),r.error?r.error:'تمت إضافة الختم')})};
 document.getElementById('again').onclick=scan;
}
if(pin)api('/api/admin/check').then(function(r){r.ok?scan():login()});else login();
</script>`);

const send = (res, code, obj, type) => { res.writeHead(code, { 'content-type': type || 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(type ? obj : JSON.stringify(obj)); };
const body = req => new Promise(r => { let d = ''; req.on('data', c => { d += c; if (d.length > 5000) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(d || '{}')); } catch (e) { r({}); } }); });

http.createServer(async (req, res) => {
  const url = req.url.split('?')[0], ip = req.socket.remoteAddress;
  if (req.method === 'GET' && (url === '/' || url.startsWith('/c/'))) return send(res, 200, CUSTOMER, 'text/html; charset=utf-8');
  if (req.method === 'GET' && url === '/admin') return send(res, 200, ADMIN, 'text/html; charset=utf-8');
  if (req.method === 'GET' && url === '/api/config') return send(res, 200, CFG);
  if (req.method === 'POST' && url === '/api/register') {
    const b = await body(req), name = String(b.name || '').trim().slice(0, 30);
    if (!name) return send(res, 400, { error: 'الاسم مطلوب' });
    const id = crypto.randomBytes(8).toString('hex');
    db[id] = { name, stamps: 0, rewards: 0, last: 0 }; save();
    return send(res, 200, { id });
  }
  let m = url.match(/^\/api\/card\/([a-f0-9]{16})$/);
  if (req.method === 'GET' && m) return db[m[1]] ? send(res, 200, view(db[m[1]])) : send(res, 404, { error: 'غير موجود' });

  if (url.startsWith('/api/admin/')) {
    const f = fails[ip] || { n: 0, t: Date.now() };
    if (Date.now() - f.t > 60000) { f.n = 0; f.t = Date.now(); }
    if (f.n >= 5) return send(res, 429, { error: 'محاولات كثيرة' });
    if (!crypto.timingSafeEqual(sha(req.headers['x-pin'] || ''), sha(PIN))) { f.n++; fails[ip] = f; return send(res, 401, { error: 'رمز خاطئ' }); }
    if (url === '/api/admin/check') return send(res, 200, { ok: true });
    m = url.match(/^\/api\/admin\/customer\/([a-f0-9]{16})$/);
    if (req.method === 'GET' && m) return db[m[1]] ? send(res, 200, view(db[m[1]])) : send(res, 404, { error: 'غير موجود' });
    if (req.method === 'POST' && (url === '/api/admin/stamp' || url === '/api/admin/redeem')) {
      const b = await body(req), c = db[b.id];
      if (!c) return send(res, 404, { error: 'غير موجود' });
      if (url.endsWith('stamp')) {
        if (c.stamps >= CFG.total) return send(res, 409, { error: 'البطاقة مكتملة، سلّم الهدية أولًا' });
        if (Date.now() - c.last < 30000) return send(res, 429, { error: 'تم الختم قبل لحظات' });
        c.stamps++; c.last = Date.now();
      } else {
        if (c.stamps < CFG.total) return send(res, 409, { error: 'البطاقة غير مكتملة' });
        c.stamps = 0; c.rewards++;
      }
      save(); return send(res, 200, view(c));
    }
  }
  send(res, 404, { error: 'غير موجود' });
}).listen(PORT, () => console.log('يعمل على المنفذ ' + PORT));
