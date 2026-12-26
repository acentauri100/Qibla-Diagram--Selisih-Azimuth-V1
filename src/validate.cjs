const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const src=__dirname,ref=JSON.parse(fs.readFileSync(process.argv[2])),ctx=vm.createContext({atob,Date,Math,Intl});
vm.runInContext(['ephemeris','delta_t','astronomy','model'].map(f=>fs.readFileSync(path.join(src,f+'.js'),'utf8')).join('\n')+'\nthis.api={practiceModel,parseCoord,fmtDMS,manualInstant,localParts,clockwiseTurn};',ctx);
const {practiceModel,parseCoord,fmtDMS,manualInstant,localParts,clockwiseTurn}=ctx.api,err=(a,b)=>Math.abs(((a-b+180)%360+360)%360-180);
let rows=[],maxSun=0,maxAlt=0,maxShadow=0,maxQ=0,maxDec=0,maxEot=0,n=0,night=0;
for(let r of ref.positions){
 let ms=Date.parse(r.date+'T00:00:00Z')+(r.t-r.p.tz)*3600000,m=practiceModel(r.p,ms);
 // Independent formula in colatitude form.
 let R=Math.PI/180,la=r.p.lat*R,k=r.p.klat*R,dl=(r.p.klon-r.p.lon)*R,expectedQ=(Math.atan2(Math.sin(dl),Math.tan(k)*Math.cos(la)-Math.sin(la)*Math.cos(dl))/R+360)%360;
 let es=err(m.s.az,r.az)*3600,eh=Math.abs(m.s.alt-r.alt)*3600,eq=err(m.q,expectedQ)*3600,sh=null,ed=null;
 if(r.alt>0&&m.valid){sh=(r.az+180)%360;ed=err(m.shadowCW,(expectedQ-sh+360)%360)*3600;
 assert(err(m.shadow+m.shadowTurn,m.q)<1e-10);assert(m.shadowTurn>=0&&m.shadowTurn<360);assert(Math.abs(m.shadowTurn-m.shadowCW)<1e-12);
 if(r.alt>=5&&r.alt<=85){maxSun=Math.max(maxSun,es);maxAlt=Math.max(maxAlt,eh);maxShadow=Math.max(maxShadow,ed);n++}
 }else if(r.alt<=0){assert(m.shadow===null&&m.shadowTurn===null&&m.L===null);night++;}
 maxQ=Math.max(maxQ,eq);let decErr=Math.abs(m.s.dec-r.dec)*3600,eotErr=Math.abs(m.s.e-r.eot)*60;maxDec=Math.max(maxDec,decErr);maxEot=Math.max(maxEot,eotErr);assert(err(m.s.az+m.sunTurn,m.q)<1e-10);assert(m.sunTurn>=0&&m.sunTurn<360);assert(Math.abs(m.sunTurn-m.sunCW)<1e-12);
 rows.push([r.p.loc,r.date,r.t,r.az,m.s.az,es,r.alt,m.s.alt,expectedQ,m.q,sh??'',m.shadow??'',m.shadowTurn??'',ed??'',m.sunTurn,r.dec,m.s.dec,decErr,r.eot,m.s.e,eotErr].join(','));
}
assert(n===713);
assert(clockwiseTurn(114,294.5)===180.5);assert(clockwiseTurn(295,294)===359);assert(clockwiseTurn(350,10)===20);assert(clockwiseTurn(10,350)===340);assert(clockwiseTurn(90,90)===0);assert(clockwiseTurn(null,90)===null);assert(maxDec<.01&&maxEot<.01);assert(maxSun<.02&&maxAlt<.01&&maxShadow<.02&&maxQ<1e-6);
assert(parseCoord("06°59′05,00″ LS",true)<0);assert.throws(()=>parseCoord("6°60′00″ LS",true));assert.throws(()=>parseCoord("181° 00 00 BT",false));assert( fmtDMS(359.99999999,2,true)==='00°00′00,00″');
assert(manualInstant('2027-08-17','14:13:05',7)===Date.parse('2027-08-17T07:13:05Z'));assert(localParts(Date.parse('2027-07-01T12:00:00Z'),'Europe/London').offset===1);assert.throws(()=>manualInstant('2027-02-29','14:13:05',7));
let sample=ref.positions[10],ms=Date.parse(sample.date+'T00:00:00Z')+(sample.t-sample.p.tz)*3600000,base=practiceModel(sample.p,ms),custom=practiceModel(sample.p,ms,100,178,{klat:20,klon:41});assert(err(base.q,custom.q)>.1&&base.s.az===custom.s.az&&base.s.alt===custom.s.alt);assert.throws(()=>practiceModel(sample.p,ms,100,178,{klat:91,klon:30}));
let report={custom_kaaba:'PASS',maximum_declination_arcsec:maxDec,maximum_equation_of_time_seconds:maxEot,positions:rows.length,daylight5to85:n,night,maximum_sun_azimuth_arcsec:maxSun,maximum_altitude_arcsec:maxAlt,maximum_clockwise_shadow_to_qibla_arcsec:maxShadow,maximum_qibla_spherical_crosscheck_arcsec:maxQ,turn_identity:'PASS',clockwise_only_0_360:'PASS',night_suppression:'PASS',DMS:'PASS',UTC_DST:'PASS'};
fs.writeFileSync(process.argv[3]+'/practice_validation.csv','location,local_date,local_hour,sun_az_DE421_deg,sun_az_practice_deg,sun_az_error_arcsec,alt_DE421_deg,alt_practice_deg,qibla_independent_deg,qibla_practice_deg,shadow_DE421_deg,shadow_practice_deg,shadow_turn_UTSB_deg,shadow_turn_error_arcsec,sun_turn_UTSB_deg,dec_DE421_deg,dec_V3_deg,dec_error_arcsec,eot_DE421_min,eot_V3_min,eot_error_s\n'+rows.join('\n'));fs.writeFileSync(process.argv[3]+'/practice_summary.json',JSON.stringify(report,null,2));console.log(report);
