import math, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
import crab_gen as C
C.FW=256; C.CX=128; C.GY=238; C.U=0.39
from crab_gen import R as RR, Scene, Pose
SKIN=RR('#082444','#1a5a96','#3a9ee0','#a4e6ff'); NAVY=RR('#080a1c','#20244a','#383f74','#6c74ae'); GOLD=RR('#46280a','#a46c1a','#e6b032','#fff0a4')
CAPE=RR('#050f26','#0c3466','#1a5498','#3c88c8'); HAIR=RR('#040c1e','#0a2850','#18488a','#3a80c4'); WOOD=RR('#281004','#582a10','#88481a','#be7c3e')
STEEL=RR('#26343e','#667e8a','#aec2ca','#f0ffff'); ORB=RR('#1c78b8','#3cbcee','#8ee6ff','#ffffff')
def V(a,b,k=1): return tuple(a[i]+b[i]*k for i in range(3))
def un(v): L=math.sqrt(sum(x*x for x in v)) or 1; return tuple(x/L for x in v)
def roi(yaw,P):
    C.U=0.36; C.GY=240
    sc=Scene(yaw,P); b=P.bob; cr=P.crouch*24; ln=P.lean; g=P.get
    hipY=-120+cr*0.5-b
    # cape derrière
    sw=P.cape*18
    sc.poly3([(-56,-244-b,-26),(56,-244-b,-26),(96+sw,-34,-80-sw),(-96+sw,-34,-80-sw)],CAPE,3,bias=-30)
    sc.poly3([(-20,-244-b,-30),(20,-244-b,-30),(40+sw,-34,-84-sw),(-40+sw,-34,-84-sw)],RR('#040c20','#0a2c58','#12427a','#2a68a0'),2,bias=-29)
    # jambes
    for sg in (-1,1):
        ph=P.lph+(0 if sg>0 else math.pi); lf=max(0,math.sin(ph))*P.lamp; sh=math.cos(ph)*P.lamp*28
        hip=(sg*26,hipY,0); kn=(sg*30,-62+cr*0.8-lf*20,sh*0.5+16+cr*0.7); ft=(sg*32,-lf*28,sh+12)
        sc.cap(hip,kn,44,36,NAVY,3); sc.cap(kn,ft,36,26,NAVY,3)
        sc.ell(kn,(22,18,22),GOLD,None,3)
        sc.ell((ft[0],ft[1]-8,ft[2]+14),(24,12,38),NAVY,None,3); sc.ell((ft[0],ft[1]-10,ft[2]+34),(14,9,16),GOLD,None,3)
    # tassettes et ceinture
    for dx in (-36,0,36):
        sc.poly3([(dx-16,hipY-6,34),(dx+16,hipY-6,34),(dx+12,hipY+46,38),(dx-12,hipY+46,38)],NAVY,3,bias=4)
        sc.poly3([(dx-16,hipY-6,34),(dx+16,hipY-6,34),(dx+15,hipY+4,35),(dx-15,hipY+4,35)],GOLD,2,bias=5)
    sc.ell((0,hipY-10,ln*0.1),(46,16,36),NAVY,None,3)
    sc.ell((0,hipY-12,ln*0.1),(48,8,38),GOLD,None,2)
    # torse
    def tors(d,sc=sc,b=b):
        def p(x,y,z): return sc.pr((x,y,z))
        cz=sc.pr((0,-200-b,0))[2]
        c=p(0,-196-b,38)
        if c[2]>cz:
            for rr,col in ((11,(232,176,50,255)),(8,(70,40,10,255)),(5,(120,220,255,255))): d.ellipse([c[0]-rr,c[1]-rr,c[0]+rr,c[1]+rr],fill=col)
            for sx in (-1,1):
                a=p(sx*30,-224-b,34); e=p(sx*8,-170-b,40); d.line([a[:2],e[:2]],fill=(232,176,50,255),width=2)
                a=p(sx*40,-196-b,28); e=p(sx*30,-150-b,34); d.line([a[:2],e[:2]],fill=(150,100,24,255),width=2)
    sc.ell((0,-196-b,ln*0.2),(54,52,38),NAVY,tors,3)
    sc.ell((0,-150-b,ln*0.1),(42,30,32),NAVY,None,3)
    # tête
    hy=-270-b-ln*0.1; hz=ln*0.2+4
    for sg in (-1,1):
        pts=[(sg*16,hy-24,hz),(sg*34,hy-36,hz-4),(sg*52,hy-60,hz-6),(sg*46,hy-88,hz-8),(sg*22,hy-94,hz-6)]
        for i in range(4): sc.cap(pts[i],pts[i+1],17-i*3,14-i*3,HAIR,2,bias=-4)
    sc.cap((0,hy-26,hz-6),(0,hy-56,hz-6),20,14,HAIR,2,bias=-4); sc.cap((0,hy-56,hz-6),(14,hy-80,hz-6),14,9,HAIR,2,bias=-4)
    sc.ell((0,hy-4,hz-12),(30,32,24),HAIR,None,3)
    def face(d,sc=sc,hy=hy,hz=hz):
        cz=sc.pr((0,hy,hz))[2]
        for sx in (-1,1):
            e=sc.pr((sx*10,hy-4,hz+22))
            if e[2]>cz: d.polygon([(e[0]-sx*5,e[1]),(e[0]+sx*4,e[1]-2),(e[0]+sx*5,e[1]+2),(e[0]-sx*2,e[1]+3)],fill=(210,250,255,255))
            br=sc.pr((sx*12,hy-10,hz+20))
            if br[2]>cz: d.line([(br[0]-sx*7,br[1]+1),(br[0]+sx*5,br[1]-3)],fill=(6,26,60,255),width=2)
    sc.ell((0,hy,hz),(26,30,26),SKIN,face,3)
    sc.ell((0,hy+24,hz+12),(20,26,20),HAIR,None,3); sc.ell((0,hy+14,hz+22),(18,8,12),HAIR,None,2)
    # épaulières
    for sg in (-1,1):
        s=(sg*70,-234-b,0)
        sc.ell((s[0]+sg*4,s[1]-6,0),(34,24,32),GOLD,None,3); sc.ell((s[0]+sg*6,s[1]+12,0),(30,16,28),NAVY,None,3); sc.ell((s[0]+sg*8,s[1]+26,0),(26,12,24),GOLD,None,2)
    # bras gauche (bâton) et droit (cimeterre)
    hl=g('hl',(-88,-168,52)); hr=g('hr',(84,-150,48)); sd=un(g('sd',(-0.12,-1,0.12))); bd=un(g('bd',(0.25,-0.45,0.85)))
    for sg,h in ((-1,hl),(1,hr)):
        s=(sg*68,-232-b,0); el=V(((s[0]+h[0])/2,(s[1]+h[1])/2,(s[2]+h[2])/2),(sg*22,20,-10))
        sc.cap(s,el,36,28,NAVY,3); sc.cap(el,h,30,24,GOLD if sg>0 else NAVY,3); sc.ell(el,(17,15,17),GOLD,None,2)
        sc.ell(h,(17,15,17),SKIN,None,3)
    # bâton
    base=V(hl,sd,-110); top=V(hl,sd,210)
    sc.cap(base,top,11,10,WOOD,2,bias=6)
    sc.cap(V(hl,sd,205),V(hl,sd,225),22,14,WOOD,2,bias=7)
    for k in range(5):
        a=k*2*math.pi/5+0.4; tip=V(top,(math.cos(a)*34,math.sin(a)*34,0)); sc.poly3([V(top,(math.cos(a-0.4)*12,math.sin(a-0.4)*12,0)),tip,V(top,(math.cos(a+0.4)*12,math.sin(a+0.4)*12,0))],WOOD,2,bias=8)
    gl=g('glow',0.3); orb=V(top,sd,4)
    sc.ell(V(orb,(0,0,0)),(16+gl*14,16+gl*14,16+gl*14),ORB,None,3)
    # cimeterre courbe
    perp=un((-bd[2],0,bd[0])); up=(0,-1,0)
    p0=V(hr,bd,-6); p1=V(hr,bd,26); pa=V(hr,bd,100); pb=V(V(hr,bd,150),up,12); pc=V(V(hr,bd,190),up,34)
    sc.cap(V(hr,bd,-16),p0,12,12,WOOD,2,bias=6); sc.cap(V(p1,perp,-14),V(p1,perp,14),10,10,GOLD,2,bias=7); sc.ell(p1,(9,9,9),GOLD,None,2)
    sc.cap(p1,pa,15,16,STEEL,2,bias=6); sc.cap(pa,pb,16,13,STEEL,2,bias=6); sc.cap(pb,pc,13,5,STEEL,2,bias=6)
    return sc.render()
