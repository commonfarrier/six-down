import os, sys, subprocess, time
from playwright.sync_api import sync_playwright
D=sys.argv[1]; OUT=os.path.join(D,'store-art'); os.makedirs(OUT,exist_ok=True)
srv=subprocess.Popen(['node','server.js','8105'],cwd=D,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(1.2)

# The cover: the game's felt, a staircase of doubles from 6-6 down to 0-0 (the game's whole idea),
# and the title. The top-left corner stays clear for CrazyGames' label.
BUILD = r"""
(([W,H,cfg])=>{
 const {tw,sx,sy,x0,y0,tx,ty,ts,lines,kick,rot}=cfg;
 const SV=[...document.querySelectorAll('.stair span')].map(x=>x.innerHTML);
 const tiles=[6,5,4,3,2,1,0].map((n,i)=>{
   const x=x0+i*sx,y=y0+i*sy,r=(i%2?1:-1)*rot+(i-3)*1.2;
   return `<div class="ct" style="left:${x}px;top:${y}px;width:${tw}px;height:${tw*2}px;transform:rotate(${r}deg);z-index:${10-i}">${SV[i]}</div>`}).join('');
 const cv=document.createElement('div');cv.id='cv';cv.style.cssText=`width:${W}px;height:${H}px`;document.body.appendChild(cv);cv.innerHTML=`
  <div class="glow"></div>${tiles}
  <div class="ttl" style="left:${tx}px;top:${ty}px">
   <p class="k" style="font-size:${kick}px">Dominoes</p>
   <h1 style="font-size:${ts}px">${lines.join('<br>')}</h1></div>`;
 const st=document.createElement('style');st.textContent=`
  html,body{margin:0;background:#33090d;overflow:hidden;max-width:none!important}
  #cv{position:fixed!important;left:0;top:0;z-index:99999}
  #cv{position:relative;overflow:hidden;background:radial-gradient(110% 90% at 62% 28%,#9a3038 0%,#74222a 38%,#3d0d12 100%)}
  #cv::after{content:"";position:absolute;inset:0;box-shadow:inset 0 0 ${Math.round(W*.09)}px #00000088;pointer-events:none;z-index:30}
  .glow{position:absolute;inset:0;background:radial-gradient(40% 35% at 70% 35%,#ffd9a022,transparent 70%)}
  .ct{position:absolute;filter:drop-shadow(0 ${tw*.09}px ${tw*.12}px #00000080) drop-shadow(0 ${tw*.02}px ${tw*.02}px #0000004d)}
  .ct svg{width:100%;height:100%;display:block}
  .ttl{position:absolute;z-index:20;color:#f6eedf}
  .ttl h1{margin:0;font-family:"Big Shoulders Display",Impact,sans-serif;font-weight:800;line-height:.84;letter-spacing:-.01em;text-transform:uppercase;text-shadow:0 .03em .06em #00000070}
  .ttl .k{margin:0 0 .35em .08em;font-family:"Instrument Sans",sans-serif;font-weight:600;letter-spacing:.32em;text-transform:uppercase;color:#e9b949}`;
 document.head.appendChild(st);
})
"""
SIZES={
 'cover-landscape-1920x1080.png':(1920,1080,dict(tw=150,sx=120,sy=90,x0=960,y0=80,rot=4,tx=150,ty=600,ts=300,lines=['Six Down'],kick=34)),
 'cover-portrait-800x1200.png':(800,1200,dict(tw=104,sx=-86,sy=70,x0=620,y0=60,rot=4,tx=64,ty=740,ts=205,lines=['Six','Down'],kick=24)),
 'cover-square-800x800.png':(800,800,dict(tw=84,sx=68,sy=48,x0=270,y0=64,rot=4,tx=58,ty=470,ts=170,lines=['Six Down'],kick=21)),
}
try:
  with sync_playwright() as p:
    b=p.chromium.launch()
    for f,(w,h,cfg) in SIZES.items():
      g=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
      g.goto('http://localhost:8105/?test'); g.wait_for_timeout(600); g.evaluate('document.fonts.ready')
      g.evaluate(BUILD+'(arguments_)'.replace('arguments_','[%d,%d,%s]'%(w,h,__import__('json').dumps(cfg))) if False else BUILD.strip()+'([%d,%d,%s])'%(w,h,__import__('json').dumps(cfg)))
      g.wait_for_timeout(300); g.evaluate('document.fonts.ready')
      g.screenshot(path=os.path.join(OUT,f)); g.close(); print('made',f)
    b.close()
finally: srv.terminate()
