'use strict';
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const reduce=matchMedia('(prefers-reduced-motion: reduce)'), fine=matchMedia('(hover:hover) and (pointer:fine)');
const destinations=[['Manali','Mountain trips and sightseeing','manali'],['Kashmir','Lakes and mountain scenery','kashmir'],['Shimla','Hill station holidays','shimla'],['Rajasthan','Forts, palaces and desert trips','rajasthan'],['Goa','Beach holidays','goa']];
const vehicles=[['Kia','SUV','car','photo-0.webp'],['Mahindra','SUV · wedding car','car wedding','photo-1.webp'],['Toyota','Car','car','photo-2.webp'],['Honda','Car','car','photo-3.webp'],['Toyota Fortuner','SUV','car','photo-4.webp'],['Force Van','Van','group','photo-5.webp'],['Force Bus','Bus','group','photo-6.webp'],['Force Trax','All India permit','group','photo-7.webp']];
const dgrid=$('#destination-grid'),fgrid=$('#fleet-grid');
dgrid.innerHTML=destinations.map(([name,description,slug])=>`<button class="dest-card tilt reveal" type="button" data-destination="${name}"><img loading="lazy" src="assets/img-${slug}.webp" alt=""><h3>${name}</h3><p>${description}</p><span>Ask about a package</span></button>`).join('');
fgrid.innerHTML=vehicles.map(([name,description,group,img])=>`<article class="fleet-card tilt reveal" data-category="${group}"><div class="fleet-photo"><img loading="lazy" src="assets/${img}" alt="${name} vehicle from Rathee Tour &amp; Travels"></div><div class="fleet-info"><h3>${name}</h3><p>${description}</p><button class="text-button" type="button" data-vehicle="${name}" data-group="${group}">Ask about this vehicle</button><button class="text-button inspect" type="button" data-inspect="${name}">360° view</button></div></article>`).join('');
$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{$$('[data-filter]').forEach(b=>{const a=b===btn;b.classList.toggle('active',a);b.setAttribute('aria-pressed',String(a));});$$('.fleet-card').forEach(c=>{c.hidden=btn.dataset.filter!=='all'&&!c.dataset.category.split(' ').includes(btn.dataset.filter);if(!c.hidden)c.classList.add('visible');});}));
const form=$('#booking-form'),fields=$('#form-fields'),dialog=$('#enquiry-dialog');
let mode='cab',summary='',lastFormFocus=null;
const state={cab:{ride:'One-way'},bus:{ride:'Round trip'},tour:{duration:5},wedding:{vehicleType:'Wedding car'}};
const date=new Date(),today=[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
const trim=(v)=>String(v??'').trim();
const field=(title,name,placeholder,type='text',extra='')=>`<label>${title}<input name="${name}" type="${type}" placeholder="${placeholder}" ${extra}></label>`;
const req='required maxlength="100"';
const dateField=(title,name)=>field(title,name,'','date',`required min="${today}"`);
const num=(title,name,placeholder,min=1,max=300)=>field(title,name,placeholder,'number',`required min="${min}" max="${max}" step="1"`);
const select=(title,name,options)=>`<label>${title}<select name="${name}">${options.map(o=>`<option>${o}</option>`).join('')}</select></label>`;
const notes=()=>'<label class="span2">Any other details (optional)<textarea name="notes" maxlength="500" rows="1" placeholder="Pickup time, stops, hotel or other requests"></textarea></label>';
function save(){if(fields.children.length)state[mode]=Object.fromEntries(new FormData(form));}
function restore(){for(const [key,value] of Object.entries(state[mode])){const el=form.elements.namedItem(key);if(el)el.value=value;}}
function setReturn(){const returnLabel=$('#return-label');if(!returnLabel)return;const r=form.elements.namedItem('ride').value==='Round trip';const input=form.elements.namedItem('returnDate');returnLabel.hidden=!r;input.disabled=!r;input.required=r;input.min=form.elements.namedItem('date').value||today;}
function render(){const triptypes=`<div class="triptypes">${['One-way','Round trip','Local travel'].map(v=>`<label><input type="radio" name="ride" value="${v}" ${v==='One-way'?'checked':''}>${v}</label>`).join('')}</div>`;
if(mode==='cab'||mode==='bus'){
 const opts=mode==='cab'?['Any available car','Kia','Mahindra','Toyota','Honda','Toyota Fortuner']:['Any available van or bus','Force Van','Force Bus','Force Trax'];
 fields.innerHTML=triptypes+`<div class="fields">${field('Pickup location','pickup','e.g. Bhiwani','text',req)}${field('Destination','destination','e.g. Delhi Airport','text',req)}${dateField('Travel date','date')}${num('Passengers','passengers',mode==='cab'?'4':'30',1,mode==='cab'?30:300)}${select('Preferred vehicle','vehicle',opts)}<label id="return-label">Return date<input name="returnDate" type="date" min="${today}"></label>${notes()}</div>`;
 }else if(mode==='tour'){
 fields.innerHTML=`<div class="fields">${field('Starting city','pickup','e.g. Bhiwani','text',req)}${field('Destination','destination','e.g. Manali','text',req)}${dateField('Departure date','date')}${num('Travellers','passengers','4')}${num('Duration (days)','duration','5',1,90)}${select('Trip style','style',['Not decided yet','Family holiday','Hill station getaway','Religious / pilgrimage','Heritage & culture','Beach getaway'])}${notes()}</div>`;
 }else{
 fields.innerHTML=`<div class="fields">${select('Booking type','vehicleType',['Wedding car','Wedding bus','Cars and buses both'])}${dateField('Wedding date','date')}${field('Pickup / venue','pickup','e.g. Bhiwani','text',req)}${num('Number of vehicles','vehicles','2',1,100)}${field('Destination / drop-off (optional)','destination','Venue or destination','text','maxlength="100"')}${notes()}</div>`;
 }
 restore();setReturn();$$('[name=ride]',fields).forEach(r=>r.addEventListener('change',setReturn));form.elements.namedItem('date')?.addEventListener('change',setReturn);
}
function activate(kind,scroll=false,changes={}){save();mode=kind;Object.assign(state[mode],changes);$$('.booking-tabs [role=tab]').forEach(b=>{const active=b.dataset.tab===kind;b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1});fields.setAttribute('aria-labelledby',kind+'-tab');render();if(scroll)$('#booking').scrollIntoView({behavior:reduce.matches?'auto':'smooth'});}
$$('[data-tab]').forEach(t=>{t.addEventListener('click',()=>activate(t.dataset.tab));t.addEventListener('keydown',e=>{const list=$$('[data-tab]');let n=list.indexOf(t);if(e.key==='ArrowRight')n=(n+1)%list.length;else if(e.key==='ArrowLeft')n=(n-1+list.length)%list.length;else return;e.preventDefault();activate(list[n].dataset.tab);list[n].focus();});});
$$('[data-destination]').forEach(b=>b.addEventListener('click',()=>activate('tour',true,{destination:b.dataset.destination})));
$$('[data-vehicle]').forEach(b=>b.addEventListener('click',()=>activate(b.dataset.group.includes('group')?'bus':'cab',true,{vehicle:b.dataset.vehicle})));
$$('[data-service]').forEach(b=>b.addEventListener('click',()=>activate(b.dataset.service,true,{...(b.dataset.style?{style:b.dataset.style}:{}),...(b.dataset.note?{notes:b.dataset.note}:{})})));
function pretty(d){return new Date(d+'T12:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});}
form.addEventListener('submit',e=>{e.preventDefault();
 for(const el of $$('input[type=text][required]',form)){if(!trim(el.value)){el.setCustomValidity('Please enter a location.');el.reportValidity();el.addEventListener('input',()=>el.setCustomValidity(''),{once:true});return;}}
 if(!form.reportValidity())return;const f=Object.fromEntries(new FormData(form));const names={cab:'Cab / taxi',bus:'Bus / group transport',tour:'Holiday package',wedding:'Wedding transport'};
 let lines=['Hello Rathee Tour & Travels,','I would like to book: '+names[mode],''];
 if(f.ride)lines.push('Trip type: '+f.ride);
 if(f.pickup)lines.push((mode==='wedding'?'Pickup / venue':mode==='tour'?'Starting city':'Pickup')+': '+trim(f.pickup));
 if(trim(f.destination))lines.push('Destination: '+trim(f.destination));
 lines.push((mode==='wedding'?'Wedding date':'Travel date')+': '+pretty(f.date));
 if(f.returnDate)lines.push('Return date: '+pretty(f.returnDate));
 if(f.passengers)lines.push('Number of travellers: '+f.passengers);
 if(f.vehicle)lines.push('Preferred vehicle: '+f.vehicle);
 if(f.duration)lines.push('Duration: '+f.duration+' days');
 if(f.style)lines.push('Trip style: '+f.style);
 if(f.vehicleType)lines.push('Booking type: '+f.vehicleType);
 if(f.vehicles)lines.push('Number of vehicles: '+f.vehicles);
 if(trim(f.notes))lines.push('Other details: '+trim(f.notes));
 lines.push('','Please let me know the availability and fare. Thank you.');
 summary=lines.join('\n');$('#enquiry-text').textContent=summary;$('#send-wa').href='https://wa.me/918818002021?text='+encodeURIComponent(summary);$('#status').textContent='';lastFormFocus=document.activeElement;dialog.showModal();
});
$('#close').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});dialog.addEventListener('close',()=>lastFormFocus?.focus());
$('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(summary);$('#status').textContent='Booking enquiry copied.';}catch{const r=document.createRange();r.selectNodeContents($('#enquiry-text'));const s=getSelection();s.removeAllRanges();s.addRange(r);$('#status').textContent='Text selected. Copy it using your device.';}});
$('#download').addEventListener('click',()=>{const url=URL.createObjectURL(new Blob([summary],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='rathee-trip-enquiry.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#status').textContent='Booking enquiry downloaded.';});
render();
const scenes=[['hero.png','photo-0.webp','Photo from our fleet','Kia'],['h2.webp','photo-1.webp','Wedding vehicle','Mahindra'],['h3.webp','photo-4.webp','Photo from our fleet','Toyota Fortuner'],['h4.webp','photo-6.webp','Group travel','Force Bus']];
let scene=0;
function showScene(i){scene=(i+scenes.length)%scenes.length;const [bg,photo,label,title]=scenes[scene];$('#hero-image').style.backgroundImage=`url("assets/${bg}")`;$('#feature-photo').style.backgroundImage=`url("assets/${photo}")`;$('#hero-label').textContent=label;$('#hero-place').textContent=title;$('#scene-count').textContent=(scene+1)+' / '+scenes.length;}
$('#next').addEventListener('click',()=>showScene(scene+1));$('#prev').addEventListener('click',()=>showScene(scene-1));
const hero=$('.hero'),heroFeature=$('#hero-feature'),heroImage=$('#hero-image');
function enableMotion(){if(reduce.matches)return;if('IntersectionObserver'in window){document.documentElement.classList.add('js-motion');const observer=new IntersectionObserver(es=>{es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('visible');observer.unobserve(en.target);}});},{threshold:.08,rootMargin:'0px 0px 20px 0px'});$$('.reveal').forEach(el=>observer.observe(el));}
if(fine.matches){hero.addEventListener('pointermove',e=>{const r=hero.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;heroImage.style.setProperty('--px',x*20+'px');heroImage.style.setProperty('--py',y*14+'px');heroFeature.style.setProperty('--rx',-y*8+'deg');heroFeature.style.setProperty('--ry',x*10+'deg');});hero.addEventListener('pointerleave',()=>{heroImage.style.setProperty('--px','0px');heroImage.style.setProperty('--py','0px');heroFeature.style.removeProperty('--rx');heroFeature.style.removeProperty('--ry');});
$$('.tilt').forEach(el=>{el.addEventListener('pointermove',e=>{if(reduce.matches)return;const r=el.getBoundingClientRect();el.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*13+'deg');el.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-13+'deg');});el.addEventListener('pointerleave',()=>{el.style.setProperty('--rx','0deg');el.style.setProperty('--ry','0deg');});});}}
enableMotion();
const theme=$('#theme');function themeMode(){try{return localStorage.getItem('rtt-royal-theme')||'dark';}catch{return 'dark';}}
let modeTheme=themeMode();if(!['auto','light','dark'].includes(modeTheme))modeTheme='dark';
function updateTheme(){let actual=modeTheme;if(modeTheme==='auto'){const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kolkata',hour:'2-digit',hourCycle:'h23'}).format(new Date()));actual=hour>=6&&hour<18?'light':'dark';}document.documentElement.dataset.theme=actual;theme.textContent=modeTheme[0].toUpperCase()+modeTheme.slice(1);theme.setAttribute('aria-label','Theme: '+modeTheme+'. Click to change.');}
theme.addEventListener('click',()=>{modeTheme=modeTheme==='auto'?'light':modeTheme==='light'?'dark':'auto';try{localStorage.setItem('rtt-royal-theme',modeTheme);}catch{}updateTheme();});updateTheme();setInterval(()=>{if(modeTheme==='auto')updateTheme()},60000);
const menu=$('#menu'),nav=$('#navlinks');menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';menu.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open);});$$('a',nav).forEach(a=>a.addEventListener('click',()=>{menu.setAttribute('aria-expanded','false');nav.classList.remove('open');}));
$('#year').textContent=date.getFullYear();