def poses():
    out={}; Pz=lambda **k: Pose(k)
    out['idle']=[Pz(bob=3*math.sin(i*math.pi/2),glow=0.3+0.25*math.sin(i*1.6),cape=math.sin(i*math.pi/2+0.5)) for i in range(4)]
    out['move']=[Pz(bob=3*abs(math.sin(i*math.pi/2+0.4)),lph=i*math.pi/2,lamp=1,lean=8,cape=-1+0.3*i,glow=0.4,hl=(-88,-176+6*math.sin(i*math.pi/2),56),hr=(84,-150-6*math.sin(i*math.pi/2),52)) for i in range(4)]
    out['spawn']=[Pz(lift=-90,crouch=1,glow=0),Pz(lift=-40,crouch=0.8,glow=0.7,hl=(-80,-250,40),sd=(0,-1,0)),Pz(bob=2,glow=1,hl=(-90,-300,30),hr=(90,-300,30),sd=(0,-1,0),bd=(0,-1,0.1))]
    out['atk']=[Pz(lean=-10,crouch=0.4,hr=(112,-262,-30),bd=(0.3,-0.9,-0.3),cape=1),Pz(lean=18,crouch=0.2,hr=(46,-176,112),bd=(-0.6,-0.15,0.8),cape=-1),Pz(lean=6,hr=(-10,-150,100),bd=(-0.9,0,0.4))]
    out['c1']=[Pz(lean=-6,glow=0.7,hl=(-60,-250,60),sd=(0,-0.7,0.7)),Pz(lean=4,glow=1.4,hl=(-34,-236,110),sd=(0,-0.2,1)),Pz(lean=4,glow=1.7,hl=(-34,-236,118),sd=(0,-0.1,1))]
    out['c2']=[Pz(bob=-8,glow=0.9,hl=(-50,-340,20),sd=(0,-1,0),crouch=-0.2),Pz(bob=-2,glow=1.3,hl=(-50,-346,24),sd=(0,-1,0.05)),Pz(crouch=0.9,lean=14,glow=1.8,hl=(-30,-120,94),sd=(0,-0.5,0.9))]
    out['c3']=[Pz(glow=1,hl=(-90,-290,30),hr=(90,-290,30),sd=(-0.2,-1,0),bd=(0,-1,0.1)),Pz(glow=1.6,hl=(-100,-340,10),hr=(100,-340,10),sd=(-0.3,-1,0),bd=(0.2,-1,0)),Pz(glow=2,bob=-6,hl=(-104,-352,6),hr=(104,-352,6),sd=(-0.3,-1,0),bd=(0.3,-1,0))]
    out['hurt']=[Pz(lean=-14,tint=0.5,glow=0.2,hl=(-96,-190,40),hr=(96,-170,30),cape=1)]
    out['big']=[Pz(lean=-26,crouch=0.5,tint=0.35,glow=0,hl=(-110,-210,20),hr=(110,-190,20),cape=1.5)]
    out['death']=[Pz(lean=-18,crouch=0.8,tint=0.2,hl=(-100,-170,20),hr=(100,-150,20)),Pz(lean=-6,crouch=1.8,lift=-20,hl=(-90,-110,40),hr=(90,-100,40),sd=(-0.8,-0.5,0)),Pz(lean=0,crouch=2.6,lift=-50,hl=(-80,-80,60),hr=(80,-70,60),sd=(-1,-0.1,0),glow=0)]
    return out
