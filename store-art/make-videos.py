"""Preview videos for CrazyGames: real gameplay, recorded from the game in a headless browser.
Landscape 1920x1080 (16:9) and portrait 1080x1620 (2:3), 18 s, no sound, opening on the static cover."""
import os, sys, re, json, base64, subprocess, time, shutil
sys.path.insert(0, 'D:/tools/pyffmpeg')
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFilter
from playwright.sync_api import sync_playwright

D = sys.argv[1]; ART = os.path.join(D, 'store-art'); WORK = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'vidwork')
shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK)
FPS, TOTAL, COVER_HOLD, FADE = 30, 18.0, 1.2, 0.6
BUILD = re.search(r'BUILD = r"""(.*?)"""', open(os.path.join(ART, 'make-covers.py'), encoding='utf-8').read(), re.S).group(1).strip()

srv = subprocess.Popen(['node', 'server.js', '8106'], cwd=D, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1.2)
URL = 'http://localhost:8106/?test'

AUTO = r"""(()=>{let busy=false;
 setInterval(()=>{const S=__sd.S;
  if(S.phase==='round'||S.phase==='over'){const b=document.querySelector('#ov [data-a="next"],#ov [data-a="go"]');if(b&&!busy){busy=true;setTimeout(()=>{b.click();busy=false},2600)}return}
  if(S.phase!=='play'||S.turn!==0||S.sel!=null||busy)return;
  const m=__sd.legal(0);busy=true;
  if(!m.length){setTimeout(()=>{__sd.knock();busy=false},900);return}
  const hand=S.players[0].hand,x=m.slice().sort((a,b)=>(hand[b.t][0]+hand[b.t][1])-(hand[a.t][0]+hand[a.t][1]))[0];
  setTimeout(()=>{S.sel=x.t;__sd.render();setTimeout(()=>{__sd.tryPlay(x.t,x.k);busy=false},850)},500);
 },150)})()"""

def render_still(b, w, h, scale, cfg, out):
    g = b.new_page(viewport={'width': w, 'height': h}, device_scale_factor=scale)
    g.goto(URL); g.wait_for_timeout(600); g.evaluate('document.fonts.ready')
    g.evaluate(BUILD + '([%d,%d,%s])' % (w, h, json.dumps(cfg))); g.wait_for_timeout(300); g.evaluate('document.fonts.ready')
    g.screenshot(path=out); g.close()

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # opening frames: the static covers (portrait drawn at 1080x1620), and the landscape backdrop with no tiles
        render_still(b, 800, 1200, 1.35, dict(tw=104, sx=-86, sy=70, x0=620, y0=60, rot=4, tx=64, ty=740, ts=205, lines=['Six', 'Down'], kick=24), os.path.join(WORK, 'cover_p.png'))
        render_still(b, 1920, 1080, 1, dict(tw=0, sx=0, sy=0, x0=-999, y0=-999, rot=0, tx=150, ty=330, ts=300, lines=['Six', 'Down'], kick=34), os.path.join(WORK, 'back_l.png'))

        # gameplay, at 520x780 CSS px (a phone-shaped 2:3 window) drawn at 1080x1620
        c = b.new_context(viewport={'width': 520, 'height': 780}, device_scale_factor=1080 / 520)
        c.add_init_script("localStorage.setItem('sixdown.v1',JSON.stringify({name:'You',music:false,mute:true,tut:1,games:6,wins:2}))")
        g = c.new_page(); g.goto(URL); g.wait_for_timeout(800); g.evaluate('document.fonts.ready')
        g.click('#scr [data-a="new"]'); g.wait_for_function('__sd.VIEW.game'); g.wait_for_timeout(600)
        g.evaluate("document.querySelector('#sp')?.click()"); g.wait_for_function("__sd.S.phase==='play'", timeout=20000)
        g.evaluate(AUTO)
        g.wait_for_timeout(9000)  # let a few tiles go down first, so the board has something on it
        cdp = c.new_cdp_session(g); frames = []
        def on_frame(e):
            frames.append((e['metadata']['timestamp'], e['data']))
            try: cdp.send('Page.screencastFrameAck', {'sessionId': e['sessionId']})
            except Exception: pass
        cdp.on('Page.screencastFrame', on_frame)
        cdp.send('Page.startScreencast', {'format': 'jpeg', 'quality': 95, 'maxWidth': 1080, 'maxHeight': 1620, 'everyNthFrame': 1})
        g.wait_for_timeout(int((TOTAL - COVER_HOLD + 1) * 1000))
        cdp.send('Page.stopScreencast'); b.close()
