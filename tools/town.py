"""Turns OpenStreetMap footprints + terrain heights into the block model used by the 3D town.
Run: python3 tools/town.py   -> src/data/town.js
One cell is 5 m. Heights are in steps of 2.5 m."""
import json, numpy as np, cv2, base64, zlib
from scipy import ndimage as ni
R=np.random.default_rng(7)
o=json.load(open('src/data/town-osm.json')); dem=np.array(json.load(open('src/data/town-elev.json')),float)
X0,X1,Y0,Y1=58,346,0,278                      # crop, in cells
NX,NY=348,278; K=8                            # K = supersampling
P=lambda s:np.array(s.split(),float).reshape(-1,2)*K/10
def poly(p,img,v): cv2.fillPoly(img,[np.round(p).astype(np.int32)],v)
# land
barrier=np.zeros((NY*K,NX*K),np.uint8)
for c in o['c']: cv2.polylines(barrier,[np.round(P(c)).astype(np.int32)],False,1,2)
lab,n=ni.label(barrier==0); sea=lab==lab[150*K,205*K]
sea|=lab==lab[270*K,300*K]
def cover(m): return cv2.resize(m.astype(np.float32),(NX,NY),interpolation=cv2.INTER_AREA)
land=cover(~sea)>.5
# terrain
dem[(dem<-50)]=np.nan; bad=np.isnan(dem); dem[bad]=ni.generic_filter(dem,np.nanmedian,5)[bad]
g=cv2.resize(dem,(NX,NY),interpolation=cv2.INTER_CUBIC); g=ni.gaussian_filter(g,1.6)
ground=np.where(land,np.maximum(2,np.round(g/2.5)),0).astype(int)
ground[(ground>2)&(g<6.5)]=2
yy,xx=np.mgrid[0:NY,0:NX]
ground[land&(xx>176)&(xx<285)]=2             # the piers are flat
top=ground.copy(); mat=np.where(land,1,0); bid=np.zeros((NY,NX),int)
for h,t in o['h']:
    m=np.zeros((NY*K,NX*K),np.uint8); cv2.polylines(m,[np.round(P(h)).astype(np.int32)],False,1,int(K*1.05)); mat[(cover(m)>.42)&land]=2
m=np.zeros((NY*K,NX*K),np.uint8)
for s in o['g']: poly(P(s),m,1)
park=(cover(m)>.5)&land; mat[park]=3
def put(mask,i,h,roof=True):
    base=int(np.median(ground[mask])); d=ni.distance_transform_cdt(np.pad(mask,1),metric='chessboard')[1:-1,1:-1]
    t=base+h+(np.minimum(d-1,2) if roof else 0)
    top[mask]=np.maximum(t,ground+1)[mask]; mat[mask]=4; bid[mask]=i
real=0
for i,b in enumerate(o['b'],1):
    m=np.zeros((NY*K,NX*K),np.uint8); poly(P(b[0]),m,1); mask=(cover(m)>.45)&land
    if not mask.any(): continue
    real+=1; a=mask.sum(); name=str(b[1]); kind=b[3]
    if kind=='castle': castle=mask; continue
    if 'Town Church' in name:
        put(mask,i,4); cy,cx=np.argwhere(mask).mean(0).round().astype(int)
        base=ground[mask].min()
        for r,h in((1,8),(0,21)): top[cy-r:cy+r+1,cx-r:cx+r+1]=base+h; mat[cy-r:cy+r+1,cx-r:cx+r+1]=5; bid[cy-r:cy+r+1,cx-r:cx+r+1]=i
        top[cy,cx+1]=top[cy,cx-1]=top[cy+1,cx]=top[cy-1,cx]=base+12; continue
    if 'Tower' in name: put(mask,i,12,False); continue
    h=3+int(R.integers(0,2)); 
    if a>60: h+=1
    if kind in('garage','greenhouse','garages','bunker'): h=1
    if 100<=xx[mask].mean()<=180 and 95<=yy[mask].mean()<=180: h+=1
    put(mask,i,h,roof=a>5 and kind not in('industrial','commercial','apartments'))
# Victoria Tower, a landmark on the skyline
for w in o['b']:
    if w[1] and 'Victoria Commemorative' in str(w[1]): pass
