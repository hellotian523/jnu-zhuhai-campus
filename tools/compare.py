"""Overlay independent M01 hand-read features on the north-up WebGL orthographic render."""
from pathlib import Path
import cmath
import math
import json
import sys
from statistics import mean, median
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import LineString,Polygon
from shapely.ops import unary_union

src,out = map(Path,sys.argv[1:3])
read = lambda p: json.loads(p.read_text(encoding='utf8'))
cam = read(src/'camera.json')
reg = read(Path('evidence/alignment.json'))
features = {f['id']:f for f in read(Path('evidence/osm.json'))}
roads = read(src/'road-lines.json')
a = cmath.rect(reg['scale'],math.radians(reg['angle']))
c = complex(*reg['translation'])
def world(p):
    v=complex(*p)*a+c
    return v.real,v.imag
def px(v):
    x,z = v
    return (x-cam['left'])/cam['scale'],(z-cam['north'])/cam['scale']
def sampled(line,step=2):
    n=math.ceil(line.length/step)
    return [line.interpolate(i/n,normalized=True) for i in range(n+1)]
def stats(values):
    return dict(n=len(values),mean=round(mean(values),2),median=round(median(values),2),
                p95=round(sorted(values)[math.ceil(.95*len(values))-1],2),maximum=round(max(values),2))
# M01, 1067x1300. Approximate shore read at the blue fill. The south tongue is included.
shore = [(549,688),(574,689),(599,687),(635,687),(635,692),(630,692),(630,698),
         (652,698),(652,692),(646,692),(646,687),(684,688),(692,685),(702,678),
         (710,676),(746,679),(740,694),(737,712),(737,718),(757,717),(759,720),
         (755,740),(746,748),(733,750),(725,759),(719,759),(715,768),(713,780),
         (718,796),(715,806),(706,827),(700,830),(704,846),(699,867),(694,873),
         (690,873),(690,849),(688,844),(672,828),(649,825),(635,820),(617,806),
         (608,801),(613,785),(610,775),(601,772),(577,767),(566,768),(554,774),
         (540,773),(533,767),(530,759),(533,748),(539,732),(538,712),(543,696)]
axes = {
    '求知路西段':(['w154533948'],[(210,709),(374,708),(506,708)]),
    '求知路湖畔':(['w538879152'],[(507,708),(530,694),(545,684),(686,684),(702,672),(747,675)]),
    '致远路主段':(['w165359320','w173447015'],[(499,200),(499,314),(499,388),(507,522),(507,705)]),
    '雅舍路':(['w165359340','w598166058','w173447004'],[(472,386),(502,385),(675,386),(804,390)]),
    '桑梓路':(['w173447006','w598166061','w598166064'],[(506,525),(596,525),(675,525),(803,525)]),
    '莘园路':(['w538879179'],[(595,386),(595,525)]),
    '紫薇路':(['w173447007'],[(676,266),(676,385),(681,525)]),
    '兰蕙路':(['w538879170'],[(736,197),(720,200),(720,387),(720,523)]),
    '樟山路':(['w538879176'],[(795,197),(804,199),(804,391),(804,523)]),
    '尚贤路':(['w538879181'],[(498,289),(576,262),(676,263)])
}
lake = Polygon(features['w154528500']['points'])
ref = Polygon(list(map(world,shore)))
assert ref.is_valid and lake.is_valid and cam['errors']==[]
assert len(cam['markers'])>=43 and all(math.dist(px(m['location']),m['base'])<.001 for m in cam['markers'])
report = dict(sha256=cam['sha256'],mPerPixel=cam['scale'],rotation=reg['angle'],projected=len(cam['markers']),
  control=stats([v['offset_m'] for v in reg['samples'][:13]]),independent=stats([v['offset_m'] for v in reg['samples'][13:]]),
  shore={'pixelSource':'M01, 1067x1300','points':shore,'mapArea':round(ref.area),'modelArea':round(lake.area),
    'iou':round(lake.intersection(ref).area/lake.union(ref).area,4),
    'centroid_m':round(lake.centroid.distance(ref.centroid),2),
    'mapToModel':stats([p.distance(lake.exterior) for p in sampled(ref.exterior)]),
    'modelToMap':stats([p.distance(ref.exterior) for p in sampled(lake.exterior)])},roads={})
