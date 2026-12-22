import os
HERE=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
BUILD=os.path.join(HERE,'.build')
os.makedirs(BUILD,exist_ok=True)
s=open(BUILD+'/v2_out.html',encoding='utf-8').read()
def rep(old,new,cnt=1):
    global s
    assert s.count(old)==cnt,(old[:70],s.count(old))
    s=s.replace(old,new)
# fonts: Plus Jakarta Sans (SIL OFL, Google Fonts) joins IBM Plex Sans Thai (SIL OFL)
rep("family=Inter:wght@300;400;500;600;700&display=swap","family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap")
rep("</head>\n<body>","</head>\n<body data-view=\"dash\">")
rep("<main>","<main hidden>")
rep('<section class="view" id="v-props"','<section class="view" id="v-dash" hidden aria-label="ภาพรวม"></section>\n<section class="view" id="v-props"')
# core: patchListing can keep the edit time (favourites are not edits)
rep("function patchListing(id,patch){\n  return getListing(id).then(function(r){if(!r)return null;Object.assign(r,patch,{updatedAt:Date.now()});",
    "function patchListing(id,patch,keepTime){\n  return getListing(id).then(function(r){if(!r)return null;Object.assign(r,patch,keepTime?{}:{updatedAt:Date.now()});")
# core: paste from the dashboard goes through the Studio's own Smart Paste
rep("setShowView:function(f){showViewFn=f},","setShowView:function(f){showViewFn=f},\n  pasteLine:function(t){showViewFn('studio');$('paste').value=t;$('paste-go').click()},")
# theme cards preview their brochure colours; the page chrome keeps the fixed pastel identity
rep("dot.style.background=THEMES[id].fill;","dot.style.background=THEMES[id].fill;l.style.setProperty('--t1',THEMES[id].g1);l.style.setProperty('--t2',THEMES[id].g2);l.style.setProperty('--t3',THEMES[id].fill);")
rep('aria-label="สีของโบรชัวร์และหน้าแอป"','aria-label="สีของโบรชัวร์"')
# photos: drag to reorder (desktop); the "make main" button remains for touch
rep("photos=[],logo=null,photoOwner=null;","photos=[],logo=null,photoOwner=null,dragFrom=-1;")
rep("      box.appendChild(el);\n    })(i0);","""      if(src){el.draggable=true;
        el.addEventListener('dragstart',function(e){dragFrom=i;el.classList.add('dragging');try{e.dataTransfer.setData('text/plain','photo');e.dataTransfer.effectAllowed='move'}catch(x){}});
        el.addEventListener('dragend',function(){el.classList.remove('dragging');dragFrom=-1;Array.prototype.forEach.call(document.querySelectorAll('.slot.over'),function(n){n.classList.remove('over')})});}
      el.addEventListener('dragover',function(e){if(dragFrom>=0&&photos[i]&&dragFrom!==i){e.preventDefault();el.classList.add('over')}});
      el.addEventListener('dragleave',function(){el.classList.remove('over')});
      el.addEventListener('drop',function(e){if(dragFrom<0||!photos[i])return;e.preventDefault();var mv=photos.splice(dragFrom,1)[0];photos.splice(i,0,mv);dragFrom=-1;photosChanged()});
      box.appendChild(el);
    })(i0);""")

