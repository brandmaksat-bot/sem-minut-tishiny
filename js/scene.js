/* Side-view stages use the same paper coordinate system as the full illustrated plates. */
window.StageScene = (() => {
  'use strict';
  const W = 764, H = 508, TAU = Math.PI * 2;
  const pages = ['records','post','dock','observatory','garden','beacon','council'];
  const floors = [468,470,441,465,470,466,471];
  const rest = [[.38,.55],[.55,.37],[.49,.65],[.38,.57],[.40,.61],[.44,.60],[.49,.66]];
  const ink = '#352a23';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a,b,t) => a + (b-a)*t;
  const smooth = t => t*t*(3-2*t);
  const shapes = new Map();
  const pigments = new Map();

  function pigment(c,hex) {
    if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/i.test(hex))return hex;
    if(pigments.has(hex))return pigments.get(hex);
    const tile=document.createElement('canvas');tile.width=tile.height=48;
    const g=tile.getContext('2d'),image=g.createImageData(48,48);
    const value=parseInt(hex.slice(1),16),rgb=[value>>16,(value>>8)&255,value&255];
    let seed=127;
    for(let i=0;i<48*48;i++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const tooth=(seed/4294967296-.49)*25.0+2.9*Math.sin((i%48)*.41+Math.floor(i/48)*.12);
      for(let j=0;j<3;j++)image.data[i*4+j]=rgb[j]+tooth;
      image.data[i*4+3]=255;
    }
    g.putImageData(image,0,0);
    const paint=c.createPattern(tile,'repeat');paint.setTransform(new DOMMatrix().scale(.48));
    pigments.set(hex,paint);return paint;
  }

  function shape(c, d, fill, stroke = ink, width = .77) {
    let path = shapes.get(d);
    if (!path) {
      path = new Path2D(d);
      shapes.set(d,path);
    }
    if (fill) { c.fillStyle = pigment(c,fill); c.fill(path); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path); }
    return path;
  }

  function ellipse(c,x,y,rx,ry,fill,stroke,weight=.8) {
    c.beginPath(); c.ellipse(x,y,rx,ry,0,0,TAU);
    if (fill) {c.fillStyle=fill;c.fill();}
    if (stroke) {c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
  }

  function line(c,x,y,xx,yy,color=ink,weight=.8) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(xx,yy); c.strokeStyle=color; c.lineWidth=weight; c.stroke();
  }

  function coloredShape(c, fill, width=.78) {
    c.closePath(); c.fillStyle=pigment(c,fill);c.fill(); c.lineWidth=width; c.strokeStyle=ink;c.stroke();
  }

  // Cut cloth wraps the limb all the way to its joint. A fold on the outside
  // follows the bend, so the knees and elbows remain readable at phone scale.
  function sleeve(c, from, to, topWidth, endWidth, color, lit, detail=true) {
    const dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);
    c.save(); c.translate(from.x,from.y); c.rotate(Math.atan2(-dx,dy));
    c.beginPath(); c.moveTo(-topWidth,-.4);
    c.quadraticCurveTo(-topWidth-1,len*.42,-endWidth-.4,len-.8);
    c.quadraticCurveTo(-.5,len+2,endWidth,len);
    c.quadraticCurveTo(endWidth+.6,len*.6,topWidth+.1,1);
    c.quadraticCurveTo(0,-topWidth*.55,-topWidth,-.4); coloredShape(c,color);
    if(detail) {
      c.save();c.clip();
      const turn=c.createLinearGradient(-topWidth,0,topWidth,.7);
      turn.addColorStop(0,'rgba(249,218,156,.20)');turn.addColorStop(.52,'rgba(136,103,71,.025)');
      turn.addColorStop(1,'rgba(55,43,33,.25)');c.fillStyle=turn;c.fillRect(-topWidth-2,-3,2*topWidth+4,len+6);
      c.restore();
      line(c,-topWidth*.70,2,-endWidth*.9,len*.57,lit,.66);
      line(c,endWidth*.78,len*.78,-endWidth*.32,len*.84,'#675741',.52);
      line(c,endWidth*.8,len*.86,endWidth*.19,len*.89,'#806d55',.42);
    }
    c.restore();
  }

  function legJoints(hip, foot) {
    const dx=foot.x-hip.x,dy=foot.y-hip.y,d=Math.max(.001,Math.hypot(dx,dy));
    const thigh=22.3, shin=21.7;
    const along=clamp((thigh*thigh-shin*shin+d*d)/(2*d),0,thigh);
    const across=Math.sqrt(Math.max(0,thigh*thigh-along*along));
    return {x:hip.x+(along*dx+across*dy)/d,y:hip.y+(along*dy-across*dx)/d};
  }

  function trousers(c, leg, near) {
    const color=near?'#b8a783':'#9e8d70';
    sleeve(c,leg.hip,leg.knee,4.0,3.55,color,'#ddc9a1');
    sleeve(c,leg.knee,leg.ankle,3.62,2.7,color,'#d7c29a');
    c.save();c.translate(leg.heel.x,leg.heel.y);c.rotate(leg.pitch);
    shape(c,'M-3.1 -11 Q-1 -9.5 2.8 -10 L2.8 -5.3 Q3.8 -3.4 7.3 -2.7 Q10 -2.1 9.1 -.7 Q8.1 .2 4 .3 L-3.7 .15 Q-4.8 -.5 -4.1 -2.7 Z',near?'#c2af8a':'#a08d70');
    shape(c,'M-4.2 -.8 Q1 .2 9.2 -1.6 L9.3 -.45 Q6.1 1.0 -3.9 .25 Z','#564733',ink,.46);
    shape(c,'M-2.7 -8.6 Q.1 -7.3 2 -8.6 M-.7 -4 Q1 -4.8 2.7 -4.5 M4.7 -2.5 L6.4 -2.4',null,'#776247',.46);
    c.restore();
  }

  function arm(c, safa, near, swing, breath, liftHand, reach) {
    const shoulder={x:near?-1.8:3.55,y:near?-72.5:-73.5};
    const a=near?swing:-swing;
    const upper=-.043+a*.42+breath*.017-liftHand*.10+reach*(near?.60:-.11);
    const lower=.25+a*.34+Math.max(a,0)*.22+liftHand*.60+reach*(near?1.04:.16);
    const elbow={x:shoulder.x+12.8*Math.sin(upper),y:shoulder.y+12.8*Math.cos(upper)};
    const wrist={x:elbow.x+12.3*Math.sin(lower),y:elbow.y+12.3*Math.cos(lower)};
    const cloth=safa?(near?'#a56549':'#82533e'):(near?'#c3b28e':'#a29276');
    const light=safa?'#c48860':'#e0cba3';
    sleeve(c,shoulder,elbow,safa?4.7:4.05,safa?4:3.45,cloth,light);
    sleeve(c,elbow,wrist,safa?4.05:3.5,2.70,cloth,light);
    c.save();c.translate(shoulder.x,shoulder.y);c.rotate(-upper);
    shape(c,'M-3.85 1.8 Q-1.6 -2.35 2 -1.25 Q3.8 -.2 4.0 2.75 M-2.8 2.6 Q-2.1 1.05 -1.15 .6',null,safa?'#744b36':'#817057',.49);
    c.restore();
    if (safa) {
      line(c,shoulder.x-2,shoulder.y+2,elbow.x+2,elbow.y-3,'#76503d',.5);
      line(c,elbow.x-2.7,elbow.y-3,shoulder.x+2.3,shoulder.y+5,'#76503d',.45);
      line(c,elbow.x-2,elbow.y+1,wrist.x+1.6,wrist.y-3,'#79523e',.43);
    }
    c.save();c.translate(wrist.x,wrist.y);c.rotate(-lower);
    shape(c,'M-2.8 -2.9 Q-.6 -1.3 2.8 -2.4 L2.9 .0 Q0 1.3 -2.8 .2 Z',safa?'#6c4a34':'#796e53',ink,.57);
    shape(c,'M-2.5 -.15 Q-.8 .65 1.9 -.1 L3.7 2.0 Q4.7 3.8 3.6 4.1 L2.25 3.25 Q3.55 5.95 2.4 6.5 Q.6 7 -1.1 5.6 Q-2.4 4.45 -2.85 2.3 Z',near?'#c1ad83':'#a49272',ink,.64);
    line(c,1.3,4,2.42,5.9,'#7f6d54',.43);
    c.restore();
  }

  function tulip(c,x,y,size) {
    c.save();c.translate(x,y);c.scale(size,size);
    shape(c,'M0 -3.7 Q1.1 -1.55 1.7 -.35 Q2.1 .75 .1 2.1 Q-1.6 1.5 -1.5 .0 Q-1.35 -1.55 0 -3.7 Z','#ae745a','#dbc295',.53);
    shape(c,'M-3.2 -.8 Q-3.0 2.5 -.1 3.7 Q2.8 2.5 3.05 -.9 M-.15 3.65 L-.1 2.4',null,'#cab687',.63); c.restore();
  }

  function coat(c,safa,skirtSwing,bodyTurn) {
    const width=safa?1.13:1;
    c.save(); c.scale(width,1);
    const tail=skirtSwing;
    c.beginPath();c.moveTo(-4.3,-79.2);c.quadraticCurveTo(-9.1,-77.3,-9.6,-71.7);
    c.quadraticCurveTo(-9.8,-64.7,-8.7,-58.1);
    c.bezierCurveTo(-9.4,-49.2,-11.2+tail,-35.6,-13.1+tail,-24.3);
    c.quadraticCurveTo(-3.3+tail,-19.2,12.9+tail,-22.1);
    c.bezierCurveTo(11.9+tail,-31.2,8.35,-48.9,8.3,-57);
    c.quadraticCurveTo(10,-68,7.15,-74);c.quadraticCurveTo(3,-78.6,.2,-80);
    coloredShape(c,safa?'#9b5b40':'#737663',.92);
    c.save(); c.clip();
    const wash=c.createLinearGradient(-11,-37,11,-40);
    wash.addColorStop(0,'rgba(55,42,30,.19)');wash.addColorStop(.31,'rgba(68,53,34,.10)');
    wash.addColorStop(.7,'rgba(239,209,152,.13)');wash.addColorStop(1,'rgba(92,64,42,.08)');
    c.fillStyle=wash;c.fillRect(-17,-82,35,66);
    // Seams, stamped dye and quilting are carried by the fabric.
    if(safa) {
      for(let x=-60;x<60;x+=8.65) {
        line(c,x,-80,x+36+tail,-16,'#714834',.62);
        line(c,x+3.1,-80,x-28+tail,-16,'#704735',.63);
      }
    } else {
      shape(c,'M-5 -74 Q-4 -64 -5 -57 Q-6 -47 -8.5 -30 M7 -56 Q7 -41 10 -28',null,'#575b4b',.63);
    }
    shape(c,'M-7.7 -55.9 Q-7.5 -49.0 -10.2 -42.1 Q-7.8 -48 -6.4 -54.8 Z','rgba(48,43,33,.13)',null);
    shape(c,'M4.6 -54.1 Q6.2 -50.2 6.3 -43.7 M4 -53 L5.3 -50.5 M-6.3 -33.2 L-7.55 -29',null,'rgba(58,46,34,.43)',.48);
    for(let i=0;i<38;i++) {
      const px=((i*43)%26)-12.8, py=-25-((i*37)%51);
      line(c,px,py,px+.6,py-.2,i%3?'#5e5546':'#bfa67f',.33);
    }
    c.beginPath();c.moveTo(-9,-70);c.bezierCurveTo(-10,-50,-15+tail,-29,-11+tail,-23.9);
    c.quadraticCurveTo(-5+tail,-21,-1+tail,-21);c.strokeStyle='rgba(48,43,35,.28)';c.lineWidth=2.3;c.stroke();
    if(!safa) {
      c.beginPath();c.moveTo(-13.5+tail,-26.3);c.quadraticCurveTo(-2.2+tail,-21.6,13+tail,-24.2);c.strokeStyle='#cbb387';c.lineWidth=.85;c.stroke();
      for(let i=0;i<3;i++)tulip(c,-9+tail+i*8.15,-28.4+(i===1?1.0:0),.95);
    }
    c.restore();
    // The overlap down the coat and the reinforced slit keep the silhouette tailored.
    c.beginPath();c.moveTo(6.7+bodyTurn,-74);c.quadraticCurveTo(5.2,-66.8,6,-57.5);c.quadraticCurveTo(7,-41,10.5+tail,-22.5);
    c.strokeStyle=safa?'#c0845e':'#b7ac89';c.lineWidth=1.1;c.stroke();
    shape(c,'M-9.2 -56.6 Q-1.2 -55.55 8.6 -57.3 L8.6 -54.4 Q.0 -52.7 -9.35 -54.0 Z','#61472f',ink,.61);
    shape(c,'M-.4 -56.15 L2.1 -56.2 L2.25 -53.7 L-.35 -53.7 Z','#ad8b52',ink,.5);
    if(safa) {
      shape(c,'M-8 -55.7 L-6.7 -55.6 L-6.8 -50.2 L-8.3 -50.1 Z','#bb9659');
      shape(c,'M-9.8 -50.9 L-3 -50.8 L-2.6 -42.4 Q-5.8 -41.0 -10.0 -42.5 Z','#93704d',ink,.66);
      shape(c,'M-10 -50.7 L-3.2 -50.7 L-3.1 -47.7 L-6 -46.6 L-10 -48 Z','#ab8656',ink,.5);
      ellipse(c,-6.2,-48,.52,.52,'#d8bd79');
      line(c,-1.7,-54,-.2,-44,'#4e4335',1.25);
      ellipse(c,-1.74,-54.4,.94,1.2,null,'#ad915e',.49);
    }
    c.restore();
  }

  function helmet(c,safa,nod) {
    c.save();c.translate(.7,-81.5);c.rotate(nod);
    const main=safa?'#b1884e':'#784b44';
    shape(c,'M-5.8 .1 Q-10.0 -4.3 -9.1 -11.1 Q-8.7 -17 -3.8 -18.3 Q2.4 -20.0 7.0 -15.1 Q10.35 -11.9 9.1 -6.0 Q8.0 -.5 4.1 2.1 L-.6 3.3 Z',main,ink,.96);
    shape(c,'M-8.2 -10.5 Q-8.45 -2.4 -2.3 -.3 L1.5 2.35 L-.7 2.5 Q-7.8 1.1 -8.8 -7.3 Z','rgba(42,32,28,.26)',null);
    shape(c,'M-6.25 -14.4 Q-4.1 -17.9 -.4 -17.9 L1.4 -17.05 Q-1.3 -17.2 -3.3 -15.45 Z','rgba(239,204,147,.16)',null);
    shape(c,'M-7.9 -12.1 Q-5.3 -17.9 -.6 -17.5 Q2.0 -17.9 4.4 -15.34',null,safa?'#d7ab67':'#a17969',.82);
    shape(c,'M-7.7 -4.2 Q-6.5 .0 -1.2 2.55 L1.7 1.8 Q-3 -1.0 -4.7 -5.5 Z',safa?'#83663d':'#593b36',null);
    shape(c,'M.45 -11.7 Q4.0 -11.5 9.2 -12.25 Q9.85 -9.8 8.35 -5.1 L5.3 .8 L1.1 1.68 Q-.88 .5 -1.32 -2.65 L-2.35 -7.55 Q-2.85 -10.1 .45 -11.7 Z',safa?'#caa76a':'#805b4d',ink,.67);
    shape(c,'M.3 -10.55 Q4.5 -10.15 8.95 -11.35 Q9.2 -9.0 7.75 -5.25 L4.65 -.15 L1.4 .65 Q.12 .3 -.45 -2.5 L-1.52 -7.7 Q-1.8 -9.34 .3 -10.55 Z','#202a2b',ink,.61);
    shape(c,'M-.2 -9.4 Q1.6 -9.6 4.4 -9.9',null,'#7b8985',.62);
    ellipse(c,-4.75,-6.9,1.15,1.2,safa?'#bd9757':'#946e58',ink,.56);
    line(c,-5.15,-6.8,-4.42,-7.2,ink,.38);
    shape(c,'M-7.45 -.75 Q-4 3.3 .1 3.5 L4.55 2.2 L6.1 3.4 Q3.2 5.8 -.2 6.12 Q-4.65 5.35 -8.6 2.6 Z',safa?'#b19164':'#baaa85',ink,.72);
    shape(c,'M-7.1 2.0 Q-2.6 5.7 .85 4.7',null,'#7e714e',.55);
    c.restore();
  }

  function actorPose(actor,time,reduced) {
    const scale=actor.scale;
    const walking=Boolean(actor.step);
    const phase=walking?actor.step.t:0;
    const passing=walking?Math.sin(phase*Math.PI):0;
    const breath=reduced?0:Math.sin(time*1.65+actor.offset);
    const stance=actor.feet.map(f=>(f.x-actor.x)*actor.dir/scale);
    const swing=walking?clamp((stance[0]-stance[1])/28,-1,1):0;
    // At double support the pelvis drops to accommodate the longer stride.
    const bob=1.8*Math.abs(swing)-.45*passing+.24*breath;
    const legs=actor.feet.map((f,i)=>{
      const heel={x:stance[i],y:-f.lift/scale};
      const hip={x:i===1?-.7:.68,y:-46.8+bob};
      const ankle={x:heel.x-.28,y:heel.y-3.4};
      return {heel,hip,ankle,knee:legJoints(hip,ankle),pitch:f.pitch};
    });
    return {legs,swing,breath,bob,passing,phase,walking};
  }

  function drawActor(c,actor,time,ground,reduced) {
    const safa=actor.safa,pose=actorPose(actor,time,reduced);
    c.save(); c.translate(actor.x,ground); c.scale(actor.dir*actor.scale,actor.scale);
    ellipse(c,.7,.62,safa?14.0:13.05,1.95,'rgba(39,31,24,.25)');
    ellipse(c,.72,.44,9.2,1.05,'rgba(33,26,21,.18)');
    trousers(c,pose.legs[0],false); trousers(c,pose.legs[1],true);
    c.translate(0,pose.bob);
    c.translate(0,-46);c.rotate((pose.walking?.017*pose.passing:.004*pose.breath)+actor.reach*.07);c.translate(0,46);
    const gesture=pose.walking||reduced?0:Math.pow(Math.max(0,Math.sin(time*.49+actor.offset)),4)*.52;
    arm(c,safa,false,pose.swing,pose.breath,gesture*.44,actor.reach);
    const sway=pose.walking?pose.swing*1.4-1.35:pose.breath*.27;
    coat(c,safa,sway,pose.swing*.45);
    helmet(c,safa,(pose.walking?.019*pose.passing:.009*pose.breath)+gesture*.055+actor.reach*.085);
    arm(c,safa,true,pose.swing,pose.breath,gesture,actor.reach);
    c.restore();
  }

  function makeActor(x,safa,scale,dir) {
    return {x,dir,safa,scale,offset:safa?2.45:.8,
      feet:[{x:x-2.9*scale,lift:0,pitch:0},{x:x+2.9*scale,lift:0,pitch:0}],
      step:null,target:x,delay:0,finish:null,idleDir:null,inspection:null,reach:0};
  }

  function stopAt(actor,dest) {
    actor.target=dest;
    actor.finish=null;
    actor.idleDir=null;
    actor.inspection=null;
  }

  function planStep(a) {
    const dx=a.target-a.x;
    if(Math.abs(dx)<.1) return false;
    const dir=Math.sign(dx), gap=2.9*a.scale, span=28.0*a.scale;
    const order=(a.feet[0].x-a.feet[1].x)*dir<=0?[0,1]:[1,0];
    const moving=a.feet[order[0]], support=a.feet[order[1]];
    const remaining=(a.target-support.x)*dir;
    const landingX=remaining>gap+.12?support.x+dir*Math.min(span,remaining+gap):2*a.target-support.x;
    if(Math.abs(landingX-moving.x)<.12) return false;
    const nextCenter=(landingX+support.x)/2;
    const dist=Math.abs(nextCenter-a.x);
    a.dir=dir;
    a.step={foot:order[0],fromX:moving.x,toX:landingX,rootFrom:a.x,rootTo:nextCenter,
      height:Math.min(8.5*a.scale,Math.abs(landingX-moving.x)*.24),
      duration:clamp(dist/(67*a.scale),.205,.455),t:0,
      finishing:Math.abs(nextCenter-a.target)<.1};
    return true;
  }

  function updateActor(a,dt,reduced) {
    if(a.inspection) {
      const inspection=a.inspection;
      inspection.time+=dt;
      a.reach=smooth(Math.min(1,inspection.time/.31));
      if(inspection.time>=.31) {
        a.inspection=null;
        inspection.done();
      }
      return;
    }
    a.reach=Math.max(0,a.reach-dt*2.7);
    if(a.delay>0) {a.delay-=dt;return;}
    // The time left over when a step lands goes into the next step in the same frame.
    // Otherwise the body stood still for one frame at every footfall and the walk jerked.
    let left=dt;
    for(let guard=0;guard<4;guard++) {
      if(!a.step && !planStep(a)) {
        if(a.idleDir) a.dir=a.idleDir;
        const done=a.finish;
        a.finish=null;
        if(done) done();
        return;
      }
      const s=a.step, f=a.feet[s.foot], use=Math.min(left,(1-s.t)*s.duration);
      left-=use; s.t=Math.min(1,s.t+use/s.duration);
      const t=s.t, swing=Math.sin(t*Math.PI);
      f.x=mix(s.fromX,s.toX,smooth(t));
      f.lift=s.height*swing;
      f.pitch=(.245*Math.sin(TAU*t)+.06*swing)*(reduced?.65:1);
      a.x=mix(s.rootFrom,s.rootTo,s.finishing?1-Math.pow(1-t,1.35):t);
      if(t<1) return;
      f.x=s.toX; f.lift=0; f.pitch=0; a.x=s.rootTo; a.step=null;
      if(left<=1e-6) return;
    }
  }

  // Warping the print itself keeps the original pencil line and wood grain on
  // a swinging prop. The outer edges are fixed, including the anchor and floor.
  function swayPrint(c,img,box,amount) {
    if(!img.complete || !img.naturalWidth || Math.abs(amount)<.05) return;
    const [left,bodyL,bodyR,right,top,bottom,apron]=box;
    const strip=3,sx=img.naturalWidth/W,sy=img.naturalHeight/H;
    for(let y=top;y<bottom+apron;y+=strip) {
      const row=Math.min(strip,bottom+apron-y),cy=y+row*.5;
      const weight=cy<=bottom?clamp((cy-top)/(bottom-top),0,1):(bottom+apron-cy)/apron;
      const dx=amount*weight;
      c.drawImage(img,left*sx,y*sy,(bodyL-left)*sx,row*sy,left,y,bodyL-left+dx,row+.18);
      c.drawImage(img,bodyL*sx,y*sy,(bodyR-bodyL)*sx,row*sy,bodyL+dx,y,bodyR-bodyL,row+.18);
      c.drawImage(img,bodyR*sx,y*sy,(right-bodyR)*sx,row*sy,bodyR+dx,y,right-bodyR-dx,row+.18);
    }
  }

  function turnWheel(c,img,x,y,rx,ry,angle) {
    if(!img.complete || !img.naturalWidth) return;
    c.save();c.translate(x,y);c.scale(1,ry/rx);
    c.beginPath();c.arc(0,0,rx,0,TAU);c.clip();c.rotate(angle);
    // Source coordinates are scene units; the print itself may be larger than 764 × 508.
    const sx=img.naturalWidth/W,sy=img.naturalHeight/H;
    c.drawImage(img,(x-rx)*sx,(y-ry)*sy,2*rx*sx,2*ry*sy,-rx,-rx,2*rx,2*rx);
    c.restore();
  }

  function hand(c,x,y,len,theta,width=1.3) {
    c.save();c.translate(x,y);c.rotate(theta);
    line(c,0,5,0,-len,ink,width+1.15);
    line(c,0,4.6,0,-len,'#d4ad68',width);
    ellipse(c,0,0,2.1,2.1,'#dbaf63',ink,.8);c.restore();
  }

  function windowArches(c,arches) {
    c.beginPath();
    for(const [x,y,w,h] of arches) {
      c.moveTo(x,y+h);c.lineTo(x,y+w*.42);
      c.quadraticCurveTo(x+w*.04,y+w*.19,x+w*.5,y);
      c.quadraticCurveTo(x+w*.95,y+w*.19,x+w,y+w*.42);
      c.lineTo(x+w,y+h); c.closePath();
    }
    c.clip();
  }

  function courier(c,x,y,scale,t) {
    c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(Math.sin(t*1.1)*.025);
    // Air astern moves with the propeller. The leech of the sail bends downstream.
    c.strokeStyle='rgba(205,187,150,.47)';c.lineWidth=.8;
    for(let i=0;i<3;i++) {
      const u=(t*1.5+i*.32)%1;
      c.beginPath();c.moveTo(-20-u*17,i*1.5+1);c.quadraticCurveTo(-24-u*18,2+i*.9,-26-u*19,3+i*.72);c.stroke();
    }
    shape(c,'M-23 -.4 Q-16 2.7 .6 1.2 Q15 .4 24 -5.3 Q17.7 5.2 4.3 7.0 L-12.5 6.4 Q-20 4.9 -23 -.4 Z','#765239','#433b2d',1);
    shape(c,'M-18 2.1 Q2.5 5.5 20 -2.1',null,'#b49668',1.0);
    line(c,-1.7,1.3,-1.2,-26,'#554532',1.5);
    c.beginPath();c.moveTo(-1.3,-24);c.lineTo(15,-9.6);
    c.quadraticCurveTo(9,-7+Math.sin(t*2.7)*1.3,-1.8,-6.8);c.quadraticCurveTo(.8,-13.1,-1.3,-24);
    c.closePath();c.fillStyle='#c9b797';c.fill();c.strokeStyle='#66513b';c.lineWidth=.78;c.stroke();
    c.beginPath();c.moveTo(-2,-22.3);c.lineTo(-14,-9);
    c.quadraticCurveTo(-8,-6.5+Math.sin(t*2.7+.5)*1.2,-2.5,-8.2);c.closePath();c.fillStyle='#b8a482';c.fill();c.stroke();
    const flutter=Math.sin(t*6.2)*1.2;
    c.beginPath();c.moveTo(-1.2,-25);c.quadraticCurveTo(-5.3,-27.1+flutter,-8.1,-24.6+flutter);
    c.lineTo(-1.2,-23.6);c.fillStyle='#9e6549';c.fill();
    line(c,-22,2,-23.1,2,'#64503b',2);
    line(c,-23,2-3.8*Math.sin(t*16),-23,2+3.8*Math.sin(t*16),'#a99169',1.17);
    c.restore();
  }

  function moteLight(c,t,chapter) {
    for(let i=0;i<12;i++){
      const x=(i*167.3+(chapter+1)*121.1+t*(1.9+(i%3)*1.7))%W;
      const y=70+(i*83.21)%294+Math.sin(t*.66+i)*3.1;
      const alpha=.10+.13*(1+Math.sin(i+t*.48))/2;
      ellipse(c,x,y,i%3===0?1.12:.7,i%3===0?.81:.59,'rgba(250,218,162,'+alpha+')');
    }
  }

  function archive(c,img,t) {
    swayPrint(c,img,[441,452,507,516,34,159,9],Math.sin(t*1.8)*3.7);
    turnWheel(c,img,719,239,16.9,25.9,t*.80);
    turnWheel(c,img,711,182,8.35,12.05,-t*1.24);
    c.save();windowArches(c,[[32,79,79,214],[142,67,113,225],[297,80,74,210]]);
    courier(c,-32+((t*13+86)%440),172+Math.sin(t*.34)*2.1,.66,t);c.restore();
  }

  function mail(c,img,t) {
    swayPrint(c,img,[186,209,304,319,105,234,11],Math.sin(t*1.72-.3)*7.4);
    hand(c,62,293,14,.91+Math.sin(t*2)*.23,1.05);
    // A letter in the glass inspection chamber rises and drops as the air cycles.
    c.save();c.beginPath();c.rect(493,179,73,43);c.clip();
    const lift=((t*14+18)%94)-30;
    c.translate(532,234-lift);c.rotate(-.16);
    shape(c,'M-7 -4.8 L7.8 -4.4 L7.4 4.4 L-7.5 4 Z','#d7bd85','#6c593e',.7);
    shape(c,'M-7 -4.4 L.2 .9 L7.25 -4.3',null,'#93734a',.65);
    c.restore();
  }

  function dryDock(c,img,t) {
    swayPrint(c,img,[179,197,269,290,103,257,11],Math.sin(t*1.38)*8.7);
    turnWheel(c,img,266,68,25.8,27.1,Math.sin(t*1.38)*.071);
    // A short signal pennant is tied to the free end of the gaff.
    const tip=Math.sin(t*3.1),mid=Math.sin(t*3.1+.94);
    c.beginPath();c.moveTo(563,35);c.quadraticCurveTo(569,31+mid*2.8,575,34+tip*3.1);
    c.quadraticCurveTo(580,35+tip*2.4,586,32+mid*2);c.lineTo(580,36+mid*2);
    c.quadraticCurveTo(570,37+tip*2.7,563,38);coloredShape(c,'#a25c42',.97);
  }

  function observatory(c,img,t) {
    hand(c,650,259,23,Math.sin(t*.46)*.84-.35,.95);
    // An auxiliary planet rides on the armillary's inner track.
    c.save();c.translate(390.3,220);c.rotate(-.21);
    c.beginPath();c.ellipse(0,0,99,26,0,0,TAU);c.strokeStyle='#6b5134';c.lineWidth=2.4;c.stroke();
    c.strokeStyle='#caa062';c.lineWidth=1.05;c.stroke();
    const a=t*.49+1.6,x=Math.cos(a)*99,y=Math.sin(a)*26;
    ellipse(c,x,y,5.5,5.4,'#a87744','#604832',.95);
    ellipse(c,x-1.6,y-1.6,2.65,2.15,'#e1bd7b');c.restore();
    turnWheel(c,img,122,270,10.5,10.5,t*.12);
  }

  function garden(c,img,t) {
    hand(c,373,147,42,t*.23,.95);
    c.save();c.beginPath();c.ellipse(251,359,165,14,0,0,TAU);c.clip();
    for(let i=0;i<6;i++) {
      const fraction=(t*.42+i*.165)%1;
      const x=[127,189,257,316,357,164][i], y=357+(i%3)*2.5;
      c.beginPath();c.ellipse(x,y,3+fraction*18, .8+fraction*2.6,0,0,TAU);
      c.strokeStyle='rgba(229,219,168,'+((1-fraction)*.61)+')';c.lineWidth=.9;c.stroke();
    }
    c.restore();
    for(let i=0;i<3;i++) {
      const delay=t*.61+i*2.35;
      const x=117+i*63+Math.sin(delay)*12,y=282+Math.sin(delay*1.26+i)*11;
      ellipse(c,x,y,1.3,.83,'#6d5435');
      const flap=.9+Math.abs(Math.sin(t*13+i))*2.45;
      ellipse(c,x-.9,y-1.1,flap,1.27,'#debc74','#72583e',.4);
      ellipse(c,x+1,y-1.05,flap*.72,.87,'#e8c98c');
    }
  }

  function beacon(c,img,t) {
    swayPrint(c,img,[88,102,178,188,82,272,12],Math.sin(t*1.41)*5.3);
    const phi=t*.55,fx=418+Math.cos(phi)*1340,fy=192+Math.sin(phi)*285;
    c.save();c.beginPath();c.rect(193,37,565,305);c.clip();
    const gradient=c.createLinearGradient(418,192,fx,fy);
    gradient.addColorStop(0,'rgba(255,230,151,.29)');gradient.addColorStop(1,'rgba(251,222,140,0)');
    c.fillStyle=gradient;c.beginPath();c.moveTo(418,190);c.lineTo(fx,fy-92);c.lineTo(fx,fy+94);c.closePath();c.fill();c.restore();
    const radius=19+9*Math.sin(phi)**2,core=c.createRadialGradient(465,186,1,465,186,radius);
    core.addColorStop(0,'rgba(255,242,178,.48)');core.addColorStop(1,'rgba(255,222,153,0)');
    ellipse(c,465,186,radius,radius,core);
  }

  function council(c,img,t) {
    c.save();windowArches(c,[[18,56,143,161],[200,55,138,169],[623,59,101,174]]);
    courier(c,-30+((t*18+42)%840),152+Math.sin(t*.42)*3,.72,t);c.restore();
    hand(c,459,121,53,t*.185-.82,1.25);
    hand(c,524,211,14,-t*.47,1.0);
    const a=t*.30,x=100+Math.cos(a)*60,y=304+Math.sin(a)*15;
    ellipse(c,x,y,3.8,2,'#bb9560','#644c31',.84);
    ellipse(c,x-.8,y-.6,1.2,.7,'#e4be7e');
  }

  const machines=[archive,mail,dryDock,observatory,garden,beacon,council];

  function mount(canvas,{chapter=0,reduced=false,onArrive,onPosition,onStep,externalKeys=false,startX,companionX}={}) {
    const chapterId=clamp(Math.trunc(chapter)||0,0,6);
    const ground=floors[chapterId],positions=rest[chapterId],scale=chapterId===2?1.56:1.75;
    const c=canvas.getContext('2d',{alpha:true});
    const img=new Image();
    img.src='assets/art/'+pages[chapterId]+'.jpg';
    let quiet=Boolean(reduced),dead=false,paused=false,raf=0,previous=0,time=.001,travelTicket=0;
    let selectedPoint=null,walkingHold=null,gesture=null,inputEnabled=true;
    const oldTab=canvas.getAttribute('tabindex'),oldLabel=canvas.getAttribute('aria-label');
    if(oldTab===null)canvas.tabIndex=0;
    if(!oldLabel)canvas.setAttribute('aria-label','Коснитесь пола или используйте стрелки, чтобы Картограф подошёл к выбранному месту.');
    const enteredFromRight=chapterId===1||chapterId===5;
    const initialDir=enteredFromRight?-1:1;
    const entry=(ratio,behind)=>quiet?ratio*W:(enteredFromRight?
      Math.min(W*1.12,ratio*W+100+behind):Math.max(-W*.10,ratio*W-105-behind));
    const restored=Number.isFinite(startX);
    const homeA=restored?clamp(startX,.049,.951):positions[0];
    const homeS=Number.isFinite(companionX)?clamp(companionX,.049,.951):restored?clamp(homeA+(homeA>.72?-.14:.14),.049,.951):positions[1];
    const a=makeActor(restored?homeA*W:entry(homeA,0),false,scale,initialDir);
    const s=makeActor(restored?homeS*W:entry(homeS,19),true,scale,initialDir);
    const cast=[a,s];
    stopAt(a,homeA*W);stopAt(s,homeS*W);
    s.delay=quiet?0:.30;
    s.idleDir=positions[1]>positions[0]?-1:1;
    a.idleDir=s.idleDir*-1;

    function resize() {
      if(dead)return;
      const bounds=canvas.getBoundingClientRect();
      if(bounds.width<=0 || bounds.height<=0)return;
      const density=Math.min(window.devicePixelRatio||1,2.5);
      const width=Math.max(1,Math.round(bounds.width*density)),height=Math.max(1,Math.round(bounds.height*density));
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      paint();
    }

    function paint() {
      c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);
      c.clearRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';
      const clock=quiet?0:time;
      machines[chapterId](c,img,clock);
      if(!quiet)moteLight(c,time,chapterId);
      if(selectedPoint) {
        const fade=clamp((3.0-(time-selectedPoint.t))/.7,0,1);
        if(fade>0) {
          const x=selectedPoint.x,age=Math.min(1,(time-selectedPoint.t)*3.8);
          ellipse(c,x,ground+1,6.2+age*7,1.8+age*1.7,null,'rgba(245,214,150,'+(fade*.77)+')',1.24);
        }
      }
      // Both figures share the same scale and floor. Keep the player in front
      // when the two silhouettes briefly cross.
      drawActor(c,s,time,ground,quiet);drawActor(c,a,time,ground,quiet);
    }

    function frame(stamp) {
      if(dead||paused)return;
      const dt=previous?clamp((stamp-previous)/1000,0,.045):0;
      previous=stamp;time+=dt;
      for(const actor of cast) {
        const step=actor.step;
        updateActor(actor,dt,quiet);
        if(dead||paused)return;
        if(actor===a && step && actor.step!==step)onStep?.();
      }
      onPosition?.(a.x/W,dt,s.x/W);
      paint();raf=requestAnimationFrame(frame);
    }

    function walkTo(fraction,callback) {
      if(dead||paused||!Number.isFinite(fraction))return;
      const x=clamp(fraction,.049,.951)*W;
      const ticket=++travelTicket;
      stopAt(a,x);a.delay=0;selectedPoint={x,t:time};
      // The clockmaker follows long crossings and leaves room around the clue.
      const distance=x-s.x, space=68;
      if(Math.abs(distance)>120 || Math.abs(distance)<space*.8) {
        const side=distance>=0?-1:1;
        const companion=clamp(x+side*space,29,W-29);
        stopAt(s,Math.abs(companion-x)<space*.73?clamp(x-side*space,29,W-29):companion);
        s.delay=.16;
      }else if(Math.abs(s.target-s.x)>2)stopAt(s,s.step?.rootTo??s.x);
      s.idleDir=x<s.target?-1:1;
      const arrived=()=>{
        if(dead||ticket!==travelTicket)return;
        selectedPoint=null;
        if(typeof onArrive==='function')onArrive(x/W);
        if(typeof callback==='function'&&!dead&&ticket===travelTicket)callback(x/W);
      };
      a.finish=()=>{
        if(typeof callback==='function'&&!quiet)a.inspection={time:0,done:arrived};
        else arrived();
      };
    }

    function beginWalk(direction) {
      if(dead||paused||!inputEnabled||![-1,1].includes(direction))return;
      if(walkingHold?.direction===direction)return;
      walkingHold={direction,start:a.x};
      walkTo(direction<0?.049:.951);
      selectedPoint=null;
    }

    function endWalk() {
      if(!walkingHold)return;
      const {direction,start}=walkingHold;
      walkingHold=null;
      const advanced=(a.x-start)*direction;
      const landing=advanced<27?start+direction*27:(a.step?.rootTo ?? a.x);
      walkTo(landing/W);
      selectedPoint=null;
    }

    function touchStart(event) {
      if(dead||paused||!inputEnabled||event.button!==0||event.isPrimary===false)return;
      gesture={id:event.pointerId,x:event.clientX,y:event.clientY,actor:a.x/W};
      canvas.setPointerCapture?.(event.pointerId);
    }

    function point(event) {
      if(dead||paused||!inputEnabled||event.isPrimary===false||(event.button!==0 && event.button!==undefined))return;
      const rect=canvas.getBoundingClientRect();if(!rect.width)return;
      const start=gesture;
      gesture=null;
      canvas.focus({preventScroll:true});
      if(start && start.id===event.pointerId && Math.abs(event.clientX-start.x)>24) {
        walkTo(start.actor+(event.clientX-start.x)/rect.width);
      } else {
        walkTo((event.clientX-rect.left)/rect.width);
      }
    }
    function cancelGesture(){gesture=null;}

    function key(event) {
      if(externalKeys||!inputEnabled)return;
      const direction={ArrowLeft:-1,ArrowRight:1,a:-1,A:-1,d:1,D:1,'ф':-1,'Ф':-1,'в':1,'В':1}[event.key];
      if(direction!==-1&&direction!==1)return;
      event.preventDefault();
      walkTo((a.x+(event.repeat?52:78)*direction)/W);
    }

    function resetClock(){previous=0;}
    const watcher=new ResizeObserver(resize);watcher.observe(canvas);
    canvas.addEventListener('pointerdown',touchStart);canvas.addEventListener('pointercancel',cancelGesture);
    canvas.addEventListener('pointerup',point);canvas.addEventListener('keydown',key);
    document.addEventListener('visibilitychange',resetClock);
    img.addEventListener('load',resize,{once:true});
    resize();raf=requestAnimationFrame(frame);

    function snapshot() {
      return {chapter:chapterId,time,actors:cast.map(actor=>{
        const pose=actorPose(actor,time,quiet);
        return {name:actor.safa?'Часовщик':'Картограф',x:actor.x/W,y:ground/H,heading:actor.dir,
          moving:pose.walking,phase:pose.phase,feet:actor.feet.map((foot,i)=>({
            x:foot.x/W,y:(ground-foot.lift)/H,grounded:foot.lift<.001,
            knee:{x:(actor.x+pose.legs[i].knee.x*actor.dir*actor.scale)/W,
              y:(ground+pose.legs[i].knee.y*actor.scale)/H}
          }))};
      })};
    }

    function destroy() {
      if(dead)return;dead=true;++travelTicket;cancelAnimationFrame(raf);watcher.disconnect();
      canvas.removeEventListener('pointerdown',touchStart);canvas.removeEventListener('pointercancel',cancelGesture);
      canvas.removeEventListener('pointerup',point);canvas.removeEventListener('keydown',key);
      document.removeEventListener('visibilitychange',resetClock);img.removeEventListener('load',resize);
      if(oldTab===null)canvas.removeAttribute('tabindex');
      if(!oldLabel)canvas.removeAttribute('aria-label');
      c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
    }
    function pause(value=true) {
      const next=Boolean(value);
      if(dead||next===paused)return;
      if(next){endWalk();cancelGesture();}
      paused=next;previous=0;
      if(paused)cancelAnimationFrame(raf);
      else raf=requestAnimationFrame(frame);
    }
    function setInputEnabled(enabled) {
      inputEnabled=Boolean(enabled);
      if(!inputEnabled){endWalk();cancelGesture();}
    }
    return {walkTo,beginWalk,endWalk,setInputEnabled,setReduced(value){quiet=Boolean(value);if(!dead)paint();},snapshot,pause,destroy};
  }
  return {mount};
})();
