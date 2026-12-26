'use strict';
const $=id=>document.getElementById(id),text=(id,v)=>$(id).textContent=v,now=()=>Math.floor(Date.now()/1000)*1000,deviceZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
const examplePlace={name:'MAJT, Semarang',lat:-6-59/60-5/3600,lon:110+26/60+47/3600,elev:0,zone:'Asia/Jakarta',kind:'example',accuracy:null};
let state={place:{...examplePlace},mode:'live',ms:now(),manualOffset:null,reference:'shadow',arm:null,kaaba:{...KAABA},kaabaMode:'system',gnomon:100,radius:178};
let gpsGeneration=0,gpsBest=null,gpsMessage='Lokasi contoh, bukan lokasi Anda. Izinkan GPS atau pilih lokasi.',gpsLabel='GPS belum aktif',gpsTone='bad',lastModel=null;
const displayAngle=v=>fmtDMS(v,2,true),turnAngle=v=>Number.isFinite(v)?fmtDMS(v,2):'—',direction=v=>!Number.isFinite(v)?'—':v<.005/3600?'Tidak perlu diputar':'↻ UTSB · searah jarum jam',offsetName=n=>'UTC'+(n>=0?'+':'−')+String(Math.floor(Math.abs(n))).padStart(2,'0')+':'+String(Math.round(Math.abs(n)%1*60)).padStart(2,'0');
function setGPS(label,tone,msg){gpsLabel=label;gpsTone=tone;gpsMessage=msg;renderLocation()}
function renderLocation(){let p=state.place;text('locName',(p.kind==='example'?'Contoh · ':p.kind==='gps'?'Lokasi GPS · ':'')+p.name);text('coords',coordinate(p.lat,true)+'  ·  '+coordinate(p.lon,false));text('gpsNote',gpsMessage);text('gpsStatus',gpsLabel);$('gpsStatus').className='gpsstate '+gpsTone;}
function updateGPS(pos,token){if(token!==gpsGeneration||state.mode==='locked')return;
 let {latitude:lat,longitude:lon,accuracy,altitude}=pos.coords;if(!Number.isFinite(lat)||!Number.isFinite(lon)||!Number.isFinite(accuracy))return;
 if(gpsBest&&accuracy>=gpsBest.coords.accuracy&&pos.timestamp<=gpsBest.timestamp+30000)return;
 gpsBest=pos;motion++;state.place={name:'Posisi perangkat',lat,lon,elev:Number.isFinite(altitude)&&altitude>=-500&&altitude<=9000?altitude:0,zone:deviceZone(),kind:'gps',accuracy};
 state.manualOffset=null;setGPS(accuracy<=30?'GPS aktif':'GPS perkiraan',accuracy<=30?'ok':'wait','Akurasi lokasi ±'+Math.round(accuracy)+' m · zona waktu perangkat · '+(Number.isFinite(altitude)?'elevasi GPS bila valid':'elevasi asumsi 0 m'));render()
}
function requestGPS(){
 let token=++gpsGeneration;gpsBest=null;
 if(state.mode!=='live'){state.mode='live';state.manualOffset=null;state.ms=now()}
 if(!window.isSecureContext||!navigator.geolocation){setGPS('GPS tidak tersedia','bad','GPS memerlukan browser dan konteks aman (HTTPS). Pilih lokasi manual.');render();return}
 setGPS('GPS mencari','wait','Izinkan akses lokasi. Pengambilan posisi cepat sedang berjalan…');render();
 const finalFailure=e=>{if(token!==gpsGeneration)return;if(gpsBest){setGPS('GPS perkiraan','wait','Posisi GPS terakhir ±'+Math.round(gpsBest.coords.accuracy)+' m; perbaikan belum tersedia.');return}let reason=e.code===1?'Izin lokasi ditolak.':e.code===2?'Posisi belum tersedia.':'Pencarian GPS melewati batas waktu.';setGPS(state.place.kind==='gps'?'GPS lama':'GPS gagal','bad',reason+' Gunakan tombol GPS lagi atau pilih lokasi manual.');};
 const precise=()=>{if(token!==gpsGeneration)return;navigator.geolocation.getCurrentPosition(p=>{updateGPS(p,token)},finalFailure,{enableHighAccuracy:true,maximumAge:0,timeout:15000})};
 navigator.geolocation.getCurrentPosition(p=>{if(token!==gpsGeneration)return;updateGPS(p,token);if(p.coords.accuracy>30)precise()},e=>{if(token!==gpsGeneration)return;if(e.code===1)finalFailure(e);else precise()},{enableHighAccuracy:false,maximumAge:0,timeout:6000});
}
const pt=(r,a)=>[r*Math.sin(rad(a)),-r*Math.cos(rad(a))],num=x=>+x.toFixed(3),xy=(r,a)=>pt(r,a).map(num).join(' '),line=(r1,r2,a,attr='')=>{let [x1,y1]=pt(r1,a),[x2,y2]=pt(r2,a);return '<line x1="'+num(x1)+'" y1="'+num(y1)+'" x2="'+num(x2)+'" y2="'+num(y2)+'" '+attr+'/>'};
function label(r,a,str,size,fill,weight=700,extra=''){let [x,y]=pt(r,a);return '<text x="'+num(x)+'" y="'+num(y)+'" dy=".35em" text-anchor="middle" font-size="'+size+'" font-weight="'+weight+'" fill="'+fill+'" '+extra+'>'+str+'</text>'}
function arrow(r,a,w,color,dash='',start=8){let [x,y]=pt(r,a),[lx,ly]=pt(r-13,a),u=pt(1,a+90);return line(start,r-11,a,'stroke="'+color+'" stroke-width="'+w+'" stroke-linecap="round" '+(dash?'stroke-dasharray="'+dash+'"':''))+'<path d="M '+num(x)+' '+num(y)+' L '+num(lx+u[0]*7)+' '+num(ly+u[1]*7)+' L '+num(lx-u[0]*7)+' '+num(ly-u[1]*7)+' Z" fill="'+color+'"/>'}
let staticDial='';
function makeDial(){
 let s='<defs><radialGradient id="disc"><stop offset="0" stop-color="#ffffff"/><stop offset=".9" stop-color="#f6f7f1"/><stop offset="1" stop-color="#edf0e9"/></radialGradient><linearGradient id="rim" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#d9dfd6"/><stop offset=".55" stop-color="#fdfdf7"/><stop offset="1" stop-color="#c5cec4"/></linearGradient><filter id="drop" x="-20%" y="-20%" width="140%" height="145%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-opacity=".18"/></filter><marker id="arcHead" markerWidth="6" markerHeight="6" refX="4.7" refY="3" orient="auto"><path d="M0 0 6 3 0 6 Z" fill="#007252"/></marker></defs>';
 s+='<circle r="280" fill="#aab6a5" opacity=".65" transform="translate(0 4)" filter="url(#drop)"/><circle r="280" fill="url(#rim)" stroke="#74847b" stroke-width="1.4"/><circle r="269" fill="#fff" stroke="#a9b5ab" stroke-width=".8"/><circle r="230" fill="url(#disc)" stroke="#9ea9a0" stroke-width="1.2"/>';
 for(let a=0;a<360;a++){s+=line(a%10===0?252:a%5===0?258:263,269,a,'stroke="#263c38" stroke-width="'+(a%10===0?1.8:a%5===0?1.1:.6)+'"');if(a%30===0)s+=label(241,a,String(a)+'°',15,'#263c38',700)}
 for(let r of [48,92,136,180])s+='<circle r="'+r+'" fill="none" stroke="#c9d1c8" stroke-width=".65"/>';
 for(let a=0;a<360;a+=30)s+=line(11,229,a,'stroke="#cdd6ce" stroke-width=".65" stroke-dasharray="2 6"');
 s+='<circle r="230" fill="none" stroke="#8fa29a" stroke-width="1.1"/>';
 return s
}
staticDial=makeDial();
// Absolutely oriented SVG: azimuth a maps directly to (sin(a), -cos(a)).
// Reference selection never rotates the compass scale or physical needles.
const turnBetween=clockwiseTurn;
const currentArm=m=>state.arm===null?m.q:mod(state.arm,360);
const refAngle=m=>state.reference==='sun'?(m.azDefined?m.s.az:null):m.shadow;
const solarLabel='#9a5700',shadowLabel='#1c2b3e',greenLabel='#006b4f';
function needle(id,a,r,stroke,width,labelName,tagR,opts={}){
 let [x,y]=pt(r,a),[bx,by]=pt(r-15,a),[ux,uy]=pt(1,a+90),tipWidth=opts.tipWidth||8;
 let circle=opts.draggable?'<circle cx="'+num(x)+'" cy="'+num(y)+'" r="12" fill="#fff" stroke="'+stroke+'" stroke-width="2.4"/><circle cx="'+num(x)+'" cy="'+num(y)+'" r="5" fill="'+stroke+'"/>':'';
 let more=opts.draggable?' tabindex="0" role="slider" aria-label="Jarum hijau, azimut manual" aria-valuemin="0" aria-valuemax="360" aria-valuenow="'+a.toFixed(3)+'" aria-valuetext="'+displayAngle(a)+'"':'';
 let b='<g id="'+id+'" data-azimuth="'+a+'" data-tip-x="'+x+'" data-tip-y="'+y+'"'+more+'><title>'+labelName+' '+displayAngle(a)+'</title>';
 if(opts.draggable)b+=line(17,r+8,a,'stroke="transparent" stroke-width="30" stroke-linecap="round"');
 b+=line(13,r-11,a,'stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round"'+(opts.dash?' stroke-dasharray="8 5"':''));
 b+='<path class="needle-tip" d="M '+num(x)+' '+num(y)+' L '+num(bx+ux*tipWidth)+' '+num(by+uy*tipWidth)+' L '+num(bx-ux*tipWidth)+' '+num(by-uy*tipWidth)+' Z" fill="'+stroke+'"/>'+circle;
 return b+'</g>';
}
function needleTag(a,r,name,color){let w=name.length*8.7+16,p=pt(r,a);return '<g pointer-events="none"><rect x="'+num(p[0]-w/2)+'" y="'+num(p[1]-13)+'" width="'+w+'" height="26" rx="6" fill="#fff" stroke="'+color+'" stroke-width="1.2"/>'+label(r,a,name,15,color,800)+'</g>'}
function draw(m){
 let b=staticDial;
 b+='<rect x="-72" y="-306" width="144" height="22" rx="7" fill="#173c38"/><text x="0" y="-295" dy=".35em" text-anchor="middle" font-size="12" fill="white" font-weight="750">0° UTARA SEJATI</text>';
 b+='<path d="M -6 -281 L 0 -270 L 6 -281 Z" fill="#163a36"/>';
 for(let [a,t] of [[0,'U'],[90,'T'],[180,'S'],[270,'B']]){let [x,y]=pt(214,a);b+='<circle cx="'+num(x)+'" cy="'+num(y)+'" r="10" fill="#f8faf5" stroke="#b5c2b8" stroke-width=".8"/>'+label(214,a,t,12,'#465e52',800)}
 if(!m){$('diagram').innerHTML=b;return}
 let a=currentArm(m),ref=refAngle(m),delta=turnBetween(ref,a),remain=turnBetween(a,m.q),aligned=remain<1e-6,arcLabel='';
 // The green triangle at the outer rim is a fixed target mark, not a fourth movable needle.
 let [qx,qy]=pt(278,m.q),[lx,ly]=pt(267,m.q),u=pt(1,m.q+90);
 b+='<g id="qiblaTarget" data-azimuth="'+m.q+'"><title>Target kiblat '+displayAngle(m.q)+'</title><path d="M '+num(qx)+' '+num(qy)+' L '+num(lx+u[0]*7)+' '+num(ly+u[1]*7)+' L '+num(lx-u[0]*7)+' '+num(ly-u[1]*7)+' Z" fill="#007252" stroke="#fff" stroke-width=".7"/>'+line(253,266,m.q,'stroke="#007252" stroke-width="3"')+'</g>';
 if(Number.isFinite(delta)&&delta>.03){
   let r=136,start=xy(r,ref),end=xy(r,ref+delta);
   let arc=delta>359.9?'M '+start+' A '+r+' '+r+' 0 0 1 '+xy(r,ref+delta/2)+' A '+r+' '+r+' 0 0 1 '+end:'M '+start+' A '+r+' '+r+' 0 '+(delta>180?1:0)+' 1 '+end;
   b+='<path id="turnArc" data-start="'+ref+'" data-sweep="'+delta+'" d="'+arc+'" fill="none" stroke="#007252" stroke-width="2.4" marker-end="url(#arcHead)"/>';
   if(delta>24){let mid=ref+delta/2,pos=pt(117,mid),val=delta.toFixed(1).replace('.',',')+'°';arcLabel='<g pointer-events="none"><rect x="'+num(pos[0]-29)+'" y="'+num(pos[1]-10)+'" width="58" height="20" rx="8" fill="#e6f3e8" stroke="#afd1b8"/>'+label(117,mid,val,12,greenLabel,800)+'</g>'}
 }
 if(m.azDefined)b+=needle('sunNeedle',m.s.az,222,solarLabel,8,'MATAHARI',178,{tipWidth:10,dash:m.s.alt<=0});
 if(m.valid){
  let L=Math.min(m.L/m.radius*202,202);
  // physical shadow reach. Direction pointer is deliberately full length so it reads the scale.
  if(L>5)b+=line(5,L,m.shadow,'stroke="#1c2b3e" stroke-width="19" stroke-linecap="round" opacity=".13"');
  if(m.L<=m.radius){let [x,y]=pt(L,m.shadow);b+='<circle cx="'+num(x)+'" cy="'+num(y)+'" r="5.5" fill="#536571" stroke="#fff" stroke-width="1.3"/>';}
  b+=needle('shadowNeedle',m.shadow,229,shadowLabel,10,'BAYANGAN',178,{tipWidth:12});
 }
 b+=needle('manualNeedle',a,239,greenLabel,5,aligned?'KIBLAT':'ALIDADE',78,{tipWidth:8,draggable:true});
 b+=arcLabel;
 // Labels overlay all needles rather than being covered by a later pointer.
 if(m.azDefined)b+=needleTag(m.s.az,177,'MATAHARI',solarLabel);
 if(m.valid)b+=needleTag(m.shadow,177,'BAYANGAN',shadowLabel);
 b+=needleTag(a,74,aligned?'KIBLAT':'ALIDADE',greenLabel);
 b+='<circle r="9" fill="#cecfc2" stroke="#233d36" stroke-width="1.5"/><circle r="4" fill="#172b33"/>';
 $('diagram').innerHTML=b;
 $('diagram').setAttribute('aria-label','Azimut sejati dari utara 0°. Matahari '+(m.azDefined?displayAngle(m.s.az):'tidak terdefinisi')+', bayangan '+displayAngle(m.shadow)+', kiblat '+displayAngle(m.q)+', jarum hijau '+displayAngle(a));
}
function renderArm(m){
 if(!m){for(let id of ['armValue','armDelta','remaining'])text(id,'—');text('armDeltaDir','');text('remainingDir','');text('armTag','Tidak tersedia');$('startArm').disabled=$('toQibla').disabled=$('armRange').disabled=$('advance1').disabled=$('advance10').disabled=$('reverse1').disabled=$('reverse10').disabled=true;text('manualCorrection','');draw(null);return}
 let a=currentArm(m),ref=refAngle(m),d=turnBetween(ref,a),remaining=turnBetween(a,m.q),aligned=remaining<1e-6;
 text('armValue',displayAngle(a));$('armRange').value=Number.isFinite(d)?Math.min(359.99,Math.round(d*100)/100):0;
 text('armTag',aligned?'Tepat kiblat':'Putar manual');$('armTag').className='armTag'+(aligned?'':' away');
 text('armDelta',turnAngle(d));text('armDeltaDir',direction(d));text('remaining',turnAngle(remaining));text('remainingDir',direction(remaining));
 // This is a manual correction hint only. All calculated azimuth differences and automatic rotations remain UTSB.
 text('manualCorrection',aligned?'Jarum tepat di target kiblat.':'Koreksi manual: '+(remaining>180?'mundur '+turnAngle(360-remaining):'maju '+turnAngle(remaining)));
 $('startArm').disabled=!Number.isFinite(ref);$('toQibla').disabled=false;$('armRange').disabled=!Number.isFinite(ref);$('advance1').disabled=$('advance10').disabled=$('reverse1').disabled=$('reverse10').disabled=false;
 $('sunMode').setAttribute('aria-pressed',state.reference==='sun');$('shadowMode').setAttribute('aria-pressed',state.reference==='shadow');
 $('turnCard').classList.toggle('mode-sun',state.reference==='sun');
 text('diagramhint',!m.valid?'Tidak ada bayangan langsung saat ini. Skala tetap absolut; data Matahari di bawah ufuk hanya teoretis.':'Geser atau gunakan tombol ± untuk koreksi manual dua arah. Selisih dan animasi otomatis tetap UTSB. Segitiga hijau adalah target kiblat.');
 draw(m);
}
function eotText(minutes){if(!Number.isFinite(minutes))return '—';let cs=Math.round(Math.abs(minutes)*6000),m=Math.floor(cs/6000),sec=(cs%6000)/100;return (minutes<0?'−':'+')+String(m).padStart(2,'0')+'m '+sec.toFixed(2).padStart(5,'0').replace('.',',')+'s'}
function renderKaaba(){let k=state.kaaba;text('kaabaCoords','Kakbah · '+(state.kaabaMode==='system'?'Sistem':'Custom')+' · '+coordinate(k.klat,true)+' · '+coordinate(k.klon,false));text('kLatDetail',coordinate(k.klat,true));text('kLonDetail',coordinate(k.klon,false))}
let motion=0,dragging=false,dragPointer=null,dragRaw=null,dragTravel=0,dragStart=0;
function setArm(a){motion++;state.arm=mod(a,360);renderArm(lastModel)}
function animateToQibla(){if(!lastModel)return;let a=currentArm(lastModel),q=lastModel.q,turn=turnBetween(a,q),token=++motion,t0=performance.now(),duration=Math.min(3200,400+turn*8);
 state.arm=a;
 const loop=t=>{if(token!==motion)return;let u=Math.min(1,(t-t0)/duration);state.arm=u>=1?null:mod(a+turn*(1-Math.cos(Math.PI*u))/2,360);renderArm(lastModel);if(u<1)requestAnimationFrame(loop)};requestAnimationFrame(loop)
}
function pointerAzimuth(e){let svg=$('diagram'),ctm=svg.getScreenCTM();if(!ctm)return null;let pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;let p=pt.matrixTransform(ctm.inverse());return Math.hypot(p.x,p.y)<14?null:mod(deg(Math.atan2(p.x,-p.y)),360)}
function startDrag(e){dragRaw=pointerAzimuth(e);dragTravel=0;dragStart=currentArm(lastModel);motion++;state.arm=dragStart;}
function dragArm(e){let a=pointerAzimuth(e);if(a===null)return;if(dragRaw===null){dragRaw=a;return}let step=mod(a-dragRaw+180,360)-180;dragRaw=a;dragTravel+=step;
 // A manual correction may move forward or backward; the azimuth remains normalized.
 setArm(dragStart+dragTravel)
}
function advanceArm(amount){if(lastModel&&Number.isFinite(amount))setArm(currentArm(lastModel)+amount)}
function setManualRange(value){if(!lastModel||!Number.isFinite(value))return;let ref=refAngle(lastModel);if(Number.isFinite(ref))setArm(ref+value)}

