"""Build offline DE421 Sun table. Usage: python generate_ephemeris.py /path/de421.bsp output_dir
Requirements: skyfield==1.55, jplephem==2.24, numpy. Skyfield built-in UT1/delta-T.
"""
import sys, pathlib, hashlib, json, base64
import numpy as np
from skyfield.api import load,load_file
from skyfield.framelib import true_equator_and_equinox_of_date
import skyfield,jplephem
kernel=pathlib.Path(sys.argv[1]); out=pathlib.Path(sys.argv[2]); out.mkdir(parents=True,exist_ok=True)
ts=load.timescale(); eph=load_file(str(kernel))
# TT span padded for every local time from 2006-01-01 to 2050-12-31, UTC±14.
start=ts.utc(2005,12,28).tt; start=np.floor(start*4)/4
end=ts.utc(2051,1,4).tt; end=np.ceil(end*4)/4
step=.25; tt=np.arange(start,end+step/2,step)
data=np.empty((len(tt),4),dtype='<f8')
for i in range(0,len(tt),1024):
    ind=slice(i,min(i+1024,len(tt))); t=ts.tt_jd(tt[ind])
    app=eph['earth'].at(t).observe(eph['sun']).apparent()
    data[ind,:3]=app.frame_xyz(true_equator_and_equinox_of_date).au.T
    nominal=280.46061837+360.98564736629*(tt[ind]-2451545)
    data[ind,3]=(t.gast*15-nominal+180)%360-180
    if i%8192==0: print(i,len(tt),flush=True)
raw=data.tobytes()
meta=dict(kernel='DE421',kernel_file=kernel.name,sha256=hashlib.sha256(kernel.read_bytes()).hexdigest(),skyfield=skyfield.__version__,jplephem=jplephem.__version__,source='skyfield-data 7.0.0, bundled JPL de421.bsp',original='https://naif.jpl.nasa.gov/pub/naif/generic_kernels/spk/planets/a_old_versions/de421.bsp',startTT=float(start),endTT=float(end),stepDays=step,count=len(tt),columns=['Sun geocentric apparent equator/equinox of date X (AU)','Y (AU)','Z (AU)','GAST minus nominal TT sidereal angle (deg)'],format='float64 little endian',tableSha256=hashlib.sha256(raw).hexdigest(),localRange=['2006-01-01','2050-12-31'],interpolation='Catmull-Rom cubic (4 points) on continuous TT grid; UTC converted via leap dates; WGS84 parallax and first-order rotational aberration in JS; no refraction or polar motion')
(out/'ephemeris.js').write_text('const DE421_META='+json.dumps(meta,separators=(',',':'))+';\nconst DE421_B64="'+base64.b64encode(raw).decode()+'";\n')
(out/'ephemeris-metadata.json').write_text(json.dumps(meta,indent=2))
(out/'ephemeris.bin').write_bytes(raw)
print(meta,flush=True)
