# Robi js/3d/cialo.bin: gładką postać z etykietami mięśni z modelu Fitnit Anatomy (CC BY 4.0) i BodyParts3D (CC BY 4.0).
# Potrzebne tylko przy zmianie modelu lub podziału na mięśnie; aplikacja działa bez tego.
#   pip install numpy scipy scikit-image fast-simplification
#   python3 narzedzia/cialo.py body.mobile.glb     (plik z github.com/cadenburleson/fitnit-anatomy, dist/app/anatomy/)
import gzip,json,struct,sys,numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
import fast_simplification
b=open(sys.argv[1],'rb').read()
n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[20+n+8:]
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; C={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def acc(i,norm=True):
    a=J['accessors'][i]; v=J['bufferViews'][a['bufferView']]; t=np.dtype(T[a['componentType']]); c=C[a['type']]
    o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride',t.itemsize*c)
    r=np.ndarray((a['count'],c),t,B,o,(st,t.itemsize)).copy()
    if a.get('normalized') and norm: r=r/float(np.iinfo(t).max)
    return r
N=J['nodes']; sk=J['skins'][0]; jn=[N[i]['name'] for i in sk['joints']]
ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
bind=np.linalg.inv(ibm); s=1/np.linalg.norm(bind[0][:3,0])
hip=jn.index('Hips'); t=np.array(N[sk['joints'][hip]]['translation'])-s*bind[hip][:3,3]
P,Jt,W,L,F=[],[],[],[],[]; names=[]; off=0
for nd_ in N:
    if 'mesh' not in nd_: continue
    for p in J['meshes'][nd_['mesh']]['primitives']:
        a=p['attributes']; q=acc(a['POSITION'])*s+t
        P.append(q);Jt.append(acc(a['JOINTS_0'],False));w=acc(a['WEIGHTS_0']).astype(float);W.append(w/w.sum(1,keepdims=True))
        L.append(np.full(len(q),len(names)));F.append(acc(p['indices'])[:,0].reshape(-1,3).astype(int)+off);off+=len(q)
    names.append(nd_['name'])
P=np.vstack(P);Jt=np.vstack(Jt);W=np.vstack(W);L=np.concatenate(L);F=np.vstack(F)
print('bbox',P.min(0),P.max(0),s,t)
h=0.004; lo=P.min(0)-0.06; dim=np.ceil((P.max(0)+0.06-lo)/h).astype(int)
# gęste próbki powierzchni
tri=P[F]; ar=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)/2
rng=np.random.default_rng(1); k=rng.choice(len(F),2500000,p=ar/ar.sum()); u=rng.random((len(k),2)); m=u.sum(1)>1; u[m]=1-u[m]
S=tri[k,0]+u[:,:1]*(tri[k,1]-tri[k,0])+u[:,1:]*(tri[k,2]-tri[k,0])
S=np.vstack([S,P]); V=np.zeros(dim,bool); i=np.round((S-lo)/h).astype(int); V[tuple(i.T)]=1
d=nd.distance_transform_edt(~V)*h
def zamkniete(r,odejmij,sig,plus=None):
    sol=nd.binary_fill_holes(d<r)
    if plus is not None: sol|=plus
    sd=nd.distance_transform_edt(sol)*h-nd.distance_transform_edt(~sol)*h-odejmij
    return nd.gaussian_filter(np.clip(sd,-.04,.04),sig/h)
