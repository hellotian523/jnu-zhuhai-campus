"""B23 central entrance, stairs and atrium. The dining rooms are outside the surveyed space."""
import json
from math import pi
from pathlib import Path
import sys
from kit import scene, palette, material, Mesh, export

scene('JNU Zhuhai | Dining centre entrance')
palette()
for spec in [('RoseStone','904d42',.35),('StepLip','b77e65',.34),('Riser','6e3832',.42),
             ('Terrazzo','d0cec2',.32),('FloorTrim','334744',.25),('Escalator','363539',.57),
             ('Champagne','c8bda7',.25,.35),('Strip','233962',.42),('Spandrel','839295',.32),
             ('Shade','302f2c',.75),('Clerestory','b5cfe5',.27),('Support','d9eff7',.17)]:
    material(*spec)
for key,alpha in [('Clear',.19),('Clerestory',.51),('Support',.052)]:
    import bpy
    glass = bpy.data.materials[key]
    glass.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value = alpha
    glass.surface_render_method = 'BLENDED'
    glass.diffuse_color[3] = alpha
d = json.loads(Path(__file__).with_suffix('.json').read_text(encoding='utf8'))
floor,front,width,count,run,rise,back = [d[k] for k in ('floor','front','width','steps','run','rise','back')]
top, end = floor+count*rise,front-count*run
body, rail, steps, shop, door, steel, high = [Mesh(k) for k in
    ('Hall','Near_Handrails','Stairs','Frontage','Near_Leaves','Escalators','Near_Truss')]
body.box(0,-.06,-6.25,18.03,floor+.06,15.14,'Terrazzo')
for z in (-.6,-2.9):
    body.box(0,floor-.014,z,16.28,.024,.172,'FloorTrim')
for s in (-1,1):
    for x in (4.27,7.9):
        body.box(s*x,floor-.019,-7.01,.14,.025,12.97,'FloorTrim')
    body.box(s*8.921,.006,-6.81,.22,12.257,13.84,'Pale')
    body.box(s*8.774,.11,-6.84,.126,.273,13.7,'Stone')
    # Only the edges visible from the atrium, no invented rooms.
    for j in range(3):
        y = floor+4.2*j
        body.box(s*6.537,y,-12.92,4.812,3.85,.284,'Shade' if j==0 else 'ColdGlass')
        for i in range(5):
            body.box(s*(4.17+i*1.179),y,-12.731,.061,3.77,.106,'Zinc')
        body.box(s*6.521,y+2.78,-12.728,4.83,.083,.091,'Silver')
        for x in (4.28,7.99):
            body.box(s*x,y-.046,-9.1,.372,4.211,.417,'Porcelain')
            body.box(s*x,y-.026,-9.1,.414,.256,.471,'Frame')
        lip = y+3.89
        if j<2:
            body.box(s*6.337,lip,-8.66,5.39,.31,10.19,'Pearl')
            body.box(s*6.396,lip-.538,-9.112,5.32,.582,.77,'Pale')
            body.box(s*6.475,lip-.117,-3.585,5.064,.486,.194,'Porcelain')
            for k in range(6):
                rail.box(s*6.396,lip+.38+k*.183,-3.549,5.18,.038,.041,'Pearl')
            for k in range(5):
                rail.box(s*(3.848+k*1.23),lip+.264,-3.545,.055,1.079,.057,'Pale')
            for k in range(5):
                rail.box(s*3.711,lip+.464+k*.2,-7.683,.036,.034,8.238,'Silver')
            for k in range(8):
                rail.box(s*3.716,lip+.285,-3.698-k*1.145,.073,1.057,.073,'Silver')
    body.box(s*6.296,floor,-5.836,4.828,2.875,.207,'Shade')
    for i in range(5):
        body.box(s*(4.022+i*1.144),floor-.016,-5.669,.077,2.883,.18,'Zinc')
    body.box(s*6.296,2.834,-5.691,4.837,.144,.153,'Silver')
    body.box(s*6.296,2.968,-5.776,4.939,.981,.215,'Limestone')
    # White posts and dark feet in the first floor openings.
    for x in [3.925,8.511]:
        body.box(s*x,.084,-3.774,.322,3.958,.373,'Porcelain')
        body.box(s*x,.103,-3.774,.369,.241,.415,'Dark')

body.box(0,.069,back,17.944,12.22,.144,'Pearl')
body.box(0,top-.359,(end+back)/2,7.416,.359,end-back+.036,'Terrazzo')
body.box(0,top,back+.079,7.6,3.662,.085,'Spandrel')
for i in range(-4,5):
    body.box(i*.91,top-.019,back+.126,.056,3.719,.074,'Pale')
for y in (top+.14,top+2.875,top+3.64):
    body.box(0,y,back+.146,7.55,.058,.104,'Pearl')
body.box(0,8.155,-12.63,7.433,.365,2.255,'Pearl')
for i in range(6):
    rail.box(0,8.597+i*.175,-11.581,7.477,.036,.048,'Silver')
for i in range(-3,4):
    rail.box(1.163*i,8.47,-11.574,.066,1.091,.073,'Pearl')
body.box(0,9.23,back+.11,7.285,2.816,.244,'ColdGlass')
for i in (-1,0,1):
    body.box(i*2.762,8.166,back+.352,.259,4.012,.322,'Strip')

# A folded stair slab with one distinct nosing per visible tread.
for i in range(count):
    t = front-run*i
    y = floor+(i+1)*rise
    steps.box(0,y-rise-.213,t-run/2,width,rise+.182,run,'Riser')
    steps.box(0,y-.045,t-run/2,width+.018,.045,run-.007,'RoseStone')
    steps.box(0,y-.017,t-.022,width+.029,.015,.044,'StepLip')
