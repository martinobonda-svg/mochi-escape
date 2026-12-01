import sys,base64,json,io
from pathlib import Path
import numpy as np
from PIL import Image
import cv2
root=Path(__file__).resolve().parents[1]/'radura'
out=root/'islands'/'turntable';out.mkdir(exist_ok=True)
def get(k):return json.loads((root/'tailor'/(k+'.json')).read_text(encoding='utf-8-sig'))
def decode(entry):return Image.open(io.BytesIO(base64.b64decode(entry['texture']))).convert('RGBA')
left=get('leftKeys')
solver=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
cv2.setNumThreads(3)
def prepare(im,w,h):
 c=np.float32(im.resize((w,h),Image.Resampling.LANCZOS))
 c[:,:,:3]*=c[:,:,3:4]/255
 gray=cv2.cvtColor((c[:,:,:3]+(255-c[:,:,3:4])*.66).astype('uint8'),cv2.COLOR_RGB2GRAY)
 return c,gray
def morph(a,b,t):
 ca,ga=a;cb,gb=b
 def sample(pic,field,amount):
  q=grid-field*amount
  for _ in range(2):q=grid-cv2.remap(field,q,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*amount
  return cv2.remap(pic,q,None,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
 va=sample(ca,forward,t);vb=sample(cb,backward,1-t)
 err=np.max(abs(va-vb),axis=2)/255
 # Blend only where corresponding fibres agree. At an occlusion the
 # leading surface replaces the trailing surface across a narrow seam.
 band=.015+.34*np.exp(-14*err)
 center=.48+.20*(.5-grid[:,:,0]/w)
 alpha=np.clip((t-center+band)/(2*band),0,1)[:,:,None]
 c=va*(1-alpha)+vb*alpha
 c[:,:,:3]=np.clip(c[:,:,:3]*255/np.maximum(c[:,:,3:4],.01),0,255)
 return Image.fromarray(np.uint8(np.clip(c+.5,0,255)))
names='classic honey moon copper silver umber dawn aurora beret wool leaf crown flower lagoon rose knit star clover'.split()
for k,name in enumerate(names):
 coat=k<8;data=get(name);size=(336,400) if coat else (144,128)
 w,h=size;Y,X=np.mgrid[0:h,0:w].astype('float32');grid=np.stack([X,Y],axis=-1)
 angles=8 if coat else 3
 for side in range(2 if coat else 1):
  refs=[]
  for j in range(angles+1):
   if coat and side and str(j) in left[name]:im=decode(left[name][str(j)])
   elif coat and j%2:im=Image.open(root/'islands'/('turn-%s-%d.webp'%(name,j//2))).convert('RGBA')
   else:im=decode(data[str(j//2 if coat else j)])
   refs.append(prepare(im,w,h))
  steps=12 if coat else 24
  for j in range(angles):
   a,b=refs[j:j+2]
   forward=solver.calc(a[1],b[1],None);backward=solver.calc(b[1],a[1],None)
   sheet=Image.new('RGBA',(w*4,h*(steps//4)))
   for n in range(steps):
    frame=morph(a,b,n/steps)
    sheet.paste(frame,(w*(n%4),h*(n//4)))
   sheet.save(out/('%s-%d-%d.webp'%(name,side,j)),quality=85,method=2)
  if not coat:
   decode(data[str(angles)]).resize((w,h),Image.Resampling.LANCZOS).save(out/(name+'-back.webp'),quality=92)
 if coat:(out/(name+'-back.webp')).write_bytes(base64.b64decode(data['4']['texture']))
 print(name,flush=True)
