const rad=v=>v*Math.PI/180,deg=v=>v*180/Math.PI,mod=(v,m)=>((v%m)+m)%m,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),{sin,cos,asin,atan2}=Math; const dateOf=(y,m,d)=>new Date(Date.UTC(y,m,d));
function azimuth(p){let a=rad(p.lat),b=rad(p.klat),l=rad(p.klon-p.lon);let e=sin(l)*cos(b),no=cos(a)*sin(b)-sin(a)*cos(b)*cos(l);if(Math.hypot(e,no)<1e-10)throw Error('Azimut tidak unik: lokasi sama dengan Kakbah atau titik antipodanya.');return mod(deg(atan2(e,no)),360);}
// Same solar terms as the earlier V.3 reconstruction; UT is derived from local calendar time.
function solar(d,ut){let y=d.getUTCFullYear(),m=d.getUTCMonth()+1,day=d.getUTCDate();let S=y+(m-1)/12+day/365,x=S-2000,dt=62.92+.32217*x+.005589*x*x;if(m<=2){y--;m+=12}let A=Math.floor(y/100),jd=Math.floor(365.25*y)+Math.floor(30.6001*(m+1))+2-A+Math.floor(A/4)+day+1720994.5+ut/24,T=(jd+dt/86400-2451545)/36525,L0=mod(280.46607+36000.7698*T,360),M=rad(mod(357.5291+35999.0503*T,360)),L=mod(L0+(1.9146-.0048*T)*sin(M)+.0199*sin(2*M)+.0003*sin(3*M),360),O=rad(mod(125.04452-1934.13626*T,360)),eps=rad(23.43929111-.01300417*T+.002555556*cos(O)+.00015833*cos(rad(2*L))),dec=asin(sin(eps)*sin(rad(L-.00569-.00478*sin(O)))),Tn=(jd-2451545)/36525,a=rad(mod(280.46607+36000.7698*Tn,360)),e=(-(1789+237*Tn)*sin(a)-(7146-62*Tn)*cos(a)+(9934-14*Tn)*sin(2*a)-(29+5*Tn)*cos(2*a)+(74+10*Tn)*sin(3*a)+(320-4*Tn)*cos(3*a)-212*sin(4*a))/1000;return {dec,e};}
function sunAtMeeus(d,t,p){let {dec,e}=solar(d,t-p.tz),H=rad(15*(t-12+e/60+p.lon/15-p.tz)),a=rad(p.lat),east=-cos(dec)*sin(H),north=cos(a)*sin(dec)-sin(a)*cos(dec)*cos(H),up=sin(a)*sin(dec)+cos(a)*cos(dec)*cos(H);return {east,north,alt:deg(asin(clamp(up,-1,1))),dec:deg(dec),e,az:mod(deg(atan2(east,north)),360)};}
function bisect(f,a,b){let fa=f(a);if(Math.abs(fa)<1e-13)return a;for(let i=0;i<40;i++){let m=(a+b)/2,fm=f(m);if(Math.abs(fm)<1e-13)return m;if(fa*fm<=0)b=m;else{a=m;fa=fm}}return (a+b)/2;}
function extremum(f,a,b,sgn){for(let i=0;i<32;i++){let x=a+(b-a)/3,y=b-(b-a)/3;if(sgn*f(x)<sgn*f(y))b=y;else a=x}return (a+b)/2;}
function roots(f,values,step){let out=[];const add=t=>{if(t>=0&&t<24-1e-8&&!out.some(x=>Math.abs(x-t)<1e-5))out.push(t)};for(let i=0;i<values.length-1;i++){let a=values[i],b=values[i+1];if(Math.abs(a)<1e-12)add(i*step);if(a*b<0)add(bisect(f,i*step,(i+1)*step));}for(let i=1;i<values.length-1;i++){let a=values[i-1],b=values[i],c=values[i+1],sgn=b<=a&&b<=c?1:b>=a&&b>=c?-1:0;if(!sgn||Math.abs(b)>.005)continue;let l=(i-1)*step,r=(i+1)*step,t=extremum(f,l,r,sgn),v=f(t);if(f(l)*v<0)add(bisect(f,l,t));if(v*f(r)<0)add(bisect(f,t,r));if(Math.abs(v)<1e-10)add(t);}return out.sort((a,b)=>a-b);}
function calcDay(d,p){let A=rad(p.az),cross=s=>s.east*cos(A)-s.north*sin(A),horizon=-.8333-deg(Math.acos(6371000/(6371000+p.elev))),f=t=>cross(sunAt(d,t,p)),g=t=>rad(sunAt(d,t,p).alt-horizon),step=1/12,v=[],u=[];for(let i=0;i<=288;i++){let s=sunAt(d,i*step,p);v.push(cross(s));u.push(rad(s.alt-horizon));}let r=roots(f,v,step).map(t=>{let s=sunAt(d,t,p),horizontal=Math.hypot(s.east,s.north);return {t,alt:s.alt,az:s.az,sense:(-s.east*sin(A)-s.north*cos(A))>0?'BAYANGAN':'ANTIPODA',err:Math.abs(mod(s.az-p.az+90,180)-90),warn:s.alt<5||s.alt>=85,valid:s.alt>0&&horizontal>1e-8};}).filter(x=>x.valid);let hs=roots(g,u,step),rise=hs.filter(t=>g(Math.min(24,t+.001))>g(Math.max(0,t-.001))),set=hs.filter(t=>g(Math.min(24,t+.001))<g(Math.max(0,t-.001)));let s=sunAt(d,12,p);return {d,events:r,rise,set,polar:hs.length?'':u[0]>0?'Siang sepanjang hari':'Malam sepanjang hari',dec:s.dec,e:s.e};}
function compute(p){p.az=azimuth(p);let rows=[];for(let i=0;;i++){let d=dateOf(p.year,0,1+i);if(d.getUTCFullYear()!==p.year)break;rows.push(calcDay(d,p));}let all=rows.flatMap(r=>r.events);if(p.mode==='auto'){p.start=Math.min(6,...all.map(e=>Math.floor(e.t)));p.end=Math.max(18,...all.map(e=>Math.ceil(e.t)));}p.step=p.R/(p.end-p.start);p.N=rows.length;return {p,rows};}
function hms(t){if(!Number.isFinite(t))return '—';let s=clamp(Math.round(t*3600),0,86400);return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':');}
function dms(v,precision=2){if(!Number.isFinite(v))return '—';let f=10**precision,t=Math.round(Math.abs(v)*3600*f),D=Math.floor(t/(3600*f)),M=Math.floor(t/(60*f))%60,S=(t%(60*f))/f;return (v<0?'−':'')+String(D).padStart(2,'0')+'°'+String(M).padStart(2,'0')+'′'+S.toFixed(precision).padStart(precision?3+precision:2,'0').replace('.',',')+'″';}
// Real JPL DE421-derived geocentric apparent solar vectors + sidereal residuals.
// Every six hours TT; cubic interpolation, WGS84 observer and rotational aberration.
const DE421_TABLE=(()=>{const str=atob(DE421_B64),buf=new ArrayBuffer(str.length),b=new Uint8Array(buf);
for(let i=0;i<str.length;i++)b[i]=str.charCodeAt(i);if(new Uint8Array(new Uint16Array([1]).buffer)[0]!==1){let v=new DataView(buf),out=new Float64Array(str.length/8);for(let i=0;i<out.length;i++)out[i]=v.getFloat64(i*8,true);return out}return new Float64Array(buf)})();