# tułów: duże domknięcie uszczelnia brzuch i lędźwie, zostaje tylko jego wnętrze
Y0=(lo[1]+np.arange(dim[1])*h)[None,:,None]; X0=np.abs(lo[0]+np.arange(dim[0])*h)[:,None,None]
duze=nd.binary_fill_holes(d<.045); rdz=(nd.distance_transform_edt(duze)*h>.045+.004-.0105)&(Y0>.84)&(Y0<1.43)&(X0<.15)
# duże domknięcie i rozmycie: zostają bryły, znikają pojedyncze mięśnie; mniejsze odjęcie wyrównuje chudnięcie od rozmycia
gl_=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
# mocne domknięcie tylko na tułowiu: niżej skleiłoby uda, a przy pachach ręce z bokami
tul=gl_(Y0,.87,.95)*(1-gl_(X0,.12,.16))
body=zamkniete(.024,.0215,.011,rdz)*tul+zamkniete(.011,.0088,.0095,rdz)*(1-tul)
head=zamkniete(.03,.030,.013)
hand=zamkniete(.009,.0055,.0045)
Y=lo[1]+np.arange(dim[1])*h; X=np.abs(lo[0]+np.arange(dim[0])*h)
g=lambda x,a,b:np.clip((x-a)/(b-a),0,1)
hy=P[L!=-1]
kost={x:(bind[jn.index(x)][:3,3]*s+t) for x in jn}
print({x:kost[x].round(3) for x in ['Head','LeftHand','LeftFingers1','LeftFoot','LeftToeBase','Neck']})
a=g(Y,kost['Head'][1]-0.02,kost['Head'][1]+.03)[None,:,None]
f=body*(1-a)+head*a
# dłonie: odległość wzdłuż przedramienia za nadgarstkiem
wr=kost['LeftHand']; ax=kost['LeftFingers1']-wr; ax/=np.linalg.norm(ax)
Z=lo[2]+np.arange(dim[2])*h
al=(X[:,None,None]-wr[0])*ax[0]+(Y[None,:,None]-wr[1])*ax[1]+(Z[None,None,:]-wr[2])*ax[2]
c=g(al,-.01,.04)*(X[:,None,None]>.25)
f=f*(1-c)+hand*c
# szczelina pod pachą: bez niej siatka skleja rękę z bokiem i przy uniesieniu naciąga się jak płachta
import re
czy_reka=np.array([bool(re.search('(Left|Right)(Arm|ForeArm|Hand|Fingers|Thumb)',x)) for x in jn])
rekaP=(W*czy_reka[Jt]).sum(1)>.5
do=lambda p:nd.distance_transform_edt(~np.isin(np.arange(V.size),np.unique(np.ravel_multi_index(np.round((p-lo)/h).astype(int).T,V.shape))).reshape(V.shape))*h
kl=rekaP[F].mean(1)[k]>.5
dA=do(S[:len(k)][kl]); dT=do(S[:len(k)][~kl])
PACHA=1.33
otw=1-g(Y,PACHA-.03,PACHA)[None,:,None]
rozn=nd.gaussian_filter(dA-dT,.014/h) # rozmyta, bo granica ręki w modelu jest poszarpana
f=np.minimum(f,np.abs(rozn)-.014*otw+.05*(1-otw))
strona_reki=rozn<0
v,fc,_,_=marching_cubes(f,0); v=v*h+lo
# największa składowa
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
_,lab=connected_components(coo_matrix((np.ones(len(fc)*2),(np.r_[fc[:,0],fc[:,1]],np.r_[fc[:,1],fc[:,2]])),shape=(len(v),)*2)); big=np.bincount(lab).argmax()
fc=fc[lab[fc[:,0]]==big]; uq,inv=np.unique(fc,return_inverse=True); v=v[uq]; fc=inv.reshape(-1,3)
v,fc=fast_simplification.simplify(v.astype('f4'),fc.astype('i4'),target_count=50000,agg=3)
# wygładzenie siatki bez utraty objętości (Taubin); dłonie i stopy prawie bez zmian
e0=np.vstack([fc[:,[0,1]],fc[:,[1,2]],fc[:,[2,0]]]); A0=coo_matrix((np.ones(len(e0)),(e0[:,0],e0[:,1])),shape=(len(v),)*2).tocsr(); A0=((A0+A0.T)>0).astype(float); d0=np.asarray(A0.sum(1)).ravel()[:,None]
v=v.astype(float); sila=(g(v[:,1],.07,.14)*(1-g(np.abs(v[:,0]),.235,.25)*(v[:,1]<.9)))[:,None]
for _ in range(30):
    for k_ in (.5,-.52): v=v+k_*sila*(A0@v/d0-v)
