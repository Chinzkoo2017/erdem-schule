const $=s=>document.querySelector(s),header=$('header'),menu=$('#menu'),lang=$('#lang'),options=$('#options'),motion=$('#motion'),sky=$('.sky'),copy=$('.copy'),cv=$('#air'),ctx=cv.getContext('2d')
let german=false,paused=matchMedia('(prefers-reduced-motion:reduce)').matches,w,h,mobile,t=0,mx=0,my=0,px=0,py=0
const title=$('h1').innerHTML
function labels(){
 motion.textContent=paused?'▶':'Ⅱ'
 motion.setAttribute('aria-label',german?(paused?'Animation starten':'Animation anhalten'):(paused?'Хөдөлгөөн эхлүүлэх':'Хөдөлгөөн зогсоох'))
 menu.setAttribute('aria-label',german?'Menü':'Цэс')
 $('#email').href='mailto:info@erdem-schule.de?subject='+encodeURIComponent(german?'Anmeldung':'Сурагчийн бүртгэл')+'&body='+encodeURIComponent(german?'Name des Kindes: \nAlter: ':'Хүүхдийн нэр: \nНас: ')
}
labels()
document.addEventListener('click',e=>{
 const open=e.target===menu&&!header.classList.contains('open')
 header.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);menu.textContent=open?'×':'☰'
 options.hidden=!(lang.contains(e.target)&&options.hidden)
 lang.setAttribute('aria-expanded',String(!options.hidden))
 if(options.contains(e.target)&&e.target.lang){
 german=e.target.lang==='de';document.documentElement.lang=german?'de':'mn'
 $('#lang span').textContent=german?'DE':'MN'
 document.querySelectorAll('[data-de]').forEach(a=>{a.dataset.mn??=a.textContent;a.textContent=german?a.dataset.de:a.dataset.mn})
 $('h1').innerHTML=german?'Sprache. <br>Kultur.<br><em>Bildung.</em>':title
 labels();buildBook();navFlag=waveFlag($("#languageFlag"),german);draw()
 }
})