const DELTA_T_TABLE=(()=>{const b=atob(DELTA_T_B64),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);let v=new DataView(a.buffer),o=new Float64Array(b.length/4);for(let i=0;i<o.length;i++)o[i]=v.getFloat32(i*4,true);return o})();
function deltaTAt(tt){let f=(tt-DE421_META.startTT)/DE421_META.stepDays,i=Math.floor(f),u=f-i,[a,b,c,d]=[DELTA_T_TABLE[i-1],DELTA_T_TABLE[i],DELTA_T_TABLE[i+1],DELTA_T_TABLE[i+2]];return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))}

const LEAPS=[['2006-01-01',33],['2009-01-01',34],['2012-07-01',35],['2015-07-01',36],['2017-01-01',37]].map(([d,n])=>[Date.parse(d+'T00:00:00Z'),n]);
function ttOf(ms){let leap=32;for(const [d,n] of LEAPS)if(ms>=d)leap=n;else break;return ms/86400000+2440587.5+(leap+32.184)/86400}
function eph421(tt){let f=(tt-DE421_META.startTT)/DE421_META.stepDays,i=Math.floor(f),u=f-i;if(i<1||i+2>=DE421_META.count)throw Error('Tanggal di luar tabel JPL DE421 2006–2050.');let out=[];for(let k=0;k<4;k++){let a=DE421_TABLE[(i-1)*4+k],b=DE421_TABLE[i*4+k],c=DE421_TABLE[(i+1)*4+k],d=DE421_TABLE[(i+2)*4+k];out.push(b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a))))}return out}
function sunAt(d,t,p){
 let tt=ttOf(d.getTime()+(t-p.tz)*3600000),[x,y,z,cor]=eph421(tt);
 let gast=rad(mod(280.46061837+360.98564736629*(tt-2451545)+cor,360)),cg=cos(gast),sg=sin(gast),phi=rad(p.lat),lam=rad(p.lon),cp=cos(phi),sp=sin(phi),cl=cos(lam),sl=sin(lam);
 let AU=149597870700,a=6378137,e2=6.6943799901413165e-3,N=a/Math.sqrt(1-e2*sp*sp),altitude=p.elev||0,rho=(N+altitude)*cp;
 let dx=(x*cg+y*sg)*AU-rho*cl,dy=(y*cg-x*sg)*AU-rho*sl,dz=z*AU-(N*(1-e2)+altitude)*sp;
 let E=-sl*dx+cl*dy,U=cp*(cl*dx+sl*dy)+sp*dz,No=-sp*(cl*dx+sl*dy)+cp*dz,L=Math.hypot(E,No,U);E/=L;No/=L;U/=L;
 // First order aberration for eastward observer rotation; geocentric annual aberration included in source.
 let beta=7.2921150e-5*rho/299792458,dot=E*beta;
 E+=beta-E*dot;No-=No*dot;U-=U*dot;L=Math.hypot(E,No,U);E/=L;No/=L;U/=L;
 let az=mod(deg(atan2(E,No)),360),alt=deg(atan2(U,Math.hypot(E,No))),dec=deg(atan2(z,Math.hypot(x,y)));
 // Equation of time = apparent solar time minus mean solar (UT1) time at Greenwich.
 let ut1=tt-deltaTAt(tt)/86400,ut1hour=mod(ut1+.5,1)*24;
 let e=mod(((deg(gast-atan2(y,x))/15-(ut1hour-12))*60)+720,1440)-720;
 return {east:E,north:No,up:U,az,alt,dec,e};
}
