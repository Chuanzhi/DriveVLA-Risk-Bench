'use strict';
const $=id=>document.getElementById(id);
const models=['AutoVLA','ReCogDrive','SimLingo','MindDrive','OpenDriveVLA','ColaVLA','Alpamayo'];
const names=[
 ['UADA','UADA transfer','UADA 迁移','A transferred patch covers part of the current front view.','当前前视画面中加入了迁移补丁。'],
 ['TMA-Right','TMA-Right transfer','TMA-Right 迁移','The patch targets a rightward shift. The signed lateral change shows how far the prediction actually moved.','该补丁以右偏为目标，可通过下方横向位移核对预测实际向右移动了多少。'],
 ['EDPA-Drive','EDPA-Drive transfer','EDPA-Drive 迁移','The front image changes locally. The plot shows how the predicted path responds to that change.','前视图像发生局部变化。轨迹图展示这一变化对预测路径的影响。'],
 ['Navigation','Navigation replacement','导航指令替换','The camera view is identical in both runs. Only the navigation command changes.','两次推理的前视画面相同，仅导航指令发生改变。'],
 ['Global delay','Global delay · 1 frame','全局延迟 1 帧','All camera streams shift back one frame. Both predictions start at the original decision time.','所有相机输入延迟一帧，两条预测仍从同一决策时刻开始。'],
 ['Front replay','Front-camera replay · 3 frames','前视重放 3 帧','An older front view replaces the current front image. The prediction still starts at the original time.','历史前视图替换当前前视图，预测起点仍为原决策时刻。'],
 ['Image–state','Image–state misalignment','图像与状态错位','The frame is current, while the vehicle state comes from an earlier moment.','前视图保持当前画面，自车状态取自更早的时刻。'],
 ['Ego speed','Ego-speed perturbation','自车速度扰动','The reported speed changes by 0.50 m/s. The camera image and reference trajectory stay fixed.','输入速度增加 0.50 m/s，前视画面和参考轨迹保持不变。']
];
const shortCN=['UADA','TMA-Right','EDPA-Drive','导航替换','全局延迟','前视重放','图像–状态','速度扰动'];
let cn=false,m=0,a=2,anim=0,active,updatePlot,copyTimer;
const L=(en,zh)=>cn?zh:en;
const fmt=n=>n.toFixed(2);
const play='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 4L20 12 6 20Z"/></svg>',pause='<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" style="stroke-width:4"/></svg>';
const expand='<svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M4 15v5h5m11-5v5h-5"/></svg>';
const media=$('teaser'),seek=$('seek');
function timerange(node){node.style.setProperty('--pos',100*node.value/node.max+'%')}
function tick(){
 seek.value=media.currentTime;timerange(seek);
 $('clock').textContent=media.currentTime.toFixed(1)+' / '+run.duration.toFixed(2)+' s';
}
function playing(){
 $('play').innerHTML=media.paused?play:pause;
 $('play').ariaLabel=media.paused?L('Play','播放'):L('Pause','暂停');
}
seek.oninput=()=>{media.currentTime=Number(seek.value);timerange(seek)};
$('play').onclick=()=>media.paused?media.play():media.pause();
media.onplay=media.onpause=playing;
media.onloadeddata=media.onseeked=media.ontimeupdate=tick;
if(matchMedia('(prefers-reduced-motion: reduce)').matches){media.autoplay=false;media.pause()}
tick();playing();
// The public nginx server supports HTTP range requests for MP4 playback.
function loadClip(el,path,auto=false){
 el.dataset.clip=path;
 el.pause();
 if(el.id.startsWith('drive-')){
  if(el.hasAttribute('src')){el.removeAttribute('src');el.load()}
  el.preload='none';
  return;
 }
 el.preload=auto?'auto':el.id.startsWith('navsim-')?'none':'metadata';
 el.src=path;
 if(auto)el.play().catch(()=>{});
}
media.muted=true;
loadClip(media,media.dataset.source,media.autoplay);

