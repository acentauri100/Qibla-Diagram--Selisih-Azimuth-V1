// Independent practice model; all azimuths true north, clockwise. A UTC instant drives sunAt.
const clockwiseTurn=(from,to)=>Number.isFinite(from)&&Number.isFinite(to)?mod(to-from,360):null;
const KAABA={klat:21+25/60+21.04/3600,klon:39+49/60+34.33/3600};
function practiceModel(place,ms,gnomon=100,radius=178,kaaba=KAABA){
  if(!Number.isFinite(ms)||!Number.isFinite(place.lat)||!Number.isFinite(place.lon)||Math.abs(place.lat)>90||Math.abs(place.lon)>180)throw Error('Lokasi atau waktu tidak valid.');
  if(Math.abs(place.lat)>89.999999)throw Error('Azimut utara sejati tidak terdefinisi tepat di kutub.');
  let d=new Date(ms), y=d.getUTCFullYear();
  if(y<2005||y>2051)throw Error('Rentang ephemeris: 2006–2050 (tanggal lokal).');
  let date=dateOf(y,d.getUTCMonth(),d.getUTCDate()),t=(ms-date.getTime())/3600000;
  if(!Number.isFinite(kaaba.klat)||!Number.isFinite(kaaba.klon)||Math.abs(kaaba.klat)>90||Math.abs(kaaba.klon)>180)throw Error('Koordinat Kakbah tidak valid.');
  let p={...place,...kaaba,tz:0,elev:place.elev??0},q=azimuth(p),s=sunAt(date,t,p),horizontal=Math.hypot(s.east,s.north);
  let azDefined=horizontal>1e-7, valid=azDefined&&s.alt>0;
  let shadow=valid?mod(s.az+180,360):null, L=valid?gnomon/Math.tan(rad(s.alt)):null;
  let sunCW=azDefined?clockwiseTurn(s.az,q):null,shadowCW=valid?clockwiseTurn(shadow,q):null;
  // UTSB only, clockwise on the fixed north-origin scale; never signed shortest turn.
  let status=!azDefined?'zenit':!valid?'malam':s.alt<5?'rendah':s.alt>85||L<30?'pendek':L>radius?'panjang':'baik';
  return {q,s,azDefined,valid,shadow,L,sunCW,shadowCW,sunTurn:sunCW,shadowTurn:shadowCW,status,gnomon,radius,ms};
}
function fmtDMS(v,digits=2,wrap360=false){
 if(!Number.isFinite(v))return '—';
 if(wrap360){let n=360*3600*10**digits;v=mod(Math.round(v*3600*10**digits),n)/(3600*10**digits)}
 return dms(v,digits);
}
function coordinate(v,lat){return fmtDMS(Math.abs(v))+' '+(lat?(v<0?'LS':'LU'):(v<0?'BB':'BT'))}
function parseCoord(s,lat){s=s.trim().toUpperCase().replace(/,/g,'.').replace(/−/g,'-');let m=s.match(/(LU|LS|BT|BB|N|S|E|W)$/),h=m?.[0];if(h)s=s.slice(0,m.index).trim();if(h&&!(lat?['LU','LS','N','S']:['BT','BB','E','W']).includes(h))throw Error('Arah hemisfer tidak sesuai.');
 let a=s.replace(/[°º′’'″”":]/g,' ').trim().split(/\s+/);
 if(a.length>3||!a.every(x=>/^[+-]?\d+(\.\d+)?$/.test(x)))throw Error('Masukkan koordinat DMS atau derajat desimal.');
 let [D,M=0,S=0]=a.map(Number),neg=a[0].startsWith('-');if(a.length>1&&!Number.isInteger(D)||M<0||M>=60||S<0||S>=60||a[1]?.startsWith('-')||a[2]?.startsWith('-'))throw Error('Menit dan detik harus 0–59,999… dan derajat bulat untuk DMS.');
 let sign=neg?-1:1;if(h){let hs=['LS','BB','S','W'].includes(h)?-1:1;if(neg&&hs===1||a[0].startsWith('+')&&hs===-1)throw Error('Tanda koordinat bertentangan dengan hemisfer.');sign=hs}
 let v=sign*(Math.abs(D)+M/60+S/3600);if(!Number.isFinite(v)||Math.abs(v)>(lat?90:180))throw Error('Koordinat di luar batas.');return v;
}
function localParts(ms,zone,fixed=null){
 if(fixed!==null){let x=new Date(ms+fixed*3600000);return {date:x.toISOString().slice(0,10),time:x.toISOString().slice(11,19),offset:fixed};}
 const a=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',timeZoneName:'longOffset'}).formatToParts(ms).map(p=>[p.type,p.value]));
 let m=a.timeZoneName.match(/GMT([+-])(\d{1,2}):(\d{2})/),off=m?(m[1]==='-'?-1:1)*(+m[2]+ +m[3]/60):0;
 return {date:a.year+'-'+a.month+'-'+a.day,time:a.hour+':'+a.minute+':'+a.second,offset:off};
}
function manualInstant(date,time,offset){if(!/^\d{4}-\d\d-\d\d$/.test(date)||!/^\d\d:\d\d(:\d\d)?$/.test(time)||!Number.isFinite(offset)||Math.abs(offset)>14)throw Error('Tanggal, jam atau offset UTC tidak valid.');
 if(time.length===5)time+=':00';
 let utc=Date.parse(date+'T'+time+'Z'),d=new Date(utc);if(!Number.isFinite(utc)||d.toISOString().slice(0,19)!==date+'T'+time||+date.slice(0,4)<2006||+date.slice(0,4)>2050)throw Error('Tanggal dan jam harus valid pada 2006–2050.');
 return utc-offset*3600000;
}
