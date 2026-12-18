"""Deterministic technical asset preparation. Source illustrations are AI-created.
Requires Pillow. Does not regenerate the illustrations."""
from PIL import Image, ImageDraw
from pathlib import Path
import math, wave, struct, random
root=Path(__file__).resolve().parents[1]
pub=root/'public/assets'
sheet=Image.open(root/'art-source/combat-sheet.png').convert('RGBA')
spec=[('characters/lyra.png',(0,0,620,580),256),('enemies/wisp.png',(620,0,1274,570),192),('enemies/construct.png',(0,580,620,1235),192),('enemies/eclipse.png',(620,570,1274,1235),256)]
for name,box,size in spec:
    im=sheet.crop(box)
    # Crop to the non-transparent silhouette, then center it in a fixed square.
    bounds=im.getchannel('A').point(lambda x:255 if x>12 else 0).getbbox()
    im=im.crop(bounds); im.thumbnail((size-10,size-10),Image.Resampling.LANCZOS)
    out=Image.new('RGBA',(size,size)); out.alpha_composite(im,((size-im.width)//2,(size-im.height)//2))
    out.save(pub/name,optimize=True)
portrait=Image.open(root/'art-source/lyra-concept.png').convert('RGB')
portrait.thumbnail((768,1152)); portrait.save(pub/'portraits/lyra.webp',quality=88)
# Original, geometric spell UI icons. Render 2x then downsample.
colors={'star':'#81e8f7','frost':'#96bfff','orbit':'#f8d58e','flare':'#ff986f','gravity':'#bca4ff','prism':'#aef8dc','sunwheel':'#ffd27e','heal':'#a6f4bb','vigor':'#ffb5bf','haste':'#d5ecff'}
for name,c in colors.items():
    im=Image.new('RGBA',(192,192));d=ImageDraw.Draw(im)
    d.rounded_rectangle((3,3,189,189),25,fill='#142847',outline='#45627b',width=3)
    d.ellipse((27,27,165,165),outline=c,width=3)
    def poly(n,ri,ro,ang=0):
        return [(96+math.cos(ang+i*math.pi/n)*(ro if i%2==0 else ri),96+math.sin(ang+i*math.pi/n)*(ro if i%2==0 else ri)) for i in range(n*2)]
    if name in ['star','prism','flare','sunwheel']:
        d.polygon(poly(4 if name=='star' else 6,15,59,-math.pi/2),fill=c)
        d.ellipse((80,80,112,112),fill='#fff8df')
    elif name=='frost':
        for i in range(6):
            a=i*math.pi/3;end=(96+55*math.cos(a),96+55*math.sin(a));d.line((96,96,*end),fill=c,width=7)
        d.ellipse((82,82,110,110),fill='#ffffff')
    elif name in ['orbit','gravity']:
        for j in range(3):
            r=52-j*14;d.arc((96-r,96-r,96+r,96+r),j*55,280+j*55,fill=c,width=7)
        d.ellipse((82,82,110,110),fill=c)
    elif name=='heal':
        d.rounded_rectangle((84,48,108,144),5,fill=c);d.rounded_rectangle((48,84,144,108),5,fill=c)
    elif name=='vigor':
        d.ellipse((53,52,102,110),fill=c);d.ellipse((90,52,139,110),fill=c);d.polygon([(55,91),(137,91),(96,147)],fill=c)
    else:
        d.line((58,125,111,63,96,103,139,103),fill=c,width=10,joint='curve')
    im.resize((96,96),Image.Resampling.LANCZOS).save(pub/f'icons/{name}.png')
# Reusable radial glow texture.
im=Image.new('RGBA',(128,128)); px=im.load()
for y in range(128):
 for x in range(128):
    q=max(0,1-math.hypot(x-63.5,y-63.5)/64)
    px[x,y]=(255,255,255,int(q**2*255))
im.save(pub/'effects/glow.png')
# Original synthesized sound effects, mono PCM. No external samples.
sr=22050
def write(name,seconds,fn):
    vals=[max(-32767,min(32767,int(fn(i/sr)*32767))) for i in range(int(sr*seconds))]
    with wave.open(str(pub/f'audio/{name}.wav'),'wb') as w:
        w.setparams((1,2,sr,0,'NONE','not compressed'));w.writeframes(struct.pack('<'+'h'*len(vals),*vals))
for name,f,d in [('cast',720,.15),('hit',170,.11),('collect',1050,.12),('level',570,.36),('boss',95,.6)]:
    write(name,d,lambda t,f=f,d=d: .21*math.sin(2*math.pi*(f*t+f*.52*t*t/d))*min(1,t/.012)*math.exp(-5*t/d))
# Calm original 12-second ambient loop (procedural oscillator, no borrowed melody).
notes=[130.81,164.81,196.00,246.94,146.83,174.61,220.0,261.63]
def ambient(t):
    i=int(t/1.5)%len(notes); u=t%1.5; f=notes[i]
    env=math.sin(math.pi*u/1.5)**2
    return .035*env*(math.sin(2*math.pi*f*t)+.44*math.sin(2*math.pi*f*2*t))+.02*math.sin(2*math.pi*65.406*t)*math.sin(math.pi*t/12)**2
write('ambient',12,ambient)
print('Assets prepared.')