function openKaaba(){$('kaabaMode').value=state.kaabaMode;let k=state.kaaba;$('kLat').value=coordinate(k.klat,true);$('kLon').value=coordinate(k.klon,false);syncKaabaForm();text('kaabaErr','');$('kaabaDialog').showModal()}
function syncKaabaForm(){let system=$('kaabaMode').value==='system';$('kLat').disabled=$('kLon').disabled=system;if(system){$('kLat').value=coordinate(KAABA.klat,true);$('kLon').value=coordinate(KAABA.klon,false)}}
function applyKaaba(){try{let mode=$('kaabaMode').value,k=mode==='system'?{...KAABA}:{klat:parseCoord($('kLat').value,true),klon:parseCoord($('kLon').value,false)};practiceModel(state.place,state.ms,state.gnomon,state.radius,k);motion++;state.kaaba=k;state.kaabaMode=mode;renderKaaba();$('kaabaDialog').close();render()}catch(e){text('kaabaErr',e.message)}}
function render(){
 try{
 let p=state.place;if(state.mode==='live')state.ms=now();let locTime=localParts(state.ms,p.zone,state.manualOffset),d=locTime.date;
 if(+d.slice(0,4)<2006||+d.slice(0,4)>2050)throw Error('Waktu di luar rentang ephemeris 2006–2050.');
 let m=practiceModel(p,state.ms,state.gnomon,state.radius,state.kaaba);lastModel=m;
 text('clockVal',locTime.time);text('dateVal',new Intl.DateTimeFormat('id-ID',{dateStyle:'full',timeZone:'UTC'}).format(new Date(d+'T12:00:00Z'))+' · '+offsetName(locTime.offset));
 text('zoneLabel',state.manualOffset!==null?'· offset manual':p.zone==='Asia/Jakarta'?'· WIB':p.zone==='Asia/Makassar'?'· WITA':p.zone==='Asia/Jayapura'?'· WIT':'');
 text('timeMode',state.mode==='live'?'● LIVE':'■ TERKUNCI');$('timeMode').className='live'+(state.mode==='live'?'':' locked');text('lockBtn',state.mode==='live'?'Kunci waktu':'Kembali ke live');
 text('qVal',displayAngle(m.q));text('sVal',m.azDefined?displayAngle(m.s.az):'—');text('bVal',displayAngle(m.shadow));
 text('altVal',fmtDMS(m.s.alt));text('decVal',fmtDMS(m.s.dec));text('eotVal',eotText(m.s.e));text('lengthVal',m.valid?m.L.toFixed(1).replace('.',',')+' mm':'—');
 text('turnVal',turnAngle(m.shadowCW));text('turnDir',m.valid?direction(m.shadowCW):'Tidak dapat dipraktikkan');
 text('scaleVal','Selisih azimut UTSB · 0°–360°');text('sunTurnVal',turnAngle(m.sunCW));text('sunTurnDir',m.azDefined?direction(m.sunCW)+(m.s.alt<=0?' (teoretis)':''):'Azimut tidak terdefinisi.');
 let box=$('statusBox'),statusMap={
 baik:['Bayangan dalam jangkauan','Panjang ideal '+m.L?.toFixed(1).replace('.',',')+' mm. Periksa bayangan nyata dan kunci waktu saat sejajar.'],
 panjang:['Bayangan melewati bidang tangkap','Gunakan arah bayangan pada perpanjangan bidang horizontal atau gnomon lebih pendek.'],
 pendek:['Bayangan terlalu pendek','Tunggu Matahari lebih rendah; pembacaan arah sulit dan sensitif.'],
 rendah:['Matahari sangat rendah','Refraksi dan penghalang horizon dapat memengaruhi hasil. Tunggu kondisi lebih baik.'],
 malam:['Matahari di bawah atau pada ufuk','Tidak ada bayangan langsung untuk praktik. Atur jam untuk simulasi siang.'],
 zenit:['Azimut Matahari tidak terdefinisi','Matahari sangat dekat zenit; tunggu bayangan cukup panjang.']};
 let [t,msg]=statusMap[m.status];if(p.kind==='example'){t='Lokasi contoh — belum siap praktik';msg='Pilih lokasi atau izinkan GPS terlebih dahulu. '+(m.status==='malam'?'Saat ini tidak ada bayangan di lokasi contoh.':'Angka hanya demonstrasi.')}
 box.className='status'+(m.status==='baik'&&p.kind!=='example'?'':' warn');box.replaceChildren();let h=document.createElement('strong');h.textContent=t;box.append(h,document.createTextNode(msg));
 renderKaaba();renderArm(m);
 }catch(e){lastModel=null;for(let id of ['qVal','sVal','bVal','turnVal','scaleVal','sunTurnVal','altVal','decVal','eotVal','lengthVal'])text(id,'—');text('turnDir','Tidak tersedia');text('sunTurnDir','');$('statusBox').className='status warn';text('statusBox',e.message);renderArm(null)}
}
function lock(){if(state.mode==='live'){state.ms=now();state.mode='locked';state.manualOffset=null;++gpsGeneration;if(gpsTone==='wait')setGPS(state.place.kind==='gps'?'GPS terkunci':'GPS dijeda',state.place.kind==='gps'?'ok':'bad',state.place.kind==='gps'?'Lokasi dan waktu dikunci · akurasi ±'+Math.round(state.place.accuracy)+' m.':'Waktu dikunci; pilih lokasi sebelum praktik.')}else{state.mode='live';state.manualOffset=null;state.ms=now();}render()}
function openLoc(){let p=state.place;$('city').value='';$('citylist').replaceChildren();$('name').value=p.name;$('lat').value=coordinate(p.lat,true);$('lon').value=coordinate(p.lon,false);$('elev').value=Math.round(p.elev);$('tz').value=p.zone;text('locError','');$('locationDialog').showModal()}
let cityTimeout;function listCities(){let q=$('city').value.trim().toLowerCase();$('citylist').replaceChildren();if(q.length<2)return;let matches=[];for(let r of CITY_DB.rows){let label=r[0]+(r[5]?', '+r[5]:'')+', '+(CITY_DB.countries[r[1]]||r[1]);let v=label.toLowerCase();if(v.includes(q))matches.push({r,label,score:r[0].toLowerCase()===q?0:r[0].toLowerCase().startsWith(q)?1:2});}matches.sort((a,b)=>a.score-b.score||a.label.localeCompare(b.label));for(let {r,label} of matches.slice(0,24)){let b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{$('name').value=r[0]+', '+(CITY_DB.countries[r[1]]||r[1]);$('lat').value=coordinate(r[2],true);$('lon').value=coordinate(r[3],false);$('elev').value=0;$('tz').value=r[4]||'UTC';$('city').value=label;$('citylist').replaceChildren()};$('citylist').append(b)}if(!matches.length){let div=document.createElement('span');div.className='muted';div.textContent='Tidak ditemukan. Isi lintang dan bujur manual.';$('citylist').append(div)}}
function applyLoc(){try{let lat=parseCoord($('lat').value,true),lon=parseCoord($('lon').value,false),zone=$('tz').value.trim(),elev=Number($('elev').value);if(!$('tz').value.trim())throw Error('Pilih zona waktu IANA.');new Intl.DateTimeFormat('en-US',{timeZone:zone});if($('elev').value===''||!Number.isFinite(elev)||elev< -500||elev>9000)throw Error('Elevasi harus −500 sampai 9000 m.');let p={name:$('name').value.trim().slice(0,120)||'Lokasi manual',lat,lon,elev,zone,kind:'manual',accuracy:null};practiceModel(p,state.ms,state.gnomon,state.radius,state.kaaba);++gpsGeneration;motion++;state.place=p;state.manualOffset=null;setGPS('Lokasi manual','ok','Lokasi pilihan · GPS tidak dipakai · elevasi tertera di pengaturan.');$('locationDialog').close();render()}catch(e){text('locError',e.message)}}
function openTime(){let p=localParts(state.ms,state.place.zone,state.manualOffset);$('dateInput').value=p.date;$('timeInput').value=p.time;$('offInput').value=p.offset;text('timeError','');$('timeDialog').showModal()}
function applyTime(){try{if($('offInput').value==='')throw Error('Isi offset UTC.');let off=Number($('offInput').value),ms=manualInstant($('dateInput').value,$('timeInput').value,off);practiceModel(state.place,ms,state.gnomon,state.radius,state.kaaba);++gpsGeneration;state.mode='locked';state.ms=ms;state.manualOffset=off;if(gpsTone==='wait')setGPS('Waktu terkunci',state.place.kind==='gps'?'ok':'bad','Permintaan GPS dijeda. Lokasi tetap.');$('timeDialog').close();render()}catch(e){text('timeError',e.message)}}
for(let btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
$('gpsBtn').onclick=requestGPS;$('locBtn').onclick=openLoc;$('applyLoc').onclick=applyLoc;$('city').oninput=()=>{clearTimeout(cityTimeout);cityTimeout=setTimeout(listCities,100)};
$('lockBtn').onclick=lock;$('timeBtn').onclick=openTime;$('applyTime').onclick=applyTime;$('useNow').onclick=()=>{state.mode='live';state.manualOffset=null;state.ms=now();$('timeDialog').close();render()};
$('sunMode').onclick=()=>{state.reference='sun';renderArm(lastModel)};
$('shadowMode').onclick=()=>{state.reference='shadow';renderArm(lastModel)};
$('armRange').oninput=e=>setManualRange(+e.target.value);
$('advance1').onclick=()=>advanceArm(1);$('advance10').onclick=()=>advanceArm(10);$('reverse1').onclick=()=>advanceArm(-1);$('reverse10').onclick=()=>advanceArm(-10);
$('startArm').onclick=()=>{if(lastModel){let r=refAngle(lastModel);if(Number.isFinite(r))setArm(r)}};
$('toQibla').onclick=animateToQibla;
const svg=$('diagram');
svg.addEventListener('pointerdown',e=>{if(!lastModel||!e.target.closest('#manualNeedle'))return;dragging=true;dragPointer=e.pointerId;svg.setPointerCapture(e.pointerId);e.preventDefault();startDrag(e)});
svg.addEventListener('pointermove',e=>{if(dragging&&e.pointerId===dragPointer){e.preventDefault();dragArm(e)}});
for(let ev of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(ev,e=>{if(e.pointerId===dragPointer){dragging=false;dragPointer=null;dragRaw=null}});
svg.addEventListener('keydown',e=>{if(!lastModel||!e.target.closest('#manualNeedle')||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();advanceArm((['ArrowRight','ArrowUp'].includes(e.key)?1:-1)*(e.shiftKey?.1:1));$('manualNeedle')?.focus()});
$('kaabaBtn').onclick=$('kaabaEdit').onclick=openKaaba;$('kaabaMode').onchange=syncKaabaForm;$('applyKaaba').onclick=applyKaaba;
$('detailsBtn').onclick=$('footerDetails').onclick=()=>{$('detailDialog').showModal()};
$('applySize').onclick=()=>{let h=Number($('gnomonInput').value),r=Number($('radiusInput').value);if(h<10||h>1000||r<30||r>1000||!Number.isFinite(h)||!Number.isFinite(r)){text('sizeErr','Tinggi 10–1000 mm, radius 30–1000 mm.');return}state.gnomon=h;state.radius=r;text('sizeErr','Ukuran simulasi diperbarui.');render()};
renderLocation();render();setInterval(()=>{if(state.mode==='live')render()},1000);setTimeout(requestGPS,300);
window.__qiblaPractice={state,get model(){return lastModel},requestGPS,render,draw,renderArm,setArm};
