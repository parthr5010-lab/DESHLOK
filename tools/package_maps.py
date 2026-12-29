"""Join public Earth observations to OSM geometry and publish a small location index."""
from import_osm import *
from earth import cache,sat
import base64, shapely
from shapely.ops import split,linemerge
def tile2sea(d):
 # OSM coastline has land on its left. Classify pieces by the closest directed edge.
 if not d['coast']:return []
 lines=[LineString(list(zip(a[::2],a[1::2]))) for a in d['coast']]
 parts=[limit]
 for line in getattr((ml:=linemerge(lines)),'geoms',[ml]):
  parts=[f for part in parts for f in split(part,line).geoms]
 ans=[]
 for g in parts:
  p=g.representative_point();x=p.x;y=p.y
  l=min(lines,key=lambda f:f.distance(p));r=l.project(p)
  a=l.interpolate(max(0,r-1));b=l.interpolate(min(l.length,r+1))
  if (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)<0 and g.area<3999999:ans.append(flatten(g.exterior)[:-2])
 return ans
def pack():
 districts={a:b for a,b in (line.strip().split('|') for line in Path('data/districts.tsv').read_text().splitlines())}
 rows=[]
 for s in sites():
  path=out/(s['id']+'.json')
  d=json.loads(path.read_text())
  if 'sea' not in d:d['sea']=tile2sea(d)
  extras=cache/(s['id']+'.json')
  if extras.exists():
   meta=json.loads(extras.read_text())
   if 'heights' in meta:d['heights']=meta['heights']
   if 'sat' in meta:
    file,x,y=meta['sat']
    d['sat']=[base64.b64encode((sat/file).read_bytes()).decode(),x,y]
  row=dict(s,district=districts[s['city']],stamp=d['stamp'],roads=len(d['roads']),buildings=len(d['b']),mapped=d['mapped'],water=len(d['water'])+len(d['sea']),sat='sat' in d,terrain='heights' in d)
  rows.append(row)
  assert row['roads'] and d['id']==s['id']
  path.write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False))
 assert len(set(d['code'] for d in rows))==36
 Path('dist/locations.js').write_text('globalThis.Battlefields='+json.dumps(rows,separators=(',',':'),ensure_ascii=False)+';\n')
 print(len(rows), 'sectors', {k:sum(r[k] for r in rows) for k in ('roads','buildings','mapped','sat','terrain')})
if __name__=='__main__':pack()
