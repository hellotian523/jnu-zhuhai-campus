"""Reproducible comparison with hand-read control points from M01, without copying the image."""
from PIL import Image, ImageDraw, ImageFont
import math
import json
from pathlib import Path

F = {f["id"]:f for f in json.loads(Path("evidence/osm.json").read_text(encoding="utf8"))}
# M01 was resized to 1067 x 1300; control points are manually read from that reference.
controls = [
    ("西门","n5215365683",210,710),("北门","n13867711481",499,200),
    ("体育馆","w165359322",399,330),("运动场","w538889378",353,549),
    ("1 栋","r12846826",636,418),("2 栋","r12846829",554,418),
    ("3 栋","r12846827",636,486),("4 栋","r12846828",554,486),
    ("5 栋","r7714370",764,486),("6 栋","r7714369",764,420),
    ("7 栋","r6224266",764,354),("8 栋","r7714332",764,289),
    ("9 栋","r7714333",764,227),("学生活动中心","w538879092",638,302),
    ("图书馆","r7746320",709,600),("行政楼","w538784851",370,807),
    ("湖心亭","w538879140",694,754),("游泳池","w154689493",472,501),
    ("附属幼儿园","w1352688014",301,310),("附属小学","w1381654069",476,1096),
    ("国际会议中心","w954223724",376,1146)]
def center(fid):
    xs,zs = zip(*F[fid]["points"])
    return complex((min(xs)+max(xs))/2,(min(zs)+max(zs))/2)
X = [complex(a,b) for _,fid,a,b in controls]
Y = [center(fid) for _,fid,a,b in controls]
def avg(seq): return sum(seq)/len(seq)
ax,ay=avg(X[:13]),avg(Y[:13])
A=sum((x-ax).conjugate()*(y-ay) for x,y in zip(X[:13],Y[:13]))/sum(abs(x-ax)**2 for x in X[:13])
B=ay-A*ax
data={"angle":round(math.degrees(math.atan2(A.imag,A.real)),3),"scale":round(abs(A),5),
      "translation":[round(B.real,2),round(B.imag,2)],"samples":[]}
S=2
im=Image.new("RGB",(1200*S,1420*S),"#f6f3e9")
d=ImageDraw.Draw(im)
def pt(q): return ((q.real+575)*1.23*S,(q.imag+432)*1.23*S)
def xy(p):return pt(complex(*p))
def text(x,y,t,n,clr="#153f40",anchor="lm"):
    d.text((x*S,y*S),t,font=ImageFont.truetype("C:/Windows/Fonts/msyh.ttc",n*S),fill=clr,anchor=anchor)
def polygon(f,col,stroke=None):
    d.polygon([xy(v) for v in f["points"]],fill=col,outline=stroke,width=2*S)
for fid in ["w538784850","w1352688014","w1381654068","w1519793956","w1519798560"]:
    polygon(F[fid],"#dce6d0","#8fa888")
for f in F.values():
    t=f["tags"]
    if t.get("natural")=="water":polygon(f,"#60b7ba")
    if t.get("landuse")=="grass" or t.get("natural")=="wood":polygon(f,"#b6d6aa")
    if t.get("leisure") in ("swimming_pool","pitch","playground"):polygon(f,"#a2c7a5","#7faa90")
    if t.get("sport")=="running":polygon(f,None,"#c8886e")
for f in F.values():
    t=f["tags"]
    if "highway" in t and len(f["points"])>1:
        width={"residential":11,"service":7,"primary":14}.get(t["highway"],3)
        d.line([xy(p) for p in f["points"]],"#ffffff",int(width*S),joint="curve")
for f in F.values():
    t=f["tags"]
    if t.get("building") or t.get("leisure")=="stadium" or t.get("amenity")=="shelter":
        polygon(f,"#e1c098" if t.get("building")!="dormitory" else "#e6ae65","#a37856")
        for p in f["holes"]:polygon({"points":p},"#dce6d0")
for (name,fid,px,py),x,y in zip(controls,X,Y):
    p=A*x+B
    data["samples"].append(dict(name=name,feature=fid,pixel=[px,py],offset_m=round(abs(p-y),2)))
    x0,y0=pt(p);x1,y1=pt(y)
    d.line([(x0,y0),(x1,y1)],"#ba442b",2*S)
    d.ellipse((x0-6*S,y0-6*S,x0+6*S,y0+6*S),outline="#ba442b",width=2*S)
    d.ellipse((x1-3*S,y1-3*S,x1+3*S,y1+3*S),fill="#0e4950")
    text(x1/S,y1/S+14,name,13,anchor="mm")
for x,z,s in [(-312,54,"求知路"),(-38,-100,"致远路"),(40,207,"日月湖"),(41,-160,"食堂¹"),(33,-221,"尚贤路"),(122,-72,"紫薇路"),(-19,85,"实验楼"),(59,41,"教学楼"),(-294,302,"科技园二期"),(48,300,"日月桥")]:
    a,b=xy([x,z]);text(a/S,b/S,s,16,anchor="mm")
d.rectangle((0,0,1200*S,94*S),fill="#f6f3e9")
text(56,42,"暨南大学珠海校区    /    道路、水系与配准检查",30)
text(56,79,"校方总图位置 ○    OSM 外接框中心 •    北向上    单位为米    ¹ 食堂仅校方图标注",16)
text(1055,44,"↑ N",24)
d.line([(950*S,76*S),(1073*S,76*S)],fill="#15423f",width=3*S)
text(1091,76,"100 m",13)
text(54,1357,"M01 为示意图，红圈和绿点的间距包含制图取舍、读取误差和不规则轮廓偏差，不代表测绘误差。",16)
text(54,1390,"© OpenStreetMap contributors  ·  ODbL 1.0  ·  openstreetmap.org/copyright      /      校区总图控制点见 alignment.json",15)
im.resize((1440,1704),Image.Resampling.LANCZOS).save("evidence/map.png")
Path("evidence/alignment.json").write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
print(data)
