'use strict';

(() => {
  const paths = {
    key:'<circle cx="7" cy="9" r="4"/><path d="m10 12 9 9 3-3-2-2-1 1-2-2 1-1-2-2"/>',
    exit:'<path d="M11 4H4v16h7m-1-8h11m-4-4 4 4-4 4"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    book:'<path d="M3 5.2c3.1-.9 6-.4 9 1.4 3-1.8 5.9-2.3 9-1.4v13c-3-.8-5.8-.3-9 1.6-3.2-1.9-6-2.4-9-1.6z"/><path d="M12 6.6v13.2"/>',
    atlas:'<rect x="3.3" y="4" width="17.4" height="16" rx="2"/><path d="M8.5 4v16M12 14c2.5 1 4.7.4 5-2.1M15.5 9.5h.02"/>',
    journal:'<path d="M6 3.5h12.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6zM4 7h3.5M4 12h3.5M4 17h3.5M10.5 8.3h5.3M10.5 12h5.3"/>',
    folder:'<path d="M2.5 7V5a1.5 1.5 0 0 1 1.5-1.5h6l2 2H20A1.5 1.5 0 0 1 21.5 7v1.5M3 9h18l-1.8 10.3H4.4z"/>',
    volume:'<path d="M3 9h4l4.8-4v14L7 15H3zM15 8.5a5 5 0 0 1 0 7M17.9 5.7a9 9 0 0 1 0 12.6"/>',
    mute:'<path d="M3 9h4l4.8-4v14L7 15H3zM16 9l5.5 6M21.5 9 16 15"/>',
    settings:'<path d="m9.7 3 .6-1h3.4l.6 2 2.1 1.2 2-.4 1.8 2.9-1.4 1.6v2.5l1.4 1.6-1.8 3-2-.5-2.1 1.2-.6 2h-3.4l-.6-2-2.1-1.2-2 .5-1.8-3 1.4-1.6V9.3L3.8 7.7l1.8-2.9 2 .4L9.7 4z" transform="translate(0 1)"/><circle cx="12" cy="11.6" r="3.3"/>',
    play:'<path d="m7.5 4.4 11.6 7.5-11.6 7.7z" fill="currentColor" stroke="none"/>',
    right:'<path d="m9 5 7 7-7 7"/>', left:'<path d="m15 5-7 7 7 7"/>',
    arrow:'<path d="M3 12h17m-6-6 6 6-6 6"/>',
    pin:'<path d="M19.2 9.5c0 4.8-7.2 11-7.2 11s-7.2-6.2-7.2-11a7.2 7.2 0 1 1 14.4 0z"/><circle cx="12" cy="9.3" r="2.3"/>',
    lock:'<rect x="5.1" y="10.2" width="13.8" height="10.3" rx="2.1"/><path d="M8.2 10.2V7.5a3.8 3.8 0 1 1 7.6 0v2.7M12 14.4v2.1"/>',
    check:'<path d="m4.5 12 4.5 4.5 10.5-10.7"/>',
    saved:'<path d="M19 11v9H4V4h10M7 4v5h5M7 20v-6h5M14.5 7.5l2 2 4.3-4.5"/>',
    compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.7 8.1-2.3 5.3-5.1 2.5 2.3-5.3z"/>',
    sail:'<path d="M4.2 16.4h16.3l-3.8 3.1H7.4zM11.5 3.2v12M10 5 4.9 13.9H10zm3.3-.5 5.1 8.5h-5.1z"/>',
    wheel:'<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="2"/><path d="M4.5 9.2 10 11m9.5-1.8L14 11m-2 3v6"/>',
    aim:'<circle cx="12" cy="12" r="7.7"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1.5"/>',
    sound:'<path d="M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4"/>',
    close:'<path d="m5.5 5.5 13 13m0-13-13 13"/>',
    clock:'<circle cx="12" cy="12" r="8.8"/><path d="M12 6v6l4 2.5"/>',
    map:'<path d="m3 5 6-2 6 2 6-2v15l-6 3-6-3-6 3zM9 3v15m6-13v16"/>',
    diamond:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
    pause:'<path d="M8 5v14m8-14v14" stroke-width="3"/>',
    rewind:'<path d="M4 11a8 8 0 1 1 1 6M4 5v6h6"/>',
    eye:'<path d="M2 12q10-14 20 0-10 14-20 0z"/><circle cx="12" cy="12" r="3"/>'
  };
  const aliases = {back:'left',next:'right',chevron:'right',search:'compass',letter:'atlas',flight:'sail',drive:'wheel',pulse:'aim',speaker:'volume',file:'journal',notebook:'journal',headphones:'sound',target:'aim',checkCircle:'check',location:'pin',repeat:'rewind',close:'close'};
  // Painted icons from assets/art/icons; names without a picture keep the line drawing.
  const art = {exit:'exit',menu:'menu',settings:'settings',close:'close',journal:'clues',file:'clues',notebook:'clues',
    right:'next',next:'next',chevron:'next',left:'back',back:'back',arrow:'go',diamond:'start-mark',again:'again',repeat:'again',
    play:'play',volume:'listen-small',speaker:'listen-small',sound:'spot-sound',voice:'voice'};
  const painted = new Set(['compass-done','transmitter-done','sign-hidden','listen-big','listen-small','record-compass','record-key','record-sail',
    'spot-new','spot-found','spot-sound','next-big','stamp-done','seal-star','seal-moon','seal-tulip','seal-diamond','seal-clover']);
  function picture(file, size) {
    return '<img class="ico" src="assets/art/icons/'+file+'.webp" width="'+size+'" height="'+size+'" alt="" aria-hidden="true" draggable="false">';
  }
  function icon(name, size = 18) {
    if (painted.has(name)) return picture(name, size);
    if (art[name]) return picture(art[name], Math.round(size*1.25));
    return '<svg aria-hidden="true" focusable="false" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">'+(paths[name] || paths[aliases[name]] || paths.diamond)+'</svg>';
  }

  // Inside Telegram each account gets its own local copy; outside Telegram the original key stays.
  const legacyKey='orbital-kazan.case-01.v1';
  const tg=window.Telegram?.WebApp;
  const tgUser=Number(tg?.initDataUnsafe?.user?.id)||0;
  const key=tgUser?legacyKey+'.u'+tgUser:legacyKey;
  const main=document.querySelector('#main'), overlay=document.querySelector('#overlay'), sheet=document.querySelector('#modal-content');
  const media=new Audio();
  media.preload='auto';
  // Letter names are recorded quietly (peaks about -7 dBFS), and an HTML media element stops at volume 1.
  // A second element routed through Web Audio gets a gain stage and a limiter; the plain one stays as the fallback.
  const VOICE_BOOST=3.2;
  let loud=null;
  function voiceGraph(){
    if(loud!==null)return loud;
    loud=false;
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context||!/^https?:$/.test(location.protocol))return loud;
    try{
      const ctx=new Context(),el=new Audio();el.preload='auto';
      const source=ctx.createMediaElementSource(el),gain=ctx.createGain(),limit=ctx.createDynamicsCompressor();
      limit.threshold.value=-6;limit.knee.value=2;limit.ratio.value=20;limit.attack.value=.002;limit.release.value=.12;
      source.connect(gain);gain.connect(limit);limit.connect(ctx.destination);
      loud={ctx,el,gain};
    }catch{loud=false;}
    return loud;
  }
  const voiceLevel=()=>save.settings.volume*save.settings.voice;
  function setVoiceLevel(){
    media.volume=voiceLevel();
    if(loud){loud.el.volume=1;loud.gain.gain.value=VOICE_BOOST*voiceLevel();}
  }
  function player(){
    const g=voiceGraph();
    setVoiceLevel();
    if(g&&g.ctx.state==='running')return g.el;
    if(g)g.ctx.resume?.().catch(()=>{});
    return media;
  }
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(Number(n))?Number(n):lo));
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const initial=()=>({version:1,savedAt:0,started:false,finished:false,prologueSeen:false,filmVersion:4,filmPage:0,chapter:0,phase:'arrival',step:0,clues:[],choices:[],course:0,queue:[],round:0,known:{},evidence:[],objects:{},
    settings:{sound:true,dialogs:true,volume:.85,voice:1,music:.35,effects:.76,pace:'normal',instant:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,large:false}});
  function localCopy(){
    let raw=localStorage.getItem(key);
    // A save made in Telegram before per-account keys existed moves to the first account that opens the game.
    if(raw===null&&tgUser){
      raw=localStorage.getItem(legacyKey);
      if(raw!==null){localStorage.setItem(key,raw);localStorage.removeItem(legacyKey);}
    }
    return raw;
  }
  function restore(){
    try{return sanitize(JSON.parse(localCopy()));}catch{return initial();}
  }
  function sanitize(data){
    const base=initial();
    try{
      if(!data||data.version!==1)return base;
      const s={...base,...data,settings:{...base.settings,...data.settings}};
      s.savedAt=Math.max(0,Number(s.savedAt)||0);
      s.chapter=Math.floor(clamp(s.chapter,0,CHAPTERS.length-1));
      if(!['arrival','reentry','intro','search','lesson','rehearsal','brief','action','interlude','recall','deduction','resolution','ending'].includes(s.phase))s.phase='arrival';
      for(const field of ['choices','clues','evidence','queue'])if(!Array.isArray(s[field]))s[field]=[];
      s.queue=s.queue.filter(i=>Number.isInteger(i)&&i>=0&&i<LETTERS.length);
      s.step=Math.floor(clamp(s.step,0,CHAPTERS[s.chapter].lines.length+(s.chapter>0?1:0)));
      s.course=Math.floor(clamp(s.course,0,3));s.round=Math.floor(clamp(s.round,0,s.queue.length));
      for(const field of ['known','objects'])if(!s[field]||typeof s[field]!=='object'||Array.isArray(s[field]))s[field]={};
      for(const pref of ['volume','voice','music','effects'])s.settings[pref]=clamp(s.settings[pref],0,1);
      // The default music level was halved on 15.12.2026; a slider nobody moved follows the new default.
      if(!s.settings.musicQuiet){if(s.settings.music===.67)s.settings.music=.35;s.settings.musicQuiet=true;}
      return s;
    }catch{return base;}
  }
  const save=restore();
  let view='home',active=null,voiceSession=null,shownWarning=false,hostInactive=false,noteTimer,returnFocus,closeCallback,overlayType,primed=false;
  let requestedFilm=new URLSearchParams(location.search).has('prologue');
  // savedAt moves only when the content changes, so a launch that merely opens and hides the game
  // never looks newer than progress made on another device.
  const content=()=>{const {savedAt,...rest}=save;return JSON.stringify(rest);};
  const bootStamp=save.savedAt;
  let lastContent=content();
  function writeLocal(){
    try{localStorage.setItem(key,JSON.stringify(save));}
    catch{if(!shownWarning){shownWarning=true;note('В этой вкладке сохранение доступно до её закрытия.');}}
  }
  function persist(){
    const body=content();
    if(body!==lastContent){lastContent=body;save.savedAt=Date.now();}
    writeLocal();cloudSoon();
  }

  // Telegram CloudStorage keeps a copy per user and bot, shared by all of the user's devices.
  // Values hold up to 4096 characters, so the save is split into chunks. Two slots alternate and
  // save_meta is written last: an interrupted write leaves the previous complete copy readable.
  const CHUNK=3500;
  let cloud=tgUser&&tg.isVersionAtLeast?.('6.9')&&tg.CloudStorage||null;
  let cloudReady=false,cloudSlot='',cloudText='',cloudBusy=false,cloudAgain=false,cloudTimer=0;
  const cloudCall=(method,...args)=>new Promise((resolve,reject)=>{
    try{cloud[method](...args,(error,value)=>error?reject(error):resolve(value));}catch(e){reject(e);}
  });
  async function cloudRead(){
    const meta=JSON.parse(await cloudCall('getItem','save_meta')||'null');
    if(!meta||!/^[ab]$/.test(meta.slot)||!Number.isInteger(meta.n)||meta.n<1||meta.n>200)return null;
    const keys=Array.from({length:meta.n},(_,i)=>'save_'+meta.slot+i);
    const parts=await cloudCall('getItems',keys);
    return {slot:meta.slot,data:JSON.parse(keys.map(k=>parts?.[k]??'').join(''))};
  }
  async function cloudWrite(){
    clearTimeout(cloudTimer);
    if(!cloud||!cloudReady)return;
    if(cloudBusy){cloudAgain=true;return;}
    const text=JSON.stringify(save);
    if(text===cloudText)return;
    cloudBusy=true;
    try{
      const slot=cloudSlot==='a'?'b':'a',n=Math.max(1,Math.ceil(text.length/CHUNK));
      await Promise.all(Array.from({length:n},(_,i)=>cloudCall('setItem','save_'+slot+i,text.slice(i*CHUNK,(i+1)*CHUNK))));
      await cloudCall('setItem','save_meta',JSON.stringify({slot,n,savedAt:save.savedAt}));
      cloudSlot=slot;cloudText=text;
    }catch{}
    cloudBusy=false;
    if(cloudAgain){cloudAgain=false;cloudWrite();}
  }
  function cloudSoon(){
    if(!cloud||!cloudReady)return;
    clearTimeout(cloudTimer);cloudTimer=setTimeout(cloudWrite,2000);
  }
  // The local copy opens the game at once. A newer cloud copy replaces it only while the cover is
  // still shown; once play has begun the local progress wins and goes to the cloud.
  function cloudPull(){
    if(!cloud)return;
    cloudRead().then(found=>{
      if(found){
        cloudSlot=found.slot;
        const remote=sanitize(found.data);
        if(remote.savedAt>bootStamp&&view==='home'){
          if(!overlay.hidden)closeModal(false);
          for(const k of Object.keys(save))delete save[k];
          Object.assign(save,remote);lastContent=content();
          writeLocal();sync();home();
          cloudText=JSON.stringify(save);
        }else if(remote.savedAt===save.savedAt)cloudText=JSON.stringify(save);
      }
      cloudReady=true;cloudWrite();
    },()=>{cloud=null;});
  }
  function haptic(kind){
    if(save.settings.reduced||document.hidden||hostInactive)return;
    const touch=tg?.isVersionAtLeast?.('6.1') && tg.HapticFeedback;
    if(touch){
      if(kind==='miss')touch.notificationOccurred('warning');
      else touch.impactOccurred('medium');
    }else if(navigator.maxTouchPoints && navigator.vibrate){
      navigator.vibrate(kind==='miss'?[18,42,18]:19);
    }
  }
  function mark(i,field){
    if(!LETTERS[i])return;
    const e=save.known[i] ||= {seen:false,hits:0,misses:0};e.seen=true;
    if(field)e[field]=(e[field]||0)+1;
    persist();
  }
  function note(message){
    const node=document.getElementById('note');node.textContent=message;node.classList.add('on');
    clearTimeout(noteTimer);noteTimer=setTimeout(()=>node.classList.remove('on'),3300);
  }
  const audible=()=>save.settings.sound&&save.settings.volume>0&&save.settings.voice>0;
  // Dialogue lines are voiced from assets/audio/lines; the «Озвучка диалогов» switch turns them off.
  const talk=new Audio();talk.preload='auto';
  let talking=false;
  const lineKey=t=>String(t||'').toLowerCase().replace(/ё/g,'е').replace(/[^0-9a-zа-я]/g,'');
  function hush(){
    talk.pause();
    if(talking){talking=false;window.Score?.duck(false);}
  }
  function speak(text){
    hush();
    const s=save.settings,code=window.VOICE_LINES?.[lineKey(text)];
    if(!code||!s.dialogs||!s.sound||s.volume<=0||document.hidden||hostInactive)return false;
    talk.src='assets/audio/lines/'+encodeURIComponent(code)+'.m4a';
    talk.volume=Math.min(1,s.volume);
    talking=true;window.Score?.duck(true);
    const done=()=>{if(talking){talking=false;window.Score?.duck(false);}};
    talk.onended=done;talk.onerror=done;
    try{talk.play()?.catch(done);}catch{done();}
    return true;
  }
  function stopAudio(){
    hush();
    if(voiceSession)voiceSession(false);
    media.pause();if(loud)loud.el.pause();
  }
  function recorded(src){
    stopAudio();
    if(!audible()||document.hidden||hostInactive||!overlay.hidden)return Promise.resolve(false);
    return new Promise(resolve=>{
      let done=false;
      const el=player();
      const finish=ok=>{
        if(done)return;done=true;
        el.onended=null;el.onerror=null;el.onloadedmetadata=null;
        if(voiceSession===finish)voiceSession=null;
        window.Score?.duck(false);resolve(ok);
      };
      voiceSession=finish;el.src=src;
      el.onended=()=>finish(true);el.onerror=()=>finish(false);window.Score?.duck(true);
      try{el.play()?.catch(()=>finish(false));}catch{finish(false);}
    });
  }
  function audio(i,kind='name'){
    if(!LETTERS[i])return Promise.resolve(false);
    return recorded('assets/audio/ustadh-v2/'+LETTERS[i].id+'-name.m4a');
  }
  // An early silent play grants subsequent scene transitions the same media element on mobile.
  function prime(){
    if(primed||!audible()||voiceSession)return;
    primed=true;
    const g=voiceGraph();if(g&&g.ctx.state!=='running')g.ctx.resume?.().catch(()=>{});
    for(const el of g?[media,g.el]:[media]){
      el.src='data:audio/wav;base64,UklGRiwAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQgAAAAAAAAAAAAAAA==';
      try{el.play()?.catch(()=>{});}catch{}
    }
  }
  document.addEventListener('pointerdown',prime,{capture:true,passive:true});
  document.addEventListener('keydown',prime,{capture:true});
  function sync(){
    const s=save.settings,root=document.documentElement;
    root.dataset.reduced=String(s.reduced);root.dataset.large=String(s.large);root.dataset.instant=String(s.instant);
    setVoiceLevel();window.Score?.setPrefs(s);
    if(!audible())stopAudio();
    document.dispatchEvent(new Event('portpreferences'));
  }
  function hud(){
    return '<div class="stage-hud"><button class="hud-button" data-ui="exit" aria-label="Выход в главное меню">'+icon('exit',16)+'<span>Выход</span></button><button class="hud-button" data-ui="menu" aria-label="Открыть меню">'+icon('menu',15)+'<span>Меню</span></button></div>';
  }
  function stopScene(){
    active?.destroy?.();active=null;
    window.Campaign?.destroy?.();stopAudio();
    // FlightDeck owns this hold while mounted. A fresh room always starts unpaused.
    window.Score?.suspend(false,'field');
    main.replaceChildren();
  }
  function pauseScene(value){
    active?.pause?.(value);
    if(view==='game')window.Campaign?.pause?.(value);
  }
  function telegramControls(){
    if(!tg)return;
    const playing=view!=='home'||!overlay.hidden;
    if(tg.isVersionAtLeast?.('6.1')){if(playing)tg.BackButton?.show();else tg.BackButton?.hide();}
    if(tg.isVersionAtLeast?.('7.7')){
      if(playing)tg.disableVerticalSwipes?.();else tg.enableVerticalSwipes?.();
    }
  }
  function refreshView(){
    document.body.dataset.page=view;telegramControls();
  }
  function bookArt(label=''){
    const latch=label?'<div class="book-latch"><button class="book-start" data-nav="play">'+icon('diamond',14)+'<span>'+label+'</span>'+icon('right',18)+'</button></div>':'';
    return '<div class="book-volume"><div class="book-boards"><img class="case-cover-art" src="assets/art/book-cover.jpg" alt=""><div class="book-lettering"><div class="book-series">Орбитальная Казань</div><h1'+(label?' id="game-title"':'')+'><span class="readable-only">Семь минут тишины</span><img class="book-foil" src="assets/art/title-foil.png" alt=""></h1></div>'+latch+'</div></div>';
  }
  function home(){
    view='home';refreshView();document.title='Семь минут тишины · Орбитальная Казань';window.Score?.setScene('home');
    const label=requestedFilm?'Открыть книгу':save.started||save.prologueSeen?'Продолжить':'Начать';
    main.innerHTML='<section class="book-cover" aria-labelledby="game-title">'+bookArt(label)+'<button class="book-settings" data-ui="menu" aria-label="Открыть меню игры">'+icon('settings',18)+'</button></section>';
  }
  function adventure(){
    stopScene();view='game';refreshView();window.Campaign.open();
  }
  function go(dest){
    if(!overlay.hidden)closeModal(false);
    stopScene();
    if(dest==='home'){home();return;}
    save.started=true;persist();
    if(!save.prologueSeen||requestedFilm){
      if(requestedFilm){
        save.filmPage=0;requestedFilm=false;
        try{
          const address=new URL(location.href);
          if(address.searchParams.has('prologue')){address.searchParams.delete('prologue');history.replaceState(history.state,'',address);}
        }catch{}
      }
      view='film';refreshView();window.Score?.setScene('prologue');
      active=window.Prologue.mount(main,{done:()=>{save.prologueSeen=true;save.filmPage=0;persist();adventure();}});
    }else adventure();
    main.focus({preventScroll:true});
  }
  function showOverlay(title,body,kind='settings',onClose){
    if(overlay.hidden){
      returnFocus=document.activeElement;pauseScene(true);stopAudio();window.Score?.suspend(true,'menu');
    }
    overlayType=kind;closeCallback=onClose;overlay.hidden=false;main.inert=true;
    sheet.innerHTML='<div class="menu-head"><h2 id="modal-heading">'+esc(title)+'</h2><button class="menu-close" data-ui="close" aria-label="Закрыть меню">'+icon('close',18)+'</button></div><div class="menu-body">'+body+'</div>';
    sheet.scrollTop=0;sheet.querySelector('[data-ui="close"]').focus({preventScroll:true});telegramControls();
  }
  function closeModal(resume=true){
    if(overlay.hidden)return;
    const cb=closeCallback;closeCallback=null;overlayType=null;overlay.hidden=true;main.inert=false;
    sheet.replaceChildren();window.Score?.suspend(false,'menu');
    if(resume){
      if(view==='game')window.Campaign?.refreshPreferences?.();
      active?.setSettings?.(save.settings);
      pauseScene(document.hidden||hostInactive);
      if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});else main.focus({preventScroll:true});
      cb?.();
    }
    telegramControls();
  }
  const range=(id,label)=>'<label class="volume-row"><span>'+label+'</span><input type="range" min="0" max="100" step="1" value="'+Math.round(save.settings[id]*100)+'" data-level="'+id+'"></label>';
  function toggle(id,label,value){
    return '<button class="menu-toggle" data-pref="'+id+'" role="switch" aria-checked="'+!!value+'"><span>'+label+'</span><i aria-hidden="true"></i></button>';
  }
  function settings(){
    const s=save.settings;
    const body='<div class="menu-levels">'+toggle('sound','Звук',s.sound)+range('voice','Звучание букв')+range('music','Музыка')+range('effects','Эффекты')+'</div><div class="menu-options">'+toggle('dialogs','Озвучка диалогов',s.dialogs!==false)+toggle('pace','Спокойная скорость',s.pace==='calm')+toggle('instant','Реплики целиком',s.instant)+toggle('reduced','Мягкое движение',s.reduced)+toggle('large','Крупный текст',s.large)+'</div><div class="menu-actions"><button class="btn" data-ui="close">'+(view==='home'?'К обложке':'Продолжить')+' '+icon('right',16)+'</button>'+(view!=='home'?'<button class="ink-link" data-ui="exit">В главное меню</button>':'')+(save.prologueSeen?'<button class="ink-link" data-ui="replay">Посмотреть пролог</button>':'')+(save.started?'<button class="ink-link faint" data-ui="restart">Начать заново</button>':'')+'</div>';
    showOverlay('Меню',body);
  }
  function back(){
    if(!overlay.hidden){closeModal();return;}
    if(view!=='home')settings();
  }
  window.Port={save,persist,speak,hush,study:i=>mark(i),hit:i=>mark(i,'hits'),miss:i=>mark(i,'misses'),audio,stopAudio,icon,hud,bookArt,haptic,go,menu:settings,exitToHome:()=>go('home'),note,closeModal,
    modal:({title,body,close})=>showOverlay(title,body,'detail',close),setTitle:s=>{document.title=s+' · Орбитальная Казань';},
    enableLetters(){
      const s=save.settings;s.sound=true;if(s.volume<=0)s.volume=.85;if(s.voice<=0)s.voice=1;
      sync();persist();window.Score?.unlock();
    }};
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.nav==='play'){go('play');return;}
    if(b.dataset.pref){
      const id=b.dataset.pref,s=save.settings;
      if(id==='pace')s.pace=s.pace==='calm'?'normal':'calm';
      else s[id]=!s[id];
      if(id==='sound'&&s.sound&&s.volume===0)s.volume=.85;
      if((id==='dialogs'||id==='sound')&&!s[id])hush();
      sync();persist();b.setAttribute('aria-checked',String(s[id]===true||s[id]==='calm'));return;
    }
    switch(b.dataset.ui){
      case 'menu':case 'settings':settings();break;
      case 'exit':go('home');break;
      case 'close':closeModal();break;
      case 'replay':requestedFilm=true;go('play');break;
      case 'restart':
        showOverlay('Открыть новую книгу?','<p>Новый сезон займёт место этого прохождения. Собранные улики и история ответов на этом устройстве сотрутся.</p><div class="menu-actions"><button class="btn" data-ui="settings">Вернуться</button><button class="ink-link" data-ui="reset">Начать заново</button></div>','confirm');break;
      case 'reset':{
        closeModal(false);stopScene();
        const prefs=save.settings;for(const k of Object.keys(save))delete save[k];Object.assign(save,initial(),{settings:prefs});persist();go('play');break;
      }
    }
  });
  document.addEventListener('input',e=>{
    if(!e.target.matches('[data-level]'))return;
    save.settings[e.target.dataset.level]=clamp(Number(e.target.value)/100,0,1);sync();persist();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();back();return;}
    if(e.key!=='Tab'||overlay.hidden)return;
    const focusables=[...sheet.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')],first=focusables[0],last=focusables.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  },true);
  overlay.addEventListener('click',e=>{if(e.target===overlay)closeModal();});
  function visibility(){
    const hidden=document.hidden||hostInactive;
    pauseScene(hidden||!overlay.hidden);
    if(hidden){stopAudio();persist();cloudWrite();}
    window.Score?.suspend(hidden,'visibility');
  }
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',()=>{persist();cloudWrite();});
  if(tg){
    tg.ready?.();tg.expand?.();
    if(tg.isVersionAtLeast?.('6.1')){tg.setHeaderColor?.(tg.isVersionAtLeast('6.9')?'#111a1e':'bg_color');tg.setBackgroundColor?.('#111a1e');tg.BackButton?.onClick(back);}
    if(tg.isVersionAtLeast?.('7.10'))tg.setBottomBarColor?.('#111a1e');
    if(tg.isVersionAtLeast?.('8.0')){
      const portrait=matchMedia('(orientation: portrait)');
      const lockWhenVertical=()=>{if(portrait.matches)tg.lockOrientation?.();};
      lockWhenVertical();portrait.addEventListener?.('change',lockWhenVertical);
      tg.onEvent?.('deactivated',()=>{hostInactive=true;visibility();});
      tg.onEvent?.('activated',()=>{hostInactive=false;visibility();});
    }
  }
  sync();home();cloudPull();
})();