# castle: curtain wall, then stepped keep
d=ni.distance_transform_cdt(castle,metric='chessboard'); d[~castle]=0; cid=900
t=np.where(d==1,9,np.where(d<=3,7,np.where(d<=5,11,15))); saw=((xx+yy)%2==0)
t=np.where((d==1)&saw,10,t); cy,cx=np.unravel_index(d.argmax(),d.shape)
top[castle]=t[castle]; mat[castle]=5; bid[castle]=cid
top[cy-2:cy+3,cx-2:cx+3]=19; top[cy-1:cy+1,cx-4:cx-2]=17; top[cy,cx]=23
rock=land&(xx>=284)&(xx<=320)&(yy>=185)&~castle; top[rock]=3+(R.random((NY,NX))[rock]*2.4).astype(int); mat[rock]=6; ground[rock]=top[rock]
# lighthouse at the end of the breakwater
wall=land&(xx>300)&(yy<192); top[wall&~castle]=3; mat[wall&~castle]=2; ly,lx=164,336
c=np.argwhere(land&(xx>330)&(yy<172)); ly,lx=c[np.argmax(c[:,1]-c[:,0])]
land[ly-1:ly+1,lx-1:lx+1]=True; top[ly-1:ly+1,lx-1:lx+1]=3; top[ly,lx]=14; mat[ly,lx]=7; bid[ly,lx]=901
# fill the streets nobody has mapped yet, so the hill reads as a town
road=mat==2; near=ni.binary_dilation(road,iterations=2)&~road; nid=1000
occ=ni.binary_dilation(mat==4,iterations=1)
for y in range(1,NY-4):
    for x in range(X0+1,172):
        if R.random()>.42: continue
        w,h=(3,2) if R.random()<.5 else (2,3)
        if R.random()<.25: w=h=2
        s=np.s_[y:y+h,x:x+w]
        if not near[s].any() or occ[s].any() or (mat[s]!=1).any() or not land[s].all() or np.ptp(ground[s])>3: continue
        m=np.zeros_like(occ); m[s]=True; put(m,nid,2+int(R.integers(0,2)),True); nid+=1
        occ[max(0,y-1):y+h+1,max(0,x-1):x+w+1]=True
# trees
tr=(R.random((NY,NX))<np.where(mat==3,.2,np.where((mat==1)&(ground>4),.16,0)))&land
top[tr]=ground[tr]+1+R.integers(1,4,tr.sum()); mat[tr]=8; bid[tr]=0
# keep the plot for the shop clear (Albert Pier)
PX,PY=199,163
print('plot',land[PY-4:PY+5,PX-4:PX+5].astype(int),mat[PY-3:PY+4,PX-3:PX+4])
# boats along the pontoons
boats=[];pont=[]
for p in o['p']:
    if p[3]!='pier': continue
    q=P(p[0])/K
    for a,b in zip(q[:-1],q[1:]):
        L=np.hypot(*(b-a)); 
        if L<1.2: continue
        pont.append([*a,*b]); u=(b-a)/L; nrm=np.array([-u[1],u[0]])
        for s in np.arange(.6,L-.3,.86):
            for sd in(1,-1):
                if R.random()<.14: continue
                c=a+u*s+nrm*sd*1.05; ix,iy=int(c[0]),int(c[1])
                if 0<=iy<NY and X0<=ix<X1 and not land[iy,ix] and all(abs(c[0]-e[0])+abs(c[1]-e[1])>.8 for e in boats[-120:]):
                    boats.append([c[0],c[1],np.arctan2(nrm[1]*sd,nrm[0]*sd),R.uniform(.75,1.25)])
print('real',real,'filled',nid-1000,'boats',len(boats),'cells',land[Y0:Y1,X0:X1].sum(),'top',top.max())
S=np.s_[Y0:Y1,X0:X1]
top,mat,bid=top[S].astype(np.uint8),mat[S].astype(np.uint8),bid[S]
u,inv=np.unique(bid,return_inverse=True); bid=inv.reshape(bid.shape).astype(np.uint16)
b64=lambda a:base64.b64encode(zlib.compress(a.tobytes(),9)).decode()
dl=lambda a:np.diff(a.astype(np.int16),axis=1,prepend=0).astype(np.int8)
bo=np.array([[b[0]-X0,b[1]-Y0,b[2],b[3]] for b in boats]); 
out=dict(nx=X1-X0,ny=Y1-Y0,h=b64(dl(top)),m=b64(mat),b=b64(bid),boats=b64(np.round(bo*[80,80,1000,100]).astype(np.int16)),
  pont=[[round(float(v)-(X0 if k%2==0 else Y0),1) for k,v in enumerate(p)] for p in pont],plot=[PX-X0,PY-Y0],light=[int(lx-X0),int(ly-Y0)])
open('src/data/town.js','w').write('// Generated by tools/town.py. Map data (c) OpenStreetMap contributors, ODbL.\nexport default '+json.dumps(out,separators=(',',':')))
import os;print(os.path.getsize('src/data/town.js'),u.size)
pal=np.array([[13,17,20],[90,95,90],[60,62,60],[70,90,70],[235,238,235],[255,220,120],[120,110,100],[255,80,80],[40,70,45]],np.uint8)
im=pal[mat]*(.55+.45*np.clip(top/30,0,1))[...,None]; cv2.imwrite('/tmp/town.png',cv2.resize(im.astype(np.uint8)[...,::-1],None,fx=4,fy=4,interpolation=cv2.INTER_NEAREST))
