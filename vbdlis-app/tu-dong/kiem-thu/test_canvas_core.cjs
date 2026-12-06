'use strict';
const assert = require('node:assert/strict');
const {solve,alphaBounds} = require('../captcha-src/canvas_match_core.js');
function image(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)};}
function pieceImage(){
 const im=image(63,155);
 for(let y=0;y<155;y++)for(let x=0;x<63;x++){
  const inside=((x>=10&&x<49&&y>=50&&y<87)||((x-29)**2+(y-50)**2<=9**2))&&!((x-49)**2+(y-68)**2<8**2);
  const i=(y*63+x)*4;im.data[i]=(x*71+y*23)%256;im.data[i+1]=(x*13+y*67)%256;im.data[i+2]=(x*97+y*11)%256;im.data[i+3]=inside?255:0;
 }
 return im;
}
function background(width=278,height=155){
 const im=image(width,height);let seed=92831;
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const v=155+18*Math.sin(x/13)+12*Math.cos(y/9)+(seed/2**32-.5)*14;
  const i=(y*width+x)*4;im.data[i]=v+8;im.data[i+1]=v;im.data[i+2]=v-6;im.data[i+3]=255;
 }
 return im;
}
function paint(bg,piece,tx,ty,sx=1,sy=1){
 const b=alphaBounds(piece),w=Math.round(b.width*sx),h=Math.round(b.height*sy),m=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const px=b.x+Math.min(b.width-1,Math.floor((x+.5)*b.width/w));
  const py=b.y+Math.min(b.height-1,Math.floor((y+.5)*b.height/h));
  m[y*w+x]=piece.data[(py*piece.width+px)*4+3]>127?1:0;
 }
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(!m[y*w+x])continue;
  const edge=x===0||x===w-1||y===0||y===h-1||!m[y*w+x-1]||!m[y*w+x+1]||!m[(y-1)*w+x]||!m[(y+1)*w+x];
  const i=((ty+y)*bg.width+tx+x)*4;
  for(let c=0;c<3;c++)bg.data[i+c]=edge?231:40+((x*3+y*2)%11);
 }
 return bg;
}
function check(name,bg,piece,opts,target){
 const r=solve(bg,piece,opts);
 assert.ok(Math.abs(r.targetX-target[0])<=1,`${name}: x ${r.targetX} expected ${target[0]}`);
 assert.ok(Math.abs(r.targetY-target[1])<=1,`${name}: y ${r.targetY} expected ${target[1]}`);
 assert.equal(r.status,'ok',`${name}: ${JSON.stringify(r)}`);
 console.log(name,JSON.stringify({target:[r.targetX,r.targetY],delta:[r.dx,r.dy],score:+r.score.toFixed(4),margin:+r.margin.toFixed(4),alphaBounds:r.alphaBounds}));
 return r;
}
const p=pieceImage(),b=alphaBounds(p);
assert.equal(b.x,10);assert.equal(b.y,41);
const r1=check('padding and unrelated RGB textures',paint(background(),p,145,41),p,{sourceX:b.x,sourceY:b.y},[145,41]);
assert.ok(Math.abs(r1.dx-135)<=1);
check('anisotropic scale',paint(background(350,180),p,176,58,1.4,.8),p,{scaleX:1.4,scaleY:.8,sourceX:14,sourceY:58},[176,58]);
check('downscale and changed source position',paint(background(),p,126,55,.75,.75),p,{scaleX:.75,scaleY:.75,sourceX:35.5,sourceY:55},[126,55]);
check('silhouette at background border',paint(background(),p,0,0),p,{sourceX:20,sourceY:0,direction:'any'},[0,0]);
const blank=image(63,155);assert.equal(alphaBounds(blank),null);assert.equal(solve(background(),blank).status,'unsupported');
const opaque=image(63,155);opaque.data.fill(255);assert.equal(solve(background(),opaque).status,'unsupported');
const uniform=image(278,155);uniform.data.fill(128);assert.equal(solve(uniform,p,{sourceX:10,sourceY:41}).status,'no-candidates');
assert.equal(solve(background(),p,{scaleX:30,scaleY:30}).status,'no-candidates');
assert.throws(()=>solve(background(),p,{scaleX:NaN}),TypeError);
assert.throws(()=>alphaBounds({width:1,height:1,data:new Uint8Array(3)}),TypeError);
const repeated=paint(paint(background(),p,80,41),p,170,41);
const ambiguous=solve(repeated,p,{sourceX:10,sourceY:41});
assert.equal(ambiguous.status,'ambiguous');
console.log('repeated silhouettes:',JSON.stringify({score:ambiguous.score,margin:ambiguous.margin,status:ambiguous.status,alternatives:ambiguous.alternatives}));
const one=solve(paint(background(b.width,b.height),p,0,0),p,{sourceX:0,sourceY:0,verticalTolerance:0,direction:'any'});
assert.equal(one.status,'ambiguous');assert.equal(one.margin,null);assert.equal(one.alternatives.length,0);
console.log('single finite candidate:',JSON.stringify({status:one.status,score:one.score,margin:one.margin,reason:one.reason}));
const both=solve(paint(background(),p,0,41),p,{sourceX:100,sourceY:41,direction:'both'});
const any=solve(paint(background(),p,0,41),p,{sourceX:100,sourceY:41,direction:'any'});
assert.deepEqual(both,any);
console.log('All core checks passed.');
