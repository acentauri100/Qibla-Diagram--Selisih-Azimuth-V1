"""Companion Delta-T table at the same TT epochs as the DE421 vector table.
Usage: python generate_eot.py /path/de421.bsp src audit/reference.json
The existing reference JSON is augmented with independent full-kernel apparent
geocentric declination and equation of time using Greenwich UT1.
"""
import sys, pathlib, json, base64, hashlib, datetime
import numpy as np
from skyfield.api import load,load_file
src=pathlib.Path(sys.argv[2]); ref=pathlib.Path(sys.argv[3]); meta=json.loads((src/'ephemeris-metadata.json').read_text())
ts=load.timescale()
tt=meta['startTT']+np.arange(meta['count'])*meta['stepDays']; dt=np.asarray(ts.tt_jd(tt).delta_t,dtype='<f4'); raw=dt.tobytes()
(src/'delta_t.js').write_text('const DELTA_T_B64="'+base64.b64encode(raw).decode()+'";\n')
meta['deltaT']={'source':'Skyfield 1.55 built-in timescale: TT−UT1 in seconds at same TT grid','format':'float32 little endian','sha256':hashlib.sha256(raw).hexdigest()}
(src/'ephemeris-metadata.json').write_text(json.dumps(meta,indent=2))
data=json.loads(ref.read_text()); eph=load_file(sys.argv[1]); rows=data['positions']
times=[datetime.datetime.fromisoformat(r['date']).replace(tzinfo=datetime.timezone.utc)+datetime.timedelta(hours=r['t']-r['p']['tz']) for r in rows]
t=ts.from_datetimes(times); ra,dec,_=eph['earth'].at(t).observe(eph['sun']).apparent().radec(epoch='date')
ut1=np.mod(t.ut1+0.5,1)*24; e=((t.gast-ra.hours-(ut1-12)+12)%24-12)*60
for r,d,x in zip(rows,dec.degrees,e): r['dec']=float(d);r['eot']=float(x)
ref.write_text(json.dumps(data,separators=(',',':')))
print('Delta-T',len(dt),'reference',len(rows))