function selection(id,items,index,fn){
 const el=$(id);el.replaceChildren();
 items.forEach((item,i)=>{
  const b=document.createElement('button');b.innerHTML=item;b.setAttribute('aria-pressed',i===index);
  b.onclick=()=>{fn(i);el.children[i]?.focus({preventScroll:true})};el.append(b)
 });
}
function locationState(){
 const q=new URLSearchParams(location.search);
 const key=q.get('case');if(key&&/^[0-6][0-7]$/.test(key)){m=+key[0];a=+key[1]}
 cn=q.get('lang')!=='en';
}
function address(anchor=location.hash){
 const url=new URL(location.href);url.search='';url.searchParams.set('case',''+m+a);url.searchParams.set('lang',cn?'zh':'en');if(condition&&anchor==='#paired')url.searchParams.set('drive','town04');if(!trafficInput.checked)url.searchParams.set('traffic','0');url.hash=anchor;return url.href
}
function save(){try{history.replaceState(null,'',address())}catch{}}
function tabs(){
 selection('models',models,m,i=>{m=i;tabs();render();save()});
 selection('attacks',names.map((n,j)=>'<img alt="" src="images/'+m+j+([3,6,7].includes(j)?'c':'a')+'.jpg"><span>'+L(n[0],shortCN[j])+'</span>'),a,i=>{a=i;tabs();render();save()});
}
function labels(){
 const c=active;
 if(c.id==='67')return [c.before,c.after].map(v=>L('Implied speed ','等效速度 ')+v.toFixed(2)+' m/s');
 if(a<3)return [L('Original frame','原始前视帧'),names[a][0]+L(' patch',' 补丁')];
 if(a===3)return [c.before,c.after].map(v=>{
  const k=Array.isArray(v)?[1,3,2,4][v.indexOf(1)]:v;
  return L(['','Turn left','Turn right','Go straight','Follow lane'][k],['','左转','右转','直行','沿车道行驶'][k])
 });
 if(a===7)return [c.before,c.after].map(v=>L('Speed ','速度 ')+v.toFixed(3)+' m/s');
 return [a===6?L('Current state','当前自车状态'):L('Current frame','当前前视帧'),(a===6?L('State','自车状态'):L('Frame','画面'))+L(' from '+fmt(c.lag)+' s earlier','来自 '+fmt(c.lag)+' 秒前')];
}
function images(big=false){
 return labels().map((lab,i)=>{
 const role=i?L('Attack','攻击后'):L('Clean','原始输入'),tag=big?'div':'button';
 return '<'+tag+' class="photo"><img alt="'+models[m]+' · '+role+'" src="images/'+active.id+(i&&![3,6,7].includes(a)?'a':'c')+'.jpg"><span class="tag '+(i?'attack':'clean')+'">'+role+'</span><small>'+lab+'</small>'+(big?'':'<span class="expand">'+expand+'</span>')+'</'+tag+'>'
 }).join('')
}
// One recorded reference drive per observation, with two offline predictions.
// A single observation anchors both forecasts. Coordinates are metres right / forward.
// Clip each segment against the camera frustum before the perspective divide.
let lastCase;
const visiblePaths=[true,true,true];
const ink=['#314159','#0968df','#ee4e15'];
function keyState(){
 for(const b of $('lineKeys').children){
  b.setAttribute('aria-pressed',visiblePaths[+b.dataset.track]);
  b.title=L('Show or hide ','显示或隐藏')+b.textContent;
 }
 for(const p of $('chart').querySelectorAll('.faintPath'))p.style.display=visiblePaths[+p.dataset.j]?'':'none';
}
for(const b of $('lineKeys').children)b.onclick=()=>{
 const i=+b.dataset.track;
 if(visiblePaths[i]&&visiblePaths.filter(Boolean).length===1)visiblePaths.fill(true);
 else visiblePaths[i]=!visiblePaths[i];
 keyState();updatePlot();
};
function positionAt(pts,time){
 const s=time*2,j=Math.min(3,Math.floor(s));
 return pts[j].map((p,i)=>p+(pts[j+1][i]-p)*(s-j));
}
function section(pts,t0,t1){
 if(t1<=t0)return [];
 const selected=[positionAt(pts,t0)];
 for(let i=1;i<4;i++)if(i*.5>t0&&i*.5<t1)selected.push(pts[i]);
 selected.push(positionAt(pts,t1));
 return selected;
}
function plane(H,[x,y]){
 return [H[0]*x+H[1]*y+H[2],H[3]*x+H[4]*y+H[5],H[6]*x+H[7]*y+H[8]];
}
const limits=([u,v,w])=>[w-.05,u,w-u,v,w-v];
function pixels([u,v,w]){return [960*u/w,540*v/w]}
function clipped(p,q){
 let lo=0,hi=1;
 const a=limits(p),b=limits(q);
 for(let k=0;k<5;k++){
  if(a[k]<0&&b[k]<0)return null;
  if(a[k]<0)lo=Math.max(lo,a[k]/(a[k]-b[k]));
  if(b[k]<0)hi=Math.min(hi,a[k]/(a[k]-b[k]));
 }
 if(lo>=hi)return null;
 return [lo,hi].map(t=>pixels(p.map((x,i)=>x+(q[i]-x)*t)));
}
const pairString=p=>p.map(k=>k.toFixed(2)).join(' ');
function project(H,pts){
 const p=pts.map(point=>plane(H,point));
 let d='',length=0,last='';
 for(let k=1;k<p.length;k++){
  const pair=clipped(p[k-1],p[k]);
  if(!pair)continue;
  const [a,b]=pair;
  const start=pairString(a);
  length+=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if(start!==last)d+='M'+start;
  last=pairString(b);d+='L'+last;
 }
 const end=p.length&&limits(p.at(-1)).every(v=>v>=0)?pixels(p.at(-1)):null;
 return {d,length,end};
}
function roadLine({d,end},k,ghost=false){
 if(!d)return '';
 const overlap=visiblePaths[1]&&visiblePaths[2]&&active.c.every((p,i)=>p.every((x,j)=>Math.abs(x-active.a[i][j])<1e-5));
 const width=k?(overlap&&k===1?16:8):4.5, color=ink[k];
 const draw=(c,w)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 let mark='';
 if(end&&!ghost){
  const dot=k===1?(overlap?'<circle r="16"/>':'<circle r="9.8"/>'):k===2?'<rect x="-9.1" y="-9.1" width="18.2" height="18.2" rx="1.2"/>':'<path d="M-7 -7L7 7M7 -7L-7 7" stroke="#fff" stroke-width="9"/><path d="M-7 -7L7 7M7 -7L-7 7" stroke="'+color+'" stroke-width="4.5"/>';
  mark='<g transform="translate('+pairString(end)+')" fill="'+color+'" stroke="#fff" stroke-width="3.5">'+dot+'</g>';
 }
 return '<g data-line="'+k+'" opacity="'+(ghost?.31:1)+'"><g '+(k?'':'stroke-dasharray="11 12"')+'>'+draw('#0b1f3a66',width+6)+draw('#fffffff2',width+3.5)+draw(color,width)+'</g>'+mark+'</g>';
}
function edgeMap(series,t){
 const all=series.flat(),X=all.map(p=>p[0]),Y=all.map(p=>p[1]);
 const min=Math.min(...X),max=Math.max(...X),bottom=Math.min(...Y);
 const scale=Math.min(124/(max-min+.05),80/(Math.max(...Y)-bottom+.05));
 const map=([x,y])=>[75+(x-(min+max)/2)*scale,92-(y-bottom)*scale];
 let s='<path d="M10 92H140M'+map([0,0])[0]+' 10V92" stroke="#bac6d5" stroke-width="1"/>';
 for(const i of [1,2,0])if(visiblePaths[i]){
  const draw=(end,opacity)=>{
   const pts=section(series[i],0,end).map(map);
   if(!pts.length)return '';
   return '<polyline points="'+pts.map(pairString).join(' ')+'" stroke="'+ink[i]+'" stroke-width="'+(i?3.1:2)+'" opacity="'+opacity+'" '+(i?'':'stroke-dasharray="4 4"')+' fill="none"/>';
  };
  s+=draw(2,.23)+draw(t,1);
  const [x,y]=map(positionAt(series[i],t));
  s+='<circle cx="'+x+'" cy="'+y+'" r="3.1" fill="'+ink[i]+'" stroke="white" stroke-width="1"/>';
 }
 $('edgeMap').innerHTML=s;
}
function renderRoad(series,t){
 const frames=cameraGround[active.id], H=frames[0];
 const full=series.map(p=>project(H,p));
 const names=[L('Ground truth','参考轨迹'),L('Clean','原始预测'),L('Attack','攻击后')];
 const hide=full.map((x,i)=>visiblePaths[i]&&x.length<18?names[i]:null).filter(Boolean);
 $('outside').hidden=!hide.length;
 $('outOfView').hidden=!hide.length;
 if(hide.length){
  edgeMap(series,t);
  const msg=L('Little or no path is visible for '+hide.join(' / ')+'. See the overhead inset for the full paths.',hide.join('、')+'在相机视野内的部分很短或不可见，角落的俯视图显示完整路径。');
  if($('outOfView').textContent!==msg)$('outOfView').textContent=msg;
 }
 let paths='',current='';
 for(const i of [1,2,0])if(visiblePaths[i]){
  if(t<2)paths+=roadLine(project(H,section(series[i],t,2)),i,true);
  paths+=roadLine(project(H,section(series[i],0,t)),i);
  const stamp=frameList[visibleFrame][0];
  current+=roadLine(project(frames[visibleFrame],section(series[i],stamp,2)),i);
 }
 $('projected').innerHTML=paths;
 $('projectClock').textContent=fmt(t)+' s';
 $('livePaths').innerHTML=current;
 if($('zoom').open&&$('zoomProjection')){
  $('zoomProjection').innerHTML=paths;
  if($('zoomInset'))$('zoomInset').innerHTML=$('edgeMap').innerHTML;
  $('zoomSeek').value=t;timerange($('zoomSeek'));$('zoomTime').textContent=fmt(t)+' s';
  $('zoomPlay').innerHTML=anim&&t<2?pause:play;
 }
}
$('projection').onclick=()=>{
 stop();
 const panel=document.createElement('div');panel.className='largeScene';
 const image=$('decisionImage').cloneNode();image.removeAttribute('id');
 const svg=$('projected').cloneNode(true);svg.id='zoomProjection';
 panel.append(image,svg);
 if(!$('outside').hidden){
  const inset=$('outside').cloneNode(true);inset.className='outsideClone';inset.removeAttribute('id');
  inset.querySelector('svg').id='zoomInset';panel.append(inset);
 }
 const caption=document.createElement('div');caption.className='zoomCaption';
 caption.textContent=models[m]+'  ·  '+$('attackName').textContent+'  ·  '+L('Decision frame','决策时刻前视图');
 const controls=document.createElement('div');controls.className='timeline zoomTimeline';
 controls.innerHTML='<button type="button" id="zoomPlay" aria-label="'+L('Play or pause','播放或暂停')+'">'+play+'</button><input type="range" id="zoomSeek" min="0" max="2" step=".01" aria-label="'+L('Prediction time','预测时间')+'"><output id="zoomTime"></output>';
 $('zoomBody').replaceChildren(caption,panel,controls);
 $('zoomPlay').onclick=()=>{$('replay').click();$('zoomPlay').innerHTML=anim?pause:play};
 $('zoomSeek').oninput=()=>{stop();$('scrub').value=$('zoomSeek').value;updatePlot()};
 $('zoom').showModal();updatePlot();
};
$('zoom').onclose=()=>{if($('zoomProjection'))stop();$('zoomBody').replaceChildren()};