motion.onclick=()=>{paused=!paused;labels();draw();scheduleFrame()}
function resize(){
 w=cv.parentElement.clientWidth;h=cv.parentElement.clientHeight;mobile=matchMedia('(max-aspect-ratio:11/10),(max-width:780px)').matches
 let d=Math.min(devicePixelRatio,2);cv.width=w*d;cv.height=h*d;cv.style.width=w+'px';cv.style.height=h+'px';ctx.setTransform(d,0,0,d,0,0);draw()
}
onpointermove=e=>{mx=e.clientX/w-.5;my=e.clientY/h-.5}
addEventListener('touchmove',e=>{mx=e.touches[0].clientX/w-.5;my=e.touches[0].clientY/h-.5},{passive:true})
onscroll=()=>{header.classList.toggle('fixed',scrollY>35);if(paused)draw()}
const {cos,sin,PI}=Math
// Perspective projection of extruded glyphs and a faceted wooden pencil
function model(x,y,scale,roll,yaw,pitch,type,color){
 const faces=[]
 function point([a,b,c]){
 let u=a*cos(yaw)+c*sin(yaw),v=c*cos(yaw)-a*sin(yaw),j=b*cos(pitch)-v*sin(pitch),z=b*sin(pitch)+v*cos(pitch),f=scale*6/(6-z)
 return [x+f*(u*cos(roll)-j*sin(roll)),y+f*(u*sin(roll)+j*cos(roll)),z]
 }
 function face(vertices,base,light){
 let p=vertices.map(point)
 faces.push({p,z:p.reduce((s,v)=>s+v[2],0)/p.length,fill:'rgb('+base.map(k=>Math.round(k*light)).join(',')+')'})
 }
 if(type==='pencil'){
 let rings=[[-1.45,0,[39,48,70]],[-1.34,.04,[255,209,146]],[-1.02,.148,[255,166,19]],[.78,.148,[191,208,225]],[.84,.16,[152,171,193]],[.99,.16,[224,235,245]],[1.04,.15,[250,86,75]],[1.27,.15,[235,77,66]],[1.32,.11,[248,104,89]],[1.33,0]]
 let at=(i,k)=>[rings[i][0],rings[i][1]*cos(k*PI/6),rings[i][1]*sin(k*PI/6)]
 for(let i=0;i<rings.length-1;i++)for(let k=0;k<12;k++)face([at(i,k),at(i,k+1),at(i+1,k+1),at(i+1,k)],rings[i][2],.85+.28*sin((k+.5)*PI/6+pitch-.9))
 }else{
 ctx.font='1000 '+scale+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle'
 for(let i=-12;i<=12;i++){
 let z=i/105,a=point([0,0,z]),b=point([1,0,z]),c=point([0,1,z])
 ctx.save();ctx.transform((b[0]-a[0])/scale,(b[1]-a[1])/scale,(c[0]-a[0])/scale,(c[1]-a[1])/scale,a[0],a[1])
 let grad=ctx.createLinearGradient(0,-scale*.35,0,scale*.35)
 for(let n of [0,1])grad.addColorStop(n,'rgb('+color.map(v=>Math.round(v*(i===12?1.12-n*.21:.78-n*.22))).join(',')+')')
 ctx.fillStyle=grad;ctx.fillText(type,0,0);ctx.restore()
 }
 }
 faces.sort((a,b)=>a.z-b.z).forEach(({p,fill})=>{ctx.beginPath();p.forEach(v=>ctx.lineTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=ctx.strokeStyle=fill;ctx.lineWidth=.6;ctx.fill();ctx.stroke()})
}
const volume=$('#volume'),stage=$('#stage'),home=$('#home'),world=$('#world'),diorama=$('#diorama'),choices=$('#choices'),tabs=$('#tabs'),again=$('#again'),hint=$('.scroll')
const layers=[$('.kids'),$('.foal'),$('.ger')]
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>.5-.5*cos(PI*clamp(x))
let navFlag=waveFlag($('#languageFlag')),mastFlag=waveFlag($('#flag'))
const angle=$('#angle')
let puppet,renderObject,drag
function prepareModel(tryGPU=true){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=innerWidth<700?384:620
 const gpu=tryGPU&&window.createRenderer?.(canvas)
 // A canvas with a WebGL context cannot switch to 2D.
 if(!gpu&&tryGPU)return prepareModel(false)
 puppet=canvas
 renderObject=theatre(canvas,gpu)
 if(gpu)canvas.addEventListener('webglcontextlost',()=>{
  prepareModel(false)
  canvas.replaceWith(puppet)
  lastModel=-1
  draw()
 },{once:true})
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  canvas.setPointerCapture(e.pointerId)
  drag={x:e.clientX,angle:Number(angle.value)}
 }
 canvas.onlostpointercapture=()=>{drag=null}
 canvas.onpointermove=e=>{
  if(!drag||!canvas.hasPointerCapture(e.pointerId))return
  const degrees=drag.angle+(e.clientX-drag.x)*360/canvas.clientWidth
  angle.value=((degrees+180)%360+360)%360-180
  angle.oninput()
 }
}
angle.oninput=()=>{lastModel=-1;draw()}
const topics=[...document.querySelectorAll('summary')]
const stops=[.91,1.56,2.21,2.86]
let leaves=[],holders=[],active=-1,lastModel=-1,lastTime=-1,bookOpen=false
function jump(i){
 const length=home.offsetHeight-cv.parentElement.offsetHeight
 window.scrollTo({top:i<0?0:stops[i]*length/3.4,behavior:paused?'instant':'smooth'})
}
function buildBook(){
 const cover='<img class="seal" alt="" src="../images/logo.jpg">Эрдэм сургууль<small>ERDEM SCHULE<br>2012 – 2027</small>'
 let spreads=topics.map((el,i)=>['<div class="modelHost"></div>','<span class="kicker">'+(german?'Kursangebot':'Хөтөлбөр')+'</span><b>'+el.textContent+'</b><div class="lesson">'+el.nextElementSibling.textContent+'</div>'])
 leaves=[];volume.replaceChildren();tabs.replaceChildren();active=-1
 for(let i=0;i<5;i++){
  const leaf=document.createElement('div')
  leaf.className='leaf'
  leaf.innerHTML='<div class="side '+(i===0?'cover':'')+'">'+(i===0?cover:spreads[i-1][1])+'</div><div class="side back '+(i===4?'cover':'')+'">'+(i===4?cover:spreads[i][0])+'</div>'
  volume.append(leaf);leaves.push(leaf)
 }
 holders=[...document.querySelectorAll('.modelHost')]
 const names=german?['Sprache','Tanz','Musik','Sport']:['Хэл','Бүжиг','Хөгжим','Спорт']
 topics.forEach((topic,i)=>{
  let b=document.createElement('button');b.textContent=names[i];b.onclick=()=>jump(i);b.setAttribute('aria-label',topic.textContent);tabs.append(b)
  let d=topic.parentElement,visit=d.querySelector('.visit')||document.createElement('button')
  visit.className='visit';visit.textContent=german?'In 3D ansehen':'3D загварыг үзэх';visit.onclick=()=>jump(i);d.append(visit)
 })
 $('#close').setAttribute('aria-label',german?'Buch schließen':'Ном хаах')
}
buildBook()
for(let button of [again,hint,$('#discover')])button.onclick=e=>{e.preventDefault();jump(0)}
$('#close').onclick=()=>jump(-1)
addEventListener('keydown',e=>{
 if(header.classList.contains('open')||!options.hidden){
  if(e.key==='Escape'){
   const trigger=options.hidden?menu:lang
   document.body.click()
   trigger.focus()
  }
  return
 }
 if(!bookOpen||scrollY>=home.offsetHeight-h/2||e.altKey||e.ctrlKey||e.metaKey||e.target===angle&&e.key!=='Escape')return
 if(e.key==='ArrowRight')jump(Math.min(active+1,3))
 if(e.key==='ArrowLeft')jump(active-1)
 if(e.key==='Escape')jump(-1)
})
function animateBook(q){
 if(paused)q=q<.3?0:stops[Math.min(3,Math.max(0,Math.round((q-.91)/.65)))]
 const show=ease((q-.11)/.34)*(1-ease((q-3.10)/.30))
 const spread=ease((q-.28)/.51)+ease((q-1.11)/.32)+ease((q-1.76)/.32)+ease((q-2.41)/.32)
 bookOpen=show>.52
 stage.style.opacity=show;stage.style.visibility=show?'visible':'hidden'
 choices.hidden=!bookOpen;again.hidden=hint.hidden=bookOpen
 sky.style.filter=show?'blur('+show*4+'px)':'none'
 world.style.opacity=1-ease(q/.46)
 copy.style.transform='translateY('+(-ease(q/.41)*10)+'vh)';copy.style.opacity=1-ease(q/.35);copy.inert=q>.31
 stage.classList.toggle('interactive',bookOpen)
 if(!show)return
 if(!puppet)prepareModel()
 const tilt=paused?0:sin(t*.72)*1.25
 volume.style.transform='scale('+(.84+.16*show)+') rotateX('+(6+py*7+tilt)+'deg) rotateY('+(-21+21*ease(q/.78)+px*9)+'deg) rotateZ('+(-1.6+tilt)+'deg) translateX('+(-25*(1-clamp(spread)))+'%)'
 leaves.forEach((leaf,i)=>{
  const f=clamp(spread-i)
  leaf.style.transform='translateZ('+((f>.5?i:4-i)*1.5)+'px) rotateY('+(-f*177-(1-f)*(4-i)*.95)+'deg)'
 })
 let current=Math.max(0,Math.round(spread)-1)
 if(active!==current){
  if(active!==-1)angle.value=0
  active=current
  $('#lessonText').textContent=topics[current].textContent+'. '+topics[current].nextElementSibling.textContent
  ;[...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)))
  holders[current].append(puppet)
 }
 const lift=ease((.51-Math.abs(spread-1-current))/.40)
 puppet.style.transform='translateY('+(1-lift)*22+'%) scale('+(.56+.44*lift)+')'
 puppet.style.opacity=lift
 if(lift>.01&&(lastModel!==current||t-lastTime>.032)){
  renderObject(current,t+1.22,px,Number(angle.value)*PI/180);lastModel=current;lastTime=t
 }
}
function draw(){
 const q=3.4*clamp(scrollY/Math.max(1,home.offsetHeight-h))
 if(!paused&&!drag){px+=(mx-px)*.082;py+=(my-py)*.082}
 animateBook(q)
 navFlag(t)
 if(q>.5){cv.style.visibility='hidden';return}
 cv.style.visibility='visible'
 mastFlag(t)
 let s=Math.min(w,h*1.9)
 let yaw=px*13+2.7*sin(t*.73),pitch=py*-9+1.25*sin(t*1.31)
 sky.style.transform='translate('+px*.68+'%,'+py*.84+'%)'
 diorama.style.transform='translateY('+(1.45*sin(t*1.42)+q*8)+'%) rotateY('+yaw+'deg) rotateX('+pitch+'deg) rotateZ('+(.86*sin(t*.81)-1.9)+'deg) scale('+(1+q*.5)+')'
 for(let i=0;i<3;i++){
  const depth=[.075,.046,.012][i]*diorama.clientWidth
  layers[i].style.transform='translateZ('+depth+'px) scale('+(1-depth/1600)+')'
 }
 ctx.clearRect(0,0,w,h)
 cv.style.opacity=1-ease(q/.32)
 let objects=mobile?[[.116,.57,.093,'А',[253,93,30],-.3],[.91,.73,.081,'Ө',[36,123,238],.28],[.28,.526,.072,'pencil',[],-.72]]:[[.431,.321,.043,'А',[255,99,36],-.28],[.93,.781,.04,'Ө',[255,167,17],.33],[.554,.227,.039,'pencil',[],-.75],[.493,.847,.037,'Б',[40,119,231],-.23]]
 objects.forEach(([a,b,r,type,color,angle],i)=>{
  if(h<=540&&w>h)return
  if(mobile&&h<675&&type==='pencil')return
  let phase=t+i*2,depth=1+q*(1+i*.36)
  let x=w*(a+(a-.6)*(depth-1)*.52+px*.032),y=h*(b+(b-.5)*(depth-1)*.6+py*.025)+sin(phase)*s*.018
  model(x,y,s*r*depth,angle+.31*sin(phase)+q*(i%2?1:-1),.85*cos(phase*1.4)+q*6,.24*sin(phase)+q*2,type,color)
 })
}
onresize=resize;resize();onscroll()
let last=0,frameId=0
function scheduleFrame(){
 if(!paused&&!document.hidden&&!frameId)frameId=requestAnimationFrame(frame)
}
document.addEventListener('visibilitychange',scheduleFrame)
function frame(now){
 frameId=0
 if(!paused&&now-last>=16){
  t+=Math.min(.08,(now-last)/1000);last=now
  if(scrollY<home.offsetHeight)draw()
  else navFlag(t)
 }
 scheduleFrame()
}
scheduleFrame()
function openChapter(){
 const page=['#language','#dance','#music','#sport'].indexOf(location.hash)
 if(page>=0)jump(page)
}
addEventListener('hashchange',openChapter)
addEventListener('load',openChapter)