ORDER=['idle','move','spawn','atk','c1','c2','c3','hurt','big','death']; YAWS=[0,38,72,135,180]
def main(outp,views=None,builder=roi,pz=poses):
    ps=pz(); frames=[(n,i) for n in ORDER for i in range(len(ps[n]))]
    FW=256; sheet=np.zeros((5*3*FW,10*FW,4),np.uint8)
    for vi in (views or range(5)):
        for fi,(n,i) in enumerate(frames):
            P=ps[n][i]; im=C.tint(builder(YAWS[vi],P),P.tint)
            r=vi*3+fi//10; c=fi%10; sheet[r*FW:(r+1)*FW,c*FW:(c+1)*FW]=im
    Image.fromarray(sheet).save(outp)
if __name__=='__main__': main(sys.argv[1],[int(a) for a in sys.argv[2].split(',')] if len(sys.argv)>2 and sys.argv[2] else None)

STONE=RR('#2a1a14','#684e3e','#a8886c','#e0c8a8'); BLK=RR('#040208','#120e1a','#261e32','#463a58'); PURB=RR('#2a1038','#5a2a78','#8a4ab0','#c890e8')
CRY=RR('#2a1048','#6a3ca8','#a878e0','#e8d0ff'); HELM=RR('#1c120e','#4a3224','#826248','#bca080'); ORBP=RR('#3a0e34','#8a2672','#d85aa0','#ffc0e0'); PINK=RR('#a03060','#e8508c','#ff98c2','#ffffff')
def inv_body(yaw,P):
    sc=Scene(yaw,P); b=P.bob; g=P.get; ln=P.lean; sw=P.cape
    P['lift']=22+b+P.lift_extra
    # pagne noir long, déchiré en lambeaux, couvre tout le bas
    top=-196
    for (x0,x1,xb0,xb1,zf) in ((-30,30,-44,44,24),):
        sc.poly3([(x0,top,zf),(x1,top,zf),(xb1+sw*4,-26,zf+8),(xb0+sw*4,-26,zf+8)],BLK,3,bias=5)
    sc.poly3([(-30,top,-20),(30,top,-20),(46+sw*5,-30,-30-sw*3),(-46+sw*5,-30,-30-sw*3)],BLK,3,bias=-6)
    for sg in (-1,1):
        sc.poly3([(sg*30,top,24),(sg*30,top,-20),(sg*52+sw*5,-30,-30),(sg*46+sw*4,-26,12)],BLK,3,bias=1)
    for i,x in enumerate((-40,-22,-4,16,34)):
        h=26+(i*13)%22; sc.poly3([(x-9+sw*4,-28,30),(x+9+sw*4,-28,30),(x+2+sw*6+ (i-2)*2,-28+h,32)],BLK,2,bias=6)
    for i,x in enumerate((-36,-12,14,38)):
        h=30+(i*17)%20; sc.poly3([(x-9+sw*5,-30,-30),(x+9+sw*5,-30,-30),(x+sw*7,-30+h,-32)],BLK,2,bias=-5)
    sc.poly3([(-32,top-4,26),(32,top-4,26),(32,top+14,26),(-32,top+14,26)],PURB,2,bias=7)
    # pieds pendants
    for sg in (-1,1):
        sc.cap((sg*12,-42,4),(sg*13,-6+P.lift*0,12),12,8,STONE,2,bias=-2); sc.poly3([(sg*13-6,-4,10),(sg*13+6,-4,10),(sg*13,6,34)],STONE,2,bias=-1)
    # torse mince
    def tors(d,sc=sc,b=b):
        cz=sc.pr((0,-262,0))[2]; c=sc.pr((0,-270,19))
        if c[2]>cz:
            d.ellipse([c[0]-10,c[1]-10,c[0]+10,c[1]+10],fill=(60,12,64,255)); d.ellipse([c[0]-6,c[1]-6,c[0]+6,c[1]+6],fill=(190,90,230,255)); d.ellipse([c[0]-2,c[1]-2,c[0]+2,c[1]+2],fill=(255,230,255,255))
            for sx in (-1,1):
                a=sc.pr((sx*14,-296,17)); e=sc.pr((sx*4,-240,19)); d.line([a[:2],e[:2]],fill=(140,40,40,255),width=2)
            for k in range(3):
                a=sc.pr((-12,-246+k*12,19)); e=sc.pr((12,-246+k*12,19)); d.line([a[:2],e[:2]],fill=(90,50,40,255),width=1)
    sc.ell((0,-262,0),(31,54,19),STONE,tors,3); sc.ell((0,-218,0),(21,26,15),STONE,None,3)
    sc.ell((0,-300,0),(30,12,16),STONE,None,3)
    # bras levés, mains aux longs doigts
    hl=g('hl',(-130,-380,10)); hr=g('hr',(130,-380,10))
    for sg,h in ((-1,hl),(1,hr)):
        s=(sg*34,-302,0); el=V(((s[0]+h[0])/2,(s[1]+h[1])/2,(s[2]+h[2])/2),(sg*8,34,-8))
        sc.ell(s,(14,13,13),STONE,None,2); sc.cap(s,el,17,13,STONE,3); sc.cap(el,h,13,10,STONE,3); sc.ell(el,(9,9,9),HELM,None,2)
        d=un((h[0]-el[0],h[1]-el[1],h[2]-el[2]))
        sc.ell(h,(13,15,8),STONE,None,3)
        for k in range(5):
            fa=(k-2)*0.28; fd=un((d[0]*math.cos(fa)-d[1]*math.sin(fa)*0.2+sg*0.25*(k-2)*0.4,d[1]*1.0,d[2]+0.15*(k-2)))
            curl=g('curl',0.0)
            sc.cap(h,V(h,fd,44+(6 if k in (1,2,3) else 0)),7,3,HELM,2,bias=2)
    # tête : heaume, cristal, œil
    hy=-352-ln*0.1
    def face(d,sc=sc,hy=hy):
        cz=sc.pr((0,hy,0))[2]; e=sc.pr((0,hy-10,17))
        if e[2]>cz:
            d.ellipse([e[0]-7,e[1]-5,e[0]+7,e[1]+5],fill=(70,12,50,255)); d.ellipse([e[0]-4,e[1]-3,e[0]+4,e[1]+3],fill=(255,150,200,255)); d.ellipse([e[0]-1,e[1]-1,e[0]+1,e[1]+1],fill=(255,255,255,255))
            for sx in (-1,1):
                a=sc.pr((sx*9,hy+8,14)); d.rectangle([a[0]-3,a[1]-1,a[0]+3,a[1]+1],fill=(20,8,10,255))
    sc.ell((0,hy+14,6),(11,17,11),STONE,None,3); sc.poly3([(-9,hy+14,12),(9,hy+14,12),(0,hy+40,12)],HELM,2,bias=2)
    sc.ell((0,hy,0),(23,29,21),HELM,face,3)
    for sg in (-1,1): sc.poly3([(sg*16,hy-14,6),(sg*30,hy-30,-4),(sg*14,hy-4,12)],HELM,2,bias=2)
    for (dx,h,w) in ((0,84,11),(-8,56,8),(8,60,8)):
        sc.poly3([(dx-w,hy-18,0),(dx+w,hy-18,0),(dx,hy-18-h,0)],CRY,2,bias=4); sc.poly3([(dx,hy-18,-w),(dx,hy-18,w),(dx,hy-18-h,0)],CRY,2,bias=4)
    return sc.render()
