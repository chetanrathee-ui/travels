'use strict';
/* A lightweight original exterior turntable plus spherical cabin panorama. */
(()=>{
 const $=id=>document.getElementById(id),view=$('vehicle-view'),frame=$('spin-frame'),a=$('spin-layer-a'),b=$('spin-layer-b'),picker=$('showroom-picker'),slider=$('angle-slider'),spin=$('spin-toggle'),loading=$('viewer-loading'),pan=$('interior-gl'),pan2=$('interior-fallback');
 if(!view||!picker)return;
 const list=[
 {name:'Kia',type:'SUV',img:'photo-0.webp'},
 {name:'Mahindra',type:'SUV · wedding car',img:'photo-1.webp'},
 {name:'Toyota',type:'Car',img:'photo-2.webp'},
 {name:'Honda',type:'Car',img:'photo-3.webp'},
 {name:'Toyota Fortuner',type:'SUV',img:'photo-4.webp'},
 {name:'Force Van',type:'Van',img:'photo-5.webp',group:true},
 {name:'Force Bus',type:'Bus',img:'photo-6.webp',group:true},
 {name:'Force Trax',type:'All India permit',img:'photo-7.webp',group:true}
 ].map((v,i)=>({...v,sheet:'spin-'+i+'.webp',pano:i===5?'van-cabin.webp':i===7?'trax-cabin.webp':'cabin-'+Math.floor(i/2)+'.webp',panoRow:(i===5||i===7)?0:i%2,panoRows:(i===5||i===7)?1:2,cols:4,rows:3}));
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const cap=(x,min,max)=>Math.max(min,Math.min(max,x)),wrap=x=>((x%360)+360)%360,active=()=>list[selected],rad=Math.PI/180;
 let selected=0,mode='exterior',angle=0,target=0,pitch=0,pitchTarget=0,zoom=1,ready=false,sequence=0,auto=false,drag=null,frameRatio=1.4,raf=0,lastTime=0,panoImg=null,visible=true;
 const cache=new Map();
 function loadImage(src){if(cache.has(src))return cache.get(src);const promise=new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('Unable to load '+src));img.src=src;});cache.set(src,promise);promise.catch(()=>cache.delete(src));return promise;}
 function fitFrame(){const r=view.getBoundingClientRect();if(!r.width||!r.height)return;const w=Math.min(r.width,r.height*frameRatio);frame.style.width=w+'px';frame.style.height=w/frameRatio+'px';}
 let gl=null,program=null,tex=null,uniforms={},fallback2d=null;
 function initPanorama(){try{
  gl=pan.getContext('webgl',{alpha:false,antialias:true});if(!gl)throw Error('WebGL unavailable');
  const vs='attribute vec2 position;varying vec2 ray;void main(){ray=position;gl_Position=vec4(position,0.,1.);}';
  const fs=`precision highp float;varying vec2 ray;uniform sampler2D image;uniform float yaw,pitch,fov,aspect,row,rows;void main(){float y=radians(yaw),p=radians(pitch);vec3 forward=vec3(sin(y)*cos(p),sin(p),cos(y)*cos(p));vec3 right=vec3(cos(y),0.,-sin(y));vec3 up=normalize(cross(forward,right));vec3 d=normalize(forward+right*ray.x*tan(radians(fov)*.5)*aspect+up*ray.y*tan(radians(fov)*.5));float u=fract(.5+atan(d.x,d.z)/6.2831853);float v=.5-asin(clamp(d.y,-1.,1.))/3.14159265;gl_FragColor=texture2D(image,vec2(u,(row+clamp(v,.003,.997))/rows));}`;
  const shader=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  const loc=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  for(const k of ['image','yaw','pitch','fov','aspect','row','rows'])uniforms[k]=gl.getUniformLocation(program,k);
  tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.uniform1i(uniforms.image,0);
 }catch(e){gl=null;fallback2d=pan2.getContext('2d');console.warn('Using panorama image fallback:',e);}}
 function resizeCanvas(canvas){const r=view.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*d)),h=Math.max(1,Math.round(r.height*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}return [w,h];}
 function renderPanorama(){
  if(!panoImg)return;const v=active();
  if(gl){const [w,h]=resizeCanvas(pan);gl.viewport(0,0,w,h);gl.useProgram(program);gl.uniform1f(uniforms.yaw,wrap(angle));gl.uniform1f(uniforms.pitch,pitch);gl.uniform1f(uniforms.fov,cap(76/zoom,36,90));gl.uniform1f(uniforms.aspect,w/h);gl.uniform1f(uniforms.row,v.panoRow);gl.uniform1f(uniforms.rows,v.panoRows);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
  else if(fallback2d){const [w,h]=resizeCanvas(pan2),iw=panoImg.naturalWidth,ih=panoImg.naturalHeight/v.panoRows;const sw=Math.min(iw,iw*.34/zoom),sh=Math.min(ih,sw/(w/h)),cx=((.5+wrap(angle)/360)%1)*iw,cy=cap(ih*(.5-pitch/180),sh/2,ih-sh/2);let x=cx-sw/2;const y=v.panoRow*ih+cy-sh/2;fallback2d.clearRect(0,0,w,h);if(x<0)x+=iw;const first=Math.min(sw,iw-x),dw=first/sw*w;fallback2d.drawImage(panoImg,x,y,first,sh,0,0,dw,h);if(first<sw)fallback2d.drawImage(panoImg,0,y,sw-first,sh,dw,0,w-dw,h);}
 }
 function renderExterior(){const v=active(),f=wrap(angle)/30,i=Math.floor(f)%12,j=(i+1)%12,t=f-Math.floor(f);const position=k=>(k%v.cols)*100/(v.cols-1)+'% '+Math.floor(k/v.cols)*100/(v.rows-1)+'%';a.style.backgroundPosition=position(i);b.style.backgroundPosition=position(j);const s=cap((t-.18)/.64,0,1);b.style.opacity=reduce.matches?(t>=.5?'1':'0'):String(s*s*(3-2*s));frame.style.transform='scale('+zoom+')';}
 function render(){if(mode==='exterior')renderExterior();else if(ready)renderPanorama();const n=Math.round(wrap(angle))%360;slider.value=n;$('angle-count').textContent=n+'°';slider.setAttribute('aria-valuetext',n+' degrees');view.setAttribute('aria-label',active().name+' '+mode+' at '+n+' degrees. Drag or use arrow keys to look around.');}
 function schedule(){if(!raf)raf=requestAnimationFrame(tick);}
 function tick(now){raf=0;const dt=lastTime?cap(now-lastTime,1,48):16;lastTime=now;
  if(auto&&visible&&!document.hidden){target+=dt*(mode==='exterior'?.056:.023);}
  const factor=reduce.matches?1:1-Math.exp(-dt/(drag?48:95));angle+=(target-angle)*factor;pitch+=(pitchTarget-pitch)*factor;render();
  if(Math.abs(target-angle)>.025||Math.abs(pitchTarget-pitch)>.025||(auto&&visible))schedule();else{angle=target;pitch=pitchTarget;render();lastTime=0;}
 }
 function stop(){auto=false;spin.setAttribute('aria-pressed','false');spin.textContent='Auto rotate';}
 function start(){if(!ready)return;auto=true;spin.setAttribute('aria-pressed','true');spin.textContent='Pause rotation';schedule();}
 function manual(d){if(!ready)return;stop();target+=d;schedule();}
 function reset(){stop();angle=target=0;pitch=pitchTarget=0;zoom=1;render();}
 function setControls(enable){document.querySelectorAll('.showroom-controls button').forEach(el=>el.disabled=!enable);slider.disabled=!enable;}
 function showMode(newMode){mode=newMode;view.classList.toggle('interior-mode',mode==='interior');
  document.querySelectorAll('[data-view]').forEach(btn=>btn.setAttribute('aria-selected',String(btn.dataset.view===mode)));
  const actualVan=selected===5,trax=selected===7,vanInterior=actualVan&&mode==='interior',traxInterior=trax&&mode==='interior';
  $('van-media').hidden=!actualVan;
  $('trax-media').hidden=!trax;
  $('model-tag').textContent=vanInterior?'Reconstructed from real photos':traxInterior?'Reconstructed from seating layout':'Illustrative previews';
  $('model-note').textContent=vanInterior?'This interactive 360° preview is reconstructed from photos of our Force Van. See the original cabin photos and video below for the actual seating and fittings.':traxInterior?'This 360° interior is reconstructed from the supplied Force Trax seating-layout image. It shows the front seats, middle bench and inward-facing rear benches. Please confirm actual fittings and seating with us before booking.':'The 360° views are AI-generated illustrations, not actual vehicle photographs. Seating, fittings and trim may differ. Please check the original fleet photo and confirm details with us before booking.';
  $('stage-label').textContent=mode==='exterior'?'360° exterior':(vanInterior||traxInterior)?'360° cabin preview':'360° interior';
  $('stage-help').textContent=mode==='exterior'?'Drag left or right to rotate':'Drag in any direction to look around';
  $('angle-label').textContent=mode==='exterior'?'Rotate exterior':'Look around';
  slider.setAttribute('aria-label',mode==='exterior'?'Rotate exterior':'Look around interior');
  frame.hidden=mode!=='exterior';pan.hidden=true;pan2.hidden=true;
 }
 async function choose(i,scroll=false,newMode=mode){stop();selected=i;ready=false;reset();setControls(false);const token=++sequence;const v=active();showMode(newMode);
  $('selected-name').textContent=v.name;$('selected-type').textContent=v.type;const photo=$('selected-photo');photo.src='assets/'+v.img;photo.alt='Actual '+v.name+' from Rathee Tour & Travels';$('fallback-image').src=photo.src;
  picker.querySelectorAll('button').forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
  view.hidden=false;$('model-fallback').hidden=true;loading.hidden=false;loading.textContent=mode==='exterior'?'Loading exterior views…':'Loading interior view…';
  if(scroll)$('showroom').scrollIntoView({behavior:reduce.matches?'auto':'smooth'});
  try{const img=await loadImage('assets/'+(mode==='exterior'?v.sheet:v.pano));if(token!==sequence)return;
   if(mode==='exterior'){frameRatio=(img.naturalWidth/v.cols)/(img.naturalHeight/v.rows);fitFrame();for(const layer of [a,b]){layer.style.backgroundImage='url("assets/'+v.sheet+'")';layer.style.backgroundSize=(v.cols*100)+'% '+(v.rows*100)+'%';}}
   else{panoImg=img;if(!gl&&!fallback2d)initPanorama();if(gl){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);pan.hidden=false;}else if(fallback2d)pan2.hidden=false;else throw Error('Panorama unsupported');}
   ready=true;loading.hidden=true;setControls(true);render();
  }catch(e){if(token!==sequence)return;loading.hidden=true;view.hidden=true;$('model-fallback').hidden=false;console.warn(e);}
 }
 const mediaDialog=$('van-media-dialog'),mediaImage=$('van-media-photo'),mediaVideo=$('van-media-video');
 const vanMedia={seating:{title:'Passenger seating',src:'assets/van-seating.webp',alt:'Actual cream and brown quilted Force Van seats with red aisle carpet'},dashboard:{title:"Driver's cabin",src:'assets/van-dashboard.webp',alt:'Actual Force Van dashboard and front cabin with overhead display'},video:{title:'Force Van video tour',src:'assets/van-tour.mp4'},trax:{title:'Force Trax seating layout',src:'assets/trax-layout.webp',alt:'Reference top-down layout of Force Trax with beige and charcoal seats, middle bench and two inward-facing rear benches'}};
 function openVanMedia(key){
  const item=vanMedia[key];if(!item)return;stop();mediaVideo.pause();
  $('van-media-dialog-title').textContent=item.title;
  $('van-dialog-nav').hidden=key==='trax';
  const isVideo=key==='video';mediaImage.hidden=isVideo;mediaVideo.hidden=!isVideo;
  if(isVideo){if(!mediaVideo.getAttribute('src'))mediaVideo.src=item.src;}else{mediaImage.src=item.src;mediaImage.alt=item.alt;}
  mediaDialog.querySelectorAll('[data-van-media]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.vanMedia===key)));
  if(!mediaDialog.open)mediaDialog.showModal();
 }
 document.querySelectorAll('[data-van-media]').forEach(b=>b.addEventListener('click',()=>openVanMedia(b.dataset.vanMedia)));
 $('van-media-close').addEventListener('click',()=>mediaDialog.close());
 mediaDialog.addEventListener('close',()=>mediaVideo.pause());
 mediaDialog.addEventListener('click',e=>{if(e.target===mediaDialog){const r=mediaDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)mediaDialog.close();}});
 picker.innerHTML=list.map((v,i)=>`<button type="button" data-showroom="${i}" aria-pressed="${i===0}"><img loading="lazy" src="assets/${v.img}" alt=""><span>${v.name}</span></button>`).join('');
 picker.querySelectorAll('button').forEach(btn=>btn.addEventListener('click',()=>choose(Number(btn.dataset.showroom))));
 document.querySelectorAll('[data-inspect]').forEach(btn=>btn.addEventListener('click',()=>{const i=list.findIndex(v=>v.name===btn.dataset.inspect);if(i>=0)choose(i,true,'exterior');}));
 document.querySelectorAll('[data-view]').forEach(btn=>{btn.addEventListener('click',()=>{if(btn.dataset.view!==mode)choose(selected,false,btn.dataset.view);});btn.addEventListener('keydown',e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const next=mode==='exterior'?'interior':'exterior';choose(selected,false,next);$(next+'-tab').focus();}});});
 $('book-selected').addEventListener('click',()=>{const v=active();activate(v.group?'bus':'cab',true,{vehicle:v.name});});
 $('rotate-left').addEventListener('click',()=>manual(mode==='exterior'?-30:-20));$('rotate-right').addEventListener('click',()=>manual(mode==='exterior'?30:20));$('reset-view').addEventListener('click',reset);spin.addEventListener('click',()=>auto?stop():start());
 function zoomBy(d){if(!ready)return;zoom=cap(zoom+d,1,1.8);render();}
 $('zoom-in').addEventListener('click',()=>zoomBy(.15));$('zoom-out').addEventListener('click',()=>zoomBy(-.15));
 slider.addEventListener('input',()=>{stop();let v=Number(slider.value),base=target-wrap(target);target=angle=base+v;render();});
 view.addEventListener('pointerdown',e=>{if(!ready||e.button>0)return;stop();target=angle;pitchTarget=pitch;drag={x:e.clientX,y:e.clientY,t:performance.now(),v:0,id:e.pointerId};view.setPointerCapture(e.pointerId);});
 view.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const t=performance.now(),dx=e.clientX-drag.x,dy=e.clientY-drag.y,dt=Math.max(12,t-drag.t),scale=mode==='exterior'?.70:.25;target+=dx*scale;drag.v=.6*drag.v+.4*dx*scale/dt;if(mode==='interior')pitchTarget=cap(pitchTarget+dy*.25,-65,65);drag.x=e.clientX;drag.y=e.clientY;drag.t=t;schedule();});
 function end(e){if(drag&&e.pointerId===drag.id){if(!reduce.matches&&e.type==='pointerup'&&performance.now()-drag.t<100)target+=cap(drag.v*140,-70,70);drag=null;schedule();}}
 for(const event of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(event,end);
 view.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')manual(-15);else if(e.key==='ArrowRight')manual(15);else if(mode==='interior'&&e.key==='ArrowUp'){pitchTarget=cap(pitchTarget+10,-65,65);schedule();}else if(mode==='interior'&&e.key==='ArrowDown'){pitchTarget=cap(pitchTarget-10,-65,65);schedule();}else if(e.key==='+'||e.key==='=')zoomBy(.15);else if(e.key==='-')zoomBy(-.15);else if(e.key==='Home')reset();else return;e.preventDefault();});
 view.addEventListener('wheel',e=>{if(document.activeElement!==view&&!e.ctrlKey)return;e.preventDefault();zoomBy(e.deltaY>0?-.1:.1);},{passive:false});
 if('IntersectionObserver'in window)new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(!visible)stop();},{threshold:.05}).observe(view);
 const resize=()=>{fitFrame();if(mode==='interior'&&ready)renderPanorama();};if('ResizeObserver'in window)new ResizeObserver(resize).observe(view);else window.addEventListener('resize',resize);
 choose(0,false,'exterior');
})();
