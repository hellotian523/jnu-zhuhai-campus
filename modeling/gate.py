"""West gate, A01 p.8 and A02 first photo. The opening is left clear for visitors."""
import sys
from math import pi, sin, cos
from kit import scene, palette, Mesh, export

scene('JNU Zhuhai | West entrance')
palette()
spring, inner, outer, depth = 2.96,9.46,12.94,2.12

# One continuous swept section including both piers. Shallow channels split the two inscriptions.
shell = Mesh('Arch')
front = [(inner,depth-.048),(inner+.047,depth),(9.69,depth)]
for r in [9.72,10.48,10.56,10.64,12.59]:
    front.extend([(r-.021,depth),(r-.012,depth-.026),(r+.012,depth-.026),(r+.021,depth)])
front.extend([(12.86,depth),(outer,depth-.062)])
section = front+[(r,-z) for r,z in reversed(front)]
paint = []
for i,(r,z) in enumerate(section):
    r1,z1 = section[(i+1)%len(section)]
    if z*z1 < 0:
        paint.append('Mortar' if r<10 else 'Limestone')
    elif abs(z)<depth-.002 and abs(z1)<depth-.002:
        paint.append('Mortar')
    elif abs(r-r1)<.02:
        paint.append('Limestone')
    else:
        paint.append('Porcelain')
rings = [[(r,-.016,z) for r,z in section]]
rings.extend([[(r*cos(i*pi/144),spring+r*sin(i*pi/144),z) for r,z in section] for i in range(145)])
rings.append([(-r,-.016,z) for r,z in section])
shell.loft(rings,paint,'Stone')
shell.finish()

detail = Mesh('Near_Soffit')
# The inner skin and joints turn with the arch. Reduce the lighting layout to the two rows visible from the drive.
for i in range(32):
    a = (i+.5)*pi/32
    for j in range(3):
        z = (j-1)*1.344
        detail.loft([[(r*cos(t),spring+r*sin(t),h) for r,h in
                      [(inner-.016,z-.665),(inner+.005,z-.665),(inner+.005,z+.665),(inner-.016,z+.665)]]
                     for t in [(i+k)*pi/32 for k in (.008,.25,.5,.75,.992)]],'Limestone')
        if j!=1 and i%2==1:
            def p(r):
                return [r*cos(a),spring+r*sin(a),z]
            detail.beam(p(9.416),p(9.452),.154,.154,'Frame',12)
            detail.beam(p(9.41),p(9.424),.107,.107,'Lamp',12)
detail.finish()
letters = Mesh('Inscription')
def inscription(txt,font,r,advance,h,d,stretch=1):
    for j,ch in enumerate(txt):
        if ch==' ':
            continue
        a = (j-(len(txt)-1)*.5)*advance
        letters.glyph(ch,font,r*sin(a),spring+r*cos(a),depth+d*.5-.009,h,d,a,stretch=stretch)
inscription('暨南大学','simkai.ttf',11.55,.233,1.18,.126,.87)
inscription('JINAN UNIVERSITY','timesbd.ttf',10.11,.045,.442,.082,.81)
for i,ch in enumerate('叶剑英'):
    a = .448
    r = 11.95-.425*i
    letters.glyph(ch,'simkai.ttf',r*sin(a),spring+r*cos(a),depth+.025,.329,.066,a)
letters.finish()