finally:
    srv.terminate()

print('captured', len(frames), 'frames over', round(frames[-1][0] - frames[0][0], 1), 's')
t0 = frames[0][0]; imgs = []
for i, (ts, data) in enumerate(frames):
    fp = os.path.join(WORK, f'raw{i:05d}.jpg'); open(fp, 'wb').write(base64.b64decode(data)); imgs.append((ts - t0, fp))

def game_at(t):  # the latest captured frame at time t of the gameplay
    best = imgs[0][1]
    for ts, fp in imgs:
        if ts <= t: best = fp
        else: break
    return Image.open(best).convert('RGB').resize((1080, 1620), Image.LANCZOS)

cover_p = Image.open(os.path.join(WORK, 'cover_p.png')).convert('RGB').resize((1080, 1620), Image.LANCZOS)
cover_l = Image.open(os.path.join(ART, 'cover-landscape-1920x1080.png')).convert('RGB')
back_l = Image.open(os.path.join(WORK, 'back_l.png')).convert('RGB')
# landscape: the gameplay as a tall panel on the felt, beside the title
PH = 1000; PW = round(PH * 1080 / 1620); PX, PY = 1920 - PW - 150, (1080 - PH) // 2
mask = Image.new('L', (PW, PH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, PW - 1, PH - 1], 28, fill=255)
shadow = Image.new('RGBA', (1920, 1080), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rounded_rectangle([PX, PY + 18, PX + PW, PY + PH + 18], 30, fill=(0, 0, 0, 150))
back_l = Image.alpha_composite(back_l.convert('RGBA'), shadow.filter(ImageFilter.GaussianBlur(28))).convert('RGB')

def land(gm):
    f = back_l.copy(); f.paste(gm.resize((PW, PH), Image.LANCZOS), (PX, PY), mask); return f

def build(kind):
    out = os.path.join(WORK, kind); os.makedirs(out)
    for n in range(int(TOTAL * FPS)):
        t = n / FPS; gt = max(0.0, t - COVER_HOLD)
        gm = game_at(gt)
        live = land(gm) if kind == 'l' else gm
        cov = cover_l if kind == 'l' else cover_p
        if t < COVER_HOLD: fr = cov
        elif t < COVER_HOLD + FADE: fr = Image.blend(cov, live, (t - COVER_HOLD) / FADE)
        else: fr = live
        fr.save(os.path.join(out, f'f{n:05d}.png'), compress_level=1)
    return out

FF = imageio_ffmpeg.get_ffmpeg_exe()
for kind, name in (('l', 'preview-landscape-1920x1080.mp4'), ('p', 'preview-portrait-1080x1620.mp4')):
    d = build(kind); dst = os.path.join(ART, name)
    subprocess.run([FF, '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', os.path.join(d, 'f%05d.png'), '-an', '-c:v', 'libx264',
                    '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', dst], check=True)
    print(name, round(os.path.getsize(dst) / 1e6, 1), 'MB')
    # three stills to check by eye
    for t in (0.5, 6, 15):
        Image.open(os.path.join(d, f'f{int(t*FPS):05d}.png')).save(os.path.join(WORK, f'chk_{kind}_{t}.png'))