# ściany szczeliny i sama pacha: mocniejsze, zwykłe wygładzenie
u_=np.abs(nd.map_coordinates(rozn,((v-lo)/h).T,order=1)); pas=((1-g(u_,.02,.05))*g(v[:,1],1.1,1.16)*(1-g(v[:,1],1.37,1.41)))[:,None]
krok_=(1-g(np.abs(v[:,0]),.04,.07))*g(v[:,1],.77,.8)*(1-g(v[:,1],.93,.97)) # wgłębienie między nogami i pośladkami
pas=np.maximum(pas,krok_[:,None])
for _ in range(60): v=v+.5*pas*(A0@v/d0-v)
fc=fc[:,::-1].copy(); print('v',len(v),'f',len(fc))
# wagi i etykiety z najbliższych wierzchołków oryginału
tr=cKDTree(P); dd,ii=tr.query(v,k=24,workers=-1); w=1/(dd+.004)**2
# ręka bierze wagi tylko od ręki, tułów pod pachą tylko od tułowia
vr=strona_reki[tuple(np.clip(np.round((v-lo)/h).astype(int),0,np.array(V.shape)-1).T)]
pod=v[:,1]<PACHA-.01
for maska,zr in ((pod&vr,rekaP),(pod&~vr,~rekaP)):
    gdzie=np.where(zr)[0]; dd[maska],i_=cKDTree(P[gdzie]).query(v[maska],k=24,workers=-1); ii[maska]=gdzie[i_]
w=1/(dd+.004)**2
M=np.zeros((len(v),len(jn)))
for q in range(24):
    for e in range(4): np.add.at(M,(np.arange(len(v)),Jt[ii[:,q],e]),w[:,q]*W[ii[:,q],e])
# najszerszy i piersiowy ciągną się do ramienia dopiero przy samej pasze
M[:,czy_reka]*=np.where(vr,1,g(v[:,1],PACHA-.03,PACHA+.05))[:,None]
M/=M.sum(1,keepdims=True)
# wygładzenie wag po siatce
e=np.vstack([fc[:,[0,1]],fc[:,[1,2]],fc[:,[2,0]]]); A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2).tocsr(); A=((A+A.T)>0).astype(float); deg=np.asarray(A.sum(1)).ravel()
for _ in range(4): M=.5*M+.5*(A@M)/deg[:,None]
top=np.argsort(-M,1)[:,:4]; wt=np.take_along_axis(M,top,1); wt/=wt.sum(1,keepdims=True)
wq=np.round(wt*255).astype(int); wq[:,0]+=255-wq.sum(1)
base=[x.rsplit('_',1)[0] if x.endswith(('_left','_right')) else x for x in names]
# etykieta: mięsień i strona; kości nie zasłaniają mięśni
is_m=np.array([x not in('skeleton','linea_alba') for x in names])[L]; tm=cKDTree(P[is_m]); Lm=L[is_m]
dd,ii=tm.query(v,k=10,workers=-1); w=1/(dd+.003)**2
GR={
 'Quads':'rectus_femoris vastus_lateralis vastus_medialis','Glutes':'gluteus_maximus','Abductors':'gluteus_medius tensor_fasciae_latae',
 'Adductors':'adductor_longus adductor_magnus gracilis','Hip Flexors':'pectineus sartorius',
 'Hamstrings':'biceps_femoris_long_head semitendinosus semimembranosus','Calves':'gastrocnemius_medial_head gastrocnemius_lateral_head soleus',
 'Mid Back':'trapezius_middle trapezius_lower teres_major teres_minor infraspinatus','Lats':'latissimus_dorsi','Traps':'trapezius_upper',
 'Biceps':'biceps_brachii_long_head biceps_brachii_short_head','Triceps':'triceps_brachii_long_head triceps_brachii_lateral_head anconeus',
 'Forearms':'brachioradialis flexor_carpi_radialis flexor_carpi_ulnaris palmaris_longus pronator_teres flexor_digitorum_superficialis extensor_digitorum extensor_carpi_radialis_longus extensor_carpi_radialis_brevis extensor_carpi_ulnaris extensor_digiti_minimi',
 'Chest':'pectoralis_major_clavicular pectoralis_major_sternocostal pectoralis_major_abdominal','Serratus':'serratus_anterior',
 'Front Delts':'deltoid_anterior','Side Delts':'deltoid_lateral','Rear Delts':'deltoid_posterior','Abs':'rectus_abdominis','Obliques':'external_oblique',
 'Neck':'sternocleidomastoid sternohyoid omohyoid'}