# ---- V4 core: brand kit bridge, mint brochure theme, watermark hook, new view sections
rep("<body data-view=\"dash\">","<body data-view=\"dash\">")
rep('<section class="view" id="v-props"','<section class="view" id="v-proposals" hidden aria-label="ข้อเสนอลูกค้า"></section>\n<section class="view" id="v-brand" hidden aria-label="แบรนด์"></section>\n<section class="view" id="v-props"')
rep('<meta name="theme-color" content="#faf8ff">','<meta name="theme-color" content="#F8FCFD">')
# a Fresh Mint brochure theme joins the two existing ones (existing saved choices keep working)
rep("var THEME_KEY='proagent.theme.v1',themeId='lavender'","THEMES.mint={name:'Fresh Mint',desk:'#f4fbf8',line:'#d3ece2',line2:'#b3dcc9',fill:'#3f9a86',ink:'#1d5e51',tint:'#e8f6f1',sub:'#3f5a55',ph:'#66827c',g1:'#eef9f5',g2:'#c7e8db',hero1:'#2f7f7a',hero2:'#18433f',acc2:'#5b9bd5'};\nvar THEME_KEY='proagent.theme.v1',themeId='lavender'")
rep("  setShowView:function(f){showViewFn=f},","""  setShowView:function(f){showViewFn=f},
  getContact:function(){return {n:$('a-name').value,p:$('a-phone').value,l:$('a-line').value,c:$('a-company').value}},
  setContact:function(c){$('a-name').value=c.n||'';$('a-phone').value=c.p||'';$('a-line').value=c.l||'';$('a-company').value=c.c||'';$('remember').checked=true;saveContact();if(data)renderCard();queueSave()},
  logoUrl:function(){try{return logo?logo.toDataURL('image/png'):''}catch(e){return ''}},
  avatarUrl:function(){try{return avatar?avatar.toDataURL('image/png'):''}catch(e){return ''}},
  pickLogo:function(done){var i=$('logo'),f=function(){setTimeout(function(){done&&done()},700);i.removeEventListener('change',f)};i.addEventListener('change',f);i.click()},
  pickAvatar:function(done){var i=$('avatar'),f=function(){setTimeout(function(){done&&done()},700);i.removeEventListener('change',f)};i.addEventListener('change',f);i.click()},
  themes:function(){return Object.keys(THEMES).map(function(k){var t=THEMES[k];return [k,t.name,t.fill,t.g1,t.g2]})},
  getTheme:function(){return themeId},
  setTheme:function(id){if(!THEMES[id])return;themeId=id;var r=document.querySelector('input[name=theme][value='+id+']');if(r)r.checked=true;themeChanged()},""")
rep("  oc.drawImage(cv,0,0);\n  out.marks=marks;","  oc.drawImage(cv,0,0);\n  try{if(window.KlozeBrand)window.KlozeBrand.wm(oc,W,y)}catch(e){}\n  out.marks=marks;")

# tiny local error log, installed first so early errors are captured (messages only, no user data)
rep("<head>\n<meta charset=\"utf-8\">","<head>\n<meta charset=\"utf-8\">\n<script>(function(){function log(m,src,ln){try{var a=JSON.parse(localStorage.getItem('kloze.errlog')||'[]');if(!Array.isArray(a))a=[];a.push({t:Date.now(),m:String(m).slice(0,300),s:String(src||'').split('/').pop().slice(0,60),l:ln||0,v:(location.hash||'#dash')});localStorage.setItem('kloze.errlog',JSON.stringify(a.slice(-30)))}catch(e){}}window.addEventListener('error',function(e){if(e.target&&e.target!==window)return;log(e.message,e.filename,e.lineno)});window.addEventListener('unhandledrejection',function(e){log('promise: '+(e.reason&&e.reason.message||e.reason),'',0)})})();</script>")
css=open(HERE+'/k3.css',encoding='utf-8').read()
css+='\n'+open(HERE+'/k4.css',encoding='utf-8').read()
css+='\n'+open(HERE+'/k5.css',encoding='utf-8').read()
rep('<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js" integrity="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k" crossorigin="anonymous"></script>','<style id="k3">\n'+css+'</style>\n<script src="https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js" integrity="sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k" crossorigin="anonymous"></script>')
# V7 polish: no emoji as program icons (the generated post/brochure text keeps its own emoji: that is the user's output, not the app's UI)
rep('id="hook-shuffle">🔄 สุ่มคำใหม่</button>','id="hook-shuffle">สุ่มคำใหม่</button>')
rep("flash(this,'🔄 ได้คำใหม่แล้ว')","flash(this,'ได้คำใหม่แล้ว')")
rep("b.dataset.b=i;b.textContent=t;","b.dataset.b=i;b.textContent=i?t.replace(/^[^\\sก-๙A-Za-z0-9]+\\s*/,''):t;")
open(REPO+'/app/index.html','w',encoding='utf-8').write(s)
print('v3 ok',len(s))
