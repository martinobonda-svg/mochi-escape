"""Fit the wardrobe textiles to the eight original Lea drawings at native resolution."""
import base64, io, json
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

root=Path(__file__).resolve().parents[1]/'radura/tailor'
def load(name):
    return json.loads((root/(name+'.json')).read_text())
def bitmap(record):
    return Image.open(io.BytesIO(base64.b64decode(record['texture']))).convert('RGBA')
body=load('classic')
left=load('leftKeys')['classic']
collars=load('collars')['classic']
def dress(record,cloth,step,seat,name):
    fox=record if isinstance(record,Image.Image) else bitmap(record);w,h=fox.size
    rgb=np.asarray(fox).astype(float);r,g,b,alpha=rgb.transpose(2,0,1)
    x,y=np.meshgrid(np.arange(w),np.arange(h))
    cx,cy,span=seat[0]*w,seat[1]*h,seat[2]*w
    u=(x-cx)/(span*.5)
    # Trace the top of the original teal vest beneath the jaw, robust to stray fibers.
    vest=(g>r*1.04)&(g>b*.96)&(alpha>180)&(y>cy-h*.055)&(y<cy+h*.12)
    columns=np.where((abs(u[0])<.85)&(vest.sum(axis=0)>4))[0]
    seam=np.polyfit(u[0,columns],vest[:,columns].argmax(axis=0),2) if len(columns)>8 else [0,0,cy]
    neckline=np.clip(np.polyval(seam,np.clip(u,-1,1)),cy-h*.035,cy+h*.035)
    depth=np.interp(step,range(8),[1,.94,.82,.68,.65,.68,.82,.94])
    drop=h*({'knit':.15,'moss':.15,'rose':.24,'lagoon':.22}[name])*depth
    # The band widens over the shoulders, with a deeper fold on the breast.
    width=span*(1.025+.075*np.clip((y-neckline)/drop,0,1))
    arch=np.maximum(0,1-np.minimum(abs(u),1)**2)
    top=neckline-drop*.40+(.13*drop*arch)
    v=(y-top)/(drop*(.87+.13*arch))
    tex=bitmap(cloth);tw,th=tex.size
    px=(x-cx)/width+.5
    coords=np.stack([px*tw,v*th],axis=-1).astype('float32')
    # Bilinear sampling uses premultiplied alpha to preserve the fuzzy contour.
    X=coords[:,:,0];Y=coords[:,:,1]
    ix=np.floor(X).astype(int);iy=np.floor(Y).astype(int)
    sx=(X-ix)[:,:,None];sy=(Y-iy)[:,:,None]
    src=np.asarray(tex.convert('RGBa')).astype(float)
    def sample(dx,dy):return src[np.clip(iy+dy,0,th-1),np.clip(ix+dx,0,tw-1)]
    buf=(sample(0,0)*(1-sx)+sample(1,0)*sx)*(1-sy)+(sample(0,1)*(1-sx)+sample(1,1)*sx)*sy
    color=buf[:,:,:3]*255/np.maximum(buf[:,:,3:],1)
    if name=='moss':color=color@np.array([[.21,.28,.18],[.43,.59,.38],[.08,.10,.08]])
    edge=np.clip((y-neckline+1.6)/2.0,0,1)
    # Paws, the rear pack silhouette and the forward cheek retain their original overlap.
    warm=(r>g*1.13)&(g>b*1.05)&(alpha>150)
    occludes=warm&(y>neckline+.035*h)&((abs(u)>.66)|(step==4))
    coverage=(buf[:,:,3]/255)*edge*(~occludes)*(px>=0)*(px<=1)*(v>=0)*(v<=1)
    normal=np.clip(abs(u),0,1)
    light=(1-.15*normal**2-.16*np.exp(-np.maximum(y-neckline,0)/3.2))
    arr=np.uint8(np.clip(color*light[:,:,None],0,255))
    layer=Image.fromarray(arr).convert('RGBA');mask=Image.fromarray(np.uint8(255*coverage));layer.putalpha(mask)
    # Cast a contact shadow onto existing material only.
    shadow=Image.new('L',(w,h));shadow.paste(mask,(0,max(2,round(h*.006))))
    darkness=np.asarray(shadow.filter(ImageFilter.GaussianBlur(2.1)))/255*.29
    base=Image.fromarray(np.uint8(rgb[:,:,:3]*(1-darkness[:,:,None]))).convert('RGBA');base.putalpha(fox.getchannel('A'))
    base.alpha_composite(layer)
    return base
def encode(im):
    stream=io.BytesIO()
    im.save(stream,'WEBP',quality=92,method=4)
    return dict(w=im.width,h=im.height,texture=base64.b64encode(stream.getvalue()).decode())
mid=Image.open(root.parent/'islands'/'turn-classic-2.webp').convert('RGBA')
out={'passageHalf':{}}
for name in ['knit','lagoon','rose','moss']:
    fabric=load('knit' if name=='moss' else name);out[name]=[]
    for step in range(8):
        angle=min(step,8-step);rev=step>4
        record=left.get(str(angle*2),body[str(angle)]) if rev else body[str(angle)]
        im=dress(record,fabric[str(min(3,angle))],step,collars[int(rev)][angle*2],name)
        out[name].append(encode(im))
    out['passageHalf'][name]=encode(dress(mid,fabric['2'],2.5,collars[0][5],name))
(root/'dressedScarves.json').write_text(json.dumps(out,separators=(',',':')))