def tri_layer(yaw,P):
    sc=Scene(yaw,P); sp=P.spin; g=P.get; z=-118-P.tri_back
    t=P.t
    V3=[(0,-478+8*math.sin(t),z),(-165+6*math.cos(t),-262+10*math.sin(t+1),z),(165-6*math.cos(t),-278+10*math.sin(t+2),z)]
    k=g('tglow',0.5)
    for i in range(3):
        a,b2=V3[i],V3[(i+1)%3]; sc.cap(a,b2,7+k*3,7+k*3,PINK,1,bias=-8)
    for v in V3:
        sc.ell(v,(28,28,28),ORBP,None,3)
        sc.ell(V(v,(0,0,6)),(17,17,17),PINK,None,2)
        sc.ell(V(v,(0,0,12)),(7,7,7),ORBP,None,2)
    return sc.render()
def inv(yaw,P):
    C.U=0.37; C.GY=246
    body=inv_body(yaw,P); tri=tri_layer(yaw,P)
    a=tri[...,3].astype(np.float32)/255; im=Image.fromarray((tri[...,3]).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)); gl=np.array(im).astype(np.float32)/255*(0.55+0.4*P.get('tglow',0.5))
    out=np.zeros_like(body)
    def over(dst,src):
        sa=src[...,3:4].astype(np.float32)/255; da=dst[...,3:4].astype(np.float32)/255; oa=sa+da*(1-sa)
        rgb=(src[...,:3]*sa+dst[...,:3]*da*(1-sa))/np.maximum(oa,1e-4); return np.concatenate([rgb,oa*255],-1).astype(np.uint8)
    glow=np.zeros_like(body); glow[...,0]=255; glow[...,1]=90; glow[...,2]=170; glow[...,3]=(np.clip(gl,0,1)*190).astype(np.uint8)
    front = abs(yaw)>90
    if front: out=over(over(out,glow),over(body,tri))
    else: out=over(over(over(out,glow),tri),body)
    return out