image = Image.open(src/'north.jpg').convert('RGB')
W,H=image.size
assert (W,H)==(cam['width'],cam['height'])
out.mkdir(parents=True,exist_ok=False)
off=112
board=Image.new('RGB',(W,H+off+102),'#0c302e')
board.paste(image,(0,off))
draw=ImageDraw.Draw(board,'RGBA')
def label(x,y,text,sz=21,fill='#fff',anchor='lm',shadow=0):
    font=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',sz)
    draw.text((x,y),text,font=font,fill=fill,anchor=anchor,stroke_width=shadow,stroke_fill='#0e2827')
def pixel(q):
    x,y=px(q)
    return x,y+off
def trace(seq,color,width):
    points=[pixel(q) for q in seq]
    draw.line(points,fill=(13,32,36,145),width=width+3,joint='curve')
    draw.line(points,fill=color,width=width,joint='curve')
for name,(ids,points) in axes.items():
    line=LineString(list(map(world,points)))
    observed=[LineString(r['points']) for r in roads if r.get('id') in ids]
    assert len(observed)==len(ids)
    shape=unary_union(observed)
    distances=stats([p.distance(shape) for p in sampled(line)])
    def direction(coords):
        delta=complex(*coords[-1])-complex(*coords[0])
        return math.degrees(cmath.phase(delta))
    # The straight chord is only an aggregate direction, not a claim about every bend.
    pts=[p for seg in observed for p in (seg.coords[0],seg.coords[-1])]
    endpoints=[min(pts,key=lambda p:math.dist(p,q)) for q in [line.coords[0],line.coords[-1]]]
    angle=abs((direction(line.coords)-direction(endpoints)+90)%180-90)
    report['roads'][name]={'ids':ids,'points':points,'deltaDegrees':round(angle,2),**distances}
    for path in observed:
        trace(path.coords,'#0eedef',4)
    trace(line.coords,'#ffae35',3)
trace(lake.exterior.coords,'#0eedef',5)
trace(ref.exterior.coords,'#ffae35',4)
for item in reg['samples']:
    q=world(item['pixel'])
    x,y=pixel(q)
    coords=features[item['feature']]['points']
    centre=tuple((max(v)+min(v))*.5 for v in zip(*coords))
    bx,by=pixel(centre)
    draw.line([(x,y),(bx,by)],fill='#143c38',width=4)
    draw.ellipse((x-7,y-7,x+7,y+7),fill='#ffb139',outline='#203838',width=2)
    draw.ellipse((bx-5,by-5,bx+5,by+5),fill='#07f3fc',outline='#203838',width=2)
    name=item['name']
    label(bx,by+22,name,19,'white','mm',2)
for name,q in [('日月湖',(626,735)),('求知路',(422,685)),('教学楼',(639,564)),('食堂',(554,329)),('致远路',(475,222))]:
    label(*pixel(world(q)),name,24,'#ffe5ab','mm',2)
label(35,35,'暨南大学珠海校区    /    北向正射对照',34)
label(35,83,'模型渲染为底图     ●  开放地图轮廓与路轴',22,'#47edec')
label(555,83,'●  校方示意图读点',22,'#ffc46c')
label(W-38,51,'N ↑    北',31,anchor='rm')
bar=100/cam['scale']
draw.line((W-324,82,W-324+bar,82),fill='white',width=5)
label(W-124,82,'100 m',22)
label(35,H+off+31,'校图经 13 点配准，8 点另作对照。颜色重叠表示相近。图示差异含简化制图、年代及读图误差。',22)
label(35,H+off+71,f"© OpenStreetMap contributors   ·   ODbL 1.0   ·   openstreetmap.org/copyright     /     M01 校方总图     /     {cam['scale']} m/px",20,'#bcd4d0')
board.save(out/'comparison.jpg',quality=94,subsampling=0)
(out/'north.jpg').write_bytes((src/'north.jpg').read_bytes())
(out/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
print('points',report['projected'],'m',report['independent'])
print({k:v for k,v in report['shore'].items() if k!='points'})
print({k:(v['mean'],v['p95'],v['deltaDegrees']) for k,v in report['roads'].items()})
