"""Import OSM ways into independent 2 km metric battle sectors. Run from repo root."""
import json, math, osmium, sys, re
from pathlib import Path
from shapely.geometry import LineString, Polygon, box
from collections import defaultdict
from math import floor
out=Path('dist/maps');out.mkdir(parents=True,exist_ok=True)
limit=box(-1000,-1000,1000,1000)
roads={'motorway':12,'trunk':11,'primary':10,'secondary':9,'tertiary':7,'residential':6,'service':4,'unclassified':5,'living_street':4,'road':5,'pedestrian':4,'track':3,'cycleway':2,'footway':2,'path':2,'steps':2}
def sites():
 for line in open('data/locations.tsv'):
  code,state,city,lat,lon,poi,eco=line.strip().split('|')
  ident=re.sub('[^a-z0-9]+','-',(city+'-'+poi).lower())
  yield dict(code=code,state=state,city=city,lat=float(lat),lon=float(lon),poi=poi,eco=eco,id=ident)
def flatten(line):
 p=[]
 for x,y in line.coords:
  pair=[round(x),round(y)]
  if pair!=p[-2:]:p.extend(pair)
 return p
def convert(file):
 net=defaultdict(list);allmaps=list(sites())
 fp=osmium.FileProcessor(str(file)).with_locations('sparse_mem_array').with_filter(osmium.filter.EntityFilter(osmium.osm.WAY)).with_filter(osmium.filter.KeyFilter('highway','building','natural','waterway','leisure','landuse','railway'))
 stamp=fp.header.get('osmosis_replication_timestamp')[:10]
 for s in allmaps:
  s.update(stamp=stamp,roads=[],water=[],green=[],b=[],coast=[],rails=[],zone=file.stem)
  for i in range(-1,2):
   for j in range(-1,2):
    net[floor(s['lat']*20)+i,floor(s['lon']*20)+j].append(s)
 for w in fp:
  ns=w.nodes
  if len(ns)<2 or not ns[0].location.valid():continue
  p=ns[0];opts=net.get((floor(p.lat*20),floor(p.lon*20)))
  if not opts:continue
  tag=w.tags;road=tag.get('highway','').replace('_link','');natur=tag.get('natural')
  if road in roads and tag.get('tunnel') not in ('yes','building_passage'):kind='roads'
  elif tag.get('building') and w.is_closed():kind='b'
  elif (natur=='water' or tag.get('waterway')=='riverbank') and w.is_closed():kind='water'
  elif natur=='coastline':kind='coast'
  elif tag.get('railway')=='rail':kind='rails'
  elif w.is_closed() and (tag.get('leisure') in ('park','garden','pitch') or tag.get('landuse') in ('forest','grass','farmland','orchard','meadow','recreation_ground') or natur in ('wood','grassland','scrub','wetland')):kind='green'
  else:continue
  for s in opts:
   lat=s['lat'];lon=s['lon']
   if kind=='b' and (abs(p.lat-lat)>.011 or abs(p.lon-lon)>.013):continue
   dx=111320*math.cos(math.radians(lat));pts=[((n.lon-lon)*dx,(n.lat-lat)*110950) for n in ns if n.location.valid()]
   if len(pts)<2:continue
   xx,yy=zip(*pts)
   if min(xx)>1000 or min(yy)>1000 or max(xx)<-1000 or max(yy)<-1000:continue
   area=kind in ('b','water','green')
   if area and len(pts)<4:continue
   f=Polygon(pts) if area else LineString(pts)
   if not f.is_valid:f=f.buffer(0)
   f=f.intersection(limit).simplify(.65 if kind=='b' else 1.2)
   for g in getattr(f,'geoms',[f]):
    if g.is_empty:continue
    if area:
     if g.geom_type!='Polygon' or g.area<12:continue
     a=flatten(g.exterior)[:-2]
     if len(a)<6:continue
     if kind=='b':
      if g.area>17500:continue
      try:h=round(float(tag.get('height','') or float(tag.get('building:levels','0'))*3.2))
      except ValueError:h=0
      s[kind].append([h,a])
     else:s[kind].append(a)
    elif g.geom_type=='LineString':
     a=flatten(g)
     if len(a)<4:continue
     if kind=='roads':
      n=tag.get('name:en') or tag.get('name') or tag.get('ref','')
      s[kind].append([roads[road],int(tag.get('bridge','no')!='no'),n[:70],a])
     else:s[kind].append(a)
 for s in allmaps:
  if not s['roads']:continue
  s['mapped']=len(s['b'])
  s['b'].sort(key=lambda o:o[1][0]**2+o[1][1]**2)
  # Sample from each neighbourhood when detailed footprint counts are high.
  if len(s['b'])>2300:
   s['b']=[s['b'][int(i*len(s['b'])/2300)] for i in range(2300)]
  path=out/(s['id']+'.json')
  if path.exists() and len((old:=json.loads(path.read_text()))['roads'])>len(s['roads']):continue
  path.write_text(json.dumps(s,separators=(',',':'),ensure_ascii=False))
  print(file.stem,s['id'],len(s['roads']),len(s['b']),len(s['water']),stamp,flush=True)
if __name__=='__main__':
 for arg in sys.argv[1:]:convert(Path(arg))
