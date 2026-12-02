"""Bake 288 views per outfit from the 0.0.50 turn sheets.
Usage: python bake-atelier-relief.py ORIGINAL_TURNS46 OUTPUT_DIRECTORY
Requires Pillow, numpy, opencv-python.
"""
from pathlib import Path
import numpy as np,sys
from PIL import Image
import cv2
source=Path(sys.argv[1])
output=Path(sys.argv[2])
if source.resolve()==output.resolve():raise ValueError('Choose a separate output directory')
output.mkdir(parents=True,exist_ok=True)
def frames(key):
 refs=[];Y,X=np.mgrid[:256,:256].astype(np.float32)
 for n in range(0,288,18):
  with Image.open(source/f'{key}-{n//32}.webp') as src:
   x=n%8*256;y=n%32//8*256
   im=np.asarray(src.convert('RGBA').crop((x,y,x+256,y+256)))
  mask=im[:,:,3]>100
  lo=mask.argmax(1);hi=255-mask[:,::-1].argmax(1)
  mid=((lo+hi)/2).astype(np.float32)[:,None]
  radius=np.maximum(3,(hi-lo)/2).astype(np.float32)[:,None]
  refs.append((im,mid,radius))
 def rotate(k,angle):
  im,mid,r=refs[k]
  u=np.clip((X-mid)/r,-1,1)
  arc=np.clip(np.arcsin(u)-angle,-np.pi/2,np.pi/2)
  mx=(mid+r*np.sin(arc)+(X-mid-r*u)).astype(np.float32)
  return cv2.remap(im,mx,Y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT)
 # Calibrate the angular separation of the illustrations, which were drawn
 # by hand and are not uniformly spaced, using a single rigid arc per pose.
 separations=[]
 def silhouette(pic):
  m=pic[:,:,3:4]/255
  return cv2.resize((pic[:,:,:3]*m+150*(1-m)).astype(np.float32),(64,64))
 for k in range(16):
  losses=[]
  for angle in np.linspace(0,.84,13):
   l=silhouette(rotate(k,angle/2));r=silhouette(rotate((k+1)%16,-angle/2))
   losses.append(np.abs(l-r).mean())
  separations.append(np.argmin(losses)*.07)
 def frame(n):
  k=n//18;t=n%18/18
  if t==0:return Image.fromarray(refs[k][0])
  im=rotate(k if t<.5 else (k+1)%16,separations[k]*(t if t<.5 else t-1))
  return Image.fromarray(im)
 return frame
def bake(key):
 frame=frames(key)
 small=Image.new('RGBA',(1920,960))
 for page in range(9):
  atlas=Image.new('RGBA',(2048,1024))
  for j in range(32):
   n=page*32+j;im=frame(n);atlas.paste(im,(j%8*256,j//8*256))
   if n%4==0:
    k=n//4;small.paste(im.resize((160,160),Image.Resampling.LANCZOS),(k%12*160,k//12*160))
  atlas.save(output/f'{key}-{page}.webp',quality=92,method=2)
 small.save(output/f'{key}-overview.webp',quality=88)
if __name__=='__main__':
 keys=[p.stem[:-2] for p in source.glob('*-0.webp')]
 for key in keys:bake(key);print(key,flush=True)

