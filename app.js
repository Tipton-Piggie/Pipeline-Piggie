'use strict';
// Existing Pipeline Piggie equations are retained for the legacy calculators.
// New liquid GPM and conversion functions use exact U.S. customary definitions.
const GALLON_FT3=231/1728, MILE_FT=5280, SECONDS_HOUR=3600, KG_M3_PER_LB_FT3=0.45359237/(0.3048**3);
const area=id=>Math.PI*(id/24)**2;
const gpmToFt3Hr=gpm=>gpm*GALLON_FT3*60;
const ftSecToMph=fps=>fps*SECONDS_HOUR/MILE_FT;
const mphToFtSec=mph=>mph*MILE_FT/SECONDS_HOUR;
const densityInFt3=(n,u)=>u==='lbgal'?n/GALLON_FT3:u==='kgm3'?n/KG_M3_PER_LB_FT3:n;
const densityOut=(n,u)=>u==='lbgal'?n*GALLON_FT3:u==='kgm3'?n*KG_M3_PER_LB_FT3:n;
const calc={
 gas:(id,p,q,m)=>{const mph=((q/24)/(0.372*p*id**2*5.28))*1e6;return {mph,hours:m/mph}},
 liquid:(id,mass,density,m)=>{const mph=(mass/density)/area(id)/MILE_FT;return {mph,hours:m/mph}},
 liquidRate:(id,rate,unit,density,m)=>{const ft3hr=unit==='mass'?rate/density:unit==='gpm'?gpmToFt3Hr(rate):rate*42*GALLON_FT3/24;const mph=ft3hr/area(id)/MILE_FT;const gpm=ft3hr/(GALLON_FT3*60);return {mph,hours:m/mph,gpm,bblday:gpm*1440/42}},
 crude:(id,gpm,m)=>{const mph=gpmToFt3Hr(gpm)/area(id)/MILE_FT;return {mph,fps:mphToFtSec(mph),hours:m/mph,bblhr:gpm*60/42}},
 hydro:(od,wt,m)=>{const id=od-2*wt,ft3=area(id)*m*MILE_FT;return {id,ft3,gal:ft3*7.48}},
 nitrogen:(d,p,m,s,runs)=>{const rate=.03265*d*d*s*(p+14.7),perRun=1.959*d*d*m*(p+14.7),total=(runs+1)*perRun;return {rate,perRun,total,loads:total/500000}},
 weld:(length,seconds)=>{const fps=length/seconds;return {fps,mph:ftSecToMph(fps)}},
 mass:(gpm,densityFt3)=>gpmToFt3Hr(gpm)*densityFt3,
 massToGpm:(mass,densityFt3)=>mass/(GALLON_FT3*60*densityFt3)
};
if(typeof module!=='undefined')module.exports={calc,area,gpmToFt3Hr,ftSecToMph,mphToFtSec,densityInFt3,densityOut};
if(typeof document!=='undefined')(()=>{
const $=id=>document.getElementById(id);
const legacyPresets=[
 {key:'ethane',name:'Ethane',n:23,kind:'Product density preset'},
 {key:'ethylene',name:'Ethylene',n:17,kind:'Product density preset'},
 {key:'propane',name:'Propane',n:31.67,kind:'Product density preset'},
 {key:'propylene',name:'Propylene',n:32.99,kind:'Product density preset'}
];
const products=[...legacyPresets,
 {key:'crude',name:'Crude oil',n:53,kind:'Illustrative density example'},
 {key:'diesel',name:'Diesel',n:52,kind:'Illustrative density example'},
 {key:'gasoline',name:'Gasoline',n:46,kind:'Illustrative density example'},
 {key:'jet',name:'Jet fuel / kerosene',n:50,kind:'Illustrative density example'},
 {key:'butane',name:'Butane',n:36.5,kind:'Illustrative density example'},
 {key:'condensate',name:'Condensate / natural gasoline',n:43,kind:'Illustrative density example'},
 {key:'water',name:'Water',n:62.4,kind:'Illustrative density example'},
 {key:'custom',name:'Custom product / measured density',n:null,kind:'User supplied'}
];
const iconPaths={
 home:'<path d="m3 10 9-7 9 7v10H3zM9 20v-7h6v7"/>',
 gas:'<path d="M12 3c1 5 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 3 2 3 3 1z"/>',
 liquid:'<path d="M12 3c3 5 6 8 6 12a6 6 0 0 1-12 0c0-4 3-7 6-12zM9 16c0 1.6 1.3 2.5 3 2.5"/>',
 crude:'<path d="M12 3c4 5.4 6 8.6 6 12a6 6 0 0 1-12 0c0-3.4 2-6.6 6-12zM9 15h6m-3-3v6"/>',
 hydro:'<path d="M3 6h18v12H3zM7 6v12m10-12v12M9 12h6"/>',
 nitrogen:'<path d="M8 3h8v3h-8zM7 6h10v15H7zM10 11v6l4-6v6"/>',
 weld:'<path d="M4 18a8 8 0 1 1 16 0M12 15l4-5M4 18h16M8 10l-1-1m10 1 1-1"/>',
 convert:'<path d="M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4"/>'
};
function icon(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[id]||iconPaths.home)+'</svg>'}
const n=(id,label,unit,help='',placeholder='')=>({id,label,unit,help,placeholder,kind:'number'});
const sel=(id,label,opts,help='')=>({id,label,opts,help,kind:'select'});
const speedFields=()=>[n('id','Pipe inside diameter','in','Use the actual bore diameter, not nominal outside diameter.'),n('miles','Pipeline length','mi')];
const densityFields=()=>[sel('product','Product',products.map(p=>[p.key,p.name]),'Choose a starting value or use measured density.'),sel('densityUnit','Density units',[['lbft3','lb/ft³'],['lbgal','lb/US gal'],['kgm3','kg/m³']]),n('density','Product density','lb/ft³','Preset values are not certified product properties. Edit to actual density at the applicable conditions.')];
const specs={
 gas:{title:'Natural Gas - Pigging Calc',short:'Natural Gas',group:'Pig travel',desc:'Estimate pig travel speed and duration from gas throughput, diameter, pressure and line length.',tag:'Reference',basis:'Estimates average gas-driven pig velocity from pressure, flow rate and pipe diameter; travel time = distance ÷ velocity. This relationship does not explicitly model temperature, compressibility or pig bypass.',caution:'Confirm pressure and flow reference conditions, temperature, compressibility and pig bypass using the approved method before relying on the estimate.',fields:[n('id','Pipe inside diameter','in'),n('pressure','Pressure','psi','Enter the pressure using the approved calculation basis.'),n('flow','Gas flow rate','MMCF/day'),n('miles','Pipeline length','mi')],sample:{id:20,pressure:500,flow:100,miles:10}},
 liquid:{title:'Liquids/HVLs - Pigging Calc',short:'Liquids/HVLs',group:'Pig travel',desc:'Estimate ideal travel velocity from liquid mass flow or volumetric flow in GPM or barrels per day.',tag:'Reference',basis:'For lb/hr, volumetric flow = mass flow ÷ density. For GPM or bbl/d, volume is entered directly (1 barrel = 42 U.S. gallons), so density is not needed. Ideal velocity = volumetric flow ÷ bore area; time = distance ÷ velocity.',caution:'Assumes steady, full-bore flow with pig velocity equal to average fluid velocity. Verify actual density and vendor requirements; pig slip or bypass can change travel time.',fields:[sel('rateUnit','Flow rate units',[['mass','lb/hr (pounds per hour)'],['gpm','GPM (U.S. gallons per minute)'],['bblday','Bbls/d (barrels per day)']]),...densityFields(),n('id','Pipe inside diameter','in'),n('mass','Flow rate','lb/hr','Enter the rate in the selected units. For volumetric rates use actual flow at line conditions.'),n('miles','Pipeline length','mi')],sample:{rateUnit:'mass',product:'propane',densityUnit:'lbft3',density:31.67,id:16,mass:65000,miles:8}},
 crude:{title:'Crude oil - Pigging Calc',short:'Crude oil (GPM)',group:'Pig travel',desc:'Estimate ideal travel speed and run time using measured liquid flow in U.S. gallons per minute.',tag:'Reference',basis:'U.S. gallons are converted to cubic feet using 231 in³/gal and 1,728 in³/ft³. Theoretical speed = actual volumetric flow ÷ bore area. No density is required for volumetric velocity.',caution:'Assumes steady, full pipe flow and no pig bypass/slip. Use actual line-condition GPM; a standard-volume meter reading may need correction. Confirm tool constraints and approved calculations for field use.',fields:[n('id','Pipe inside diameter','in','Use actual ID, not nominal OD.'),n('gpm','Crude oil volumetric flow','US GPM','Actual volume flow at line conditions.'),n('miles','Pipeline length','mi')],sample:{id:16,gpm:800,miles:8}},
 hydro:{title:'Water Volume Calculator',short:'Water Volume Calculator',group:'Volumes',desc:'Calculate theoretical pipe fill volume from outside diameter, wall thickness and line length.',tag:'Reference',basis:'Pipe ID = outside diameter − 2 × wall thickness. Ideal cylinder volume = bore area × pipe length. Volume in gallons uses 7.48 U.S. gal/ft³.',caution:'Does not include fittings, elevation effects, residual fluid, additional test equipment or required test allowances. Not a test plan.',fields:[n('miles','Pipeline length','mi'),n('od','Pipe outside diameter','in'),n('wt','Wall thickness','in')],sample:{miles:5,od:20,wt:.375}},
 nitrogen:{title:'Nitrogen - Pigging Calculator',short:'Nitrogen',group:'Volumes',desc:'Estimate nitrogen flow rate, line-fill volume and transport-load equivalent.',tag:'Reference',basis:'Pressure conversion uses psig + 14.7. Total includes one initial line fill plus the entered number of runs. Transport equivalent assumes 500,000 CF per load; temperature and compressibility are not explicitly modeled.',caution:'Confirm temperature, gas compressibility, supplied nitrogen conditions and job-specific demand with the nitrogen vendor and approved engineering method. Not an inerting or purge procedure.',fields:[n('id','Pipe diameter','in'),n('pressure','Gauge pressure','psig'),n('miles','Pipeline length','mi'),n('speed','Assumed travel speed','mph'),n('runs','Line fill calculates at 0 enter the number of pig runs for total volume','runs','Whole number, excluding the initial line fill.')],sample:{id:12,pressure:100,miles:4,speed:2,runs:1}},
 weld:{title:'Pig speed (weld tracker)',short:'Weld-tracker speed',group:'Tracking',desc:'Convert a measured time between welds and joint length to average pig speed.',tag:'Reference',basis:'Average speed = measured joint length ÷ elapsed seconds; ft/s × 3,600 ÷ 5,280 = mph.',caution:'Result is an average across the measured joint, not an instantaneous tool velocity. Confirm joint length and time synchronization.',fields:[n('seconds','Time between welds','s'),n('length','Joint length','ft')],sample:{seconds:8,length:40}},
 convert:{title:'Unit converter',short:'Unit converter',group:'Converters',desc:'Convert speed, liquid flow and product-dependent volume-to-mass rates.',tag:'Reference'}
};
const modes={
 speed:{title:'Speed',basis:'ft/s × 3,600 ÷ 5,280 = mph. The reverse conversion uses the reciprocal factor.',caution:'Exact customary unit conversion; input is a magnitude.',fields:[sel('direction','Convert from',[['fps','Feet per second (ft/s)'],['mph','Miles per hour (mph)']]),n('value','Speed','ft/s')],sample:{direction:'fps',value:10}},
 mass:{title:'Product flow',basis:'Mass flow (lb/hr) = GPM × 60 × density (lb/US gal). Density may also be entered in lb/ft³ or kg/m³; the reverse conversion divides by the same factor.',caution:'Density varies with product composition, temperature and pressure. Product density presets are illustrative only. Use actual density at the volume-flow conditions.',fields:[sel('direction','Convert from',[['gpm','U.S. gallons per minute (GPM)'],['mass','Pounds per hour (lb/hr)']]),n('value','Flow rate','US GPM'),...densityFields()],sample:{direction:'gpm',value:100,product:'water',densityUnit:'lbft3',density:62.4}},
 volume:{title:'Volumetric flow',basis:'1 petroleum barrel = 42 U.S. gallons. One hour is 60 minutes and one day is 24 hours.',caution:'Pure unit conversion; this does not convert between standard and actual line conditions.',fields:[sel('direction','Convert from',[['gpm','U.S. gallons per minute (GPM)'],['bblhr','Barrels per hour (bbl/hr)'],['bblday','Barrels per day (bbl/day)']]),n('value','Flow rate','US GPM')],sample:{direction:'gpm',value:100}}
};
const ordered=['gas','liquid','crude','nitrogen','hydro','weld','convert'];let screen='home',mode='speed',last=[],densityUnit='lbft3';
function makeEl(tag,text,cls){let e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e}
function navItem(id,text){let b=makeEl('button',null,'navbtn');b.dataset.screen=id;b.innerHTML=icon(id);b.append(makeEl('span',text));return b}
const nav=$('nav');nav.append(navItem('home','Overview'));let previous='';for(let id of ordered){let s=specs[id];if(s.group!==previous){nav.append(makeEl('div',s.group,'nav-group'));previous=s.group}nav.append(navItem(id,s.short))}
const cardDescriptions={gas:'Gas pressure, flow and estimated run time.',liquid:'lb/hr, GPM or bbl/d to estimated speed.',crude:'GPM, inside diameter and pipeline miles.',hydro:'Pipe fill in gallons and cubic feet.',nitrogen:'Rate, line fill and estimated loads.',weld:'Joint length and measured elapsed time.',convert:'ft/s ↔ mph, GPM ↔ lb/hr and bbl flow.'};
for(let id of ordered){let s=specs[id],card=makeEl('button',null,'tool-card');card.dataset.screen=id;let top=makeEl('div',null,'card-top'),sym=makeEl('span',null,'icon');sym.innerHTML=icon(id);top.append(sym);card.append(top,makeEl('h3',s.title),makeEl('p',cardDescriptions[id]),makeEl('span','Open calculator','card-bottom'));$('cards').append(card)}
document.addEventListener('click',e=>{let b=e.target.closest('[data-screen]');if(b){location.hash=b.dataset.screen;go(b.dataset.screen)}});window.addEventListener('hashchange',()=>go(location.hash.slice(1)||'home'));
function go(id){if(id!=='home'&&!specs[id])id='home';if(id===screen&&id!=='home'&&$('fields').children.length)return;screen=id;$('home').hidden=id!=='home';$('calcScreen').hidden=id==='home';document.querySelectorAll('.navbtn').forEach(b=>{b.classList.toggle('active',b.dataset.screen===id);if(b.dataset.screen===id)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});if(id!=='home'){const s=specs[id];$('crumb').textContent=s.short;$('category').textContent=s.group.toUpperCase();$('calcTitle').textContent=s.title;$('calcDesc').textContent=s.desc;$('calcBadge').hidden=true;renderTabs();renderFields()}window.scrollTo({top:0,behavior:'instant'})}
function renderTabs(){let t=$('converterTabs');t.hidden=screen!=='convert';t.replaceChildren();if(screen==='convert')for(let [id,m] of Object.entries(modes)){let b=makeEl('button',m.title,'tab'+(id===mode?' active':''));b.type='button';b.setAttribute('aria-pressed',id===mode);b.onclick=()=>{mode=id;renderTabs();renderFields()};t.append(b)}}
function active(){return screen==='convert'?modes[mode]:specs[screen]}
function setEmpty(){last=[];$('copy').disabled=true;$('copy').textContent='Copy results';$('results').innerHTML='<div class="empty"><span class="empty-symbol">∑</span><p>Enter your inputs to calculate.</p></div>';$('err').textContent=''}
function renderFields(){const a=active(),root=$('fields');root.replaceChildren();for(let field of a.fields){let wrapper=makeEl('div',null,'field'),lab=makeEl('label',field.label);lab.htmlFor='in-'+field.id;wrapper.append(lab);let input;
 if(field.kind==='select'){input=makeEl('select');for(let [value,label] of field.opts){let option=makeEl('option',label);option.value=value;input.append(option)}wrapper.append(input)}
 else {let iw=makeEl('div',null,'input-wrap');input=makeEl('input');input.type='number';input.inputMode='decimal';input.step='any';input.placeholder=field.placeholder||'Enter value';input.autocomplete='off';if(field.unit){input.className='has-unit';let u=makeEl('span',field.unit,'unit');u.id='unit-'+field.id;iw.append(input,u)}else iw.append(input);wrapper.append(iw)}
 input.id='in-'+field.id;input.name=field.id;wrapper.append(field.help?makeEl('small',field.help):document.createComment(''));root.append(wrapper);
 }$('basis').textContent=a.basis;densityUnit='lbft3';if($('in-product')){setPreset();$('in-product').onchange=()=>{setPreset();setEmpty()};$('in-densityUnit').onchange=()=>{let old=$('in-density').value,newUnit=$('in-densityUnit').value;if(old!==''){let d=Number(old);if(Number.isFinite(d))$('in-density').value=Number(densityOut(densityInFt3(d,densityUnit),newUnit).toPrecision(9))}densityUnit=newUnit;updateDensityUnit();setEmpty()};$('in-density').oninput=()=>setEmpty()}
 if($('in-direction')){$('in-direction').onchange=()=>{updateDirection();setEmpty()};updateDirection()}
 if($('in-rateUnit')){$('in-rateUnit').onchange=()=>{updateLiquidRateUnit(true);setEmpty()};updateLiquidRateUnit(false)}
 root.addEventListener('input',()=>setEmpty(),{once:true});root.oninput=e=>{if(e.target.id!=='in-density')setEmpty()};setEmpty()}
const val=id=>$('in-'+id)?.value;
function setPreset(){if(!$('in-product'))return;let prod=products.find(p=>p.key===val('product'));let u=val('densityUnit');densityUnit=u;$('in-density').value=prod.n==null?'':Number(densityOut(prod.n,u).toPrecision(9));updateDensityUnit();let note=$('in-density').closest('.field').querySelector('small');note.textContent=prod.kind+'. Confirm or replace with actual density at applicable temperature and pressure.'}
function updateDensityUnit(){let u={lbft3:'lb/ft³',lbgal:'lb/US gal',kgm3:'kg/m³'}[val('densityUnit')];$('unit-density').textContent=u}
function updateLiquidRateUnit(clear){let u=val('rateUnit');if(!u)return;$('unit-mass').textContent={mass:'lb/hr',gpm:'US GPM',bblday:'bbl/d'}[u];for(let id of ['densityUnit','density'])$('in-'+id).closest('.field').hidden=u!=='mass';if(clear)$('in-mass').value='';let p=$('in-product').closest('.field').querySelector('small');p.textContent=u==='mass'?'Choose a starting value or use measured density.':'Product label only: density is not required for volumetric flow.';}
function updateDirection(){let unit={fps:'ft/s',mph:'mph',gpm:'US GPM',mass:'lb/hr',bblhr:'bbl/hr',bblday:'bbl/day'}[val('direction')];if($('unit-value'))$('unit-value').textContent=unit}
function number(id,{zero=false,integer=false}={}){let input=$('in-'+id),s=input?.value;if(s==null||s.trim()==='')throw Error('Enter '+(input?.closest('.field').querySelector('label').textContent||id).toLowerCase()+'.');let v=Number(s);if(!Number.isFinite(v)||v<0||(!zero&&v===0)||integer&&!Number.isInteger(v))throw Error('Enter '+(zero?'a non-negative':'a positive')+(integer?' whole number':' number')+' for '+input.closest('.field').querySelector('label').textContent.toLowerCase()+'.');return v}
function getDensity(){return densityInFt3(number('density'),val('densityUnit'))}
function row(name,v,u,digits=2){if(!Number.isFinite(v))throw Error('Result exceeds the calculator range. Check input units and values.');return {name,v,u,digits}}
function compute(){
 let rows=[],id,m,r;
 if(screen==='gas'){r=calc.gas(number('id'),number('pressure'),number('flow'),number('miles'));rows=[row('Estimated pig speed',r.mph,'mph'),row('Estimated run time',r.hours,'hr'),row('Estimated speed',mphToFtSec(r.mph),'ft/s')]}
 if(screen==='liquid'){let unit=val('rateUnit');r=calc.liquidRate(number('id'),number('mass'),unit,unit==='mass'?getDensity():null,number('miles'));rows=[row('Ideal fluid / pig speed',r.mph,'mph'),row('Estimated run time',r.hours,'hr'),row('Ideal fluid speed',mphToFtSec(r.mph),'ft/s'),row('Equivalent volumetric flow',r.gpm,'US GPM'),row('Equivalent volumetric flow',r.bblday,'bbl/d')]}
 if(screen==='crude'){r=calc.crude(number('id'),number('gpm'),number('miles'));rows=[row('Ideal fluid / pig speed',r.mph,'mph'),row('Estimated run time',r.hours,'hr'),row('Ideal fluid speed',r.fps,'ft/s'),row('Volumetric flow',r.bblhr,'bbl/hr')]}
 if(screen==='hydro'){let od=number('od'),wt=number('wt');if(wt>=od/2)throw Error('Wall thickness must be less than half the outside diameter.');r=calc.hydro(od,wt,number('miles'));rows=[row('Theoretical fill volume',r.gal,'US gal'),row('Pipe inside diameter',r.id,'in',3),row('Theoretical fill volume',r.ft3,'ft³')]}
 if(screen==='nitrogen'){r=calc.nitrogen(number('id'),number('pressure',{zero:true}),number('miles'),number('speed'),number('runs',{zero:true,integer:true}));rows=[row('Total nitrogen (line fill + runs)',Math.ceil(r.total),'CF',0),row('Estimated flow rate',Math.ceil(r.rate),'SCFM',0),row('Nitrogen per run',Math.ceil(r.perRun),'CF',0),row('Transport Load equivalent (500k CF/load)',r.loads,'loads')]}
 if(screen==='weld'){r=calc.weld(number('length'),number('seconds'));rows=[row('Average pig speed',r.mph,'mph'),row('Average pig speed',r.fps,'ft/s')]}
 if(screen==='convert'){let v=number('value',{zero:true}),dir=val('direction');
 if(mode==='speed')rows=dir==='fps'?[row('Converted speed',ftSecToMph(v),'mph',4)]:[row('Converted speed',mphToFtSec(v),'ft/s',4)];
 if(mode==='mass'){let density=getDensity();rows=dir==='gpm'?[row('Mass flow',calc.mass(v,density),'lb/hr'),row('Density used',density*GALLON_FT3,'lb/US gal',4)]:[row('Volumetric flow',calc.massToGpm(v,density),'US GPM'),row('Density used',density*GALLON_FT3,'lb/US gal',4)]}
 if(mode==='volume'){let gpm=dir==='gpm'?v:dir==='bblhr'?v*42/60:v*42/1440;rows=[row('Volume flow',gpm,'US GPM'),row('Volume flow',gpm*60/42,'bbl/hr'),row('Volume flow',gpm*1440/42,'bbl/day')]}
 }return rows}
function display(rows){let results=$('results');results.replaceChildren();last=rows;rows.forEach((r,i)=>{let d=makeEl('div',null,'result'+(!i?' main':'')),label=makeEl('div',r.name,'name'),strong=makeEl('strong',r.v.toLocaleString('en-US',{maximumFractionDigits:r.digits,minimumFractionDigits:Math.min(2,r.digits)})+' ');strong.append(makeEl('small',r.u));d.append(label,strong);results.append(d)});$('copy').disabled=false}
$('calcForm').addEventListener('submit',e=>{e.preventDefault();setEmpty();try{display(compute())}catch(err){$('err').textContent=err.message}});
$('example').onclick=()=>{let a=active(),sample={...a.sample};if(screen==='liquid'){let unit=val('rateUnit');sample.rateUnit=unit;let gpm=calc.massToGpm(a.sample.mass,a.sample.density);sample.mass=unit==='mass'?a.sample.mass:unit==='gpm'?Number(gpm.toFixed(6)):Number((gpm*1440/42).toFixed(6));}for(let [id,v] of Object.entries(sample)){let el=$('in-'+id);if(el)el.value=v}if($('in-densityUnit')){densityUnit=val('densityUnit');updateDensityUnit();let prod=products.find(p=>p.key===val('product'));$('in-density').closest('.field').querySelector('small').textContent=prod.kind+'. Confirm or replace with actual density at applicable temperature and pressure.'}if($('in-direction'))updateDirection();if($('in-rateUnit'))updateLiquidRateUnit(false);setEmpty();try{display(compute())}catch(e){$('err').textContent=e.message}};
$('reset').onclick=()=>renderFields();$('copy').onclick=async()=>{if(!last.length)return;let text=last.map(r=>r.name+': '+r.v.toLocaleString('en-US',{maximumFractionDigits:r.digits,minimumFractionDigits:Math.min(2,r.digits)})+' '+r.u).join('\n');try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied'}catch{$('copy').textContent='Copy unavailable'}};
function setLayout(mode,remember=true){if(!['desktop','mobile'].includes(mode))return;document.body.dataset.layout=mode;$('desktopView').setAttribute('aria-pressed',mode==='desktop');$('mobileView').setAttribute('aria-pressed',mode==='mobile');if(remember)try{localStorage.setItem('pipelinePiggieLayout',mode)}catch{}}
$('desktopView').onclick=()=>setLayout('desktop');$('mobileView').onclick=()=>setLayout('mobile');let saved=null;try{saved=localStorage.getItem('pipelinePiggieLayout')}catch{}setLayout(saved==='desktop'||saved==='mobile'?saved:(matchMedia('(max-width:800px)').matches?'mobile':'desktop'),false);
go(location.hash.slice(1)||'home');
})();