def inv_poses():
    out={}; Pz=lambda **k: Pose(k)
    out['idle']=[Pz(bob=6*math.sin(i*math.pi/2),t=i*0.8,tglow=0.5+0.2*math.sin(i*1.6),cape=math.sin(i*math.pi/2+0.5)) for i in range(4)]
    out['move']=[Pz(bob=5*math.sin(i*math.pi/2),lean=10,t=i*0.8,cape=-1+0.4*i,tglow=0.6) for i in range(4)]
    out['spawn']=[Pz(lift_extra=-60,tglow=0,t=0),Pz(lift_extra=-30,tglow=0.8,t=1),Pz(tglow=1.2,t=2)]
    out['atk']=[Pz(lean=-8,hl=(-110,-330,40),hr=(110,-330,-20),t=1,tglow=0.8),Pz(lean=14,hl=(-60,-300,120),hr=(60,-300,120),t=2,tglow=1.2),Pz(lean=4,hl=(-70,-300,90),hr=(70,-300,90),t=3)]
    out['c1']=[Pz(hl=(-120,-400,10),hr=(120,-400,10),tglow=1,t=1),Pz(hl=(-100,-440,20),hr=(100,-440,20),tglow=1.6,t=2),Pz(hl=(-100,-440,20),hr=(100,-440,20),tglow=2,t=3)]
    out['c2']=[Pz(hl=(-80,-300,60),hr=(80,-300,60),tglow=1,t=1),Pz(hl=(-40,-270,120),hr=(40,-270,120),tglow=1.6,t=2),Pz(hl=(-40,-270,130),hr=(40,-270,130),tglow=2,t=3)]
    out['c3']=[Pz(bob=-4,hl=(-150,-340,10),hr=(150,-340,10),tglow=1,t=1),Pz(bob=8,hl=(-160,-420,10),hr=(160,-420,10),tglow=1.7,t=2),Pz(bob=14,hl=(-160,-440,10),hr=(160,-440,10),tglow=2,t=3)]
    out['hurt']=[Pz(lean=-14,tint=0.5,hl=(-120,-330,20),hr=(120,-330,20),tglow=0.3)]
    out['big']=[Pz(lean=-24,tint=0.35,hl=(-110,-300,20),hr=(110,-300,20),tglow=0.1)]
    out['death']=[Pz(lean=-16,tint=0.2,lift_extra=-10,tglow=0.4),Pz(lean=-6,lift_extra=-40,hl=(-80,-250,20),hr=(80,-250,20),tglow=0.2),Pz(lift_extra=-80,hl=(-60,-200,20),hr=(60,-200,20),tglow=0)]
    return out
