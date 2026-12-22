"""Convert the MediaPipe canonical reference face OBJ to indexed triangles with
a synthetic cranium and neck. Run with the source OBJ path from the README."""
import math,json,sys
from pathlib import Path
points=[]
tri=[]
for row in Path(sys.argv[1]).read_text().splitlines():
 a=row.split()
 if a and a[0]=='v':points.append([round(float(v),4) for v in a[1:4]])
 if a and a[0]=='f':tri.append([int(w.split('/')[0])-1 for w in a[1:4]])
assert len(points)==468
edge=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
def link(prev,ring):
 for j,i in enumerate(ring):
  tri.extend([[prev[j-1],prev[j],i],[i,ring[j-1],prev[j-1]]])
prev=edge
for k in range(1,13):
 r=[]
 a=k*math.pi/24
 for j,i in enumerate(edge):
  x,y,z=points[i]
  t=2*math.pi*j/len(edge)
  b=math.sin(a)
  yy=y*math.cos(a)+2*b+math.cos(t)*b*math.cos(a)*(3.2 if y>0 else -1)
  zz=z*(1-b)-10.9*b
  r.append(len(points));points.append([x*math.cos(a),yy,zz])
 link(prev,r)
 prev=r
for k in range(8):
 r=[]
 for j in range(32):
  a=2*math.pi*j/32
  m=1+max(0,k-4)**2*.18
  r.append(len(points));points.append([3.96*m*math.cos(a),-4-1.57*k,-2+math.sin(a)*4.35*(1+(m-1)*.3)])
 if k: link(prev,r)
 prev=r
Path('src/mesh.json').write_text(json.dumps(dict(points=[[round(n,4) for n in v] for v in points],tri=tri),separators=(',',':')))
