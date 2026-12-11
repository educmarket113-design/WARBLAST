# Génère img/worldmap.png (carte pixel art du Road Game, 640x360) — procédural, graine fixe.
import numpy as np, random, math
from PIL import Image, ImageDraw
W,H=640,360
rnd=random.Random(7); rs=np.random.RandomState(7)
def noise(sc,seed):
    r=np.random.RandomState(seed); g=r.rand(H//sc+3,W//sc+3)
    im=Image.fromarray((g*255).astype('uint8')).resize((W+3*sc,H+3*sc),Image.BICUBIC)
    return np.asarray(im,dtype=float)[:H,:W]/255
n1=noise(40,1);n2=noise(16,2);n3=noise(7,3)
yy,xx=np.mgrid[0:H,0:W]
# île : ellipse déformée
d=np.hypot((xx-325)/290,(yy-190)/165)
land=d+(n1-.5)*.55+(n2-.5)*.22+(n3-.5)*.08
isl=land<.92
# zones (centres, rayons) — l'ordre de priorité fixe le biome
def zone(cx,cy,rx,ry,k=.35): return np.hypot((xx-cx)/rx,(yy-cy)/ry)+(n2-.5)*k
zIce=zone(240,75,150,80)
zStorm=zone(120,235,115,105)
zWater=zone(385,235,95,80)
zFire=zone(535,170,95,110)
zAb=zone(310,150,160,105,.25)
zSand=zone(500,290,70,50)
img=np.zeros((H,W,3),dtype='uint8')
def put(m,c): img[m]=c
# océan avec bandes
img[:]=(27,78,140)
img[(((xx//2+yy//2+(n3*6).astype(int))%9)<1)]=(30,86,150)
deep=land>1.08; img[deep]=(22,66,124)
shore=(land>=.92)&(land<1.0); img[shore]=(86,168,206)
surf=(land>=.88)&(land<.92); 
# herbe de base
grass=np.zeros((H,W,3),dtype='uint8'); grass[:]=(76,138,54); grass[n3>.3]=(86,150,58); grass[n3>.55]=(98,162,66)
img[isl]=grass[isl]
# sable côtier
sand=(land>.80)&isl; img[sand]=(226,205,140)
sand2=(land>.84)&isl; img[sand2]=(210,184,120)
# zones
m=isl&(zStorm<.9); img[m]=(108,104,90); img[m&(n3>.45)]=(120,116,98)
m=isl&(zIce<.95)&(land<.8); img[m]=(205,225,240); img[m&(n3>.4)]=(232,242,250)
m=isl&(zWater<.9)&(land<.85); img[m]=(190,174,118); img[m&(n3>.5)]=(206,190,132)
m=isl&(zFire<.9)&(land<.84); img[m]=(196,120,56); img[m&(n3>.5)]=(214,138,66)
m=isl&(zSand<.8)&(land<.84); img[m]=(228,196,120)
# mer des abysses : sous le royaume de glace et autour de lui (côtés est et sud)
ab=isl&(zAb<1.0)&(zIce>=.95)&(zFire>.95)&(zStorm>.92)
img[ab]=(34,118,150)
img[ab&(zAb<.8)]=(24,92,130)
img[ab&(zAb<.55)]=(14,62,104)
img[ab&(zAb<.3)]=(8,36,78)
img[ab&(((xx//3+yy//3)%13)<1)]=(46,136,168)
im=Image.fromarray(img); dr=ImageDraw.Draw(im)
def inl(x,y):
    x=int(x);y=int(y); return 0<=x<W and 0<=y<H and isl[y,x]
def px(x,y,c):
    if 0<=x<W and 0<=y<H: im.putpixel((int(x),int(y)),c)
def tree(x,y,pine=False,snow=False):
    if pine:
        for i in range(7):
            w=i//2+1
            for dx in range(-w,w+1): px(x+dx,y-7+i,(236,244,250) if snow and i<4 else (34,92,60))
        px(x,y+1,(70,50,30));px(x,y,(70,50,30))
    else:
        for dx in range(-3,4):
            for dy in range(-4,2):
                if dx*dx+dy*dy*1.4<11: px(x+dx,y+dy,(42,110,48) if dy>-2 else (66,138,60))
        px(x,y+2,(90,60,34));px(x,y+3,(90,60,34))
def mount(x,y,h,base,snow,dark,sn=True):
    # crête irrégulière, face ombrée en hachures, neige en dents de scie
    seed=(x*31+y*17)%97; r=random.Random(seed); jit=[r.randint(-1,1) for _ in range(h+2)]
    wid=0.0
    for i in range(h):
        wid+=0.75+0.35*r.random(); w=int(wid)+jit[i]
        if w<0: w=0
        for dx in range(-w,w+1):
            t=(dx+w)/(2*w+1) if w>0 else .5
            shade=dark if (t<.45 or (t<.6 and (dx+i)%2==0)) else base
            c=shade
            if sn and i<h*.42:
                lim=h*.42-(i%5)*0.8*(1 if dx%3 else 2)
                if i<lim*(.55+.45*abs(dx)/(w+1)): c=(246,250,255) if shade is base else (196,214,232)
            px(x+dx,y-h+i,c)
        px(x-w,y-h+i,(48,44,60)); px(x+w,y-h+i,(48,44,60))
    for dx in range(-int(wid),int(wid)+1):
        if (dx*7+seed)%3: px(x+dx,y,(60,70,56)) if False else None
def house(x,y,roof=(170,70,50),wall=(226,210,170)):
    for dx in range(-4,5):
        for dy in range(0,5): px(x+dx,y+dy,wall)
    for i in range(4):
        for dx in range(-5+i,6-i): px(x+dx,y-4+i+1,roof)
    px(x,y+3,(70,50,30));px(x,y+4,(70,50,30))
# --- Royaume de la Glace : montagnes enneigées + pins
for (x,y,h) in [(130,92,40),(165,80,52),(205,70,64),(250,62,76),(295,72,60),(335,86,46),(185,110,30),(270,100,34),(235,108,28)]:
    if inl(x,y): mount(x,y,h,(120,134,150),(246,250,255),(86,98,118))
for i in range(46):
    x=rnd.randint(110,350);y=rnd.randint(95,150)
    if inl(x,y) and zIce[y,x]<.85: tree(x,y,True,True)
# --- Foudre : collines brunes, ruines, tour
for (x,y,h) in [(60,200,26),(90,185,32),(150,196,28),(60,262,22),(205,250,30),(190,270,22)]:
    if inl(x,y): mount(x,y,h,(150,106,70),(150,106,70),(110,76,50),False)
for i in range(30):
    x=rnd.randint(50,200);y=rnd.randint(205,300)
    if inl(x,y) and zStorm[y,x]<.8: tree(x,y,False)
# --- Feu : volcan
for (x,y,h) in [(520,150,56),(570,170,38),(490,185,30),(555,220,26)]:
    if inl(x,y): mount(x,y,h,(120,66,50),(120,66,50),(84,44,36),False)
# cratère de lave
for i in range(7):
    for dx in range(-i//2-1,i//2+2): px(520+dx,150-56+i,(250,150,40) if i<4 else (120,66,50))
# --- forêts et plaines
for i in range(90):
    x=rnd.randint(40,610);y=rnd.randint(40,330)
    if inl(x,y) and land[y,x]<.7 and zStorm[y,x]>.95 and zIce[y,x]>1.0 and zAb[y,x]>1.05 and zFire[y,x]>1.0 and zSand[y,x]>.9:
        tree(x,y,False)
# ville / village aux départs
house(84,214);house(95,218);house(76,220);house(88,226)
# éclairs du royaume de la Foudre
for (bx,by) in [(135,215),(180,200),(120,175),(160,260)]:
    pts=[(bx,by),(bx-2,by+4),(bx+1,by+4),(bx-3,by+10)]
    for (p,q) in zip(pts,pts[1:]):
        for k in range(5): px(p[0]+(q[0]-p[0])*k/5,p[1]+(q[1]-p[1])*k/5,(255,238,90))
for (x,y) in [(405,205),(425,262)]:
    pass
# palmiers et cactus
for i in range(14):
    x=rnd.randint(450,570);y=rnd.randint(270,320)
    if inl(x,y) and zSand[y,x]<.7:
        for k in range(4): px(x,y-k,(70,130,60))
        px(x-1,y-4,(70,130,60));px(x+1,y-4,(70,130,60))
# coraux sur le bord de la mer des abysses, tourbillon au sud, ailerons
for i in range(40):
    x=rnd.randint(150,480);y=rnd.randint(140,260)
    if 0<=x<W and 0<=y<H and ab[y,x] and zAb[y,x]>.86: px(x,y,(240,110,150));px(x+1,y,(240,110,150));px(x,y-1,(250,150,180))
for k in range(150):
    a_=k*0.21; r_=2+k*0.14; x=int(310+math.cos(a_)*r_*1.6); y=int(205+math.sin(a_)*r_*0.7)
    if 0<=x<W and 0<=y<H and ab[y,x]: px(x,y,(150,226,230)); 
for (x,y) in [(250,200),(380,185),(420,150),(205,170)]:
    if ab[y,x]:
        for k in range(5): px(x+k//2,y-k,(20,40,60)); 
        px(x-1,y,(150,226,230));px(x+3,y,(150,226,230))
im=im.convert('RGB')
# contour pixel de la côte
a=np.asarray(im).astype(int).copy()
edge2=ab&(~np.roll(ab,1,0)|~np.roll(ab,-1,0)|~np.roll(ab,1,1)|~np.roll(ab,-1,1))
edge=isl&(~np.roll(isl,1,0)|~np.roll(isl,-1,0)|~np.roll(isl,1,1)|~np.roll(isl,-1,1))
a[edge]=(52,70,60); a[edge2]=(150,226,230)
# grain léger
a=np.clip(a+((n3-.5)*10)[...,None].astype(int),0,255)
Image.fromarray(a.astype('uint8')).save('/home/claude/gh-warblast/img/worldmap.png')
print('ok')