gm={m:g for g,l in GR.items() for m in l.split()}
et=['']; ix=[]
for x in names:
    b_,_,st=x.rpartition('_'); e_=f'{gm[b_]}|{st}' if b_ in gm else ''
    if e_ not in et: et.append(e_)
    ix.append(et.index(e_))
ix=np.array(ix)
et+=[x for x in ('Lower Back|left','Lower Back|right') if x not in et]; print(et)
E=np.zeros((len(v),len(et)))
for q in range(10): np.add.at(E,(np.arange(len(v)),ix[Lm[ii[:,q]]]),w[:,q])
E/=E.sum(1,keepdims=True)
for m,n in(((v[:,1]<.76),'Hip Flexors'),((v[:,1]<1.0)&(np.abs(v[:,0])<.05),'Lats')):
    for st in('left','right'): j=et.index(f'{n}|{st}'); E[m,0]+=E[m,j]; E[m,j]=0
# model nie ma prostownika grzbietu ani biodrowo-lędźwiowego na wierzchu: zaznacza je położenie
def obszar(maska,nazwa):
    for z,st in((1,'left'),(-1,'right')):
        m=maska&(v[:,0]*z>=0); E[m]=0; E[m,et.index(f'{nazwa}|{st}')]=1
ax_=np.abs(v[:,0]); tyl=v[:,2]<.075; przod=v[:,2]>.1
obszar(tyl&(ax_<.062-.012*np.abs(v[:,1]-1.07)/.1)&(v[:,1]>.965)&(v[:,1]<1.19),'Lower Back')
u_=np.clip(((ax_-.055)*.065+(v[:,1]-.865)*.085)/(.065**2+.085**2),0,1)
obszar(przod&(np.hypot(ax_-.055-.065*u_,v[:,1]-.865-.085*u_)<.027),'Hip Flexors')
for _ in range(16): E=.5*E+.5*(A@E)/deg[:,None]
t2=np.argsort(-E,1)[:,:2]; e2=np.take_along_axis(E,t2,1); fr=np.round(255*e2[:,0]/e2.sum(1)).astype('u1')
parts=[('pozycje',np.round((v-v.min(0))/np.ptp(v,0)*65535).astype('<u2')),('indeksy',fc.astype('<u4')),('kosci',top.astype('u1')),('wagi',wq.astype('u1')),('mies',t2.astype('u1')),('udzial',fr)]
par={N[c]['name']:x['name'] for x in N for c in x.get('children',[]) if 'name' in N[c]}
nq=lambda m:(m.T.flatten()).round(6).tolist()
Bm=[]
for i in range(len(jn)):
    m=bind[i].copy(); m[:3,:3]*=s; m[:3,3]=m[:3,3]*s+t; Bm.append(m)
meta={'min':v.min(0).tolist(),'max':v.max(0).tolist(),'etykiety':et,'kosci':[{'n':jn[i],'r':par.get(jn[i]),'m':nq(Bm[i])} for i in range(len(jn))],'czesci':{}}
blob=b''
for nme,ar_ in parts:
    while len(blob)%4: blob+=b'\0'
    meta['czesci'][nme]=[len(blob),int(ar_.size)]; blob+=ar_.tobytes()
glowa=json.dumps(meta,separators=(',',':')).encode(); glowa+=b' '*(-(len(glowa)+4)%4)
gz=gzip.compress(struct.pack('<I',len(glowa))+glowa+blob,9,mtime=0)
open('js/3d/cialo.bin','wb').write(gz); print('bajty',len(blob),'po kompresji',len(gz))
