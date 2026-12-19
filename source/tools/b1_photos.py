"""Phase B1 polish: photo-shape test data. Generates deterministic JPEGs in portrait / landscape / square / panorama / tall shapes
(four coloured corner markers + a centre dot so cropping and distortion are easy to detect) and writes them into sample listings.
Optional: pass real=<path to a photo> to crop that photo into the same shapes for visual review (the photo itself is never stored in the repo)."""
import base64, io, os
from PIL import Image, ImageDraw, ImageFilter
SHAPES = {'landscape': (1600, 1067), 'wide': (1680, 720), 'portrait': (900, 1200), 'tall': (720, 1280), 'square': (1100, 1100)}
MARK = {'tl': (230, 40, 40), 'tr': (30, 170, 60), 'bl': (40, 80, 230), 'br': (240, 200, 20)}
def _scene(w, h, seed):
    im = Image.new('RGB', (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):  # sky gradient
        t = y / h; d.line([(0, y), (w, y)], fill=(int(150 + 80 * t), int(195 + 40 * t), int(240 - 20 * t)))
    d.rectangle([0, int(h * .72), w, h], fill=(96, 150, 104))
    bw, bh = int(w * .32), int(h * .42); x0 = int(w * (.28 + .05 * (seed % 3))); y0 = int(h * .72) - bh
    d.rectangle([x0, y0, x0 + bw, y0 + bh], fill=(228, 214, 196)); d.polygon([(x0 - 12, y0), (x0 + bw // 2, y0 - bh // 3), (x0 + bw + 12, y0)], fill=(176, 92, 70))
    for i in range(3):
        for j in range(2):
            d.rectangle([x0 + 24 + i * (bw // 3), y0 + 30 + j * (bh // 2.4), x0 + 24 + i * (bw // 3) + bw // 6, y0 + 30 + j * (bh // 2.4) + bh // 5], fill=(110, 150, 190))
    return im
def _mark(im):
    w, h = im.size; s = max(26, int(min(w, h) * .07)); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, s, s], fill=MARK['tl']); d.rectangle([w - s, 0, w, s], fill=MARK['tr'])
    d.rectangle([0, h - s, s, h], fill=MARK['bl']); d.rectangle([w - s, h - s, w, h], fill=MARK['br'])
    c = (w // 2, h // 2); r = s // 2; d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], fill=(255, 255, 255), outline=(40, 40, 40), width=3)
    return im
def make(kind, real=None, seed=0):
    w, h = SHAPES[kind]
    if real:
        src = Image.open(real).convert('RGB'); sw, sh = src.size; ar = w / h
        cw, ch = (sw, int(sw / ar)) if sw / sh < ar else (int(sh * ar), sh)
        x, y = (sw - cw) // 2, (sh - ch) // 2; im = src.crop((x, y, x + cw, y + ch)).resize((w, h))
    else:
        im = _scene(w, h, seed).filter(ImageFilter.GaussianBlur(.6))
    im = _mark(im); b = io.BytesIO(); im.save(b, 'JPEG', quality=78)
    return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def photo_sets(real=None):
    k = lambda n, i=0: make(n, real, i)
    return [[k('landscape'), k('portrait', 1), k('square', 2)], [k('portrait', 3)], [k('square', 4)], [k('wide', 5)], [k('tall', 6)]]
EDIT_PHOTOS = """async(sets)=>{const db=await new Promise((res,rej)=>{const q=indexedDB.open('proagent.listings');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
 const all=await new Promise(res=>{const r=db.transaction('listings').objectStore('listings').getAll();r.onsuccess=()=>res(r.result)});
 all.sort((a,b)=>String(a.name).localeCompare(String(b.name),'th'));
 const pool=all.filter(x=>x.name.indexOf('สวนตัวอย่าง')<0&&x.name.indexOf('ทาวน์โฮมตัวอย่าง')<0);
 pool.forEach((x,i)=>{if(sets[i])x.photos=sets[i]});
 await new Promise(res=>{const tx=db.transaction('listings','readwrite');const s=tx.objectStore('listings');pool.forEach(x=>s.put(x));tx.oncomplete=res});
 return pool.length}"""
def apply(pg, B, real=None):
    pg.evaluate(EDIT_PHOTOS, photo_sets(real)); pg.goto(B + '/app/'); pg.wait_for_timeout(700)