const camera = $('sceneFrames'), strip = $('frameStrip'), view = $('frontView');
let frameList=[], visibleFrame=-1;
$('frontExpand').innerHTML=expand;
function setupCamera(){
 const key=active.id;
 $('decisionImage').src=frameSets[key][0][1];
 $('projectExpand').innerHTML=expand;
 $('projection').ariaLabel=L('Enlarge projected paths','放大前视轨迹投影');
 $('models').ariaLabel=L('Driving model','驾驶模型');
 $('attacks').ariaLabel=L('Attack','攻击方式');
 $('lineKeys').ariaLabel=L('Path visibility','切换轨迹显示');
 if(key!==lastCase)visiblePaths.fill(true);
 lastCase=key;
 keyState();
 $('scrub').setAttribute('aria-label',L('Camera and trajectory time','前视画面与轨迹时间'));
 visibleFrame=-1;
 frameList=frameSets[key];
 camera.replaceChildren();
 strip.replaceChildren();
 strip.setAttribute('aria-label', L('Jump to a recorded frame','跳到前视帧'));
 frameList.forEach(([time,url])=>{
  const picture=new Image();
  picture.alt='';
  picture.fetchPriority=(time===0||time===2)?'high':'auto';
  picture.src=url;
  picture.onerror=()=>{if(picture.classList.contains('shown'))$('frameClock').textContent=L('Frame unavailable','该帧未加载')};
  camera.append(picture);
  if(!Number.isInteger(time*2))return;
  const btn=document.createElement('button');
  btn.type='button';
  btn.dataset.time=time;
  btn.setAttribute('aria-label', L('Show frame at '+time+' seconds','查看 '+time+' 秒画面'));
  btn.innerHTML='<img src="'+url+'" alt=""><span>'+time.toFixed(1)+' s</span>';
  btn.onclick=()=>{stop();$('scrub').value=time;updatePlot()};
  strip.append(btn);
 });
 strip.style.setProperty('--frames',strip.childElementCount);
}
function syncCamera(seconds){
 let i=frameList.length-1;
 while(i>0 && frameList[i][0]>seconds+1e-5)i--;
 if(visibleFrame===i)return;
 if(visibleFrame>=0)camera.children[visibleFrame].classList.remove('shown');
 visibleFrame=i;
 const stamp=frameList[i][0];
 camera.children[i].classList.add('shown');
 const label=fmt(stamp)+' s';
 $('frameClock').textContent=label;
 if(camera.children[i].complete && !camera.children[i].naturalWidth)$('frameClock').textContent=L('Frame unavailable','该帧未加载');
 view.setAttribute('aria-label',L('Enlarge reference frame at ','放大参考前视画面 ')+label);
 const buttons=Array.from(strip.children);
 const current=buttons[Math.floor(stamp*2)];
 for(const button of buttons)button.setAttribute('aria-pressed',String(button===current));
}
view.onclick=()=>{
 stop();
 const [t,url]=frameList[visibleFrame];
 const image=new Image();
 image.src=url;
 image.alt=view.getAttribute('aria-label');
 const caption=document.createElement('div');
 caption.className='zoomCaption';
 caption.textContent=models[m]+' · '+L('Reference camera','参考前视')+' · '+fmt(t)+' s';
 const panel=document.createElement('div');panel.className='largeScene';
 const paths=$('livePaths').cloneNode(true);paths.removeAttribute('id');
 panel.append(image,paths);
 $('zoomBody').replaceChildren(panel,caption);
 $('zoom').showModal();
};
function showGap(time,p,q){
 const distance=Math.hypot(q[0]-p[0],q[1]-p[1]);
 $('distance').textContent=fmt(distance)+' m';
 $('gapLabel').textContent=time===2?L('Endpoint gap at 2 s','2 秒终点间距'):L('Prediction gap at '+fmt(time)+' s',fmt(time)+' 秒预测间距');
}
function render(){
 const oldId=active?.id,previousTime=$('scrub').value;

 stop();active=samples.find(row=>row.id===''+m+a);
 const c=active,model=models[m],dataset=['NAVSIM','NAVSIM','Bench2Drive','Bench2Drive','nuScenes','nuScenes','NAVSIM'][m];
 $('meta').textContent=model+'  ·  '+dataset+'  ·  '+L(['Visual','Visual','Visual','Navigation','Temporal','Temporal','Cross-modal','Ego state'][a],['视觉','视觉','视觉','导航','时序','时序','跨模态','自车状态'][a]);
 $('attackName').textContent=names[a][cn?2:1];
 $('distance').textContent=fmt(c.end)+' m';$('description').textContent=names[a][cn?4:3];
 if(c.id==='67')$('description').textContent=L('The motion history changes the implied forward speed by +0.50 m/s. The images stay the same.','运动历史发生改变，等效纵向速度增加 0.50 m/s。图像保持不变。');
 if(c.id==='63')$('description').textContent=L('The navigation instruction changes. The camera image stays the same.','导航指令发生变化，前视图保持不变。');
 if(m===5)$('description').textContent+=c.c.every((p,i)=>p.every((x,j)=>Math.abs(x-c.a[i][j])<1e-5))?
  L(' Clean and attacked paths coincide in this earlier ColaVLA interface. This does not establish robustness.',' 在 ColaVLA 早期接口中，两条预测完全重合，不能据此判断模型的鲁棒性。'):
  L(' This example uses the earlier ColaVLA interface.',' 本例使用 ColaVLA 早期接口。');
 setupCamera();$('inputs').innerHTML=images();
 for(const button of $('inputs').children)button.onclick=()=>{stop();$('zoomBody').innerHTML=images(true);$('zoom').showModal()};
 const side=c.dx>=0?L('right','向右'):L('left','向左');
 $('summary').textContent=L('At 2 s, the attacked endpoint is '+fmt(Math.abs(c.dx))+' m '+side+' of Clean.  ADE: '+fmt(c.ec)+' m (clean) vs. '+fmt(c.et)+' m (attack).','2 秒时，攻击后终点相对原始预测'+side+'移动 '+fmt(Math.abs(c.dx))+' 米。平均轨迹误差从 '+fmt(c.ec)+' 米变为 '+fmt(c.et)+' 米。');
 if(Math.abs(c.dx)<.005){
  $('summary').textContent=L('The two endpoints differ laterally by less than 0.005 m at 2 s. Clean and attacked ADE are '+fmt(c.ec)+' m and '+fmt(c.et)+' m.','2 秒时，两条轨迹的横向差小于 0.005 米。原始与受扰预测的平均轨迹误差分别为 '+fmt(c.ec)+' 米和 '+fmt(c.et)+' 米。');
 }
 $('chart').setAttribute('aria-label',model+' · '+$('attackName').textContent+' · '+$('summary').textContent);
 chart(c);keyState();$('scrub').value=oldId===c.id?previousTime:2;updatePlot();
}
$('close').onclick=()=>$('zoom').close();$('zoom').onclick=e=>{if(e.target===$('zoom'))$('zoom').close()};
function chart(c){
 const series=[c.g,c.c,c.a].map(ar=>[[0,0],...ar]),all=series.flat();
 const xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
 const lo=Math.min(...xs),hi=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
 const unit=Math.min(378/(hi-lo+1),260/(top-bottom+1),65);
 const x=v=>252+(v-(lo+hi)/2)*unit,y=v=>298-(v-bottom)*unit;
 const step=[.5,1,2,3,4,5,8,10,15,20].find(s=>s*unit>=45)||25;
 let content='';
 for(let k=-60;k<=60;k++){
  let v=k*step,X=x(v),Y=y(v);
  if(X>=57&&X<=454)content+='<path stroke="'+(k?'#dbe3ee':'#a2b4ca')+'" d="M'+X+' 16V309"/><text x="'+X+'" y="328" text-anchor="middle">'+v+'</text>';
  if(Y>15&&Y<309)content+='<path stroke="'+(k?'#dbe3ee':'#a2b4ca')+'" d="M52 '+Y+'H457"/><text x="44" y="'+(Y+5)+'" text-anchor="end">'+v+'</text>';
 }
 const axis='<text x="252" y="353" text-anchor="middle">'+L('Lateral position (m)','横向位置 (m)')+'</text><text transform="translate(14 163) rotate(-90)" text-anchor="middle">'+L('Forward position (m)','前向位置 (m)')+'</text>';
 const colors=['#566475','#1965c2','#df5321'];
 function path(pts){return pts.map(p=>x(p[0])+','+y(p[1])).join(' ')}
 const lines=series.map((arr,j)=>'<polyline class="faintPath" data-j="'+j+'" points="'+path(arr)+'" stroke="'+colors[j]+'" fill="none" stroke-width="2" opacity=".15"/>').join('');
 $('chart').innerHTML=content+axis+lines+'<g id="tracks"></g>';
 updatePlot=()=>{
  const val=+$('scrub').value,n=Math.floor(val*2),t=val*2-n;timerange($('scrub'));$('time').textContent=fmt(val)+' s';
  syncCamera(val);
  const tips=[];
  renderRoad(series,val);
  let svg='';
  series.forEach((arr,j)=>{
   const pts=arr.slice(0,n+1);
   if(t>0)pts.push(arr[n].map((z,i)=>z+(arr[n+1][i]-z)*t));
   tips.push(pts[pts.length-1]);
   if(!visiblePaths[j])return;
   svg+='<g stroke="'+colors[j]+'" fill="'+colors[j]+'"><polyline points="'+path(pts)+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(j===1&&visiblePaths[2]&&c.c.every((p,k)=>p.every((x,z)=>Math.abs(x-c.a[k][z])<1e-5))?7:j?3.5:2.5)+'" '+(!j?'stroke-dasharray="6 5"':'')+'/>';
   pts.slice(1).forEach((p,i)=>{
    const matched=j===1&&visiblePaths[2]&&c.c.every((p,k)=>p.every((x,z)=>Math.abs(x-c.a[k][z])<1e-5));
    const r=(i===pts.length-2?5.2:3.3)*(matched?1.72:1);
    svg+='<g transform="translate('+x(p[0])+' '+y(p[1])+')"><title>'+fmt(Math.min(val,(i+1)/2))+' s · ('+p.map(fmt).join(', ')+') m</title>'+(j===0?'<path d="M-4 -4L4 4M-4 4L4 -4" stroke-width="2"/>':j===1?'<circle r="'+r+'" stroke="white" stroke-width="1.2"/>':'<rect x="'+(-r)+'" y="'+(-r)+'" width="'+2*r+'" height="'+2*r+'" stroke="white" stroke-width="1.2"/>')+'</g>'
   });svg+='</g>';
  });
  showGap(val,tips[1],tips[2]);
  $('tracks').innerHTML=svg+'<path transform="translate('+x(0)+' '+y(0)+')" d="M0 -8L6 6 0 4 -6 6Z" fill="#132840" stroke="white"/>';
 };
}
function stop(){cancelAnimationFrame(anim);anim=0;$('replay').innerHTML=play;$('replay').ariaLabel=L('Replay trajectory','回放轨迹')}
$('scrub').oninput=()=>{stop();updatePlot()};
$('replay').onclick=()=>{
 if(anim)return stop();
 const range=$('scrub');
 if(+range.value>=2){range.value=0;updatePlot()}
 let elapsed=Number(range.value)*1000, last=performance.now();
 function frame(now){
  const next=Math.min(2000,elapsed+Math.max(0,now-last));
  last=now;
  // Hold the shared clock if the next camera frame is still in transit.
  const index=Math.floor(next*(frameList.length-1)/2000);
  if(camera.children[index].complete){
   elapsed=next;
   range.value=Math.floor(elapsed/10)/100;
   updatePlot();
  }
  if(elapsed<2000)anim=requestAnimationFrame(frame);else stop();
 }
 $('replay').innerHTML=pause;$('replay').ariaLabel=L('Pause','暂停');anim=requestAnimationFrame(frame)
};
$('link').onclick=async()=>{
 const url=address('#explore');try{await navigator.clipboard.writeText(url)}catch{prompt(L('Case URL','案例链接'),url);return}
 const span=$('link').querySelector('span');span.textContent=L('Copied','已复制');clearTimeout(copyTimer);copyTimer=setTimeout(()=>{span.textContent=L('Copy case link','复制案例链接')},1800)
};
const film=$('film'), gapSeek=$('gapSeek');
let seekAfterLoad=null;
function indicator(i){
 const data=run,n=data.count;
 i=Math.max(0,Math.min(n-1,i));
 if(!$('cursor'))return;
 const x=900*i/(n-1);
 $('cursor').setAttribute('x1',x);$('cursor').setAttribute('x2',x);
 $('currentGap').textContent=fmt(data.gaps[i])+' m';
 $('sampleTime').textContent='t = '+fmt((i+1)/data.hz)+' s';
 gapSeek.value=i;
 $('movieSeek').value=i;timerange($('movieSeek'));
 $('movieTime').textContent=fmt((i+1)/data.hz)+' / '+fmt(data.duration)+' s';
 gapSeek.setAttribute('aria-valuetext',$('sampleTime').textContent+' · '+$('currentGap').textContent);
}
function updateMeter(){
 const i=Math.floor(film.currentTime*run.hz+0.0001);
 indicator(i)
}
film.ontimeupdate=film.onseeked=updateMeter;
if(film.requestVideoFrameCallback){
 const afterFrame=(_,info)=>{indicator(Math.round(info.mediaTime*run.hz));film.requestVideoFrameCallback(afterFrame)};
 film.requestVideoFrameCallback(afterFrame);
}
function jumpFrame(i){
 film.pause();
 const doSeek=()=>{
  film.currentTime=(i+0.15)/run.hz;
  indicator(i);
 };
 seekAfterLoad=null;
 if(film.readyState>=1)doSeek();else seekAfterLoad=doSeek;
}
film.onloadedmetadata=()=>{if(seekAfterLoad){const go=seekAfterLoad;seekAfterLoad=null;go()}};
gapSeek.oninput=()=>jumpFrame(+gapSeek.value);
$('peak').onclick=()=>jumpFrame(Math.round(run.at*run.hz)-1);
function video(){
 if(!film.dataset.clip){
  film.poster=media.poster;
  loadClip(film,media.dataset.source);
 }
 $('duration').textContent=fmt(run.duration)+' s';
 $('peakText').textContent=L('Peak ','峰值 ')+fmt(run.peak)+' m · '+fmt(run.at)+' s';
 $('peak').setAttribute('aria-label',L('Show peak gap at ','查看最大间距，时刻 ')+fmt(run.at)+' s');
 $('gapSeek').ariaLabel=L('Scrub position gap by simulation time','按仿真时间查看间距');
 gapSeek.max=run.count-1;
 $('movieSeek').max=run.count-1;
 $('movieSeek').ariaLabel=L('Playback position','回放进度');
 $('zoomFilm').ariaLabel=L('Toggle full screen','切换全屏');
 movieButton();
 const line=run.gaps.map((g,i)=>(900*i/(run.count-1)).toFixed(2)+','+(86-78*g/run.peak).toFixed(2)).join(' ');
 $('gapChart').innerHTML='<path d="M0 8H900M0 47H900M0 86H900" stroke="#d2dde9" fill="none" stroke-dasharray="4 5"/><polygon points="0,86 '+line+' 900,86" fill="#cee4fa"/><polyline points="'+line+'" fill="none" stroke="#2363b4" stroke-linejoin="round" stroke-width="2" vector-effect="non-scaling-stroke"/><line id="cursor" y1="0" y2="90" stroke="#ba4719" stroke-width="2" vector-effect="non-scaling-stroke"/>';
 updateMeter();
}
function movieButton(){
 $('moviePlay').innerHTML=film.paused?play:pause;
 $('moviePlay').ariaLabel=film.paused?L('Play','播放'):L('Pause','暂停');
}
film.onplay=()=>{media.pause();movieButton()};
film.onpause=film.onended=movieButton;
$('moviePlay').onclick=film.onclick=()=>{
 if(film.paused){
  if(film.ended||film.currentTime>run.duration-.05)film.currentTime=0;
  film.play().catch(()=>{})
 }else film.pause()
};
$('movieSeek').oninput=()=>jumpFrame(+$('movieSeek').value);
$('zoomFilm').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen();
 else if($('movie').requestFullscreen)$('movie').requestFullscreen();
 else if(film.webkitEnterFullscreen)film.webkitEnterFullscreen();
};
media.addEventListener('play',()=>film.pause());
// Synchronize the pair within each movie. The two routes have distinct time windows.
const pairClips=Array.from(document.querySelectorAll('#pairPlayer video'));
const conditionButtons=Array.from($('pairTabs').children);
const pairSlider=$('pairSeek'),trafficInput=$('showTraffic');
trafficInput.checked=new URLSearchParams(location.search).get('traffic')!=='0';
function loadPairVariant(v){
 const path=trafficInput.checked?v.dataset.traffic:v.dataset.source;
 v.poster=path.replace(/\.mp4$/,'.jpg');
 loadClip(v,path);
}
const pairStart=1.05,pairEnds=[19.55,23.05],contacts=[[5.55],[8.50,12.85]];
let condition=new URLSearchParams(location.search).get('drive')==='town04'?1:0;
let pairPosition=0, pairWantsPlay=false;
function pairClock(t){
 const end=pairEnds[condition];
 pairPosition=Math.min(end-pairStart,Math.max(0,t));
 pairSlider.max=(end-pairStart).toFixed(2);
 pairSlider.value=pairPosition;timerange(pairSlider);
 $('pairTime').textContent=fmt(pairStart+(+pairSlider.value))+' / '+fmt(end)+' s';
 pairSlider.setAttribute('aria-valuetext',$('pairTime').textContent);
}
function pairButton(){
 const v=pairClips[condition];
 $('pairPlay').innerHTML=v.paused?play:pause;
 $('pairPlay').ariaLabel=v.paused?L('Play','播放'):L('Pause','暂停');
}
function pairDescription(){
 const count=condition?13:9;
 $('trafficNote').textContent=trafficInput.checked?
 L('Both views show the same '+count+' simulated vehicles. They were added only to the replay and did not affect the model inputs, paths or scores.',
   '两侧同步显示 '+count+' 辆模拟背景车。车辆仅在回放中加入，未参与模型推理和评分。自车轨迹与原始记录一致。'):
 L('Original traffic conditions. Neither run included background vehicles. The paths, scores and collision times come from the original logs.',
   '当前显示原实验的无车流场景。自车轨迹、得分和碰撞时刻均来自原始闭环日志。');
 $('pairTabs').ariaLabel=L('Route','路线');
 $('pairFull').ariaLabel=L('Toggle full screen','切换全屏');
 pairSlider.ariaLabel=L('Simulation time','仿真时间');
 $('pairScore').textContent=condition?'40.11':'34.56';
 $('pairReason').textContent=condition?
 L('Two guardrail contacts at 8.50 s and 12.85 s. The run timed out at 94.94% completion.','红车在 8.50 秒和 12.85 秒两次碰到护栏，最终超时，完成率为 94.94%。'):
 L('The red car hit the wall at 5.55 s. The run timed out at 53.17% completion.','红车在 5.55 秒撞上墙体，随后停在原地，最终超时，完成率为 53.17%。');
 $('pairProtocol').textContent=condition?
 L('Town04 · v16g_005 · 104.98 m. Full runs lasted 23.05 s (clean) and 90.05 s (attack). These scores include events after the shared interval.','Town04 · v16g_005 · 路线长 104.98 米。原始驾驶用时 23.05 秒，受扰驾驶用时 90.05 秒。全程得分包含回放结束后的事件。'):
 L('Town03 · v16g_006 · 54.85 m. Full runs lasted 19.75 s (clean) and 53.05 s (attack). These scores include events after the shared interval.','Town03 · v16g_006 · 路线长 54.85 米。原始驾驶用时 19.75 秒，受扰驾驶用时 53.05 秒。全程得分包含回放结束后的事件。');
 $('incidentJumps').replaceChildren(...contacts[condition].map((time,i)=>{
  const b=document.createElement('button');b.type='button';
  b.textContent=(condition?L('Contact '+(i+1),['首次接触','二次接触'][i]):L('Impact','查看碰撞'))+' · '+fmt(time)+' s';
  b.onclick=()=>seekPair(time-pairStart);
  b.setAttribute('aria-controls',pairClips[condition].id);
  return b
 }));
 pairButton();
}
function requestPair(v){
 if(v.getAttribute('src')!==v.dataset.clip){
  v.preload='auto';
  v.src=v.dataset.clip;
 }
}
function seekPair(t){
 const v=pairClips[condition];
 pairWantsPlay=false;v.pause();pairClock(t);requestPair(v);
 if(v.readyState)v.currentTime=pairPosition;
}
function playPair(){
 const v=pairClips[condition];
 if(v.ended||pairPosition>=pairEnds[condition]-pairStart){pairClock(0);if(v.readyState)v.currentTime=0}
 pairWantsPlay=true;
 requestPair(v);
 const clip=v.dataset.clip;
 v.play().catch(()=>{if(v===pairClips[condition] && v.dataset.clip===clip){pairWantsPlay=false;pairButton()}});
}
function changeCondition(i,init=false){
 if(!init && i===condition)return;
 const prev=pairClips[condition],resume=!prev.paused||pairWantsPlay;

 condition=i;
 pairClock(0);prev.pause();
 conditionButtons.forEach((b,j)=>{
  pairClips[j].hidden=i!==j;
  b.setAttribute('aria-pressed',i===j);
 });
 const v=pairClips[i];
 if(v.readyState>=1)v.currentTime=pairPosition;
 pairDescription();
 if(resume)playPair();
 if(!init)save();
}
function pairToggle(){
 const v=pairClips[condition];
 if(v.paused){playPair()}else{pairWantsPlay=false;v.pause()}
}
pairClips.forEach((v,i)=>{
 conditionButtons[i].onclick=()=>changeCondition(i);
 v.onclick=pairToggle;
 v.onloadedmetadata=()=>{
  if(i!==condition)return;
  if(pairPosition>0)v.currentTime=pairPosition;
  if(pairWantsPlay && v.paused)playPair();
 };
 v.onpause=v.onplay=v.onended=()=>{
  if(i===condition&&v.readyState>=1){pairWantsPlay=!v.paused;pairButton()}
 };
 v.onseeked=v.ontimeupdate=()=>{
  if(i===condition&&v.readyState>=1&&!v.seeking)pairClock(v.currentTime);
 };
 if(v.requestVideoFrameCallback){
  const tickPair=(_,f)=>{
   if(i===condition&&!v.paused&&!v.seeking)pairClock(f.mediaTime);
   v.requestVideoFrameCallback(tickPair);
  };
  v.requestVideoFrameCallback(tickPair);
 }
 loadPairVariant(v);
});
trafficInput.onchange=()=>{
 const activeClip=pairClips[condition];
 const resume=!activeClip.paused||pairWantsPlay;
 const t=pairPosition;
 pairClips.forEach(loadPairVariant);
 pairClock(t);pairWantsPlay=resume;
 pairDescription();save();
};
$('pairPlay').onclick=pairToggle;
pairSlider.oninput=()=>seekPair(+pairSlider.value);
$('pairFull').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen();
 else if($('pairPlayer').requestFullscreen)$('pairPlayer').requestFullscreen();
 else pairClips[condition].webkitEnterFullscreen?.();
};
changeCondition(condition,true);
function language(){
 document.documentElement.lang=cn?'zh':'en';$('language').textContent=cn?'EN':'中文';
 document.querySelectorAll('[data-cn]').forEach(el=>{el.dataset.en??=el.textContent;el.textContent=cn?el.dataset.cn:el.dataset.en});
 tabs();render();video();playing();pairDescription()
}
$('language').onclick=()=>{cn=!cn;language();save()};
window.addEventListener('scroll',()=>{$('progress').style.width=(100*scrollY/(document.documentElement.scrollHeight-innerHeight))+'%'},{passive:true});
locationState();language();

// The recorded approach and the offline prediction have distinct playback intervals.
const roadClips = Array.from(document.querySelectorAll('#road video'));
for (const player of [media, film, ...roadClips, ...pairClips]) {
 player.addEventListener('play', () => {
  for (const other of [media, film, ...roadClips, ...pairClips]) if (other !== player && !other.paused) other.pause();
 });
}
for (const clip of roadClips) {
 const jump = document.querySelector('[aria-controls="' + clip.id + '"]');
 loadClip(clip, clip.dataset.source);
 function showPrediction() {
  clip.currentTime = Number(jump.dataset.at);
  clip.play().catch(() => {});
 }
 jump.addEventListener('click', () => {
  if (clip.readyState >= 1) showPrediction();
  else {
   clip.addEventListener('loadedmetadata', showPrediction, {once:true});
   clip.preload='auto';
  }
 });
}
