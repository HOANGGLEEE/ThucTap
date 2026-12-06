/* Controlled DOM/event model tests; these do not test the live website. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname,'../captcha-src/canvas_dom_adapter.js'),'utf8');
const snapshotSource=fs.readFileSync(path.join(__dirname,'../captcha-src/canvas_snapshot.js'),'utf8');

function setup(options={}) {
  const state={blockLeft:100,handleLeft:110,startX:0,pressed:false,downs:0,ups:0,moves:0,bgLeft:100,
    throwUp:!!options.throwUp,solveCount:0,readFlags:[],clock:0,waitCount:0,
    events:[],containerHeight:40,railLeft:100,railTop:260,railWidth:320,railHeight:40};
  const rgba=(w,h)=>{const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=100;data[i+3]=255;}return {width:w,height:h,data};};
  const bgPixels=rgba(278,155),piecePixels=rgba(63,155);
  for(let y=0;y<155;y++)for(let x=0;x<63;x++)if(x<7||x>=48||y<42||y>=85)piecePixels.data[(y*63+x)*4+3]=0;
  const changeBackground=()=>{for(let y=45;y<57;y++)for(let x=140;x<152;x++)for(let c=0;c<3;c++)bgPixels.data[(y*278+x)*4+c]=20;};
  const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
  const canvas=(w,h,data,left)=>({width:w,height:h,isConnected:true,clientWidth:w*1.25,clientHeight:h*1.25,
    css:{width:`${w*1.25}px`,height:`${h*1.25}px`,boxSizing:'content-box',visibility:'visible'},
    pixels:data,readCount:0,getContext:()=>({getImageData:()=>data}),getBoundingClientRect:()=>rect(left(),50,w*1.25,h*1.25)});
  const background=canvas(278,155,bgPixels,()=>state.bgLeft);
  const piece=canvas(63,155,piecePixels,()=>state.blockLeft);
  const track={isConnected:true,className:'sliderContainer',css:{display:'block',visibility:'visible'},
    getBoundingClientRect:()=>rect(100,260,320,state.containerHeight)};
  const makeRail=()=>({isConnected:true,css:{display:'block',visibility:'visible'},
    getBoundingClientRect:()=>rect(state.railLeft,state.railTop,state.railWidth,state.railHeight)});
  let rail=options.rail?makeRail():null;
  const handle={isConnected:true,getBoundingClientRect:()=>rect(state.handleLeft,260,40,40),
    dispatchEvent(event){
      state.events.push({type:event.type,buttons:event.buttons,button:event.button,
        at:state.clock,clientX:event.clientX,clientY:event.clientY,pressedBefore:state.pressed});
      if(event.type==='mousedown'){state.downs++;state.pressed=true;state.startX=event.clientX;}
      if(event.type==='mousemove'&&state.pressed){
        state.moves++;
        if(options.moves!==false){state.blockLeft=100+(event.clientX-state.startX)*0.8;state.handleLeft=110+(event.clientX-state.startX);}
        if(options.collapseAt===state.moves)state.containerHeight=0;
        if(options.railChangeAt===state.moves)Object.assign(state,options.railChange);
        if(options.replaceRailAt===state.moves){rail.isConnected=false;rail=makeRail();}
        if(options.refreshAt===state.moves)changeBackground();
        if(options.layoutAt===state.moves)state.bgLeft+=3;
        if(options.abortOnMove===state.moves)options.abortController.abort();
      }
      if(event.type==='mouseup'){
        state.ups++;state.pressed=false;
        if(options.outcomeOnUp)track.className=`sliderContainer sliderContainer_${options.outcomeOnUp}`;
        if(state.throwUp)throw new Error('model mouseup failure');
      }
      return true;
    }};
  const all={'canvas:not(.block)':background,'canvas.block':piece,'.sliderContainer':track,'.sliderContainer .slider':handle};
  for(const selector of ['.sliderbg','.sliderContainer .sliderbg'])Object.defineProperty(all,selector,{get:()=>rail});
  track.querySelector=selector=>selector==='.sliderbg'?rail:selector==='.slider'?handle:null;
  const root={isConnected:true,css:{visibility:'visible'},getBoundingClientRect:()=>rect(90,20,370,310),querySelector:key=>all[key]};
  const alpha={x:7,y:42,width:41,height:43};
  const context={console:{info(){},table(){},warn(){}},
    Date:{now:()=>state.clock},clearTimeout,
    setTimeout:(fn,ms)=>setTimeout(()=>{
      state.waitCount++;
      state.clock+=ms+(options.extraDelay??0);
      if(options.abortOnWait===state.waitCount)options.abortController.abort();
      fn();
    },0),
    document:{querySelectorAll:()=>[root],dispatchEvent:event=>handle.dispatchEvent(event),createElement(tag){
      assert.equal(tag,'canvas');let input=null;
      return {width:0,height:0,getContext(type,flags){
        assert.equal(type,'2d');state.readFlags.push(flags);
        return {clearRect(){},drawImage(node){input=node;},getImageData(){
          const original=input.pixels,copy=new Uint8ClampedArray(original.data);input.readCount++;
          if(options.noisyReads)for(let i=0;i<copy.length;i+=4)for(let c=0;c<3;c++)copy[i+c]+=input.readCount%2;
          return {width:original.width,height:original.height,data:copy};
        }};
      }};
    }},getComputedStyle:node=>node.css,
    MouseEvent:class{constructor(type,init){this.type=type;Object.assign(this,init);}},window:{},
    CaptchaMatchCore:{alphaBounds:()=>alpha,solve(_bg,_piece,opt){state.solveCount++;const targetX=137+(state.solveCount>1?(options.freshTargetShift||0):0);return {targetX,targetY:42,width:41,height:43,
      sourceX:opt.sourceX,sourceY:opt.sourceY,dx:targetX-opt.sourceX,dy:42-opt.sourceY,score:0.8,margin:0.3,status:'ok',alphaBounds:alpha};}}
  };
  vm.createContext(context);vm.runInContext(snapshotSource,context);vm.runInContext(source,context);
  return {api:context.window.CaptchaSlider,state,bgPixels,changeBackground};
}

function assertSingleHeldGesture(state) {
  assert.equal(state.downs,1,'Calibration and movement must share one press');
  assert.equal(state.ups,1,'Success or cleanup must release exactly once');
  assert.equal(state.pressed,false);
  assert.equal(state.events[0].type,'mousedown');
  assert.equal(state.events[0].buttons,1);
  assert.equal(state.events.at(-1).type,'mouseup');
  assert.equal(state.events.at(-1).buttons,0);
  for(const event of state.events.filter(event=>event.type==='mousemove')){
    assert.equal(event.buttons,1,'Every move retains the left button');
    assert.equal(event.pressedBefore,true,'No movement may follow release');
  }
}

(async()=>{
  let t=setup();let r=t.api.analyze({preview:false});
  assert.equal(r.pieceDeltaCSS,162.5,'Retain alpha offset and 1.25 CSS scale');
  const report=await t.api.drag(r);
  assert.ok(Math.abs(report.pointerDxCSS-203.125)<1e-7,'Calibrate 0.8 ratio without double-counting probe');
  assert.ok(Math.abs(report.residualCSS)<1e-7);assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  assert.ok(t.state.readFlags.every(flags=>flags.willReadFrequently===true));
  assertSingleHeldGesture(t.state);
  assert.equal(report.railSource,'.sliderContainer','Legacy widgets without .sliderbg keep their original rail fallback');
  console.log('PASS CSS scaling, transparent offset, calibration, one-gesture release');

  t=setup({rail:true,collapseAt:1,outcomeOnUp:'success'});r=t.api.analyze({preview:false});
  const collapsedReport=await t.api.drag(r,{outcomeWaitMs:0});
  assert.equal(t.state.containerHeight,0,'The in-flow label may disappear while the absolute rail remains visible');
  assert.equal(collapsedReport.railSource,'.sliderbg');
  assert.ok(Math.abs(collapsedReport.pointerDxCSS-203.125)<1e-7);
  assert.ok(Math.abs(collapsedReport.residualCSS)<1e-7);
  assert.equal(collapsedReport.siteOutcome.status,'accepted','Outcome classes still belong to .sliderContainer, not .sliderbg');
  assert.ok(t.state.moves>1,'A shrinking wrapper must not abort immediately after the 10px probe');
  assertSingleHeldGesture(t.state);
  console.log('PASS wrapper height 40->0 leaves physical .sliderbg bounds and container outcome detection intact');

  for(const [dimension,change] of [
    ['left',{railLeft:103}],['top',{railTop:263}],['width',{railWidth:317}],['height',{railHeight:37}]
  ]){
    t=setup({rail:true,railChangeAt:1,railChange:change});r=t.api.analyze({preview:false});
    await assert.rejects(t.api.drag(r),e=>{
      const geometry=e.details.geometry;
      assert.equal(e.code,'CAPTCHA_GEOMETRY_CHANGED');
      assert.equal(geometry.reason,'bounds_changed');
      assert.equal(geometry.measurementSource,'.sliderbg');
      assert.equal(geometry.toleranceCSS,0.75);
      assert.equal(geometry.rail.before[dimension],{left:100,top:260,width:320,height:40}[dimension]);
      assert.equal(geometry.rail.after[dimension],Object.values(change)[0]);
      assert.equal(geometry.rail.delta[dimension],geometry.rail.after[dimension]-geometry.rail.before[dimension]);
      assert.equal(e.details.action.railSource,'.sliderbg');
      assert.equal(e.details.action.pointerDxCSS,10);
      assert.equal(e.details.action.observedPieceDxCSS,8,'Measure actual movement before rejecting geometry');
      assert.equal(e.details.action.releaseSent,true);
      return true;
    });
    assert.equal(t.state.moves,1,'Changed rail bounds must stop before the main drag');
    assertSingleHeldGesture(t.state);
    t.api.analyze({preview:false});
  }
  console.log('PASS real rail movement and resizing abort with scalar before/after diagnostics and one release');

  t=setup({rail:true,replaceRailAt:1});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_GEOMETRY_CHANGED'
    &&e.details.geometry.reason==='rail_replaced'&&e.details.geometry.measurementSource==='.sliderbg'&&e.details.action.releaseSent);
  assert.equal(t.state.moves,1,'Do not silently switch to a replacement rail during a gesture');
  assertSingleHeldGesture(t.state);
  t.api.analyze({preview:false});
  console.log('PASS replaced rail aborts and releases even when its visual bounds are identical');

  t=setup({moves:false});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_NO_MOVEMENT'&&/không phản hồi/.test(e.message));assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  t.api.analyze({preview:false});console.log('PASS no movement -> stop, release, unlock');

  t=setup();r=t.api.analyze({preview:false});t.changeBackground();
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_SNAPSHOT_CHANGED');assert.equal(t.state.moves,0);console.log('PASS changed target region before drag');

  t=setup({refreshAt:2});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_SNAPSHOT_CHANGED');assert.equal(t.state.pressed,false);assert.equal(t.state.ups,1);
  console.log('PASS refresh on same canvas during drag');

  t=setup({layoutAt:2});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),/kích thước CAPTCHA đổi/);assert.equal(t.state.pressed,false);
  console.log('PASS layout change during drag');

  t=setup({throwUp:true});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),/model mouseup failure/);
  t.api.analyze({preview:false});console.log('PASS busy flag clears even if mouseup throws');

  t=setup({noisyReads:true});r=t.api.analyze({preview:false});
  const noisyReport=await t.api.drag(r);
  assert.ok(noisyReport.eventsSent);assert.ok(t.state.solveCount>=2);assert.equal(t.state.ups,1);
  console.log('PASS +/-1 readback variation accepted with repeated target confirmation');

  t=setup({noisyReads:true,freshTargetShift:5});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_SNAPSHOT_CHANGED'&&e.details.semantic.checked);
  assert.equal(t.state.moves,0);console.log('PASS small pixel difference cannot authorize a changed target interpretation');

  t=setup({noisyReads:true});r=t.api.analyze({preview:false});
  const diagnostics=t.api.diagnose(r);assert.ok(diagnostics.ok);assert.ok(diagnostics.semantic.checked);assert.equal(t.state.moves,0);
  console.log('PASS diagnose reads and reports without mouse events');

  t=setup();const runReport=await t.api.run();assert.equal(runReport.analysis.status,'ok');assert.ok(runReport.action.eventsSent);assert.equal(t.state.ups,1);
  console.log('PASS fresh run helper performs exactly one gesture');

  const aborted=new AbortController();aborted.abort();
  t=setup();r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r,{signal:aborted.signal}),e=>e.code==='CAPTCHA_CANCELLED');
  assert.equal(t.state.downs,0);assert.equal(t.state.moves,0);assert.equal(t.state.ups,0);
  console.log('PASS signal aborted before drag sends no mouse events');

  t=setup();r=t.api.analyze({preview:false});
  const waitingAbort=new AbortController();
  const waiting=t.api.drag(r,{signal:waitingAbort.signal});
  assert.equal(t.state.pressed,true);assert.equal(t.state.moves,1);
  waitingAbort.abort();
  await assert.rejects(waiting,e=>e.code==='CAPTCHA_CANCELLED');
  assert.equal(t.state.waitCount,0,'Cancellation must not wait for a throttled timer');
  assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  t.api.analyze({preview:false});
  console.log('PASS abort interrupts a pending timer, releases once, and unlocks');

  const stepAbort=new AbortController();
  t=setup({abortOnMove:3,abortController:stepAbort});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r,{signal:stepAbort.signal}),e=>e.code==='CAPTCHA_CANCELLED');
  assert.equal(t.state.moves,3);assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  console.log('PASS cancellation during a move prevents subsequent movement');

  t=setup({extraDelay:6000});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r),e=>e.code==='CAPTCHA_GESTURE_TIMEOUT');
  assert.equal(t.state.moves,1,'A delayed timer must not replay remaining mouse moves');
  assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  t.api.analyze({preview:false});
  console.log('PASS background-throttled timer exceeds wall-clock deadline and releases');

  t=setup({extraDelay:1200});r=t.api.analyze({preview:false});
  await assert.rejects(t.api.drag(r,{maxGestureMs:1000}),e=>e.code==='CAPTCHA_GESTURE_TIMEOUT');
  assert.equal(t.state.moves,1);assert.equal(t.state.ups,1);
  console.log('PASS custom gesture deadline is enforced');

  t=setup();r=t.api.analyze({preview:false});
  for(const maximum of [999,15001,NaN]) {
    await assert.rejects(t.api.drag(r,{maxGestureMs:maximum}),/1000–15000/);
  }
  assert.equal(t.state.downs,0);
  await assert.rejects(t.api.drag(r,{signal:{aborted:false}}),/AbortSignal/);
  console.log('PASS invalid deadline and signal values rejected before a gesture');

  t=setup();const runAbort=new AbortController();
  const running=t.api.run({signal:runAbort.signal,maxGestureMs:1000});
  runAbort.abort();
  await assert.rejects(running,e=>e.code==='CAPTCHA_CANCELLED');
  assert.equal(t.state.downs,1);assert.equal(t.state.ups,1);assert.equal(t.state.pressed,false);
  assert.equal(t.api.version,'1.3.1');
  console.log('PASS run forwards cancellation/deadline options in adapter v1.3.1');

  t=setup();
  await assert.rejects(t.api.run({signal:aborted.signal}),e=>e.code==='CAPTCHA_CANCELLED');
  assert.equal(t.state.solveCount,0);assert.equal(t.state.downs,0);
  console.log('PASS already-cancelled run skips analysis and input');

  t=setup({extraDelay:1200});
  await assert.rejects(t.api.run({maxGestureMs:1000}),e=>e.code==='CAPTCHA_GESTURE_TIMEOUT');
  assert.equal(t.state.downs,1);assert.equal(t.state.ups,1);
  console.log('PASS run forwards the custom maximum gesture duration');
})().catch(error=>{console.error(error);process.exitCode=1;});
