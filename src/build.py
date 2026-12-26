from pathlib import Path
import sys
p=Path(__file__).parent
t=(p/'template.html').read_text()
for key,fn in [('EPHEMERIS','ephemeris.js'),('DELTA_T','delta_t.js'),('ASTRONOMY','astronomy.js'),('CITIES','cities.js'),('MODEL','model.js'),('APP','app.js')]:
    t=t.replace('/*'+key+'*/',(p/fn).read_text())
Path(sys.argv[1]).write_text(t)
