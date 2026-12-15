'use strict';

// Port traffic, the pilot and incoming gates share the same world coordinates.
window.FlightDeck = (() => {
  const TAU=Math.PI*2;
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const ink='#332c24', brass='#bf985b', gold='#efcf8b';
  const images=new Map();
  const words={
    fly:{task:'Пройди в нужную арку',avoid:'Облетай подвешенные грузы',object:'Арка',result:'Арка пройдена',crash:'Катер задел груз. Проход начнётся заново.',go:'Взлетаем!'},
    drive:{task:'Выбери нужный путь',avoid:'Объезжай грузы',object:'Стрелка',result:'Стрелка пройдена',crash:'Тележка задела груз. Проход начнётся заново.',go:'Трогаемся!'},
    pulse:{task:'Зажги нужный буй',object:'Буй',result:'Буй ответил'}
  };
  const modeAssets={
    fly:['skiff-stern','skiff-sail','skiff-pennant','skiff-propeller','hoisted-crate'],
    drive:['cart-back','cargo-crate','cargo-chest','cargo-spool','cargo-barrels'],
    pulse:['emitter-stand','emitter-barrel']
  };
  const families=[[1,2,3,24,27],[4,5,6],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],[19,20],[5,6,25],[20,21,22]];
  const icons={left:'<path d="M20 12H5m7-7-7 7 7 7"/>',right:'<path d="M4 12h15m-7-7 7 7-7 7"/>',voice:'<path d="M3 9h4l5-4v14l-5-4H3zM15 8c3 2 3 6 0 8m3-11c5 4 5 10 0 14"/>',again:'<path d="M3 7v5h5m-4 0a8 8 0 1 1 2 6"/>',play:'<path d="m8 5 10 7-10 7z"/>'};
  const painted={left:'next-big',right:'next-big',voice:'voice',again:'again',play:'play'};
  const icon=(name,size=21)=>painted[name]?`<img class="ico${name==='left'?' flip':''}" src="assets/art/icons/${painted[name]}.webp" width="${Math.round(size*1.2)}" height="${Math.round(size*1.2)}" alt="" aria-hidden="true" draggable="false">`:`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const pngs=new Set(['cart-back','cargo-crate','cargo-chest','cargo-spool','cargo-barrels']);
  function asset(name){if(!images.has(name)){const im=new Image();im.src=`assets/art/vehicles/${name}.${pngs.has(name)?'png':'webp'}`;images.set(name,im);}return images.get(name);}
  function raster(ctx,name,x,y,w,h){const im=asset(name);if(im.complete&&im.naturalWidth)ctx.drawImage(im,x,y,w,h);}
  function oval(c,x,y,rx,ry,fill,edge,weight=1){
    c.beginPath();c.ellipse(x,y,Math.max(.03,rx),Math.max(.03,ry),0,0,TAU);
    if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke();}
  }
  function line(c,x,y,ex,ey,color,weight=1){c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle=color;c.lineWidth=weight;c.stroke();}
  function path(c,draw,fill,edge,weight=1){c.beginPath();draw(c);if(fill){c.fillStyle=fill;c.fill();}if(edge){c.strokeStyle=edge;c.lineWidth=weight;c.stroke();}}
  function cloth(c,name,right,top,w,h,t,amplitude){
    const im=asset(name);if(!im.complete||!im.naturalWidth)return;
    // The hoist at the right is fixed. Free sections of the painted cloth billow.
    const strips=14;
    for(let i=0;i<strips;i++){
      const a=i/strips,b=(i+1)/strips,free=1-(a+b)/2;
      const lift=Math.sin(t*5.1+free*4.2)*free*amplitude;
      const stretch=1+Math.sin(t*4.6+free*3.6)*free*.045;
      c.drawImage(im,im.width*a,0,im.width*(b-a),im.height,right-w+w*a,top+lift,w*(b-a)+.34,h*stretch);
    }
  }
  function spin(c,name,x,y,w,h,angle,projection=1,pivotY=.5){
    c.save();c.translate(x,y);c.scale(projection,1);c.rotate(angle);raster(c,name,-w*.5,-h*pivotY,w,h);c.restore();
  }
  function drawSkiff(c,x,y,scale,t,roll=0,reduced=false){
    c.save();c.translate(x,y+Math.sin(t*2.7)*(reduced?.35:1.4));c.rotate(roll);c.scale(scale,scale);
    const motion=reduced?.42:1;
    spin(c,'skiff-propeller',-69,-.8,27,25,t*13,.43,.58);
    raster(c,'skiff-hull',-72,-48,148,58.6);
    cloth(c,'skiff-sail',7,-42,58,39,t,motion*1.6);cloth(c,'skiff-pennant',5,-48,20,7.4,t*1.4,motion*1.05);
    c.restore();
  }
  function stern(c,x,y,size,clock,bank,reduced){
    c.save();c.translate(x,y+Math.sin(clock*2.9)*(reduced?.2:1.6));c.rotate(bank);c.scale(size/100,size/100);
    // This camera looks aft to bow. The turbine faces the viewer on the transom.
    raster(c,'skiff-stern',-50,-101,100,146.2);
    cloth(c,'skiff-sail',8,-91,59,48,clock,reduced?.5:2.1);
    cloth(c,'skiff-pennant',.6,-100,21,7.8,clock*1.3,reduced?.45:1.45);
    spin(c,'skiff-propeller',0,31.9,37,34,clock*12,1,.58);c.restore();
  }
  function sideCart(c,x,y,scale,t,distance){
    c.save();c.translate(x,y);c.scale(scale,scale);
    const w=128,h=51.5;
    [-31.5,31.5].forEach(cx=>spin(c,'trolley-wheel',cx,10.6,22,22,distance*6.8));
    raster(c,'trolley-body',-64,-36.7+Math.sin(t*12)*.55,w,h);c.restore();
  }
  function cart(c,x,y,size,t,velocity,charge){
    c.save();c.translate(x,y);c.scale(size/100,size/100);
    // The three wheel faces rotate behind the foreground fenders, foreshortened by the rear camera.
    const phase=t*(charge?13:7);
    [[-44,13,9,24],[-25,32,14,34],[39,31,16,34]].forEach(([cx,cy,w,h])=>spin(c,'trolley-wheel',cx,cy,h,h,phase,w/h));
    c.translate(0,Math.sin(t*(charge?17:11))*(charge?1.15:.57));c.rotate(clamp(velocity*.012,-.035,.035));
    raster(c,'trolley-rear',-50,-49,100,100);c.restore();
  }
  function emitter(c,x,y,scale,angle,age,reduced){
    c.save();c.translate(x,y);c.scale(scale,scale);
    raster(c,'emitter-stand',-36,-5,73,37);
    const recoil=age<.29?Math.sin(Math.PI*age/.29)*(reduced?1.2:5.8):0;
    c.rotate(angle);c.translate(-recoil,0);raster(c,'emitter-barrel',-12,-11.2,76,22);
    if(age<.17){
      const pulse=1-age/.17;
      oval(c,63,0,5+pulse*(reduced?3:12),3+pulse*5,`rgba(255,230,156,${pulse*.83})`);
      if(!reduced){for(let i=-2;i<=2;i++){const a=i*.23;line(c,64,0,65+Math.cos(a)*pulse*24,Math.sin(a)*pulse*23,'#f8d68b',1.8);}}
    }
    c.restore();
  }
  function shuffled(list){const result=[...list];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
  function choices(letter,pool){
    const similar=new Set(families.filter(group=>group.includes(letter)).flat());
    const rest=pool.filter(x=>x!==letter);
    return shuffled([letter,...[...shuffled(rest.filter(x=>similar.has(x))),...shuffled(rest.filter(x=>!similar.has(x)))].slice(0,2)]);
  }
  function segmentDistance(x,y,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1;const f=clamp(((x-x1)*dx+(y-y1)*dy)/(dx*dx+dy*dy||1),0,1);return Math.hypot(x-x1-f*dx,y-y1-f*dy);}
  function plate(c,x,y,r,t,active,mode){
    c.save();c.translate(x,y);
    if(mode==='pulse'){
      const tail=Math.sin(t*2)*r*.12;
      line(c,0,-r,0,-r*1.23,brass,2);oval(c,0,-r*1.25,2.1,2.1,gold,ink);
      line(c,0,r*.91,tail,r*1.3,ink,1.8);oval(c,tail,r*1.32,2.1,3.8,brass,ink,.8);
    }
    oval(c,0,0,r,r,brass,ink,1.75);oval(c,0,0,r*.87,r*.87,active?'#476959':'#32464a','#f0cd88',1);
    for(let i=0;i<8;i++){const a=i*TAU/8;oval(c,Math.cos(a)*r*.938,Math.sin(a)*r*.938,Math.max(.7,r*.031),Math.max(.7,r*.031),'#5f4b39');}
    c.restore();
  }
  function arch(c,x,y,w,h,color,front=false){
    const half=w/2;
    const profile=p=>{p.moveTo(-half,0);p.lineTo(-half,-h*.51);p.bezierCurveTo(-half,-h*.75,-half*.30,-h*.74,0,-h);p.bezierCurveTo(half*.29,-h*.74,half,-h*.75,half,-h*.51);p.lineTo(half,0);};
    c.save();c.translate(x,y);
    if(front){c.beginPath();c.rect(0,-h-8,half+8,h+15);c.clip();}
    path(c,profile,null,ink,Math.max(3,half*.115));path(c,profile,null,color,Math.max(1.7,half*.073));
    for(const s of [-1,1]){oval(c,s*half,0,3.1,1.8,'#b38954',ink);line(c,s*half-2,-h*.43,s*half+2,-h*.43,gold,1.1);}
    c.restore();
  }
  function flare(c,x,y,r,progress,pale,reduced){
    const fade=1-progress;c.save();c.globalAlpha=fade;
    oval(c,x,y,r*(.5+progress*.95),r*(.5+progress*.95),`rgba(250,220,146,${fade*.18})`,pale?gold:'#efa96d',reduced?1.3:2.1);
    if(!reduced){for(let i=0;i<12;i++){const a=i*TAU/12+Math.sin(i*7)*.09;const near=r*(.26+progress*.9),far=near+r*(.12+fade*(i%3)*.17);line(c,x+Math.cos(a)*near,y+Math.sin(a)*near,x+Math.cos(a)*far,y+Math.sin(a)*far,i%2?gold:'#f0a563',Math.max(1,fade*3));}}
    c.restore();
  }
  function flash(c,x,y,r,t){
    const fade=1-t;
    c.save();c.translate(x,y);c.globalAlpha=Math.min(1,fade*1.7);
    // Uneven scalloped rays give the optical discharge a hand-inked silhouette.
    for(let layer=0;layer<2;layer++){
      const length=r*(layer?.58:.93)*(Math.sin(Math.PI*Math.min(1,t*1.25))*.69+.38);
      path(c,p=>{for(let j=0;j<28;j++){
        const a=j*TAU/28+t*.14, spike=j%2===0?1+.24*Math.sin(j*4.15):.41+.08*Math.cos(j*2.44);
        const px=Math.cos(a)*length*spike,py=Math.sin(a)*length*spike;
        if(j)p.lineTo(px,py);else p.moveTo(px,py);
      }p.closePath();},layer?'#ffebae':'#df9f59',layer?'#edc16e':'#8c5a3c',layer?.8:1.15);
    }
    for(let k=0;k<8;k++){
      const a=k*TAU/8+.28*Math.sin(k*7.9),dist=r*(.45+t*(1.13+(k%3)*.15));
      const px=Math.cos(a)*dist,py=Math.sin(a)*dist+t*t*r*.3;
      oval(c,px,py,1+2*fade,.7+1.5*fade,k%2?'#f8d480':'#ce945d','#8d6241',.6);
    }
    c.restore();
  }
  function mount(host,options={}){
    const mode=Object.hasOwn(words,options.mode)?options.mode:'fly', spec=words[mode], pulse=mode==='pulse';
    const allowed=i=>Number.isInteger(i)&&i>=0&&i<LETTERS.length;
    const queue=(options.queue||[]).filter(allowed);
    const pool=Array.isArray(options.pool)?[...new Set(options.pool.filter(allowed))]:null;
    const part=options.part===1?1:0;
    // Later chapters bring more obstacles and a quicker route.
    const chapter=clamp(Math.floor(Number(options.chapter)||0),0,6);
    let consoleActive=false,consoleState=null;
    let index=clamp(Math.floor(Number(options.startIndex)||0),0,queue.length);
    let pace=options.pace==='calm'?'calm':'normal',reduced=Boolean(options.reduced),muted=options.muted??options.sound===false;
    let dead=false,hostHold=false,manualHold=false,paused=false,ready=false,asked=false,visibleCue=false;
    let phase='approach',time=0,phaseAge=0,route=0,travel=0,previous=null,frame=0,cueVersion=0;
    let w=1,h=1,sign=52,actorSize=91;
    let player=0,destination=0,speed=0,selection=1,aim={x:0,y:0},chosenAim=true,particle=null,shotAge=30;
    let layout=null,buttons=[],lastSpot=null,crash=null,wreck=null;
    let hazardPassed=false,activePointer=null,directionHeld=0,heldFor=0,throttle=false,holdCueTimer=0;
    let savedInRound=false,assisted=false,heard=false,cueNeedsGesture=false,voiced=true;
    let atLaunch=false,launchPending=false,launchWait=0,launchGrace=0;
    const img=asset(`${mode}-route`);modeAssets[mode].forEach(asset);
    const shell=document.createElement('section');shell.className=`fd-shell fd-${mode}`;
    shell.setAttribute('aria-label',pulse?'Сигнальная площадка':mode==='fly'?'Полёт':'Поездка');
    shell.innerHTML=`<div class="fd-scene" tabindex="0" role="group" aria-label="${pulse?'Коснись буя или выбери цель стрелками и нажми пробел':'Меняй курс стрелками влево и вправо'}"><canvas aria-hidden="true"></canvas><div class="fd-buoys"></div></div>
      <button type="button" class="fd-cue" data-sound title="Повторить сигнал. Удерживай, чтобы увидеть знак" aria-label="Повторить сигнал"><span class="fd-speaker">${icon('voice',21)}<i aria-hidden="true">${icon('again',10)}</i></span><span class="fd-instruction"></span><bdi class="fd-sample" dir="rtl" lang="ar" hidden></bdi></button>
      <div class="fd-pad" aria-label="Управление"><button type="button" data-left class="fd-arrow" aria-label="Влево">${icon('left',32)}</button><button type="button" data-right class="fd-arrow" aria-label="Вправо">${icon('right',32)}</button></div>
      <div class="fd-mask" hidden><div class="fd-dialog" role="group"><button type="button" class="fd-reminder" data-review aria-label="Повторить сигнал">${icon('voice',21)}<bdi dir="rtl" lang="ar"></bdi></button><span class="fd-reason" role="status"></span><button type="button" class="fd-resume" data-resume></button><button type="button" class="fd-pace" data-pace hidden></button></div></div><div class="fd-live" aria-live="polite"></div>`;
    const panel=document.createElement('div');panel.className='fd-console';panel.hidden=true;shell.appendChild(panel);
    host.appendChild(shell);window.Score?.setScene(mode);
    const $=s=>shell.querySelector(s),scene=$('.fd-scene'),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),group=$('.fd-buoys'),cue=$('[data-sound]'),sample=$('.fd-sample'),mask=$('.fd-mask');
    const ac=new AbortController();const on=(el,ev,fn)=>el.addEventListener(ev,fn,{signal:ac.signal});
    const fx=(name,...args)=>window.Score?.fx(name,...args);
    const screenX=lane=>w*(.5+lane*.282);
    const kind=()=>'name';
    function updateTask(){
      if(!layout)return;
      const task=consoleActive?'Пульт позывного':atLaunch&&launchPending?'Послушай букву':!pulse&&obstaclesLeft()?spec.avoid:spec.task;
      $('.fd-instruction').textContent=task;
      const visualOnly=muted||!voiced||!options.onCue;
      cue.setAttribute('aria-label',visualOnly?task+' '+LETTERS[queue[index]].glyph:`${task}. Повторить сигнал`);
      cue.title=visualOnly?'Знак задания':'Повторить сигнал. Удерживай, чтобы увидеть знак';
      cue.dataset.listening=String(atLaunch&&launchPending);
      scene.dataset.launch=atLaunch?(launchPending?'listening':'waiting'):'open';
      sample.hidden=!visibleCue;sample.textContent=visibleCue?LETTERS[queue[index]].glyph:'';
    }
    function replay(){
      if(dead||index>=queue.length)return;
      const token=++cueVersion;
      if(muted||!voiced||!options.onCue){
        atLaunch=false;launchPending=false;assisted=true;visibleCue=true;updateTask();return;
      }
      if(atLaunch){launchPending=true;launchWait=0;launchGrace=.72;updateTask();}
      const settle=ok=>{
        if(dead||cueVersion!==token||paused)return;
        launchPending=false;
        if(ok===true){heard=true;cueNeedsGesture=false;}
        else{cueNeedsGesture=true;assisted=true;visibleCue=true;atLaunch=false;}
        updateTask();
      };
      try{Promise.resolve(options.onCue(queue[index],kind())).then(settle,()=>settle(false));}
      catch{settle(false);}
    }
    function cueFromGesture(){
      if(cueNeedsGesture&&voiced&&!muted&&!paused){cueNeedsGesture=false;replay();}
    }
    function paceLabel(){const b=$('[data-pace]');b.textContent=pace==='calm'?'Спокойный темп':'Обычный темп';b.setAttribute('aria-pressed',String(pace==='calm'));}
    function showMask(){
      const miss=phase==='miss';mask.hidden=!manualHold&&!miss;
      shell.dataset.paused=String(paused);scene.dataset.paused=String(paused);
      if(mask.hidden)return;
      const review=$('[data-review]');review.hidden=manualHold;
      if(!manualHold&&layout)review.querySelector('bdi').textContent=LETTERS[queue[index]].glyph;
      // After a collision the dialog offers only the restart of the pass.
      $('.fd-reason').textContent=manualHold?'Пауза':'';
      review.hidden=manualHold||Boolean(crash?.hazard);
      $('[data-resume]').innerHTML=icon(manualHold?'play':'again',17)+(manualHold?'Продолжить':crash?.hazard?'Начать проход заново':'Ещё раз');
      $('[data-pace]').hidden=!manualHold;paceLabel();
    }
    function boost(value){
      const next=Boolean(value)&&mode==='drive'&&!paused&&phase==='approach';
      if(throttle!==next){throttle=next;fx('accelerate',next);}
      if(throttle)ready=true;
    }
    function release(){activePointer=null;directionHeld=0;heldFor=0;boost(false);shell.querySelectorAll('.fd-arrow').forEach(b=>b.removeAttribute('data-held'));}
    function syncPause(){
      const wasPaused=paused;paused=hostHold||manualHold;release();previous=null;
      if(paused)cueVersion++;
      window.Score?.suspend(paused,'field');showMask();
      if(wasPaused&&!paused&&consoleActive){if(consoleState?.stage==='listen'&&!consoleState.visual)consoleSay();}
      else if(wasPaused&&!paused&&phase==='approach'&&!muted)replay();
    }
    function pause(v=true){if(dead)return;hostHold=Boolean(v);syncPause();}
    function ownPause(v){manualHold=Boolean(v);syncPause();options.onPause?.(manualHold);if(!dead)(manualHold?$('[data-resume]'):scene).focus({preventScroll:true});}
    function setSettings(p={}){
      if('pace'in p)pace=p.pace==='calm'?'calm':'normal';if('reduced'in p)reduced=Boolean(p.reduced);
      const wasMuted=muted;
      if('muted'in p)muted=Boolean(p.muted);else if('sound'in p||'volume'in p)muted=p.sound===false||p.volume===0;
      if(wasMuted!==muted){
        if(muted){cueVersion++;assisted=true;visibleCue=true;atLaunch=false;launchPending=false;}
        if(muted&&consoleState&&!consoleState.visual){consoleState.visual=true;consoleState.stage='memorize';renderConsole();}
        updateTask();if(!muted&&!paused&&!consoleActive)replay();
      }
      if(!mask.hidden)paceLabel();
    }
    function buildLayout(){
      const letters=choices(queue[index],pool??queue.slice(0,index));const lanes=letters.length===3?[-1,0,1]:letters.length===2?[-.82,.82]:[0];
      const routeType=(index+part*2)%4;
      const length=1.25*((mode==='drive'?6.25:7.3)+routeType*.64+(part?.65:0))*(1-chapter*.03);
      return {letters,lanes,obstacles:pulse?[]:makeObstacles(),length};
    }
    // Two or three obstacles stand on the near half of every pass, each in its own lane.
    // The first one starts far ahead of the craft; the last leaves room before the gates.
    function makeObstacles(){
      const count=chapter<2?2:chapter<4?(index%2?3:2):3;
      const first=.4,last=.68,step=count>1?(last-first)/(count-1):0;
      const list=[];let previousLane=null;
      for(let k=0;k<count;k++){
        const at=clamp(first+step*k+(Math.random()-.5)*step*.25,first,last);
        const lane=shuffled([-1,0,1].filter(l=>l!==previousLane))[0];
        list.push({at,lane,side:Math.random()<.5?-1:1,cargo:Math.floor(Math.random()*4),passed:false,broken:false});
        // From chapter five the last obstacle blocks two neighbouring lanes.
        if(chapter>=4&&k===count-1){const mate=lane===0?(Math.random()<.5?-1:1):0;list.push({at,lane:mate,side:-Math.sign(mate||1),cargo:(k+2)%4,passed:false,broken:false});}
        previousLane=lane;
      }
      return list;
    }
    const SPAN=.44,DEPTH=.024;
    // The letter gates start far away and come closer as the route runs.
    const gateStart=mode==='drive'?.3:.42;
    const gateZ=r=>gateStart+(1-gateStart)*Math.pow(Math.max(0,r),1.18);
    function obstaclesLeft(){return Boolean(layout?.obstacles?.some(o=>!o.passed));}
    // Depth runs from the middle distance (p=0), where the crew can see it above the craft,
    // to the craft itself (p=1). Drawing order against the gates follows the depth.
    function obstacleState(o){
      const p=1-(o.at-route)/SPAN;
      if(p<0)return null;
      const z=p<=1?.6+.4*p:1+(p-1)*.9;
      // Cargo on the rails stands still in its lane; a hoisted crate sways a little.
      const drift=mode==='drive'?0:(reduced?.012:.045)*Math.sin(time*1.12+o.at*9);
      const lane=o.lane+drift;
      return {...project(lane,z),lane,z,p,alpha:clamp(p/.2,0,1)};
    }
    // Screen boxes of the solid parts of the sprites, in the same pixels the canvas uses.
    // The crate box leaves out the ropes; the craft box leaves out the mast and the sail.
    function obstacleSize(st){return actorSize*(mode==='drive'?.69:.70)*st.z;}
    function crateHeight(cw){const im=asset('hoisted-crate');return cw*(im.naturalWidth?im.naturalHeight/im.naturalWidth:1.42);}
    const cargoNames=['cargo-crate','cargo-chest','cargo-spool','cargo-barrels'];
    function obstacleBox(st,o){
      const size=obstacleSize(st),x=st.x;
      if(mode==='drive'){const im=asset(cargoNames[o.cargo]),cw=size*.9,ch=cw*(im.naturalWidth?im.naturalHeight/im.naturalWidth:1);return {x0:x-cw*.46,x1:x+cw*.46,y0:st.y-ch*.95,y1:st.y};}
      const cw=size*.99,ch=crateHeight(cw);
      return {x0:x-cw*.46,x1:x+cw*.46,y0:st.y-ch*.6,y1:st.y};
    }
    function actorBox(){
      const x=screenX(player),a=actorSize;
      // The cart is drawn over the cargo; it hits cargo that slides under its lower half.
      if(mode==='drive'){const ground=h*.815;return {x0:x-a*.32,x1:x+a*.32,y0:ground-a*.6,y1:ground};}
      const ground=h*.793;return {x0:x-a*.45,x1:x+a*.45,y0:ground-a*.8,y1:ground};
    }
    // A brush along the edge is not a crash: the boxes must overlap by a real share of their size.
    function touching(a,b){
      const ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),oy=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);
      return ox>.22*Math.min(a.x1-a.x0,b.x1-b.x0)&&oy>.3*Math.min(a.y1-a.y0,b.y1-b.y0);
    }
    function smash(o,st){
      const box=obstacleBox(st,o),x=(box.x0+box.x1)/2,y=(box.y0+box.y1)/2,size=box.x1-box.x0;
      o.broken=true;
      const tones=mode==='drive'?['#9f5a3a','#2f6a64','#b98a55','#d9b878']:['#9f7047','#ce9e68','#6f4b30','#b67a50'];
      const count=reduced?6:14,pieces=[];
      for(let i=0;i<count;i++){
        const a=i*TAU/count+Math.random()*.4,v=size*(reduced?.9:1.6+Math.random()*1.3);
        pieces.push({vx:Math.cos(a)*v,vy:Math.sin(a)*v-size*.9,rot:Math.random()*TAU,vr:(Math.random()-.5)*(reduced?3:14),w:size*(.12+Math.random()*.22),h:size*(.05+Math.random()*.07),color:tones[i%tones.length]});
      }
      wreck={x,y,size,pieces};
      hit(false,{x,y},true);
    }
    function drawWreck(){
      if(!wreck||phase!=='miss')return;
      const t=phaseAge,{x,y,size}=wreck;
      if(t<.6){if(reduced)flare(ctx,x,y,size*.7,t/.6,false,true);else flash(ctx,x,y,size*1.25,t/.6);}
      const fade=clamp(1.25-t/.7,0,1);if(!fade)return;
      ctx.save();ctx.globalAlpha=fade;
      for(const q of wreck.pieces){
        const px=x+q.vx*t,py=y+q.vy*t+size*3.2*t*t;
        ctx.save();ctx.translate(px,py);ctx.rotate(q.rot+q.vr*t);
        ctx.fillStyle=q.color;ctx.fillRect(-q.w/2,-q.h/2,q.w,q.h);ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.strokeRect(-q.w/2,-q.h/2,q.w,q.h);
        ctx.restore();
      }
      ctx.restore();
    }
    function begin(retry=false){
      if(dead)return;
      if(index>=queue.length){if(phase!=='done'){phase='done';options.onEnd?.();}return;}
      if(!retry||!layout)layout=buildLayout();
      voiced=options.canHear?.(queue[index])!==false;
      const visualOnly=muted||!voiced||!options.onCue;
      assisted=(Boolean(retry)&&!crash?.hazard)||visualOnly;heard=false;cueNeedsGesture=false;
      atLaunch=false;launchPending=false;launchWait=0;launchGrace=.72;
      phase='approach';phaseAge=0;route=0;ready=false;savedInRound=false;crash=null;particle=null;lastSpot=null;asked=false;visibleCue=visualOnly;
      layout.obstacles.forEach(o=>{o.passed=false;o.broken=false;});wreck=null;
      if(retry){player=0;destination=0;speed=0;}
      if(pulse)selection=clamp(selection,0,layout.letters.length-1);
      release();group.replaceChildren();
      buttons=layout.letters.map((letter,i)=>{
        const b=document.createElement('button');b.type='button';b.className='fd-target';b.dataset.letter=String(letter);b.dataset.lane=String(i);
        b.setAttribute('aria-label',`${spec.object}, ${LETTERS[letter].glyph}`);
        const glyph=document.createElement('bdi');glyph.lang='ar';glyph.dir='rtl';glyph.textContent=LETTERS[letter].glyph;b.appendChild(glyph);group.appendChild(b);return b;
      });
      scene.dataset.round=String(index);scene.dataset.phase=phase;
      // This describes the visible traffic for assistive input and test replay.
      scene.dataset.obstacle=layout.obstacles.map(o=>o.lane+'@'+o.at.toFixed(2)).join(' ');
      updateTask();showMask();if(!consoleActive)replay();paint();
    }
    function hit(correct,point,object=false,motor=false){
      if(dead||phase!=='approach'||savedInRound)return;
      phase=correct?'success':'miss';phaseAge=0;scene.dataset.phase=phase;release();
      // A collision is a steering slip, not a wrong letter: it does not count against the letter.
      if(!object)options.onAssessment?.(queue[index],{kind:kind(),assisted:assisted||!heard||motor,correct});
      if(dead)return;
      if(correct){
        savedInRound=true;lastSpot=point;$('.fd-live').textContent=spec.result;fx('success');options.onSuccess?.(queue[index],index+1);
      }else{
        crash={x:point?.x??screenX(player),y:point?.y??h*.78,hazard:object};
        if(object)$('.fd-live').textContent=spec.crash;
        if(!object){assisted=true;visibleCue=true;}
        updateTask();fx('miss');window.Port?.haptic?.('miss');if(!object)options.onTry?.(queue[index]);
        // Let the collision, flash and recoil read before the retry appears.
      }
    }
    function orient(v){
      if(phase!=='approach'||paused)return;
      if(pulse){selection=clamp(v,0,layout.letters.length-1);chosenAim=true;fx('shift');return;}
      ready=true;const next=clamp(v,-1,1);if(Math.abs(next-destination)>.20)fx('shift');destination=next;
    }
    function move(dir){if(!layout)return;orient(pulse?selection+dir:Math.round(destination)+dir);}
    function hold(dir){if(!layout||paused||phase!=='approach'||consoleActive)return;cueFromGesture();move(dir);directionHeld=dir;heldFor=0;$(dir<0?'[data-left]':'[data-right]').setAttribute('data-held','');}
    function eventPoint(e){const rect=scene.getBoundingClientRect();return {x:clamp(e.clientX-rect.left,0,w),y:clamp(e.clientY-rect.top,0,h)};}
    function aimOrigin(){return {x:w*.225,y:h*.775};}
    function projectorScale(){return clamp(w/340,.76,1.52)*Math.min(1,h/430);}
    function shoot(pt){
      if(phase!=='approach'||paused||particle||!pt)return;
      cueFromGesture();ready=true;aim=pt;const b=aimOrigin(),angle=Math.atan2(pt.y-b.y,pt.x-b.x),velocity=Math.max(435,Math.hypot(w*.72,h*.42)*1.76)*(pace==='calm'?.91:1),offset=64*projectorScale();
      particle={x:b.x+Math.cos(angle)*offset,y:b.y+Math.sin(angle)*offset,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,age:0};shotAge=0;fx('shot');window.Port?.haptic?.('shot');
    }
    function targetTap(i){if(pulse){orient(i);shoot(targetPoint(i));}else orient(layout.lanes[i]);}
    on(scene,'pointerdown',e=>{
      if(!layout||phase!=='approach'||paused||consoleActive||e.button>0)return;
      e.preventDefault();cueFromGesture();scene.focus({preventScroll:true});activePointer=e.pointerId;scene.setPointerCapture?.(activePointer);
      const b=e.target.closest('.fd-target'),p=eventPoint(e);
      if(b)targetTap(Number(b.dataset.lane));else if(pulse){chosenAim=false;shoot(p);}else{const lane=(p.x/w-.5)/.282;orient(mode==='drive'?Math.round(lane):lane);}
    });
    on(scene,'pointermove',e=>{if(!layout||phase!=='approach'||paused)return;const p=eventPoint(e);if(activePointer===e.pointerId&&!pulse){const lane=(p.x/w-.5)/.282;orient(mode==='drive'?Math.round(lane):lane);}else if(pulse&&!particle&&e.pointerType==='mouse'){chosenAim=false;aim=p;}});
    const free=()=>{activePointer=null;};on(scene,'pointerup',free);on(scene,'pointercancel',free);on(scene,'lostpointercapture',free);
    on(group,'click',e=>{const b=e.target.closest('.fd-target');if(b&&e.detail===0)targetTap(Number(b.dataset.lane));});
    for(const [selector,dir] of [['[data-left]',-1],['[data-right]',1]]){
      const b=$(selector);on(b,'pointerdown',e=>{if(e.button>0)return;e.preventDefault();b.focus({preventScroll:true});b.setPointerCapture?.(e.pointerId);hold(dir);});
      on(b,'pointerup',release);on(b,'pointercancel',release);on(b,'lostpointercapture',release);on(b,'click',e=>{if(e.detail===0)move(dir);});
    }
    on(cue,'pointerdown',()=>{asked=false;clearTimeout(holdCueTimer);holdCueTimer=setTimeout(()=>{if(dead||paused||!layout)return;asked=true;assisted=true;visibleCue=true;updateTask();},520);});
    for(const ev of ['pointerup','pointercancel','pointerleave'])on(cue,ev,()=>clearTimeout(holdCueTimer));
    on(cue,'click',()=>{if(!asked)replay();asked=false;});on($('[data-review]'),'click',replay);
    on($('[data-resume]'),'click',()=>{if(manualHold)ownPause(false);else if(phase==='miss'){begin(true);scene.focus({preventScroll:true});}});
    on($('[data-pace]'),'click',()=>{pace=pace==='calm'?'normal':'calm';options.onPaceChange?.(pace);paceLabel();});
    on(document,'keydown',e=>{
      if(!shell.contains(document.activeElement)&&document.activeElement!==document.body)return;
      if(e.metaKey||e.ctrlKey||e.altKey||!layout)return;
      if(e.code==='KeyP'){e.preventDefault();if(!e.repeat&&!hostHold)ownPause(!manualHold);return;}
      if(paused||phase!=='approach'||consoleActive)return;
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code)){e.preventDefault();if(!e.repeat)hold(e.code==='ArrowLeft'||e.code==='ArrowUp'?-1:1);}
      else if(e.code==='KeyH'){assisted=true;visibleCue=true;updateTask();}
      else if(e.code==='Space'&&(document.activeElement===scene||document.activeElement===document.body)){
        e.preventDefault();if(!e.repeat){if(pulse){chosenAim=true;shoot(targetPoint(selection));}else if(mode==='drive')boost(true);}
      }
    });
    on(document,'keyup',e=>{if(e.code.startsWith('Arrow')||e.code==='Space')release();});
    on(window,'blur',()=>{previous=null;release();});on(document,'visibilitychange',()=>{previous=null;release();});
    // Call-sign console: before the first pass the crew hears the route's call sign and picks its letter.
    const glyphHtml=i=>`<bdi dir="rtl" lang="ar">${LETTERS[i].glyph}</bdi>`;
    function openConsole(){
      if(pulse||index>=queue.length)return false;
      const letters=[...new Set(queue)],others=letters.filter(i=>i!==queue[index]);
      const letter=others.length?others[Math.floor(Math.random()*others.length)]:queue[index];
      const visual=muted||!options.onCue||options.canHear?.(letter)===false;
      consoleState={letter,opts:choices(letter,pool??queue),visual,stage:visual?'memorize':'listen'};
      consoleActive=true;renderConsole();updateTask();
      if(!visual)consoleSay();
      panel.querySelector('button')?.focus({preventScroll:true});
      return true;
    }
    function renderConsole(note=''){
      const c=consoleState;
      if(!c){panel.hidden=true;panel.replaceChildren();return;}
      panel.hidden=false;
      let body;
      if(c.stage==='memorize')body=`<p class="fd-console-text">Запомни позывной рейса.</p><div class="fd-console-sign">${glyphHtml(c.letter)}</div><button type="button" class="fd-console-go" data-console="hide">Скрыть и выбрать</button>`;
      else if(c.stage==='done')body=`<p class="fd-console-text">Позывной принят. ${spec.go}</p><div class="fd-console-sign">${glyphHtml(c.letter)}</div>`;
      else body=`<p class="fd-console-text">${c.visual?'Какой был позывной?':'Послушай позывной рейса и выбери его букву.'}</p>${c.visual?'':`<button type="button" class="fd-console-listen" data-console="listen">${icon('voice',20)}<span>Послушать</span></button>`}<div class="fd-console-keys">${c.opts.map(i=>`<button type="button" data-console="pick" data-letter="${i}" aria-label="${LETTERS[i].glyph}">${glyphHtml(i)}</button>`).join('')}</div>`;
      panel.innerHTML=`<div class="fd-console-card" role="group" aria-label="Пульт позывного"><p class="fd-console-title">Пульт позывного</p>${body}<p class="fd-console-note" aria-live="polite">${note}</p></div>`;
    }
    function consoleSay(){
      const c=consoleState;if(!c||c.visual||paused||dead)return;
      const token=++cueVersion,b=panel.querySelector('[data-console="listen"]');b?.classList.add('is-playing');
      const settle=ok=>{
        if(dead||token!==cueVersion||consoleState!==c)return;
        panel.querySelector('[data-console="listen"]')?.classList.remove('is-playing');
        if(ok!==true)renderConsole('Нажми «Послушать», чтобы услышать позывной.');
      };
      try{Promise.resolve(options.onCue(c.letter,kind())).then(settle,()=>settle(false));}catch{settle(false);}
    }
    function closeConsole(){
      if(dead)return;
      if(paused){setTimeout(closeConsole,300);return;}
      consoleActive=false;consoleState=null;renderConsole();updateTask();replay();scene.focus({preventScroll:true});
    }
    on(panel,'click',e=>{
      const b=e.target.closest('[data-console]'),c=consoleState;
      if(!b||!c||paused||dead)return;
      const act=b.dataset.console;
      if(act==='listen'){consoleSay();return;}
      if(act==='hide'){c.stage='choose';renderConsole();panel.querySelector('[data-console="pick"]')?.focus({preventScroll:true});return;}
      if(act!=='pick'||!['listen','choose'].includes(c.stage))return;
      if(Number(b.dataset.letter)===c.letter){
        c.stage='done';cueVersion++;fx('success');renderConsole();setTimeout(closeConsole,700);return;
      }
      fx('miss');window.Port?.haptic?.('miss');
      if(c.visual){c.stage='memorize';renderConsole('Не тот знак. Посмотри ещё раз.');}
      else{renderConsole('Не тот позывной. Послушай ещё раз.');consoleSay();}
    });
    function camera(){
      const iw=img.naturalWidth||510,ih=img.naturalHeight||1022;
      const k=Math.max(w/iw,h/ih)*1.045;
      const bw=iw*k,bh=ih*k;
      const ox=(w-bw)*.5+(pulse||reduced?0:-player*w*.008);
      const oy=(h-bh)*.40+(reduced||pulse?0:Math.sin(time*.49)*1.3);
      return {x:ox,y:oy,w:bw,h:bh,vx:ox+bw*(mode==='fly'?.57:.50),vy:oy+bh*.385};
    }
    function project(lane,z){
      const c=camera(),ground=h*(mode==='drive'?.815:.793);
      return {x:c.vx+(screenX(lane)-c.vx)*z,y:c.vy+(ground-c.vy)*Math.pow(Math.max(.02,z),1.43)};
    }
    function targetPoint(i){
      if(pulse){
        const x=[.24,.62,.75][i]??.5,base=[.39,.31,.565][i]??.45,amp=(reduced?.42:1)*(1+chapter*.1);
        const kick=phase==='success'&&layout.letters[i]===queue[index]?Math.sin(phaseAge*14)*Math.exp(-5*phaseAge)*.025*amp:0;
        return {x:w*(x+Math.sin(time*.66+i*2.7)*.072*amp+kick),y:h*(base+Math.sin(time*.82+i*1.73)*.033*amp-kick*.45),r:sign*.50};
      }
      const z=gateZ(route),lane=layout.lanes[i],ground=project(lane,z);
      const room=w*.282*z,usable=Math.min(room*.91,actorSize*1.18*z);
      const height=(mode==='fly'?actorSize*1.61:actorSize*1.12)*z;
      const r=clamp(sign*(.27+.23*z),Math.min(15,sign*.27),sign*.61);
      return {x:ground.x,y:ground.y-height-r*.63,base:ground.y,width:usable,height,r,z};
    }
    function dynamics(dt){
      time+=dt;phaseAge+=dt;shotAge+=dt;
      if(phase==='done'||!layout||consoleActive)return;
      if(phase==='miss'){
        // A collision lets the crate burst apart before the restart button appears.
        if(phaseAge>=(crash?.hazard?.85:.39)&&mask.hidden){showMask();if(!dead)$('[data-resume]').focus({preventScroll:true});}return;
      }
      if(mode==='drive'&&directionHeld&&phase==='approach'){heldFor+=dt;if(heldFor>.38)boost(true);}
      const paceScale=pace==='calm'?.68:1;
      const advance=dt*paceScale*(throttle?1.57:1)/layout.length;
      if(atLaunch){
        if(launchPending){
          launchWait+=dt;
          if(launchWait>=7){cueVersion++;launchPending=false;atLaunch=false;cueNeedsGesture=true;assisted=true;visibleCue=true;updateTask();}
        }else if((launchGrace-=dt)<=0){atLaunch=false;updateTask();}
      }
      if(!atLaunch)travel+=dt*(phase==='success'?1.16:1)*paceScale*(throttle?1.65:1);
      if(phase==='success'){
        if(!pulse)route+=advance*1.4;
        if(phaseAge>=.88){index++;begin();}return;
      }
      if(pulse){
        if(!particle)return;
        const p=particle,ox=p.x,oy=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;p.age+=dt;
        for(let i=0;i<layout.letters.length;i++){
          const target=targetPoint(i);
          if(segmentDistance(target.x,target.y,ox,oy,p.x,p.y)<target.r*1.03){particle=null;hit(layout.letters[i]===queue[index],target);return;}
        }
        if(p.x<-15||p.x>w+15||p.y<-15||p.y>h+15||p.age>2.5){particle=null;hit(false,{x:clamp(p.x,10,w-10),y:clamp(p.y,10,h-10)},false,true);}return;
      }
      speed+=(37*(destination-player)-10.2*speed)*dt;player=clamp(player+speed*dt,-1.08,1.08);
      // A fresh route remains outside collision range until the player takes the helm.
      if(!atLaunch)route+=advance;
      // A crash needs real contact: the drawn crate and the drawn craft overlap on screen.
      // The check uses the same state and boxes as the drawing, so what you see is what counts.
      const body=actorBox();
      for(const o of layout.obstacles){
        if(o.passed||o.broken)continue;
        const st=obstacleState(o);
        if(st&&st.p>=.35&&touching(body,obstacleBox(st,o))){smash(o,st);return;}
        if(route>o.at+DEPTH){o.passed=true;updateTask();}
      }
      if(route<1)return;
      let chosen=0;for(let i=1;i<layout.lanes.length;i++)if(Math.abs(layout.lanes[i]-player)<Math.abs(layout.lanes[chosen]-player))chosen=i;
      const missLane=Math.abs(layout.lanes[chosen]-player)>.45;
      hit(!missLane&&layout.letters[chosen]===queue[index],targetPoint(chosen),false,missLane);
    }
    function background(){
      const c=camera();
      if(img.complete&&img.naturalWidth)ctx.drawImage(img,c.x,c.y,c.w,c.h);else{ctx.fillStyle=mode==='drive'?'#9a8072':'#234555';ctx.fillRect(0,0,w,h);}
      if(pulse)return;
      // Tie spacing and beacon separation expand from a common vanishing point.
      if(mode==='drive'){
        for(const lane of [-1,0,1]){
          const start={x:c.vx,y:c.vy};
          for(const d of [-.21,.21]){
            const p=project(lane+d,1.55);line(ctx,start.x,start.y,p.x,p.y,'#484137b3',3);line(ctx,start.x,start.y,p.x+1,p.y,'#e1c18a',1);
          }
          for(let k=0;k<15;k++){
            const q=(k/15+travel*.105)%1,z=.03+1.53*q*q;const a=project(lane-.24,z),b=project(lane+.24,z);
            line(ctx,a.x,a.y,b.x,b.y,`rgba(79,58,43,${.16+.46*q})`,.4+q*2.9);
          }
        }
      }else{
        for(let k=0;k<16;k++){
          const q=(k/16+travel*.074)%1,z=.065+1.48*q*q;
          [-1,1].forEach(side=>{const p=project(side*1.67,z),rise=h*.049*z,alpha=.19+.59*q;
            line(ctx,p.x,p.y-rise*.35,p.x,p.y,`rgba(130,100,64,${alpha})`,.75+2*q);
            oval(ctx,p.x,p.y-rise*.38,1+2.7*q,.8+1.8*q,`rgba(253,215,143,${alpha})`);
          });
        }
        if(!reduced){for(let k=0;k<16;k++){
          const z=(travel*.13+k*.061)%1,a=k*2.39996;let px=c.vx+Math.cos(a)*w*z*1.12,py=c.vy+Math.sin(a)*h*z*.75;
          line(ctx,px,py,px+Math.cos(a)*(1+3*z),py+Math.sin(a)*3*z,'#f9dfa34d',.8+z*.5);
        }}
      }
    }
    function drawObstacles(group){
      const gates=gateZ(route);
      for(const o of layout.obstacles){
        const st=obstacleState(o);
        if(o.broken||!st||st.z>1.45)continue;
        // Past the gates every obstacle is drawn over the craft: a crate in the craft's lane
        // stays visible until the moment it touches the craft.
        const layer=st.z<gates?'back':mode==='drive'&&st.p<=1?'mid':'front';
        if(layer!==group)continue;
        const size=obstacleSize(st),cx=st.x;
        ctx.save();ctx.globalAlpha=st.alpha;
        if(mode==='fly'){
          const crate=asset('hoisted-crate'),cw=size*.99,ch=crateHeight(cw);
          const angle=Math.sin(time*1.12+o.at*9)*(reduced?.009:.029),top=st.y-ch;
          const craneX=o.side<0?-w*.08:w*1.08,craneY=Math.min(top-ch*.25,h*.20);
          line(ctx,craneX,craneY,cx,top+ch*.045,'#473a2b',Math.max(1.3,size*.031));
          line(ctx,craneX,craneY-1,cx,top+ch*.045-1,'#c7a674',Math.max(.7,size*.011));
          ctx.translate(cx,top);ctx.rotate(angle);
          if(crate.complete&&crate.naturalWidth)ctx.drawImage(crate,-cw*.5,0,cw,ch);
          else{
            line(ctx,0,0,-cw*.43,ch*.37,ink,2);line(ctx,0,0,cw*.43,ch*.37,ink,2);
            ctx.fillStyle='#9f7047';ctx.fillRect(-cw*.48,ch*.37,cw*.96,ch*.62);ctx.strokeStyle=ink;ctx.strokeRect(-cw*.48,ch*.37,cw*.96,ch*.62);
            line(ctx,-cw*.43,ch*.41,cw*.42,ch*.94,'#ce9e68',3);line(ctx,cw*.43,ch*.41,-cw*.42,ch*.94,'#b67a50',3);
          }
        }else{
          const im=asset(cargoNames[o.cargo]),cw=size*.9,ch=cw*(im.naturalWidth?im.naturalHeight/im.naturalWidth:1);
          oval(ctx,cx,st.y,cw*.5,cw*.07,'#302b2559');
          if(im.complete&&im.naturalWidth)ctx.drawImage(im,cx-cw/2,st.y-ch,cw,ch);
        }
        ctx.restore();
      }
    }
    function drawActor(){
      const x=screenX(player),bob=reduced?0:Math.sin(time*1.9)*.8;
      if(mode==='fly'){
        const y=h*.793-actorSize*.42;
        if(!reduced){const glow=Math.max(0,.5+Math.sin(time*16)*.2);oval(ctx,x,y+actorSize*.41,actorSize*.09,actorSize*(.032+glow*.02),'#efc98580');}
        stern(ctx,x,y+bob,actorSize,time,clamp(speed*.068,-.16,.16),reduced);
      }else{
        const ground=h*.815,cw=actorSize*.72,ch=cw*440/299,shake=Math.sin(time*(throttle?17:11))*(reduced?.3:throttle?1.2:.6);
        oval(ctx,x,ground,cw*.55,actorSize*.07,'#302b2569');
        ctx.save();ctx.translate(x,ground+shake);ctx.rotate(clamp(speed*.012,-.035,.035));raster(ctx,'cart-back',-cw/2,-ch,cw,ch);ctx.restore();
      }
    }
    function shake(){if(!crash||phase!=='miss'||reduced||phaseAge>.32)return 0;return Math.sin(phaseAge*91)*4*(1-phaseAge/.32);}
    function gantry(){
      const left=targetPoint(0),right=targetPoint(layout.lanes.length-1);
      const pad=w*.158*left.z, lx=left.x-pad,rx=right.x+pad, rail=left.base-left.height, girder=3+left.z*3;
      for(const x of [lx,rx]){
        line(ctx,x,rail,x,left.base,ink,girder);line(ctx,x-1,rail,x-1,left.base,'#b79662',Math.max(1.3,girder*.43));
        oval(ctx,x,left.base,girder,2,'#9b784b',ink,1);
      }
      for(const y of [rail-girder,rail+girder]){line(ctx,lx,y,rx,y,ink,girder*.65);line(ctx,lx,y-1,rx,y-1,'#c7ab7b',1.3);}
      for(let j=0;j<12;j++){const a=lx+(rx-lx)*j/12,b=lx+(rx-lx)*(j+1)/12;line(ctx,a,rail+(j%2?girder:-girder),b,rail+(j%2?-girder:girder),'#756342',1.65);}
    }
    function paint(){
      if(dead||!ctx||!layout)return;
      const tremor=shake();ctx.save();ctx.translate(tremor,Math.abs(tremor)*.27);background();
      if(!pulse)drawObstacles('back');
      if(mode==='drive')gantry();
      for(let i=0;i<layout.letters.length;i++){
        const p=targetPoint(i),active=pulse&&chosenAim&&i===selection;
        if(mode==='fly')arch(ctx,p.x,p.base,p.width,p.height,'#d7ad6f');
        plate(ctx,p.x,p.y,p.r,time+i,active,mode);
        const b=buttons[i],d=p.r*2;
        b.style.setProperty('--diameter',d.toFixed(2)+'px');b.style.transform=`translate(${(p.x-d/2+tremor).toFixed(2)}px,${(p.y-d/2+Math.abs(tremor)*.27).toFixed(2)}px)`;
        b.toggleAttribute('data-selected',active);const tab=phase==='approach'&&!paused?0:-1;if(b.tabIndex!==tab)b.tabIndex=tab;
      }
      if(pulse){
        if(chosenAim&&!particle&&phase==='approach')aim=targetPoint(selection);
        const base=aimOrigin(),angle=Math.atan2(aim.y-base.y,aim.x-base.x);
        emitter(ctx,base.x,base.y,projectorScale(),angle,shotAge,reduced);
        if(particle){const p=particle;line(ctx,p.x-p.vx*.028,p.y-p.vy*.028,p.x,p.y,'#efb76dc7',7);line(ctx,p.x-p.vx*.023,p.y-p.vy*.023,p.x,p.y,'#ffecb4',2.4);oval(ctx,p.x,p.y,3.8,3.8,'#fff5ce');}
      }else{
        drawObstacles('mid');drawActor();drawObstacles('front');drawWreck();
        if(mode==='fly'&&route>.91){for(let i=0;i<layout.lanes.length;i++)if(Math.abs(layout.lanes[i]-player)<.55){const p=targetPoint(i);arch(ctx,p.x,p.base,p.width,p.height,'#e4be80',true);}}
      }
      if(phase==='success'&&lastSpot){
        const t=Math.min(1,phaseAge/.72),r=lastSpot.r||sign*.55;
        if(pulse&&!reduced)flash(ctx,lastSpot.x,lastSpot.y,r*1.58,t);
        flare(ctx,lastSpot.x,lastSpot.y,r,t,true,reduced);
      }
      if(phase==='miss'&&crash&&phaseAge<.42){
        if(!crash.hazard)flare(ctx,crash.x,crash.y,sign*.48,phaseAge/.42,false,reduced);
        ctx.fillStyle=`rgba(165,76,45,${.14*(1-phaseAge/.42)})`;ctx.fillRect(0,0,w,h);
      }
      ctx.restore();
    }
    function resize(){
      const rect=scene.getBoundingClientRect(),oldW=w,oldH=h;w=Math.max(1,rect.width);h=Math.max(1,rect.height);
      if(oldW>1&&oldH>1){
        const kx=w/oldW,ky=h/oldH;
        for(const p of [aim,particle,lastSpot,crash,wreck])if(p){p.x*=kx;p.y*=ky;}
        if(particle){particle.vx*=kx;particle.vy*=ky;}
      }
      const dpr=Math.min(window.devicePixelRatio||1,2.5);
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);ctx.lineJoin='round';ctx.lineCap='round';ctx.imageSmoothingEnabled=true;if('imageSmoothingQuality' in ctx)ctx.imageSmoothingQuality='high';
      sign=clamp(Math.min(w*.16,h*.16),43,77);actorSize=Math.min(w*(mode==='drive'?.315:.25),h*(mode==='drive'?.24:.167));
      paint();
    }
    function tick(now){
      if(dead)return;
      if(!document.hidden&&!paused){dynamics(previous===null?0:Math.min(.05,(now-previous)/1000));if(dead)return;paint();}
      previous=document.hidden||paused?null:now;if(phase!=='done')frame=requestAnimationFrame(tick);
    }
    const observer=new ResizeObserver(resize);observer.observe(scene);resize();
    const api={pause,setSettings,destroy(){if(dead)return;dead=true;clearTimeout(holdCueTimer);release();cueVersion++;cancelAnimationFrame(frame);observer.disconnect();ac.abort();window.Score?.suspend(false,'field');shell.remove();}};
    queueMicrotask(()=>{if(dead)return;consoleActive=!pulse&&index<queue.length;begin();if(dead||phase==='done')return;if(consoleActive)openConsole();const active=document.activeElement;if(!paused&&(!active||active===document.body||active.contains(host)))scene.focus({preventScroll:true});frame=requestAnimationFrame(tick);});
    return api;
  }
  return {mount,drawSkiff};
})();
