/* Local sampler and three-bus game mix. The spoken alphabet has its own player
   in Port: duck() leaves that player in front of both the music and Foley. */
window.Score = (() => {
  'use strict';
  const base = new URL('../assets/music/', document.currentScript.src);
  const theme = {home:'harbor',prologue:'prologue',story:'harbor',lesson:'harbor',fly:'fly',drive:'drive',pulse:'pulse',ending:'ending'};
  const prefs = {sound:true,volume:.85,music:.72,effects:.78};
  const MUSIC_LEVEL = .3;
  const holds = new Set();
  const renders = new Map(), recent = [];
  let scene = 'home', room = null, bankJob, track = null, motor = null, playJob = null, pickup = null;
  let revision = 0, motorClock = 0, suspendTimer, acceleratorTimer, transportVersion = 0;
  let ducked = false, interacted = false, stepNumber = 0, lastStep = -1;
  const unit = n => Math.max(0, Math.min(1, Number(n)));
  const audible = () => prefs.sound && prefs.volume > 0 && (prefs.music > 0 || prefs.effects > 0);
  const canPlay = () => interacted && audible() && !holds.size;
  const hz = key => 440 * 2 ** ((key - 69) / 12);

  function gain(context, level, target) {
    const node=context.createGain();
    node.gain.value=level;
    if(target)node.connect(target);
    return node;
  }

  function filter(context,type,frequency,q,destination) {
    const n=context.createBiquadFilter();n.type=type;n.frequency.value=frequency;n.Q.value=q;
    if(destination)n.connect(destination);
    return n;
  }

  function move(param,value,seconds) {
    if(!room)return;
    const t=room.ctx.currentTime;
    if(typeof param.cancelAndHoldAtTime==='function')param.cancelAndHoldAtTime(t);
    else {const v=param.value;param.cancelScheduledValues(t);param.setValueAtTime(v,t);}
    param.linearRampToValueAtTime(value,t+Math.max(.005,seconds));
  }

  function asset(file, property) {
    return new Promise((resolve,reject)=>{
      const tag=document.createElement('script');tag.src=new URL(file,base).href;
      tag.onload=()=>{const value=tag[property];tag.remove();if(value)resolve(value);else reject(new Error('Missing score data in '+file));};
      tag.onerror=()=>{tag.remove();reject(new Error('Unable to load '+file));};
      document.head.appendChild(tag);
    });
  }

  function instruments() {
    if(!bankJob) {
      bankJob=Promise.all([asset('parts.js','scoreParts'),asset('instruments.js','scoreBank')]).then(async([parts,packed])=>{
        const instruments={};
        await Promise.all(packed.map(async([family,pitch,text])=>{
          const bytes=Uint8Array.from(atob(text),c=>c.charCodeAt(0));
          const sample=await room.ctx.decodeAudioData(bytes.buffer);
          (instruments[family]||=[]).push({pitch,sample});
        }));
        return {parts,instruments};
      }).catch(e=>{bankJob=null;throw e;});
    }
    return bankJob;
  }

  function space(context,dry,distant=false) {
    const input=gain(context,.94,dry);
    // Early reflections arrive from opposite walls. The quiet diffuse tail is
    // made once during the off-line render and also runs through the loop seam.
    const diffuse=context.createConvolver(),rate=context.sampleRate;
    const impulse=context.createBuffer(2,Math.round(rate*1.25),rate);
    let seed=1807;
    for(let side=0;side<2;side++) {
      const out=impulse.getChannelData(side);
      for(let i=0;i<out.length;i++) {
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        out[i]=(seed/2147483648-1)*Math.exp(-i/(rate*.225))*Math.min(1,i/(rate*.023));
      }
    }
    diffuse.buffer=impulse;
    input.connect(filter(context,'lowpass',3150,.7,diffuse));
    diffuse.connect(gain(context,.22,dry));
    for(const [seconds,pan,level] of [[.088,-.61,.14],[.141,.51,.10],[.264,-.23,.055]]) {
      const delay=context.createDelay(.4),p=context.createStereoPanner();
      delay.delayTime.value=seconds;p.pan.value=pan;input.connect(delay);delay.connect(p);p.connect(gain(context,level,dry));
    }
    if(distant){
      for(const [seconds,pan,level] of [[.49,.51,.13],[.93,-.42,.09],[1.54,.26,.044]]){
        const delay=context.createDelay(2),side=context.createStereoPanner();
        delay.delayTime.value=seconds;side.pan.value=pan;input.connect(delay);
        delay.connect(filter(context,'lowpass',1590,.65,side));side.connect(gain(context,level,dry));
      }
    }
    return input;
  }

  function air(context,note,start,duration,out) {
    const stem=gain(context,0,out);
    stem.gain.setValueAtTime(0,start);
    stem.gain.linearRampToValueAtTime(note.level*.54,start+.43);
    stem.gain.setValueAtTime(note.level*.48,start+Math.max(.44,duration-.23));
    stem.gain.linearRampToValueAtTime(0,start+duration+.65);
    const partials=[[1,-3,.65],[1,4,.40],[2,-1,.16],[3,3,.064]];
    for(const [harmonic,detune,level] of partials){
      const o=context.createOscillator();o.frequency.value=hz(note.pitch)*harmonic;o.detune.value=detune;
      o.connect(gain(context,level,stem));o.start(start);o.stop(start+duration+.66);
    }
  }

  function playNote(context,note,start,beat,library,send) {
    const stereo=context.createStereoPanner();stereo.pan.value=note.pan;stereo.connect(send);
    const duration=note.length*beat;
    if(note.instrument==='air') {air(context,note,start,duration,stereo);return;}
    if(note.instrument==='glass'){
      for(const [ratio,level,decay] of [[1,1,1],[2.011,.32,.72],[3.51,.10,.41]]){
        const voice=context.createOscillator(),envelope=gain(context,0,stereo);
        const end=start+duration*decay,peak=note.level*level;
        voice.frequency.value=hz(note.pitch)*ratio;
        envelope.gain.setValueAtTime(0,start);
        envelope.gain.linearRampToValueAtTime(peak,start+.031);
        envelope.gain.exponentialRampToValueAtTime(.00005,end);
        voice.connect(envelope);voice.start(start);voice.stop(end);
      }
      return;
    }
    const family=library[note.instrument];
    const hit=note.instrument==='skin'||note.instrument==='wood'||note.instrument==='shake';
    const sample=hit?family[0]:family.reduce((a,b)=>Math.abs(a.pitch-note.pitch)<Math.abs(b.pitch-note.pitch)?a:b);
    const speed=hit?1+note.pitch*.041:2**((note.pitch-sample.pitch)/12);
    const flute=note.instrument==='flute';
    const release=flute?.15:hit?.17:note.instrument==='cello'?.30:.63;
    const length=Math.min(duration+release,sample.sample.duration/speed);
    if(length<.012)return;
    const envelope=gain(context,0,stereo),level=note.level;
    const attack=Math.min(length*.24,flute?.044:.004);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(level,start+attack);
    envelope.gain.setValueAtTime(level,start+Math.max(attack,length-release));
    envelope.gain.exponentialRampToValueAtTime(.0001,start+length);
    const src=context.createBufferSource();src.buffer=sample.sample;src.playbackRate.value=speed;
    src.connect(envelope);src.start(start);src.stop(start+length+.002);
  }

  function joinLoop(buffer){
    // Fractional note starts and AAC reconstruction can slightly change the
    // two edge samples. Keep the local slope through a one-millisecond join.
    const n=Math.max(2,Math.round(buffer.sampleRate*.001));
    for(let s=0;s<buffer.numberOfChannels;s++){
      const samples=buffer.getChannelData(s),last=samples.length-1;
      const slope=((samples[1]-samples[0])+(samples[last]-samples[last-1]))*.5;
      const edge=samples[0]-samples[last]-slope;
      for(let i=0;i<n;i++){
        const correction=edge*.25*(1+Math.cos(Math.PI*i/(n-1)));
        samples[i]-=correction;samples[last-i]+=correction;
      }
    }
    return buffer;
  }

  async function renderTheme(name) {
    const {parts,instruments:library}=await instruments();
    const notation=parts(name),rate=24000;
    const length=Math.round(notation.total*rate),lead=rate*6;
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
    const oven=new Offline(2,length+lead,rate);
    let outputBus=oven.destination;
    if(notation.expression){
      outputBus=gain(oven,1,oven.destination);
      for(const [second,level] of notation.expression){
        outputBus.gain.linearRampToValueAtTime(level,lead/rate+second);
      }
    }
    const input=space(oven,outputBus,name==='prologue');
    // Play the end of the preceding phrase before bar one. Its held chord and
    // room reflections therefore already exist on the first frame of the loop.
    for(const n of notation.events) {
      const at=lead/rate+n.beat*notation.beat;
      const previous=at-length/rate;
      if(previous>=0)playNote(oven,n,previous,notation.beat,library,input);
      playNote(oven,n,at,notation.beat,library,input);
    }
    const rendered=await oven.startRendering();
    const output=room.ctx.createBuffer(2,length,rate);
    let sum=0,peak=0;
    for(let s=0;s<2;s++){
      const channel=rendered.getChannelData(s).subarray(lead,lead+length);
      output.copyToChannel(channel,s);
      for(let i=0;i<length;i++){const x=channel[i];sum+=x*x;peak=Math.max(peak,Math.abs(x));}
    }
    const goal=({prologue:.091,drive:.125,pulse:.117})[name]??.113;
    const trim=goal/Math.max(.0001,Math.sqrt(sum/(length*2)));
    for(let s=0;s<2;s++){
      const samples=output.getChannelData(s);
      for(let i=0;i<length;i++){
        const x=samples[i]*trim,a=Math.abs(x);
        samples[i]=peak*trim<=.41||a<=.41?x:Math.sign(x)*(.41+.14*Math.tanh((a-.41)/.14));
      }
    }
    return joinLoop(output);
  }

  function getTheme(name) {
    if(!renders.has(name)){
      // This already mixed miniature starts independently of the instrument
      // bank. Script transport also works in a book opened directly from disk.
      const source=name==='prologue'?asset('prologue.js','scorePrelude').then(text=>{
        const bytes=Uint8Array.from(atob(text),ch=>ch.charCodeAt(0));
        return room.ctx.decodeAudioData(bytes.buffer).then(joinLoop);
      }).catch(()=>renderTheme(name)):renderTheme(name);
      renders.set(name,source.catch(e=>{renders.delete(name);throw e;}));
    }
    const i=recent.indexOf(name);if(i!==-1)recent.splice(i,1);
    recent.push(name);
    while(recent.length>2)renders.delete(recent.shift());
    return renders.get(name);
  }

  function createRoom(){
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)return null;
    const ctx=new Context({latencyHint:'interactive'});
    const ceiling=ctx.createDynamicsCompressor();
    ceiling.threshold.value=-4;ceiling.knee.value=3;ceiling.ratio.value=8;
    ceiling.attack.value=.004;ceiling.release.value=.15;
    ceiling.connect(ctx.destination);
    const master=gain(ctx,0,ceiling),music=gain(ctx,MUSIC_LEVEL*prefs.music,master),effects=gain(ctx,prefs.effects,master);
    const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=noise.getChannelData(0);
    let seed=0x49106d;
    for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
    return {ctx,master,music,effects,noise};
  }

  function busLevels(){
    if(!room)return;
    const voiceBed=scene==='prologue' ? .36 : .19;
    // The score sat too far forward of the letter names: the whole music bus now runs at 30 %, whatever the saved slider says.
    const music=MUSIC_LEVEL*prefs.music*(scene==='lesson' ? .53 : 1)*(ducked ? voiceBed : 1);
    const effects=prefs.effects*(ducked?.25:1);
    move(room.music.gain,music,ducked?.052:.28);
    move(room.effects.gain,effects,ducked?.045:.22);
  }

  function retireTrack(old,seconds=.66) {
    if(!old||!room)return;
    move(old.gain.gain,0,seconds);
    old.source.stop(room.ctx.currentTime+seconds+.015);
    old.source.onended=()=>{old.source.disconnect();old.gain.disconnect();};
  }

  function startPickup(){
    if(pickup)return;
    const c=room.ctx,t=c.currentTime+.012,stem=gain(c,1,room.music);
    // The downbeat plays with the gesture even on a cold Telegram connection.
    // Follow the same phrase clock when the local harp recording takes over.
    for(const [offset,key,level] of [[.055,64,.125],[1.27,71,.091],[3.82,69,.071]]){
      const pitch=hz(key);
      bodyTone(stem,t+offset,2.4,pitch,pitch*.9998,level,'sine',-.09);
      bodyTone(stem,t+offset,.94,pitch*2.002,pitch*2,level*.46,'sine',.10);
    }
    air(c,{level:.094,pitch:52},t,6.6,stem);
    pickup={stem,time:t};
  }

  function releasePickup(){
    if(!pickup)return;
    const stem=pickup.stem;pickup=null;
    move(stem.gain,0,.115);
    setTimeout(()=>stem.disconnect(),180);
  }

  function musicForRoom() {
    if(!room||!canPlay()||!prefs.music)return;
    const name=theme[scene];
    if(track?.name===name){
      if(playJob?.name!==name){++revision;playJob=null;}
      return;
    }
    if(playJob?.name===name)return;
    if(name==='prologue')startPickup();
    const ticket=++revision;playJob={name,ticket};
    getTheme(name).then(buffer=>{
      if(ticket!==revision||theme[scene]!==name||!room)return;
      playJob=null;
      if(!canPlay()||!prefs.music)return;
      const c=room.ctx,src=c.createBufferSource(),stem=gain(c,0,room.music);
      src.buffer=buffer;src.loop=true;src.loopStart=0;src.loopEnd=buffer.duration;src.connect(stem);
      const when=c.currentTime+.012;
      const offset=name==='prologue' && pickup?Math.max(0,when-pickup.time)%buffer.duration:0;
      src.start(when,offset);
      move(stem.gain,1,name==='prologue'?.085:track?.70:.28);
      if(name==='prologue')releasePickup();
      retireTrack(track,name==='prologue'?.23:.66);track={name,source:src,gain:stem};
    }).catch(error=>{
      if(ticket===revision)playJob=null;
      console.warn('Музыкальная партия пока не загрузилась.',error);
    });
  }

  function noiseBurst(dest,start,duration,amount,frequency,q=.7,type='bandpass',pan=0){
    const c=room.ctx,s=c.createBufferSource(),stereo=c.createStereoPanner();
    const env=gain(c,0,stereo);stereo.pan.value=pan;stereo.connect(dest);
    const band=filter(c,type,frequency,q,env);
    s.buffer=room.noise;s.connect(band);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(amount,start+Math.min(.012,duration*.15));
    env.gain.exponentialRampToValueAtTime(.0001,start+duration);
    s.start(start,(start*.37)%1);s.stop(start+duration+.01);
    s.onended=()=>{s.disconnect();band.disconnect();env.disconnect();stereo.disconnect();};
  }

  function bodyTone(dest,start,length,from,to,amount,type='sine',pan=0) {
    const c=room.ctx,o=c.createOscillator(),pos=c.createStereoPanner(),env=gain(c,0,pos);
    o.type=type;o.frequency.setValueAtTime(from,start);
    o.frequency.exponentialRampToValueAtTime(Math.max(.1,to),start+length);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(amount,start+Math.min(.009,length*.10));
    env.gain.exponentialRampToValueAtTime(.0001,start+length);
    pos.pan.value=pan;pos.connect(dest);o.connect(env);o.start(start);o.stop(start+length+.01);
    o.onended=()=>{o.disconnect();env.disconnect();pos.disconnect();};
  }

  function rails(plant,t) {
    const g=plant.output;
    for(const [lag,level,side] of [[0,1,-.38],[.071,.67,.40]]){
      const offset=plant.fast?lag*.67:lag;
      bodyTone(g,t+offset,.077,257,142,.118*level,'triangle',side);
      noiseBurst(g,t+offset,.077,.24*level,1540,1.14,'bandpass',side);
      noiseBurst(g,t+offset+.014,.102,.105*level,380,.83,'lowpass',side);
    }
  }

  function tickAxles() {
    if(!motor||motor.kind!=='drive'||!canPlay()||!prefs.effects||room.ctx.state!=='running')return;
    const time=room.ctx.currentTime;
    if(motor.next<time-.02)motor.next=time+.02;
    while(motor.next<time+.13){
      rails(motor,motor.next);
      motor.next+=motor.fast?.34:.59;
    }
  }

  function stopMotor() {
    if(!motor)return;
    const old=motor;motor=null;
    clearTimeout(acceleratorTimer);clearInterval(motorClock);motorClock=0;
    move(old.output.gain,0,.24);
    const end=room.ctx.currentTime+.27;
    for(const item of old.sources)item.stop(end);
    old.sources[0].onended=()=>{old.nodes.forEach(node=>node.disconnect());};
  }

  function motorForRoom() {
    const kind=scene==='drive'||scene==='fly'?scene:null;
    if(motor?.kind!==kind)stopMotor();
    if(!kind||!room||!canPlay()||!prefs.effects)return;
    if(motor) {
      if(kind==='drive'&&!motorClock){motor.next=room.ctx.currentTime+.26; motorClock=setInterval(tickAxles,70);}
      return;
    }
    const c=room.ctx,drive=kind==='drive',output=gain(c,0,room.effects),nodes=[output],sources=[];
    const block=filter(c,'lowpass',drive?710:376,.89,output);
    const shaft=c.createOscillator(),overtone=c.createOscillator();
    const real=new Float32Array(11),imag=new Float32Array([0,.42,.55,.72,.24,.31,.16,.19,.11,.11,.07]);
    shaft.setPeriodicWave(c.createPeriodicWave(real,imag));
    shaft.frequency.value=drive?42:36;
    const ignition=gain(c,drive?.183:.067,block);
    shaft.connect(ignition);overtone.type='triangle';overtone.frequency.value=drive?83.6:71.4;
    const g2=gain(c,drive?.079:.032,block);overtone.connect(g2);
    const belt=c.createOscillator(),vibration=gain(c,drive?.031:.010);
    belt.frequency.value=drive?5.9:3.1;belt.connect(vibration);vibration.connect(ignition.gain);
    const feed=c.createBufferSource();feed.buffer=room.noise;feed.loop=true;
    const texture=gain(c,drive?.097:.103,output);
    const dust=filter(c,'bandpass',drive?653:767,drive?.68:.55,texture);feed.connect(dust);
    const rumbleGain=gain(c,drive?.14:.064,output);
    const rumble=filter(c,'lowpass',drive?150:250,.66,rumbleGain);feed.connect(rumble);
    nodes.push(shaft,overtone,block,ignition,g2,belt,vibration,feed,dust,texture,rumble,rumbleGain);
    sources.push(shaft,overtone,belt,feed);sources.forEach(n=>n.start());
    motor={kind,output,shaft,overtone,belt,block,texture,dust,sources,nodes,fast:false,next:c.currentTime+.31};
    move(output.gain,1,.42);
    if(drive)motorClock=setInterval(tickAxles,70);
  }

  function rev(active) {
    if(!motor||motor.kind!=='drive'||!room||motor.fast===active)return;
    const m=motor;m.fast=active;
    const slew=active?.49:.34;
    move(m.shaft.frequency,active?70:42,slew);
    move(m.overtone.frequency,active?140.8:83.6,slew*.93);
    move(m.belt.frequency,active?8.7:5.9,slew);
    move(m.block.frequency,active?1070:710,slew);
    move(m.dust.frequency,active?920:653,slew);
    move(m.texture.gain,active?.135:.097,slew);
    if(active)noiseBurst(m.output,room.ctx.currentTime,.25,.19,1090,.65,'bandpass',-.15);
  }

  function bell(dest,t,frequency,level,tail,side) {
    for(const [ratio,amp,decay] of [[1,1,1],[2.013,.32,.72],[3.07,.15,.46],[4.62,.08,.28]]){
      bodyTone(dest,t,decay*tail,frequency*ratio,frequency*ratio*.998,amp*level,'sine',side);
    }
  }

  function fx(event,value) {
    if(!room||!canPlay()||!prefs.effects)return;
    const c=room.ctx,t=c.currentTime,dest=room.effects;
    if(event==='beacon-out'){
      bodyTone(dest,t,.34,523.25,369.99,.081,'sine',.15);
      noiseBurst(dest,t+.045,.19,.082,680,.73,'bandpass',.13);
      return;
    }
    if(event==='port-chime'){
      bell(dest,t,493.88,.096,.76,-.12);
      bell(dest,t+.54,493.88,.077,.97,.18);
      return;
    }
    if(event==='accelerate'){
      clearTimeout(acceleratorTimer);
      rev(value!==false);
      if(value===undefined)acceleratorTimer=setTimeout(()=>rev(false),780);
      return;
    }
    if(event==='shift'){
      noiseBurst(dest,t,.096,.32,1150,.74);
      bodyTone(dest,t+.019,.135,198,103,.13,'triangle',.17);
      return;
    }
    if(event==='step'){
      if(t-lastStep<.115)return;
      lastStep=t;const side=(++stepNumber%2?.22:-.22), pitch=stepNumber%2?124:109;
      bodyTone(dest,t,.125,pitch,58,.12,'sine',side);
      noiseBurst(dest,t,.095,.25,440,.62,'lowpass',side);
      noiseBurst(dest,t+.045,.10,.12,1180,.79,'bandpass',side);
      return;
    }
    if(event==='shot'){
      bodyTone(dest,t,.11,179,73,.21,'sine',-.08);
      noiseBurst(dest,t,.064,.24,1260,.81,'bandpass',-.12);
      bodyTone(dest,t+.009,.205,1076,361,.158,'sine',-.16);
      bodyTone(dest,t+.021,.22,1630,542,.078,'triangle',.20);
      bell(dest,t+.147,523.25,.04,.205,.28);
      return;
    }
    if(event==='miss'){
      for(const [delay,pitch,amount,side] of [[0,495,.15,-.21],[.049,369,.10,.14],[.119,282,.07,.07]]){
        noiseBurst(dest,t+delay,.050,amount*1.25,1450,.92,'bandpass',side);
        bodyTone(dest,t+delay,.066,pitch,pitch*.68,amount,'triangle',side);
      }
      return;
    }
    if(event==='flare'){
      noiseBurst(dest,t,.39,.19,720,.74,'bandpass',-.15);
      bodyTone(dest,t,.45,117,219,.114,'sine',-.07);
      bell(dest,t+.14,587.33,.092,.66,.08);
      bell(dest,t+.225,880,.067,.56,.27);
      return;
    }
    if(event==='clue'){
      bell(dest,t,659.26,.17,.72,-.18);bell(dest,t+.116,987.77,.12,.87,.20);
      return;
    }
    if(event==='success'){
      bell(dest,t,440,.12,.41,-.20);bell(dest,t+.09,587.33,.16,.56,0);
      bell(dest,t+.18,739.99,.11,.72,.21);
      return;
    }
    if(event==='page'){
      noiseBurst(dest,t,.11,.19,1320,.65,'bandpass',-.20);
      noiseBurst(dest,t+.057,.13,.13,2190,.71,'bandpass',.12);
    }
  }

  function sync() {
    if(!room)return;
    const v=++transportVersion,c=room.ctx;
    clearTimeout(suspendTimer);
    busLevels();
    if(!canPlay()){
      move(room.master.gain,0,.035);
      clearInterval(motorClock);motorClock=0;
      rev(false);
      if(c.state==='running')suspendTimer=setTimeout(()=>{
        if(v===transportVersion&&!canPlay())c.suspend().catch(()=>{});
      },55);
      return;
    }
    if(c.state!=='running'){
      c.resume().then(()=>{if(v===transportVersion)startPlayers();}).catch(()=>{});
    } else startPlayers();
    function startPlayers(){
      if(!canPlay())return;
      move(room.master.gain,prefs.volume,.06);
      if(!prefs.effects)stopMotor();
      else motorForRoom();
      musicForRoom();
    }
  }

  function unlock() {
    interacted=true;
    if(!room && audible() && !holds.size)room=createRoom();
    if(room && (room.ctx.state!=='running'||room.master.gain.value===0))sync();
  }

  function setScene(value) {
    if(!Object.prototype.hasOwnProperty.call(theme,value)||scene===value)return;
    if(scene==='prologue')releasePickup();
    if(track && (track.name==='prologue'||value==='prologue')){
      retireTrack(track,value==='prologue' ? .16 : .39);track=null;
    }
    scene=value;
    sync();
  }

  function setPrefs(next={}) {
    if('sound' in next)prefs.sound=Boolean(next.sound);
    for(const key of ['volume','music','effects']){
      if(next[key]!==undefined&&Number.isFinite(Number(next[key])))prefs[key]=unit(next[key]);
    }
    if(!room&&interacted&&audible()&&!holds.size)room=createRoom();
    sync();
  }

  function duck(value) {
    ducked=Boolean(value);
    busLevels();
  }

  function suspend(value,reason='app') {
    const had=holds.has(reason);
    if(Boolean(value)===had)return;
    if(value)holds.add(reason);else holds.delete(reason);
    sync();
  }

  document.addEventListener('visibilitychange',()=>suspend(document.hidden,'score-document'));
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
  document.addEventListener('keydown',e=>{if(!e.metaKey&&!e.ctrlKey&&!e.altKey)unlock();},{capture:true});
  return {unlock,setScene,setPrefs,duck,suspend,fx};
})();
