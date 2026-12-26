"""Create independent full-kernel topocentric reference, not interpolation."""
import pathlib,sys,json,datetime,math
from skyfield.api import load,load_file,wgs84
import numpy as np
kernel=sys.argv[1];out=pathlib.Path(sys.argv[2])
ts=load.timescale();eph=load_file(kernel);sun=eph['sun'];earth=eph['earth']
sites=[('MAJT',-6-59/60-5/3600,110+26/60+47/3600,7,0),('Pekalongan',-6.8886,109.6753,7,10),('London',51.5074,-.1278,0,25),('Tromso',69.6492,18.9553,1,30),('Sydney',-33.8688,151.2093,10,60),('New York',40.7128,-74.006,-5,10),('Tokyo',35.6762,139.6503,9,40),('Quito',-.1807,-78.4678,-5,2850),('Makkah',21.3891,39.8579,3,277)]
dates=['2006-01-01','2008-12-31','2009-01-01','2012-06-30','2017-01-01','2026-12-24','2027-03-21','2027-06-21','2027-08-17','2027-12-21','2035-09-22','2050-12-31']
hours=[0.037,4.18,5.925,6.381,8.777,10.156,11.943,12.137,14.456,16.962,17.643,18.119,21.584,23.991]
rows=[];evs=[]
for name,lat,lon,tz,elev in sites:
  p=dict(loc=name,lat=lat,lon=lon,tz=tz,elev=elev,klat=21+25/60+21.04/3600,klon=39+49/60+34.33/3600,gnomon=100)
  q=math.degrees(math.atan2(math.sin(math.radians(p['klon']-lon)),math.cos(math.radians(lat))*math.tan(math.radians(p['klat']))-math.sin(math.radians(lat))*math.cos(math.radians(p['klon']-lon))))%360
  obs=earth+wgs84.latlon(lat,lon,elevation_m=elev)
  def get(date,hours):
    d=datetime.datetime.fromisoformat(date).replace(tzinfo=datetime.timezone.utc)
    times=[d+datetime.timedelta(hours=float(h)-tz) for h in hours]
    alt,az,_=obs.at(ts.from_datetimes(times)).observe(sun).apparent().altaz()
    return alt.degrees,az.degrees
  for date in dates:
    alt,az=get(date,hours)
    for h,a,b in zip(hours,alt,az):
      rows.append(dict(p=p,date=date,t=h,alt=float(a),az=float(b),L=100/math.tan(math.radians(a)) if a>0 else None))
  for date in ['2027-03-21','2027-06-21','2027-08-17','2027-12-21']:
    grid=np.linspace(0,24,289);a,b=get(date,grid);v=np.sin(np.radians(b-q))*np.cos(np.radians(a)); roots=[]
    for i in np.where(v[1:]*v[:-1]<0)[0]:
      lo,hi=grid[i],grid[i+1];fl=v[i]
      for j in range(24):
        mid=(lo+hi)/2;aa,bb=get(date,[mid]);f=math.sin(math.radians(bb[0]-q))*math.cos(math.radians(aa[0]))
        if fl*f<=0:hi=mid
        else:lo=mid;fl=f
      t=(lo+hi)/2;aa,bb=get(date,[t])
      if aa[0]>0 and t<24:roots.append(dict(t=t,alt=float(aa[0]),az=float(bb[0]),sense='BAYANGAN' if math.cos(math.radians(bb[0]+180-q))>0 else 'ANTIPODA'))
    evs.append(dict(p=p,date=date,q=q,events=roots))
out.write_text(json.dumps(dict(positions=rows,events=evs),separators=(',',':')))
print(len(rows),len(evs),'dates/sites',flush=True)