for s in (-1,1):
    x = s*width/2
    def p(t,extra):
        return [x,floor+.076+t*count*rise+extra,front-t*count*run]
    rail.beam(p(0,.859),p(1,.859),.085,.085,'Silver',12)
    for j in range(1,5):
        rail.beam(p(0,j*.162),p(1,j*.162),.029,.029,'Silver',8)
    for j in range(9):
        rail.beam(p(j/8,-.108),p(j/8,.899),.064,.064,'Silver',10)
    # The two adjacent flights are represented at rest.
    x1 = s*2.666
    for k in range(22):
        step = -3.925-k*.341
        y1 = floor+4.20*(k+1)/22-.012
        steel.box(x1,y1-.375,step-.171,1.105,.375,.341,'Escalator')
        rail.box(x1,y1-.037,step-.006,1.087,.029,.033,'Zinc')
    for edge in (-1,1):
        a = x1+edge*.613
        def panel(offset,height,w,mat):
            steel.loft([[(a+dx,z+h,l) for dx,h in [(-w,offset),(w,offset),(w,offset+height),(-w,offset+height)]]
                       for z,l in [(floor,-3.149+w),(floor,-3.94),(top,end),(top,end-.61-w)]],mat)
        panel(-.097,.372,.107,'Zinc')
        panel(.25,.627,.062,'Clear')
        panel(.841,.104,.086,'Dark')
        steel.beam([a,floor+.021,-3.176],[a,floor+.896,-3.176],.157,.15,'Frame',10)
        steel.beam([a,floor+.782,-3.169],[a,floor+.892,-3.169],.118,.159,'Silver',10)
    steel.box(x1,.052,-3.525,1.546,.095,.883,'Silver')

# B23, a broad horizontal glass transom and champagne-coloured metal portal.
for s in (-1,1):
    shop.box(s*3.408,.015,.038,.417,3.322,.686,'Champagne')
    shop.box(s*3.617,.068,.027,.039,3.4,.784,'Silver')
    for i in range(4):
        x=s*(3.655+(i+.5)*1.328)
        shop.box(x,.095,-.048,1.32,3.568,.078,'ColdGlass')
        shop.box(x-s*.663,.074,.029,.056,3.751,.116,'Frame')
        shop.box(x,.045,.05,1.357,.169,.189,'Stone')
        shop.box(x,2.716,.03,1.324,.066,.12,'Silver')
    # Fixed side glass and two open leaves. Their handles face into the forecourt.
    door.box(s*2.419,floor,.11,1.623,2.812,.042,'Clear')
    door.box(s*2.422,.558,.139,1.609,.181,.031,'Strip')
    door.box(s*1.631,.121,.122,.036,2.846,.099,'Frame')
    door.box(s*1.616,.123,.653,.037,2.787,1.13,'Clear')
    door.box(s*1.611,.582,.666,.064,.173,1.114,'Strip')
    door.box(s*1.623,2.858,.696,.088,.099,1.17,'Champagne')
    for xx,z in [(s*1.543,1.022),(s*2.011,.227)]:
        door.beam([xx,.276,z],[xx,1.276,z],.043,.043,'Brass',10)
        for y in (.341,1.193):
            other=[s*1.623,y,z] if z>.9 else [xx,y,.103]
            door.beam([xx,y,z],other,.035,.035,'Bronze',8)
shop.box(0,2.957,.044,6.491,.459,.686,'Champagne')
shop.box(0,3.407,.062,7.288,.047,.794,'Silver')
shop.box(0,3.172,-.383,18.015,.312,1.423,'Spandrel')
for j in range(2):
    base = 3.449+j*4.445
    for i in range(-6,6):
        x = (i+.5)*1.489
        shop.box(x,base,-.036,1.48,4.43,.065,'Clear' if abs(x)<4.49 else 'ColdGlass')
    for i in range(-6,7):
        shop.box(i*1.489,base-.027,.012,.061,4.466,.145,'Frame')
    shop.box(0,base+2.829,.021,17.959,.069,.162,'Frame')
    shop.box(0,base+4.155,-.132,18.145,.314,.65,'Pearl')
name = Mesh('DiningTitle')
for k,ch in enumerate('饮食服务中心'):
    name.glyph(ch,'simkai.ttf',(k-2.5)*1.096,4.628,.143,.931 if ch!='心' else .527,.109,stretch=1.31 if ch=='心' else .958)
shop.box(0,4.107,.037,6.747,1.101,.128,'Support')
for s in (-1,1):
    shop.box(s*6.657,12.274,-6.283,5.099,.229,14.841,'Porcelain')
    shop.box(s*6.612,12.501,-6.457,4.993,.184,14.214,'Pale')
for z in (-13.22,.48):
    shop.box(0,12.267,z,8.34,.395,1.274,'Pale')
for i in range(7):
    shop.box(0,12.423,-1.045-1.784*i,8.253,.062,1.774,'Clerestory')
    shop.box(0,12.14,-.153-1.784*i,8.331,.398,.119,'Silver')
for i in range(4):
    z = -1.85-3.18*i
    high.box(0,12.01,z,17.964,.117,.138,'Silver')
    high.box(0,11.32,z,17.922,.087,.092,'Pearl')
    for j in range(16):
        x=(j-8)*1.111
        high.beam([x,11.362 if j%2 else 12.04,z],[x+1.111,12.04 if j%2 else 11.362,z],
                  .058,.058,'Pearl',6)
    for x in (-8.775,8.775):
        high.box(x,11.249,z,.242,1.097,.251,'Pale')
for i in range(-5,6):
    high.box(1.561*i,12.107,-6.846,.083,.331,13.635,'Silver')
for piece in (body,steps,rail,steel,door,shop,high,name):
    piece.finish()
export(sys.argv[1])
