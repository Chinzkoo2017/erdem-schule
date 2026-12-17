// The same cloth simulation drives the mast and the language selector.
function waveFlag(canvas,de=false){
 const tex=document.createElement('canvas'),out=canvas.getContext('2d')
 tex.width=600;tex.height=300
 const c=tex.getContext('2d'),red='#da2032',yellow='#ffda00'
 function rect(x,y,w,h,fill=yellow){c.fillStyle=fill;c.fillRect(x,y,w,h)}
 function dot(x,y,r,fill=yellow){c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=fill;c.fill()}
 function path(d,fill=yellow){c.fillStyle=fill;c.fill(new Path2D(d))}
 function texture(german){
  if(german){
   rect(0,0,600,100,'#191919');rect(0,100,600,100,'#e6242a');rect(0,200,600,100,'#ffce00')
   return
  }
  rect(0,0,600,300,red);rect(200,0,200,300,'#0066b3')
  rect(40,132,20,120);rect(140,132,20,120)
  for(let y of [132,232])path('M70 '+y+'h60l-30 20z')
  rect(70,157,60,8);rect(70,219,60,8)
  dot(100,192,25)
  c.strokeStyle=red;c.lineWidth=3;c.beginPath();c.moveTo(100,167);c.bezierCurveTo(83,167,83,192,100,192);c.bezierCurveTo(117,192,117,217,100,217);c.stroke()
  dot(100,180,4.7,red);dot(100,204,4.7,red)
  dot(100,93,33);dot(100,78,36,red);dot(100,85,22)
  path('M100 58 C83 58 79 44 90 32 C86 43 97 44 96 34 Q91 23 103 15 C96 27 109 30 104 39 C112 39 110 33 109 30 C123 46 114 58 100 58Z')
 }
 texture(de)
 return t=>{
  const w=canvas.width,h=canvas.height,count=Math.ceil(w/2),step=w/count
  out.clearRect(0,0,w,h)
  for(let i=0;i<count;i++){
   let u=i/count,a=9*u-t*4.2,b=17*u-t*5.15
   let y=h*(.12+u*(.058+.079*sin(a)+.025*sin(b)))
   let height=h*(.73+.025*u*cos(a+.8))
   let width=step+.55,x=i*step
   out.drawImage(tex,600*u,0,600/count,300,x,y,width,height)
   let light=.14*sin(a-.8)+.052*sin(b-1)
   out.fillStyle=light>0?'rgba(255,255,255,'+light+')':'rgba(18,9,38,'+(-1.32*light)+')'
   out.fillRect(x,y,width,height)
  }
 }
}
