// Miniature theatre. Right-handed world, y up, camera on positive Z.
// A depth buffer makes the articulated models usable even without a GPU.
function theatre(canvas,gpu){
 const {PI,sin,cos,sqrt,abs,pow,max,min}=Math,T=2*PI
 const context=!gpu&&canvas.getContext('2d',{alpha:true})
 const side=canvas.width,bitmap=context&&context.createImageData(side,side)
 const pixels=context&&new Uint32Array(bitmap.data.buffer),depth=context&&new Float32Array(side*side)
 const gold=0xffbc38,brass=0xc2731a,ice=0x44e7ed,blue=0x1457bb,navy=0x102e6c,red=0xe52539,skin=0xffb276,black=0x21182b,ivory=0xffefcd
 let root,clock,index=-1,act
 function group(parent,x=0,y=0,z=0){
  let g={x,y,z,rx:0,ry:0,rz:0,size:1,children:[]}
  if(parent)parent.children.push(g)
  return g
 }
 const norm=(x,y,z)=>{let l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l]}
 function surface(g,c,nu,nv,fn,gloss=0){
  const verts=[],tri=[]
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
   let u=i/nu,v=j/nv,du=.0001,dv=.0001
   let a=fn(u,v),b=fn(u+du,v),d=fn(u-du,v),e=fn(u,v+dv),f=fn(u,v-dv)
   let x=b[0]-d[0],y=b[1]-d[1],z=b[2]-d[2],X=e[0]-f[0],Y=e[1]-f[1],Z=e[2]-f[2]
   verts.push(...a,...norm(y*Z-z*Y,z*X-x*Z,x*Y-y*X))
   // Software uses float offsets, WebGL uses vertex indices.
   const stride=gpu?1:6
   let k=stride*(j*(nu+1)+i),l=k-stride*(nu+1)
   if(i&&j)tri.push(l-stride,l,k,k,k-stride,l-stride)
  }
  g.children.push({v:new Float32Array(verts),t:new Uint32Array(tri),screen:!gpu&&new Float32Array(verts.length),r:c>>16,b:c&255,g:c>>8&255,gloss:gloss||(c===gold?.68:.09)})
 }
 function ball(g,c,x,y,z,w,h=w,d=w,n=16,spec=0){
  let o=group(g,x,y,z)
  surface(o,c,n,Math.ceil(n*.68),(u,v)=>{let a=T*u,b=(v-.5)*3.1414;return [w*sin(a)*cos(b),h*sin(b),d*cos(a)*cos(b)]},spec)
  return o
 }
 function lathe(g,c,y,end,w,r=w,d=1,n=32,fold=0){
  let o=group(g)
  surface(o,c,n,2,(u,v)=>{let a=u*T,s=(w+v*(r-w))*(1+fold*cos(a*12));return [sin(a)*s,y+v*(end-y),cos(a)*s*d]})
  return o
 }
 function beam(g,c,a,b,r,r2=r,n=12){
  let [x,y,z]=b.map((p,i)=>p-a[i]),l=Math.hypot(x,y,z)
  let o=group(g,...a);o.rz=Math.atan2(-x,y);o.rx=Math.asin(z/l)
  lathe(o,c,0,l,r,r2,1,n);return o
 }
 function ring(g,c,x,y,z,r,h,wire,n=32){
  let o=group(g,x,y,z)
  surface(o,c,n,8,(u,v)=>[sin(T*u)*(r+wire*cos(T*v)),cos(T*u)*(h+wire*cos(T*v)),wire*sin(T*v)])
  return o
 }
 function curve(g,c,fn,w,n=10){
  for(let i=0;i<n;i++)beam(g,c,fn(i/n),fn((i+1)/n),w,w,7)
 }
 function box(g,c,x,y,z,a,b,d){
  const o=group(g,x,y,z)
  for(let i=0;i<3;i++)for(let k of [-1,1]){
   const wh=[a,b,d];surface(o,c,1,1,(u,v)=>{let p=[0,0,0];p[i]=k*wh[i];p[(i+1)%3]=wh[(i+1)%3]*(2*u-1);p[(i+2)%3]=wh[(i+2)%3]*(2*v-1);return p})
  }
  return o
 }
 function matrix(o,m){
  let a=cos(o.rx),b=sin(o.rx),c=cos(o.ry),d=sin(o.ry),e=cos(o.rz),f=sin(o.rz)
  let p=[e*c-f*b*d,-f*a,e*d+f*b*c,o.x,f*c+e*b*d,e*a,f*d-e*b*c,o.y,-a*d,b,a*c,o.z]
  let out=[]
  for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)out[i+j]=(m[i]*p[j]+m[i+1]*p[j+4]+m[i+2]*p[j+8])*(j===3?1:o.size)+(j===3?m[i+3]:0)
  return out
 }
 function triangle(s,a,b,c){
  const x=s[a],y=s[a+1],dx=s[b]-x,dy=s[b+1]-y,ex=s[c]-x,ey=s[c+1]-y,det=dx*ey-dy*ex
  if(abs(det)<.001)return
  const x0=max(0,Math.ceil(min(x,x+dx,x+ex))),x1=min(side-1,Math.floor(max(x,x+dx,x+ex))),y0=max(0,Math.ceil(min(y,y+dy,y+ey))),y1=min(side-1,Math.floor(max(y,y+dy,y+ey)))
  const us=ey/det,vs=-dy/det
  for(let j=y0;j<=y1;j++){
   let u=(x0-x)*us-(j-y)*ex/det,v=(x0-x)*vs+(j-y)*dx/det
   for(let i=x0;i<=x1;i++,u+=us,v+=vs){
    let w=1-u-v
    if(u<-.00001||v<-.00001||w<-.00001)continue
    let z=w*s[a+2]+u*s[b+2]+v*s[c+2],pos=j*side+i
    if(z<=depth[pos])continue
    depth[pos]=z
    pixels[pos]=0xff000000|(w*s[a+3]+u*s[b+3]+v*s[c+3])|((w*s[a+4]+u*s[b+4]+v*s[c+4])<<8)|((w*s[a+5]+u*s[b+5]+v*s[c+5])<<16)
   }
  }
 }
 function paint(node,m,scale){
  if(node.children){
   let mat=matrix(node,m)
   for(let obj of node.children)paint(obj,mat,scale*node.size)
   return
  }
  if(gpu)return gpu.draw(node,m)
  let v=node.v,s=node.screen
  for(let i=0;i<v.length;i+=6){
   let x=v[i],y=v[i+1],z=v[i+2],X=v[i+3],Y=v[i+4],Z=v[i+5]
   const depthZ=m[8]*x+m[9]*y+m[10]*z+m[11],f=side*2.08/(11-depthZ)
   s[i]=side*.5+(m[0]*x+m[1]*y+m[2]*z+m[3])*f
   s[i+1]=side*.5-(m[4]*x+m[5]*y+m[6]*z+m[7])*f
   s[i+2]=depthZ
   let nx=(m[0]*X+m[1]*Y+m[2]*Z)/scale,ny=(m[4]*X+m[5]*Y+m[6]*Z)/scale,nz=(m[8]*X+m[9]*Y+m[10]*Z)/scale
   if(nz<0){nx=-nx;ny=-ny;nz=-nz}
   let key=max(0,-.52*nx+.66*ny+.54*nz),rim=max(0,.8*nx+.5*ny-.3*nz)
   const light=.56+.57*key+.07*ny+.3*rim
   let shine=pow(max(0,-.29*nx+.37*ny+.882*nz),26)*node.gloss*230+pow(1-min(1,nz),3)*25
   s[i+3]=min(255,node.r*light+shine+5);s[i+4]=min(255,node.g*light+shine);s[i+5]=min(255,node.b*(.9*light+.11)+shine+5)
  }
  const t=node.t;for(let i=0;i<t.length;i+=3)triangle(s,t[i],t[i+1],t[i+2])
 }
 function dancer(){
  let waist=group(root,0,-.36),chest=group(waist),head=group(chest,0,1.56)
  let arms=[],eyes=[],braids=[],feet=[]
  // Panelled silk deel with an embroidered crossing collar, hem and belt.
  for(let [a,b,r1,r2,c] of [[-1.54,-1.47,1.06,1.04,gold],[-1.47,-1.32,1.04,.98,navy],[-1.32,-1.27,.98,.955,gold],[-1.27,-1.2,.955,.92,ice],[-1.2,-.77,.92,.72,red],[-.77,-.32,.72,.47,red],[-.32,0,.47,.3,red]])
   lathe(waist,c,a,b,r1,r2,.82,96,.058)
  for(let j=0;j<12;j++){
   let p=j*PI/6
   let jewel=group(waist,.925*sin(p),-1.06,.76*cos(p));jewel.ry=p
   ball(jewel,gold,0,0,0,.046,.09,.04,8).rx=-.35
   ball(jewel,ice,0,.112,-.05,.026,.026,.026,8)
  }
  for(let k of [-1,1]){
   let foot=group(root,k*.25,-1.98,.33);feet.push(foot)
   ball(foot,navy,0,-.03,0,.175,.13,.33)
   ball(foot,gold,0,.015,.25,.115,.06,.10)
  }
  lathe(chest,red,-.04,.65,.31,.445,.76)
  ball(chest,red,0,.65,0,.45,.25,.338)
  lathe(chest,blue,-.045,.16,.34,.36,.83)
  for(let y of [-.04,.15])lathe(chest,gold,y,y+.036,.366,.366,.84)
  ball(chest,gold,0,.066,.307,.13,.107,.04)
  ball(chest,ice,0,.066,.34,.077,.066,.03)
  lathe(chest,skin,.79,1.13,.18,.155)
  lathe(chest,navy,.78,.97,.234,.205)
  lathe(chest,gold,.935,.97,.211,.21)
  curve(chest,gold,u=>[-.12+u*.48,.86-u*.44,.205+.14*sin(PI*u*.99)],.027)
  for(let k=0;k<3;k++)ball(chest,gold,.03+k*.093,.62-k*.079,.342-k*.02,.035)
  // Rounded head, individual brows, lashes, cheeks, braids and silver coral jewellery.
  ball(head,skin,0,0,0,.59,.56,.52,40)
  ball(head,black,0,.134,-.126,.645,.62,.56,36)
  for(let k of [-1,1]){
   ball(head,skin,k*.574,-.04,0,.09,.124,.082)
   let eye=group(head,k*.216,-.047,.488);eyes.push(eye)
   eye.ry=.29*k
   ball(eye,0x361c1d,0,0,0,.083,.101,.036,16,.22)
   ball(eye,black,0,.017,.024,.062,.074,.022)
   ball(eye,0xffffff,-.021,.045,.045,.024)
   ball(eye,0xffffff,.025,-.023,.043,.009)
   curve(eye,black,u=>[k*(u*.19-.075),.055+.036*sin(PI*u)+.021*u,.015],.012,6)
   curve(head,black,u=>[k*(.125+.18*u),.135+.037*sin(PI*u)-.015*u,.49-.089*u],.014,8)
   ball(head,0xf48662,k*.331,-.151,.41,.091,.04,.019).ry=k*.56
   let locks=ball(head,black,k*.342,.388,.292,.355,.157,.175,24);locks.rz=-k*.46
   ball(head,black,k*.535,.19,.108,.103,.25,.174).rz=k*.26
   let braid=group(head,k*.551,.05,-.135);braids.push(braid)
   for(let j=0;j<8;j++){
    ball(braid,black,k*.02*(j%2?1:-1),-j*.128,0,.09,.133,.093,10).rz=.45*(j%2?1:-1)
    if(j%2===1)ball(braid,gold,0,-j*.128,.08,.037,.04,.024,8)
   }
   lathe(braid,gold,-1.08,-1,.064,.08,1,12)
   ball(braid,red,0,-1.17,0,.067,.14,.067,10)
   for(let j=0;j<6;j++)ball(head,j===5?ice:j%2?gold:ivory,k*.591,-.1-.061*j,.125,j===5?.063:.037,.044,.04,10)
   // Upper arm, elbow, flowing cuff, articulated wrist and hand
   let shoulder=group(chest,k*.39,.69,0),elbow=group(shoulder,0,-.535),hand=group(elbow,0,-.64)
   arms.push({k,shoulder,elbow,hand})
   ball(shoulder,red,0,0,0,.207,.19,.2)
   lathe(shoulder,red,-.545,0,.147,.205,1,20)
   lathe(shoulder,gold,-.15,-.114,.199,.204,1,20)
   ball(elbow,red,0,0,0,.152)
   lathe(elbow,red,-.41,0,.195,.149,1,20)
   lathe(elbow,gold,-.45,-.41,.2,.2,1,20)
   lathe(elbow,navy,-.64,-.45,.224,.2,1,20)
   lathe(elbow,ice,-.56,-.535,.218,.218,1,20)
   lathe(elbow,gold,-.665,-.62,.224,.225,1,20)
   ball(elbow,navy,0,-.65,0,.223,.029,.223)
   ball(hand,skin,0,-.105,0,.091,.154,.067)
   for(let j=0;j<4;j++)ball(hand,skin,k*(j-1.5)*.039,-.225,.008,.024,.073+.022*sin(j*1.35),.029,9)
   ball(hand,skin,-k*.087,-.137,.031,.034,.084,.044,10).rz=-k*.48
  }
  ball(head,skin,0,-.121,.515,.047,.034,.027)
  curve(head,0x982333,u=>[(u-.5)*.214,-.248-.04*sin(PI*u),.462-.011*sin(PI*u)],.016,10)
  // Traditional raised hat with gold finial and turquoise setting.
  lathe(head,navy,.43,.586,.605,.535,.95,40)
  lathe(head,red,.58,.857,.518,.11,.95,40)
  for(let y of [.431,.567])lathe(head,gold,y,y+.035,y>.5?.56:.609,y>.5?.548:.6,.96,40)
  for(let i=0;i<16;i++){
   let a=i*T/16
   beam(head,gold,[.528*sin(a),.58,.5*cos(a)],[.095*sin(a),.866,.091*cos(a)],.011,.011,6)
   ball(head,i%2?ice:gold,.57*sin(a),.515,.55*cos(a),.036,.047,.036,8)
  }
  ball(head,gold,0,.472,.578,.119,.135,.044)
  ball(head,ice,0,.47,.62,.073,.093,.028)
  ball(head,gold,0,.879,0,.107,.089,.107)
  ball(head,red,0,.994,0,.069,.083,.069)
  return (t,p)=>{
   let beat=t*2.9,s=sin(beat),sway=sin(beat/2),spin=clamp((t%9-6.1)/2.1)
   root.ry=.39*sway+.52*p+T*(spin*spin*(3-2*spin))
   root.rx=.04;root.size=.985
   waist.x=.105*s;waist.y=-.36+.056*cos(beat*2)
   waist.ry=.17*sin(beat-.4);waist.rz=.065*sway
   chest.rz=.105*s;chest.ry=-.26*sin(beat-.34)
   head.rz=-.162*s;head.ry=.27*sin(beat+.91);head.rx=.075*sin(beat*2)-.08
   for(let i=0;i<2;i++){
    const {k,shoulder,elbow,hand}=arms[i]
    shoulder.rz=k*(1.29+.74*k*sin(beat*.5)+.12*cos(beat*2));shoulder.rx=-.2+.22*s*k
    elbow.rz=k*(.43+.4*cos(beat*.5+.7*k));elbow.rx=-.32-.28*sin(beat+.8*k)
    hand.rz=k*(.23+.6*sin(beat*1.5+k));hand.rx=.45*sin(beat+k)
    braids[i].rz=.22*sin(beat-.55)+k*.11;braids[i].rx=.2+.11*sway
    feet[i].z=.24+.28*k*s;feet[i].y=-2+.142*max(0,k*cos(beat));feet[i].ry=k*.36
    eyes[i].rx=1.38*pow(max(0,cos(1.7*t)),90)
   }
  }
 }
 function alphabet(){
  let blocks=[]
  for(let i=0;i<3;i++){
   let c=[red,blue,0x098575][i],o=group(root,(i-1)*1.57,0,0);blocks.push(o)
   box(o,0xd18c45,0,0,0,.7,.7,.7)
   for(let j=0;j<4;j++){
    let panel=group(o);panel.ry=j*PI/2
    box(panel,ivory,0,0,.697,.664,.664,.015)
    let line=(x,y,X,Y,r=.065)=>{beam(panel,c,[x,y,.738],[X,Y,.738],r);ball(panel,c,x,y,.738,r,r,r,9);ball(panel,c,X,Y,.738,r,r,r,9)}
    for(let k of [-1,1]){line(-.589,k*.589,.589,k*.589,.033);line(k*.589,-.589,k*.589,.589,.033)}
    let letter=(i+j)%3
    if(!letter){
     line(-.319,-.39,0,.39);line(0,.39,.319,-.39);line(-.221,-.13,.221,-.13)
    }else if(letter===1){
     line(-.259,-.39,-.259,.39);line(-.259,.39,.259,.39);line(-.259,.037,.081,.037);line(-.259,-.39,.081,-.39)
     curve(panel,c,u=>[.081+.22*sin(u*PI),-.176+.214*cos(u*PI),.738],.065,16)
    }else{
     ring(panel,c,0,0,.738,.301,.391,.065);line(-.29,0,.29,0)
    }
   }
  }
  let pencil=group(root);pencil.rz=-1.24
  lathe(pencil,0xf89a0e,-1.13,1.15,.151,.151,1,7)
  lathe(pencil,ivory,-1.59,-1.13,.03,.151,1,12)
  lathe(pencil,black,-1.72,-1.59,.004,.03,1,12)
  lathe(pencil,0xb7d3de,1.15,1.4,.155,.155,1,20)
  lathe(pencil,red,1.4,1.62,.147,.147,1,20);ball(pencil,red,0,1.62,0,.147,.08,.147)
  return (t,p)=>{
   root.rx=.21;root.ry=.17*sin(t)+p*.42;root.size=.925
   for(let i=0;i<3;i++){
    let o=blocks[i];o.y=-.43+.195*sin(t*2+i*1.9);o.ry=.155*sin(t*1.4+i);o.rz=.048*cos(t*2+i)
   }
   pencil.y=1.18+.15*sin(t*2.15);pencil.ry=t*1.8;pencil.rz=-1.33+.14*sin(t);pencil.rx=.2*cos(t)
  }
 }
 function music(){
  const guitars=[]
  for(let j=0;j<2;j++){
   let o=group(root,j?1.18:-.86,j?-.43:.02,j?.3:0);guitars.push(o);o.size=j?.69:1
   const wood=j?0x9d3516:0xaa491f,top=j?0xf08b46:0xf9ae4a
   // Hourglass soundboard, bound sides and a recessed sound hole.
   function body(u,r,z){let a=T*u,y=cos(a);return [r*sin(a)*(.894-.294*Math.exp(-32*(y-.173)**2)-.197*y),-1.026+r*1.12*y,z]}
   surface(o,wood,76,1,(u,v)=>body(u,1,v*.42-.21))
   for(let s of [-1,1]){
    surface(o,ivory,76,1,(u,v)=>body(u,.958+.042*v,.215*s))
    surface(o,s===1?top:wood,76,1,(u,v)=>body(u,.964*v,s*.215))
   }
   ball(o,black,0,-.685,.221,.267,.267,.015,32)
   for(let r of [.266,.307,.33])ring(o,r===.307?ivory:wood,0,-.685,.232,r,r,.013,46)
   box(o,wood,0,1,.057,.132,1.056,.145)
   box(o,0x41232a,0,.58,.235,.159,.936,.033)
   box(o,wood,0,1.79,.075,.208,.328,.13)
   box(o,ivory,0,1.49,.253,.164,.035,.034)
   box(o,0x522328,0,-1.44,.233,.357,.079,.044)
   box(o,ivory,0,-1.418,.272,.181,.024,.02)
   for(let i=0;i<14;i++){
    let y=-.34+i*.074+i*i*.005
    box(o,0xdec89a,0,y,.27,.156,.009,.009)
    if(i===2||i===6||i===10)ball(o,ivory,0,y+.06,.273,.026)
   }
   for(let s of [-1,1])for(let i=0;i<(j?2:3);i++){
    let y=1.606+i*(j?.345:.192)
    beam(o,gold,[s*.11,y,.163],[s*.276,y,.163],.028)
    ball(o,ivory,s*.277,y,.161,.051,.07,.042)
    beam(o,ivory,[s*.044*(i+.48),-1.431,.298],[s*.044*(i+.48),1.505,.298],.007,.007,6)
    beam(o,gold,[s*.044*(i+.48),1.505,.298],[s*.105,y,.235],.009)
   }
  }
  return (t,p)=>{
   root.size=.95
   guitars.forEach((g,i)=>{g.rz=(i?-1:1)*(.228+.088*sin(t*1.65+i));g.ry=sin(t*1.44+i)*.51+p*.52;g.y=(i?-.438:.04)+sin(t*2+i)*.115})
  }
 }
 function sport(){
  const orange=group(root,-.83,0,-.34),volley=group(root,1.055,0,.58)
  ball(orange,0xff721d,0,0,0,1.32,1.32,1.32,52)
  for(let a of [0,PI/2])ring(orange,black,0,0,0,1.314,1.314,.038,68).ry=a
  for(let k of [1,-1])curve(orange,black,u=>{
   let a=T*u,y=k*(.43+.42*sin(a)**2),r=1.314*sqrt(1-y*y)
   return [sin(a)*r,y*1.314,cos(a)*r]
  },.035,82)
  ball(volley,navy,0,0,0,1,1,1,36)
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   surface(volley,[ivory,0x176ec9,0xffc42c][(i+j)%3],10,40,(u,v)=>{
    let a=(i+(j+.024+.95*u)/3)*PI/3+v*1.66,b=(v-.5)*3.1414
    return [1.01*sin(a)*cos(b),1.01*sin(b),1.01*cos(a)*cos(b)]
   })
  }
  return (t,p)=>{
   root.size=.93
   for(let i=0;i<2;i++){
    const o=[orange,volley][i],f=(t*.72+i*.55)%1
    o.y=(i?-1.03:-.69)+(i?1.32:1.55)*4*f*(1-f)
    o.rz=t*(i?-.75:.72);o.ry=t*1.1+p;o.rx=.6*cos(t)
   }
  }
 }
 function clamp(x){return min(1,max(x,0))}
 return (id,t,p=0,angle=0)=>{
  if(id!==index){
   if(gpu)gpu.reset()
   root=group();index=id
   act=[alphabet,dancer,music,sport][id]()
  }
  act(t,p)
  if(gpu)gpu.clear()
  else {pixels.fill(0);depth.fill(-100)}
  const c=cos(angle),s=sin(angle)
  paint(root,[c,0,s,0,0,1,0,0,-s,0,c,0],1)
  if(context)context.putImageData(bitmap,0,0)
 }
}