wings = Mesh('WingWalls')
panes = Mesh('Reveals')
fold = Mesh('Near_Concertina')
for s in (-1,1):
    # Pilasters, inset relief and pyramidal centre on each wing.
    x = s*15.45
    wings.box(x,-.042,.21,5.16,3.49,1.52,'Pale')
    wings.box(x,.012,.232,5.242,.228,1.714,'Limestone')
    wings.box(x,2.88,.26,5.252,.26,1.61,'Pearl')
    wings.box(x,3.131,.237,5.292,.125,1.824,'Limestone')
    wings.box(x,3.241,.243,5.22,.425,1.72,'Porcelain')
    wings.box(x,3.635,.237,5.496,.158,1.89,'Pale')
    for row in range(2):
        for i in range(11):
            wings.box(x+(i-5)*.462,3.269+row*.18,1.107,.451,.168,.033,'Pale')
    for r in (13.09,17.62):
        wings.lathe(s*r,.978,[(.01,.313),(.17,.313),(.218,.252),(.275,.231),
                    (2.75,.222),(2.79,.252),(2.86,.251),(2.87,.304),(2.943,.304)],'Porcelain',24)
        wings.lathe(s*r,.978,[(2.955,.261),(3.005,.285),(3.11,.342)],'Limestone',24)
    for i,mat in enumerate(['Stone','Pearl','Porcelain']):
        w,h,z = 3.79-.15*i,2.31-.133*i,.982+i*.043
        wings.box(x,1.53-h/2,z,w,h,.067,mat)
    wings.geometry([(x+u,1.52+v,1.094) for u,v in [(-1.54,-.918),(1.54,-.918),
               (1.54,.918),(-1.54,.918)]]+[(x,1.52,1.276)],
               [[0,1,2,3],[0,4,1],[1,4,2],[2,4,3],[3,4,0]],
               ['Stone','Pale','Pearl','Limestone','Porcelain'])
    # Inner reveals parallel to the lane.
    panes.box(s*9.457,.156,-.076,.074,2.328,2.409,'Mortar')
    panes.box(s*9.408,.214,-.076,.058,2.196,2.251,'ColdGlass')
    for z in [-1.21,-.46,.31,1.06]:
        panes.box(s*9.37,.175,z,.078,2.248,.057,'Silver')
    for i,y in enumerate([.156,.82,1.94,2.38]):
        panes.box(s*9.364,y,-.076,.088,.068,2.343,'Silver')
    panes.box(s*9.352,.128,-.07,.225,.084,2.442,'Limestone')
    # Wheels and lattice lie in a common pair of tracks, clear width > 15 m.
    for i in range(9):
        x = s*(9.441-.175*i)
        for z in (-1.894,-1.49):
            fold.box(x,.111,z,.058,1.509,.066,'Silver')
            fold.beam([x,1.599,z],[x,1.693,z],.063,.063,'Zinc',8)
            for y in (.337,1.361):
                fold.beam([x,y,z-.089],[x,y,z+.089],.052,.052,'Zinc',8)
            if i%2==0:
                fold.beam([x,.112,z-.046],[x,.112,z+.046],.22,.22,'Dark',12)
                fold.beam([x,.112,z-.062],[x,.112,z+.062],.11,.11,'Zinc',10)
        fold.box(x,.273,-1.695,.061,.054,.458,'Zinc')
        fold.box(x,1.491,-1.69,.064,.06,.461,'Silver')
        if i==8:
            continue
        for j in [-1,1]:
            for z in (-1.864,-1.512):
                fold.beam([x,.849+.512*j,z+j*.028],[x-.175*s,.849-.512*j,z+j*.028],
                          .042,.03,'Silver')
    x = 7.85*s
    fold.box(x,.079,-1.701,.414,1.531,.57,'Zinc')
    fold.box(x,.146,-1.406,.366,1.363,.053,'Frame')
    fold.box(x,.137,-1.373,.315,.713,.037,'Red')
    for i in range(5):
        fold.box(x,.192+i*.121,-1.35,.171,.023,.021,'Silver')
    fold.box(x,1.076,-1.35,.283,.162,.085,'Lamp')
    fold.box(x,1.556,-1.706,.443,.111,.598,'Silver')
panes.box(11.73,2.165,depth+.02,.641,.422,.071,'Bronze')
for dx in (-.268,.268):
    for y in (2.226,2.527):
        panes.beam([11.73+dx,y,depth+.05],[11.73+dx,y,depth+.067],.025,.025,'Brass',8)
panes.box(10.074,1.386,depth+.019,.614,.899,.053,'Red')
for i in range(6):
    panes.box(10.074,1.51+.117*i,depth+.048,.462 if i<5 else .311,.02,.015,'Lamp')
wings.finish()
panes.finish(.003)
fold.finish()
export(sys.argv[1])
