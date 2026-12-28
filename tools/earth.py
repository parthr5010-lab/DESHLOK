"""Fetch regional RGB context and sample metric DEM heights. Omit missing tiles explicitly."""
from import_osm import *
import concurrent.futures, subprocess, functools, os, tempfile, threading
cache=Path(os.getenv('TILE_CACHE','/tmp/deshlok-tiles'))
cache.mkdir(exist_ok=True,parents=True)
sat=cache/'regional';sat.mkdir(exist_ok=True,parents=True)
def point(lat,lon,z):
 return (lon+180)/360*2**z,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*2**z
def fetch(url,dest):
 if dest.exists():return
 f=tempfile.NamedTemporaryFile(dir=dest.parent,delete=False)
 f.close()
 try:
  subprocess.run(['curl','--retry','1','--max-time','25','-fsSL','-o',f.name,url],check=True)
  assert Path(f.name).stat().st_size>100
  os.replace(f.name,dest)
 finally:Path(f.name).unlink(missing_ok=True)
@functools.lru_cache(160)
def raw(x,y,z):
 dest=cache/f'{z}-{x}-{y}.png'
 fetch(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png',dest)
 pixels=subprocess.check_output(['convert',str(dest),'-depth','8','rgb:-'])
 assert len(pixels)==256*256*3
 return pixels
def altitude(lat,lon):
 x,y=point(lat,lon,11)
 pix=raw(int(x),int(y),11)
 i=3*((int(256*y)%256)*256+int(256*x)%256)
 return round(pix[i]*256+pix[i+1]+pix[i+2]/256-32768)
def earth(s):
 lat=s['lat'];lon=s['lon']; meta={}
 x,y=point(lat,lon,9);file=f'{int(x)}-{int(y)}.jpg'
 try:
  fetch(f'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/MODIS_Terra_CorrectedReflectance_TrueColor/default/2025-01-15/GoogleMapsCompatible_Level9/9/{int(y)}/{int(x)}.jpg',sat/file)
  meta['sat']=[file,round(x%1,5),round(y%1,5)]
 except Exception as e:print(e)
 try:
  meta['heights']=[altitude(lat+j*150/110950,lon+i*150/(111320*math.cos(math.radians(lat)))) for j in range(-16,17) for i in range(-16,17)]
 except Exception as e:print(e)
 (cache/(s['id']+'.json')).write_text(json.dumps(meta))
 print(s['id'],list(meta.keys()),flush=True)
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(10) as pool:list(pool.map(earth,sites()))
