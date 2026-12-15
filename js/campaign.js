'use strict';

window.Campaign = (() => {
  const role = {a:'Картограф',s:'Часовщик',r:'Рулевая',n:'Рассказчик'};
  const directions = {ArrowLeft:-1,ArrowRight:1,KeyA:-1,KeyD:1};
  const frameRatio = 764/508;
  let run = null;

  const port = () => window.Port;
  const state = () => run.practice || port().save;
  const chapter = () => CHAPTERS[state().chapter];
  const query = selector => run.main.querySelector(selector);
  const esc = value => String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[ch]);
  const fx = name => window.Score?.fx?.(name);
  const clamp = (x,lo,hi) => Math.min(hi,Math.max(lo,x));
  const persist = () => { if (!run.practice) port().persist(); };
  const fullSet = () => run.practice?.letters || Array.from({length:4},(_,i)=>state().chapter*4+i);
  const pair = () => fullSet().slice(state().leg*2,state().leg*2+2);
  const plateId = () => state().returnLesson ? state().returnLesson.indices[state().returnLesson.at] : fullSet()[state().course];
  const firstWords = [['s','Ночью кто-то увёл катер и забрал подлинную карту маршрутов. Без неё ни один катер не выйдет из порта.'],
    ['a','Найдём катер, найдём и карту. С чего начнём?'],
    ['s','С ящика дежурного. В этом городе всё подписано арабскими буквами: ящики, арки, буи. Ящик заперт буквенным замком. Подойди к нему стрелками или коснись пола.']];
  const firstTasks=['Подойди к ящику дежурного ✧ и коснись его','Подойди к сортировочному рукаву ✧','Подойди к парусу на стапеле ✧',
    'Подойди к кольцу прибора ✧','Подойди к тёплому воздуховоду ✧','Подойди к педали ✧','Подойди к диску маршрутов ✧'];
  const routeMode = () => run.practice?.mode || (state().legacyMode?chapter().mode:
    state().leg===0?chapter().mode:(chapter().followMode || {fly:'drive',drive:'pulse',pulse:'fly'}[chapter().mode]));
  const button = (action,text,n,cls='cp-paper-button') => '<button type="button" class="'+cls+'" data-cp="'+action+'"'+
    (n===undefined?'':' data-n="'+n+'"')+'>'+esc(text)+'</button>';
  const arrowIcon = left => '<svg viewBox="0 0 32 28" aria-hidden="true" focusable="false"><path d="'+
    (left?'M24 3 8 14l16 11-4-11z':'M8 3l16 11L8 25l4-11z')+'"/></svg>';

  function migrate(s) {
    if (s.campaignVersion!==2) {
      // A player partway through the former single sortie keeps that queue and its position.
      const late=['brief','action','deduction','resolution','ending','recall'].includes(s.phase);
      s.leg=late || (s.phase==='lesson' && s.course>=2)?1:0;
      if (s.phase==='action' || s.phase==='brief') s.legacyMode=true;
      s.campaignVersion=2;
      if (s.phase==='search' && s.clues.length===3) s.searchTalk='ready';
    }
    s.leg=s.leg===1?1:0;
    s.step=Math.max(0,Number(s.step)||0);
    s.course=clamp(Number(s.course)||0,0,3);
    s.arrivalBeat=clamp(Math.trunc(Number(s.arrivalBeat)||0),0,2);
    const rec=s.returnLesson;
    if(rec){
      if(!['lesson','rehearsal','brief','action','recall'].includes(rec.target))s.returnLesson=null;
      else{
        const valid=ids=>[...new Set((Array.isArray(ids)?ids:[]).filter(i=>Number.isInteger(i)&&LETTERS[i]))];
        rec.indices=valid(rec.indices);rec.practice=valid(rec.practice);rec.at=clamp(Math.trunc(Number(rec.at)||0),0,rec.indices.length);
      }
    }
    if(s.phase==='intro' && s.step===0 && !s.clues.length && s.choices[s.chapter]===undefined) s.phase='arrival';
    if(s.phase==='reentry' && !s.returnLesson)s.phase='arrival';
  }

  function missingFor(s,phase){
    const gate=window.LessonGate;
    if(!gate)return [];
    if(s.postscriptRadio&&phase==='recall')return gate.need(window.Retention?.dueForReturn?.()||[]);
    return [...new Set([...(gate.requiredFor(s,phase)||[]),...(['action','brief'].includes(phase)?gate.need(s.queue.slice(s.round)):[])])];
  }

  function returnToRoom(s,target,indices){
    s.returnLesson={target,indices,at:0,opened:false,practice:window.LessonGate?.practiceFor?.(s,target)||[]};s.phase='reentry';
  }

  function cancelText() {
    if (!run?.writer) return;
    cancelAnimationFrame(run.writer.frame);
    run.writer=null;
  }

  function instantText() {
    const p=port().save.settings;
    return p.instant || p.reduced;
  }

  function revealText() {
    if (!run?.writer) return false;
    const w=run.writer;
    w.node.textContent=w.text;
    cancelText();
    return true;
  }

  function tickText(time) {
    const w=run?.writer;
    if (!w || run.paused) return;
    if (w.last) w.elapsed+=Math.min(90,time-w.last);
    w.last=time;
    const index=Math.min(w.text.length,1+Math.floor(w.elapsed/27));
    if (index!==w.index) {w.index=index;w.node.textContent=w.text.slice(0,index);}
    if (index>=w.text.length) {cancelText();return;}
    w.frame=requestAnimationFrame(tickText);
  }

  function startText(node) {
    cancelText();
    if (!node || instantText()) return;
    const text=node.textContent;
    if (!text) return;
    node.textContent=text[0];
    run.writer={node,text,index:1,elapsed:0,last:0,frame:requestAnimationFrame(tickText)};
  }

  function stopLesson() {
    if (!run) return;
    run.gate?.destroy();run.gate=null;
    run.voiceTicket++;
    clearTimeout(run.voiceTimer);
    run.speaking=null;
    port().stopAudio();
  }

  function endHold() {
    if (!run?.hold) return;
    const button=run.hold.button;
    run.stage?.endWalk();
    button?.classList.remove('is-held');
    run.hold=null;
  }

  function closePuzzle() {
    const t=run?.puzzle;
    if (!t) return;
    run.puzzle=null;
    t.controller?.destroy?.();
    t.host.remove();
    run.stage?.pause(run.paused);
  }

  function clearScene() {
    cancelText();endHold();closePuzzle();
    run.epoch++;
    const oldDeck=run.deck,oldRecall=run.recall,oldRehearsal=run.rehearsal;
    run.deck=null;run.recall=null;run.rehearsal=null;
    oldDeck?.destroy?.();oldRecall?.destroy?.();oldRehearsal?.destroy?.();
    run.camera?.observer.disconnect();
    run.camera=null;
    run.stage?.destroy();run.stage=null;
    run.layout='';
  }

  function saveLocation() {
    if (!run || run.practice || !run.stage || !Number.isFinite(run.position)) return;
    const s=state();s.sceneX=run.position;
    if(Number.isFinite(run.partner))s.companionX=run.partner;
  }

  function destroy() {
    port().hush?.();
    if (!run) return;
    saveLocation();persist();
    run.input.abort();clearTimeout(run.cardTimer);
    stopLesson();clearScene();
    run=null;
  }

  function attach(practice=null) {
    destroy();
    run={main:document.getElementById('main'),practice,input:new AbortController(),paused:false,stage:null,deck:null,recall:null,puzzle:null,
      layout:'',camera:null,position:null,near:null,epoch:0,writer:null,hold:null,voiceTicket:0,voiceTimer:0,feedback:'',review:null,
      view:null,score:null,sceneClues:[],markerKey:'',speaking:null,resumeVoice:null,gate:null,rehearsal:null,partner:null};
    const options={signal:run.input.signal};
    run.main.addEventListener('click',click,options);
    run.main.addEventListener('pointerdown',press,options);
    run.main.addEventListener('pointerup',release,options);
    run.main.addEventListener('pointercancel',release,options);
    run.main.addEventListener('lostpointercapture',release,options);
    document.addEventListener('keydown',keyDown,options);
    document.addEventListener('keyup',keyUp,options);
    window.addEventListener('blur',endHold,options);
    show();
    if (state().phase==='lesson' && !window.LessonGate) listen('sound',true);
  }

  function open() {
    const s=port().save;
    migrate(s);s.started=true;
    if (s.finished && !s.postscriptRadio) s.phase='ending';
    if(!s.returnLesson && s.phase==='action' && s.queue.length && s.round>=s.queue.length){
      s.legacyMode=false;
      if(s.leg===0){s.bridgeStep=0;s.phase='interlude';}else s.phase='recall';
    }
    if(s.returnLesson){s.phase='reentry';s.returnLesson.opened=false;}
    else if(['action','recall','brief','lesson','rehearsal'].includes(s.phase)){
      returnToRoom(s,s.phase,missingFor(s,s.phase));
    }
    s.pendingClue=null;
    port().persist();
    attach();
  }

  function train(mode='fly') {
    const p=port().save;
    const known=LETTERS.filter(l=>p.known[l.index]?.seen).map(l=>l.index);
    const letters=[...new Set([...known,...LETTERS.map(l=>l.index)])].slice(0,4);
    attach({chapter:{fly:0,drive:1,pulse:2}[mode]??0,mode:MODES[mode]?mode:'fly',phase:'lesson',letters,leg:0,step:0,
      course:0,round:0,queue:[],clues:[],choices:[],evidence:[]});
  }

  function introRows() {
    const s=state(),ch=chapter(),prev=CHAPTERS[s.chapter-1];
    const echo=prev?.echo?.[s.choices[s.chapter-1]];
    return echo?[['n',echo],...ch.lines]:ch.lines;
  }

  function clues() {
    const s=state(),ch=chapter(),branch=ch.paths[s.choices[s.chapter]||0];
    return [...ch.clues,[branch[2],branch[3],...ch.extraPos]];
  }

  function shuffle(items) {
    const result=[...items];
    for(let i=result.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }

  function prepareSortie() {
    const s=state();
    if (s.queue.length) return;
    const learned=pair();
    let route=!run.practice && window.Retention?.route?.(s.chapter,s.leg,learned);
    if (!Array.isArray(route) || !route.length) {
      const old=LETTERS.filter(l=>port().save.known[l.index]?.seen && l.index<learned[0]).map(l=>l.index);
      const initial=shuffle(learned),repeat=shuffle(learned),review=shuffle(old).slice(0,2);
      if (!review.length && initial.at(-1)===repeat[0]) repeat.reverse();
      route=[...initial,...review,...repeat];
    }
    s.queue=route.filter((id,i)=>LETTERS[id] && (i===0 || id!==route[i-1]));
    s.round=0;
    persist();
  }

  function setPhase(phase) {
    const s=state();
    saveLocation();stopLesson();cancelText();endHold();
    s.phase=phase;
    run.feedback='';run.review=null;run.resumeVoice=null;
    persist();show();
    if (phase==='lesson' && !window.LessonGate) listen('sound',true);
  }

  // Inside a task the left button leaves the task for the chapter room, not for the main menu.
  function hud(type) {
    const task=['field','lesson','recall','rehearsal'].includes(type);
    const leave=task?'<button type="button" class="hud-button game-exit" data-cp="leaveTask">'+port().icon('exit',16)+'<span>Выйти из задания</span></button>':
      '<button type="button" class="hud-button game-exit" data-ui="exit">'+port().icon('exit',16)+'<span>Выход</span></button>';
    const notes=run.practice?'':'<button type="button" class="hud-button game-notes" data-cp="notes">'+port().icon('journal',16)+'<span>Улики</span><b class="ev-badge" hidden></b></button>';
    return '<div class="cp-hud">'+leave+notes+
      '<button type="button" class="hud-button game-menu" data-ui="menu">'+port().icon('menu',15)+'<span>Меню</span></button></div>';
  }

  function makeShell(type) {
    const s=state(),key=type+':'+s.chapter;
    if (run.layout===key) return;
    clearScene();run.layout=key;run.markerKey='';
    let inside='';
    if (type==='room') {
      inside='<div class="cp-window"><div class="cp-map"><img class="cp-backdrop" alt="'+esc(chapter().loc)+'" src="assets/art/'+chapter().art+'.jpg">'+
        '<canvas class="cp-actors" tabindex="0" aria-label="Ходьба и осмотр места"></canvas><div class="cp-marks"></div></div></div>'+
        '<div class="cp-heading" hidden></div><div class="cp-task" role="status" hidden></div><div class="cp-page" hidden></div><div class="cp-foot"><button type="button" class="cp-arrow cp-left" data-cp="left" aria-label="Идти влево">'+arrowIcon(true)+
        '</button><button type="button" data-cp="near" class="cp-touch" hidden>Рассмотреть</button><button type="button" class="cp-arrow cp-right" data-cp="right" aria-label="Идти вправо">'+arrowIcon(false)+'</button></div>';
    } else if(type==='lesson') inside='<div class="cp-lesson"></div>';
    else inside='<div class="cp-field" id="cp-field"></div>';
    run.main.innerHTML='<section class="cp-root cp-mode-'+type+'">'+inside+hud(type)+'</section>';
    if(type==='room') mountStage();
  }

  function mountStage() {
    const turn=run,s=state(),viewport=query('.cp-window'),map=query('.cp-map'),canvas=query('.cp-actors');
    const observer=new ResizeObserver(()=>resizeCamera());
    const firstX=chapter().clues[0][2],startRight=firstX<.29;
    const arriving=s.phase==='arrival'||s.phase==='reentry';
    const arrivalX=arriving ? clamp(firstX+(startRight ? .135 : -.135),.07,.91) : null;
    turn.position=Number.isFinite(s.sceneX)?s.sceneX:arrivalX;
    const partnerInView=Number.isFinite(s.companionX)&&(!arriving||Math.abs(s.companionX-turn.position)<.125);
    const partnerSide=turn.position<.18||startRight ? .074 : -.074;
    turn.partner=partnerInView?s.companionX:arriving?clamp(turn.position+partnerSide,.049,.951):null;
    turn.camera={observer,viewport,map,pan:null,width:0,visible:0};
    observer.observe(viewport);
    resizeCamera();
    turn.stage=window.StageScene.mount(canvas,{chapter:s.chapter,reduced:port().save.settings.reduced,externalKeys:true,startX:turn.position,companionX:turn.partner,
      onPosition:(x,dt,partner)=>{
        if(run!==turn || !turn.camera)return;
        turn.position=x;turn.partner=partner;trackCamera(dt);
        if(canInspect()) updateNear();
      },
      onStep:()=>{if(run===turn && !turn.paused && !turn.puzzle) fx('step');}
    });
  }

  function resizeCamera() {
    const c=run?.camera;
    if(!c) return;
    const width=c.viewport.clientWidth,height=c.viewport.clientHeight;
    if(!width || !height) return;
    c.width=Math.max(width,height*frameRatio);
    const h=c.width/frameRatio;c.visible=width;
    c.map.style.width=c.width+'px';c.map.style.height=h+'px';c.map.style.top=(height-h)+'px';
    trackCamera(0);
  }

  function trackCamera(dt) {
    const c=run.camera;
    if(!c || !c.width) return;
    const x=run.position??.43;
    const target=clamp(x*c.width-c.visible*.5,0,c.width-c.visible);
    const eased=c.pan===null || !dt || port().save.settings.reduced?target:c.pan+(target-c.pan)*Math.min(1,dt*9);
    if(c.pan===null || Math.abs(c.pan-eased)>.045 || (!dt && c.pan!==target)) {
      c.pan=eased;c.map.style.transform='translate3d('+(-eased).toFixed(2)+'px,0,0)';
    }
  }

  function freeWalk() {
    return Boolean(run?.stage && !run.paused && !run.puzzle);
  }

  function canInspect(){
    if(!freeWalk())return false;
    const s=state();return s.phase==='arrival'||(s.phase==='reentry'&&!s.returnLesson.opened)||(s.phase==='search'&&!s.searchTalk);
  }

  function objective(nearby=run.near){
    const s=state(),guide=query('.cp-task');
    let text='';
    const targetX=chapter().clues[0][2],x=run.position??.43;
    if(s.phase==='arrival'){
      text=s.chapter>0 && nearby===0?'Коснись предмета «'+chapter().clues[0][0]+'».':firstTasks[s.chapter];
      if(Math.abs(x-targetX)>.20)text+=targetX>x?' – справа.':' – слева.';
    }
    if(s.phase==='reentry' && !s.returnLesson.opened)text=Math.abs(x-targetX)<.093?'Коснись шкалы передатчика.':
      (targetX>x?'Справа':'Слева')+' – передатчик. Подойди и коснись шкалы.';
    if(s.phase==='search' && !s.searchTalk){
      const i=nearby??run.sceneClues.findIndex((_,n)=>!s.clues.includes(n));
      if(i!==-1){
        const [title,,target]=run.sceneClues[i],near=Math.abs((run.position??.43)-target)<.092;
        text=near?'Коснись предмета «'+title+'».':(target>(run.position??.43)?'Справа':'Слева')+' – «'+title+'». Подойди ближе.';
      }
    }
    if(!text&&!run.practice&&chapter().goal&&['search','intro','interlude','brief','deduction'].includes(s.phase))text='Цель: '+chapter().goal;
    if(guide.textContent!==text)guide.textContent=text;
    if(guide.hidden!==!text)guide.hidden=!text;
  }

  function renderMarkers() {
    const s=state(),walking=canInspect();
    const key=walking?s.phase+':'+s.clues.join(',')+':'+(s.choices[s.chapter]||0):'off';
    if(run.markerKey===key) return;
    run.markerKey=key;run.near=null;
    const box=query('.cp-marks');
    if (!walking){box.replaceChildren();run.sceneClues=[];return;}
    const first=chapter().clues[0];
    run.sceneClues=s.phase==='reentry'?[['Шкала передатчика','',first[2],first[3]]]:s.phase==='arrival'?[first]:clues();
    box.innerHTML=run.sceneClues.map(([title,,x,y],i)=>
      '<button type="button" class="cp-pin'+(s.phase==='search'&&s.clues.includes(i)?' is-found':' is-lit')+'" data-cp="inspect" data-n="'+i+
      '" aria-label="Подойти к предмету – '+esc(title)+'" title="'+esc(title)+'" style="left:'+(x*100)+'%;top:'+(y*100)+
      '%"><span aria-hidden="true">'+port().icon(s.phase==='reentry'?'spot-sound':s.phase==='search'&&s.clues.includes(i)?'spot-found':'spot-new',s.phase==='search'&&s.clues.includes(i)?34:42)+'</span></button>').join('');
    updateNear(true);
  }

  function updateNear(force=false) {
    if(!run?.sceneClues.length || !canInspect())return;
    const x=run.position??.43, cluesHere=run.sceneClues;
    let nearest=null,distance=.092;
    for(let i=0;i<cluesHere.length;i++) {
      if(state().phase==='search'&&state().clues.includes(i))continue;
      const d=Math.abs(x-cluesHere[i][2]);
      if(d<distance){distance=d;nearest=i;}
    }
    objective(nearest);
    if(!force && nearest===run.near)return;
    run.near=nearest;
    const cue=query('.cp-touch');
    cue.hidden=nearest===null;cue.textContent=state().phase==='reentry'?'Передатчик':state().phase==='arrival'&&state().chapter===0?'Ящик':'Рассмотреть';
    if(nearest!==null)cue.setAttribute('aria-label','Рассмотреть – '+cluesHere[nearest][0]);
    query('.cp-marks').querySelectorAll('button').forEach((el,i)=>el.classList.toggle('is-near',i===nearest));
  }

  function sheet(speaker,line,{left=null,right=null,options='',extra=''}={}) {
    return {speaker:role[speaker] || speaker,line,left,right,options,extra};
  }

  function decisionButtons(act,items) {
    return '<div class="cp-options">'+items.map((label,i)=>button(act,label,i,'cp-choice')).join('')+'</div>';
  }

  function arrival(){
    const s=state(),rows=s.chapter===0?firstWords:introRows().slice(0,2),i=s.arrivalBeat||0;
    if(i>=rows.length)return null;
    // The last line asks the player to walk to the object. Paging on would only repeat it.
    const last=s.chapter===0&&i===rows.length-1;
    return sheet(...rows[i],{left:i&&!last?'previousArrival':null,right:last?null:'nextArrival'});
  }

  function reentry(){
    const rec=state().returnLesson;
    if(!rec.opened)return null;
    if(rec.at<rec.indices.length)return sheet('s','Вот нужные пластины. Послушаем каждую, прежде чем выйти на связь.',{right:'recoverLetters'});
    if(rec.target==='lesson')return sheet('s','Футляр остался на этой пластине. Откроем его снова.',{right:'resumeRoute'});
    if(rec.target==='rehearsal')return sheet('s','Я сохранил положение шкалы. Закончим настройку.',{right:'resumeRoute'});
    return sheet('a',rec.target==='recall'?'Передатчик настроен. Можно проверить позывные.':'Маршрут на месте. Продолжим отсюда.',{right:'resumeRoute'});
  }

  function intro() {
    const s=state(),ch=chapter(),rows=introRows(),index=clamp(s.step,0,rows.length);
    if(index===rows.length)return sheet('a',ch.question,{left:'previousLine',options:decisionButtons('path',ch.paths.map(p=>p[0]))});
    const [who,line]=rows[index];
    return sheet(who,line,{left:index>0?'previousLine':null,right:'nextLine'});
  }

  function searchPanel() {
    const s=state(),ch=chapter();
    if(s.searchTalk==='ready') return sheet('s',s.leg===1?(ch.secondTask||ch.task):ch.task,{right:'learn'});
    if(s.searchTalk==='clue') {
      const clue=clues()[s.lastClue];
      return sheet(s.lastClue===1?'s':'a',clue?.[1] || '',{right:'leaveFinding'});
    }
    if(s.searchTalk==='branch') return sheet('n',ch.paths[s.choices[s.chapter]||0][1],{right:s.leg===0&&s.clues.includes(0)?'firstPlates':'beginWalk'});
    return null;
  }

  function bridgePanel() {
    const s=state(),ch=chapter();
    const lines=ch.bridgeLines?.length?ch.bridgeLines:[['a',ch.sortie],['s',ch.followup || ch.task]];
    const k=clamp(s.bridgeStep||0,0,lines.length-1);
    return sheet(...lines[k],{left:k?'previousBridge':null,right:k===lines.length-1?'secondLesson':'nextBridge'});
  }

  function brief() {
    const s=state();
    const firstRoute=s.leg===0 || s.legacyMode;
    const line=run.practice?MODES[routeMode()].instruction:firstRoute?chapter().sortie:(chapter().followup || chapter().sortie);
    return sheet(firstRoute?'a':'s',line,{left:'reviewLetters',right:'depart'});
  }

  function deduction() {
    const ch=chapter();
    if(run.review!==null) {
      const evidence=clues()[run.review];
      return sheet(evidence[0],evidence[1],{left:'previousEvidence',right:'nextEvidence',extra:button('stopReview','К выводу')});
    }
    if(run.feedback) return sheet('s',run.feedback,{right:'retryTheory',extra:button('review','Сверить улики')});
    return sheet('a',ch.ask,{options:decisionButtons('theory',ch.theories),extra:button('review','Сверить улики')});
  }

  function resolution() {
    if(run.practice) return sheet('s','Все услышанные позывные найдены.',{right:'home'});
    return sheet('n',chapter().reveal,{right:'advance'});
  }

  function ending() {
    const s=state(),decision=s.choices,publicRecord=decision[6]===0;
    const lines=[
      publicRecord?'Рулевая открывает общий эфир. Жители Малого кольца сами рассказывают, как их спасли. Им отвечают катера со всего порта.':
        'Имена спасённых остаются у дежурных. На общей карте виден путь до сада. Первым по нему приходит катер с тёплыми одеялами.',
      decision[3]===0?'Ручную карту переносят на медь. Один экземпляр остаётся в рубке катера. Картограф прочерчивает на нём последний поворот.':
        'Поправка в атласе открывает новую карту города. Малое кольцо на ней больше никто не потеряет.',
      decision[5]===0?'Часовщик и Рулевая снова делят ключ на двоих. Вечером маяк зажигают вовремя.':
        'Часовщик оставляет в архиве чертёж педали с подписью. Следующему мастеру достанется понятная схема и исправный маяк.'
    ];
    const i=clamp(s.epilogueBeat||0,0,lines.length-1);
    const radio=window.Retention?.dueForReturn?.()?.length?button('radioReview','Проверить позывные'):'';
    return sheet('n',lines[i],{left:i?'previousEnd':null,right:i===lines.length-1?'home':'nextEnd',extra:radio});
  }

  function rightLabel(action){
    if(action==='advance')return state().chapter===CHAPTERS.length-1?'Завершить дело':'В следующую главу';
    if(action==='secondLesson'&&state().clues.length<3)return 'К месту осмотра';
    if(action==='resumeRoute'){
      const rec=state().returnLesson;
      if(rec.target==='lesson')return 'Открыть пластину';
      if(rec.target==='rehearsal')return 'Продолжить настройку';
      return rec.target==='recall'?'Выйти на связь':'Продолжить рейс';
    }
    return ({recoverLetters:'Открыть пластины',learn:'Открыть пластины',secondLesson:'Открыть пластины',depart:'Начать рейс',home:'В главное меню'})[action]||'Дальше';
  }

  function drawRoom() {
    const p=state().phase;
    run.view=({arrival,reentry,intro,search:searchPanel,brief,interlude:bridgePanel,deduction,resolution,ending})[p]();
    const root=query('.cp-root'),page=query('.cp-page'),heading=query('.cp-heading');
    root.dataset.talk=String(Boolean(run.view));root.dataset.choices=String(Boolean(run.view?.options));
    const chapterLabel='Глава '+(state().chapter+1);
    heading.textContent=p==='resolution'&&!run.practice?chapterLabel+' пройдена':'';
    heading.hidden=!heading.textContent;root.dataset.heading=String(!heading.hidden);
    query('.cp-window').inert=false;run.stage?.setInputEnabled(true);
    page.hidden=!run.view;
    cancelText();
    if(run.view) {
      const {speaker,line,options,extra,left,right}=run.view;
      const controls=(left?button('dialogPrev','Назад',undefined,'cp-dialog-button'): '')+(right?button('dialogNext',rightLabel(right),undefined,'cp-dialog-button'): '');
      page.innerHTML='<div class="cp-sheet-inner"><div class="cp-speaker">'+esc(speaker)+'</div><div class="cp-copy-scroll" tabindex="-1">'+
        '<p class="cp-line"><span class="cp-reader">'+esc(line)+'</span><span class="cp-print" aria-hidden="true">'+esc(line)+'</span></p>'+
        options+extra+'</div>'+(controls?'<div class="cp-dialog-controls">'+controls+'</div>':'')+'</div>';
      startText(query('.cp-print'));
      if(run.spoken!==line){run.spoken=line;port().speak?.(line);}
    } else {page.replaceChildren();run.spoken=null;}
    renderMarkers();objective();
    if(!canInspect())query('.cp-touch').hidden=true;
    chapterCard();
  }

  // A title card opens each chapter once: «Глава первая» and the chapter name over its cover.
  // A cover placed at assets/art/chapters/<n>.jpg replaces the room picture.
  const ordinals=['первая','вторая','третья','четвёртая','пятая','шестая','седьмая'];
  function chapterCard(){
    const s=state();
    if(run.practice||s.phase!=='arrival'||(s.chapterCards ||= {})[s.chapter]||query('.cp-chapter-card'))return;
    const ch=chapter(),card=document.createElement('div');
    card.className='cp-chapter-card';card.dataset.cp='closeCard';card.setAttribute('role','button');card.tabIndex=0;
    card.innerHTML='<img src="assets/art/chapters/'+(s.chapter+1)+'.jpg" alt="" onload="this.parentNode.classList.add(\'has-cover\')" onerror="this.onerror=null;this.onload=null;this.src=\'assets/art/'+ch.art+'.jpg\'">'+
      '<div class="cp-chapter-text"><p class="cp-chapter-no">Глава '+ordinals[s.chapter]+'</p><h2 class="cp-chapter-name">'+esc(ch.title)+'</h2>'+
      '<p class="cp-chapter-tap">Нажмите, чтобы начать</p></div>';
    query('.cp-root').append(card);
    run.stage?.pause(true);
    run.cardTimer=setTimeout(closeChapterCard,4500);
  }
  function closeChapterCard(){
    if(!run)return;
    clearTimeout(run.cardTimer);
    const card=query('.cp-chapter-card');if(!card)return;
    const s=state();(s.chapterCards ||= {})[s.chapter]=true;persist();
    card.classList.add('is-leaving');setTimeout(()=>card.remove(),400);
    run.stage?.pause(run.paused||Boolean(run.puzzle));
  }

  function inspect(i) {
    const s=state(),item=run.sceneClues[i];
    if(!canInspect() || !item)return;
    if(Math.abs((run.position??.43)-item[2])>.093) {
      endHold();run.stage.walkTo(item[2]);return;
    }
    if(s.phase==='reentry'){s.returnLesson.opened=true;saveLocation();persist();show();return;}
    if(s.phase==='arrival'&&s.chapter===0)s.harborMapTouched=true;
    if(s.phase==='search'&&s.clues.includes(i)){s.lastClue=i;s.searchTalk='clue';saveLocation();persist();show();return;}
    mountPuzzle(i);
  }

  function mountPuzzle(i) {
    if(run.puzzle || !window.Casebook?.mount) {
      if(!window.Casebook?.mount) port().note('Предмет пока не открылся. Коснись его ещё раз.');
      return;
    }
    const turn=run,s=state(),root=query('.cp-root');
    endHold();cancelText();saveLocation();
    s.pendingClue=i;persist();
    const host=document.createElement('div');host.className='cp-casebook';
    root.insertBefore(host,query('.cp-hud'));
    const record={host,controller:null};turn.puzzle=record;
    turn.stage.pause(true);root.dataset.puzzle='true';query('.cp-window').inert=true;
    const finish=complete=>{
      if(run!==turn||turn.puzzle!==record) return;
      closePuzzle();delete root.dataset.puzzle;s.pendingClue=null;
      if(complete && !s.clues.includes(i)) {
        const [title,text]=clues()[i];
        s.clues.push(i);s.lastClue=i;s.searchTalk='clue';
        if(!s.evidence.some(e=>e.chapter===s.chapter && e.title===title))s.evidence.push({chapter:s.chapter,title,text});
        fx('clue');
      }
      if(complete && s.phase==='arrival'){
        s.step=s.chapter===0?0:Math.min(2,(s.arrivalBeat||0)+1);s.searchTalk=null;setPhase('intro');return;
      }
      persist();show();
    };
    const controller=window.Casebook.mount(host,{chapter:s.chapter,clue:i,part:s.leg,settings:port().save.settings,onComplete:()=>finish(true),onClose:()=>finish(false)});
    if(turn.puzzle===record)record.controller=controller;else controller?.destroy?.();
  }

  function drawLesson() {
    const i=plateId(),letter=LETTERS[i],turn=run;
    if(!port().save.known[i]?.seen)port().study(i);
    query('.cp-lesson').innerHTML='<div class="cp-leaf"><bdi class="cp-letter" lang="ar" dir="rtl">'+esc(letter.glyph)+'</bdi>'+
      '<div class="cp-voice">'+button('voiceName','Послушать название')+'</div><button type="button" class="cp-paper-button cp-quiet" data-cp="quietCard" hidden>Смотреть без звука</button></div>'+
      '<div class="cp-lesson-foot"><button type="button" class="cp-arrow" data-cp="platePrev" aria-label="Назад">'+arrowIcon(true)+'</button>'+
      '<button type="button" class="cp-arrow" data-cp="plateNext" aria-label="Дальше">'+arrowIcon(false)+'</button></div>';
    if(window.LessonGate){
      const update=status=>{
        if(run!==turn || state().phase!=='lesson'||plateId()!==i)return;
        query('[data-cp=quietCard]').hidden=!status.canQuiet || status.ready;
        query('[data-cp=voiceName]').classList.toggle('is-playing',status.phase==='listeningName');
        query('[data-cp=plateNext]').title=status.ready?'Дальше':'Прослушать пластину';
      };
      run.gate=window.LessonGate.mount(i,{onChange:update});update(run.gate.status());
    }
  }

  function listen(kind,auto=false) {
    if(!run||state().phase!=='lesson'||run.paused)return;
    if(run.gate){run.gate.play(['off','needsGesture'].includes(run.gate.status().phase)?undefined:kind);return;}
    const turn=run,i=plateId(),job=++turn.voiceTicket,prefs=port().save.settings;
    clearTimeout(turn.voiceTimer);
    kind='name';const el=query('[data-cp="voiceName"]');
    query('.cp-voice .is-playing')?.classList.remove('is-playing');
    if(!prefs.sound || prefs.volume<=0 || prefs.voice===0) {
      if(!auto)port().note('Звук можно включить в меню.');
      return;
    }
    el?.classList.add('is-playing');turn.speaking={kind,auto};
    const current=()=>run===turn && turn.voiceTicket===job && !turn.paused && state().phase==='lesson' && plateId()===i;
    Promise.resolve(port().audio(i,kind)).then(ok=>{
      if(!current())return;
      el?.classList.remove('is-playing');
      turn.speaking=null;
      if(!auto && ok===false)port().note('Нажми ещё раз, чтобы прослушать запись.');
    }).catch(()=>{if(current()){turn.speaking=null;el?.classList.remove('is-playing');}});
  }

  function turnPlate(dir) {
    const s=state(),first=s.leg*2,idx=s.course+dir;
    if(dir>0&&window.LessonGate && !window.LessonGate.ready(plateId())){if(!run.gate?.status().playing)run.gate?.play();return;}
    if(s.returnLesson){
      const rec=s.returnLesson;
      rec.at=clamp(rec.at+dir,-1,rec.indices.length);
      if(rec.at<0||rec.at===rec.indices.length){rec.at=Math.max(0,rec.at);setPhase('reentry');return;}
      fx('page');stopLesson();persist();show();if(!run.gate)listen('sound',true);return;
    }
    if(idx<first) {
      if(s.leg===1){if(s.secondSearch){s.searchTalk='ready';setPhase('search');}else setPhase('interlude');return;}
      if(run.practice){port().go('home');return;}
      s.searchTalk='ready';setPhase('search');return;
    }
    fx('page');
    // The separate transmitter drill is replaced by the call-sign console inside the route.
    if(idx>first+1){setPhase('brief');return;}
    stopLesson();s.course=idx;persist();show();if(!run.gate)listen('sound',true);
  }

  function mountRehearsal(){
    if(run.rehearsal || !window.LessonGate)return;
    const turn=run,s=state(),epoch=run.epoch,indices=s.returnLesson?.practice?.length?s.returnLesson.practice:pair();
    const valid=()=>run===turn&&run.epoch===epoch&&state().phase==='rehearsal';
    const controller=window.LessonGate.rehearse(query('#cp-field'),{chapter:s.chapter,leg:s.leg,indices,
      onComplete:()=>{if(valid())setPhase(s.returnLesson?'reentry':'brief');}});
    if(valid())turn.rehearsal=controller;else controller?.destroy?.();
  }

  function mountField() {
    if(run.deck) return;
    prepareSortie();
    const s=state(),turn=run,epoch=turn.epoch;
    const current=()=>run===turn && run.epoch===epoch && state().phase==='action';
    const done=()=>{
      if(!current())return;
      s.legacyMode=false;
      if(run.practice){setPhase('resolution');return;}
      if(s.leg===0){s.bridgeStep=0;setPhase('interlude');}
      else {returnToRoom(s,'recall',missingFor(s,'recall'));setPhase('reentry');}
    };
    if(s.round>=s.queue.length){done();return;}
    const pool=LETTERS.filter(l=>port().save.known[l.index]?.seen && (run.practice || l.index<=(s.chapter*4+s.leg*2+1))).map(l=>l.index);
    const prefs=port().save.settings,gate=window.LessonGate,ids=[...new Set([...pool,...s.queue])];
    const controller=window.FlightDeck.mount(query('#cp-field'),{
      mode:routeMode(),part:s.leg,chapter:s.chapter,queue:[...s.queue],startIndex:s.round,pool:gate?gate.fieldAllowed(ids):ids,
      pace:prefs.pace,reduced:prefs.reduced,muted:!prefs.sound || prefs.volume<=0 || prefs.voice===0,
      canHear:i=>!gate||gate.fieldVoiced(i),onCue:(i,kind)=>current()&&(!gate||gate.fieldVoiced(i))?port().audio(i,kind):Promise.resolve(false),
      onPause:paused=>{if(paused && current())port().stopAudio();},
      onPaceChange:pace=>{if(current()){port().save.settings.pace=pace;port().persist();}},
      onAssessment:(i,meta)=>{if(current() && !run.practice)window.Retention?.observe?.(i,{...meta,chapter:s.chapter,leg:s.leg,channel:'route'});},
      onSuccess:(i,nextIndex)=>{
        if(!current() || s.queue[s.round]!==i || s.round+1!==nextIndex)return;
        s.round=nextIndex;port().hit(i);persist();
      },
      onTry:i=>{if(current())port().miss(i);},onEnd:done
    });
    if(current())turn.deck=controller;else controller?.destroy?.();
  }

  function mountRecall() {
    if(run.recall || !window.Retention?.mount)return;
    const turn=run,epoch=turn.epoch,s=state();
    const current=()=>run===turn && run.epoch===epoch && state().phase==='recall';
    const daily=window.Retention.dueForReturn?.()||[];
    if(s.postscriptRadio&&!daily.length){s.postscriptRadio=false;setPhase('ending');return;}
    const options={chapter:s.chapter,settings:port().save.settings,onClose:()=>{if(current())port().menu?.();},onComplete:()=>{
      if(!current())return;
      if(s.postscriptRadio){s.postscriptRadio=false;setPhase('ending');return;}
      if(daily.length){const old=turn.recall;turn.recall=null;old?.destroy();mountRecall();return;}
      setPhase('deduction');
    }};
    if(daily.length)options.review=daily;
    const controller=window.Retention.mount(query('#cp-field'),options);
    if(current())turn.recall=controller;else controller?.destroy?.();
  }

  function show() {
    const s=state();
    if(s.phase==='rehearsal'){s.phase='brief';persist();}
    let p=s.phase;
    if(p==='brief'||p==='action')prepareSortie();
    if(!run.practice && window.LessonGate && !s.returnLesson && ['brief','action','recall','rehearsal'].includes(p)){
      const needs=missingFor(s,p);
      const practice=window.LessonGate.practiceFor(s,p);
      if(needs.length || (p!=='rehearsal' && !s.postscriptRadio && !window.LessonGate.rehearsed(s.chapter,s.leg,practice))){
        returnToRoom(s,p,needs);p='reentry';persist();
      }
    }
    const type=p==='action'?'field':p==='recall'?'recall':p==='rehearsal'?'rehearsal':p==='lesson'?'lesson':'room';
    makeShell(type);
    const sound=p==='action'?routeMode():['lesson','recall','rehearsal'].includes(p)?'lesson':p==='ending'?'ending':'story';
    if(run.score!==sound){run.score=sound;window.Score?.setScene?.(sound);}
    notesBadge();
    if(type==='field')mountField();
    else if(type==='recall')mountRecall();
    else if(type==='rehearsal')mountRehearsal();
    else if(type==='lesson')drawLesson();
    else drawRoom();
  }

  function advance() {
    const s=state();
    if(s.chapter===CHAPTERS.length-1) {
      s.finished=true;s.epilogueBeat=0;setPhase('ending');return;
    }
    stopLesson();clearScene();
    Object.assign(s,{chapter:s.chapter+1,step:0,leg:0,course:0,queue:[],round:0,clues:[],bridgeStep:0,searchTalk:null,
      lastClue:null,pendingClue:null,sceneX:null,companionX:null,arrivalBeat:0,returnLesson:null,secondSearch:false,legacyMode:false});
    run.position=null;setPhase('arrival');
  }

  function dispatch(action,i) {
    const s=state();
    switch(action) {
      case 'home':port().go('home');return;
      case 'previousArrival':s.arrivalBeat=Math.max(0,(s.arrivalBeat||0)-1);break;
      case 'nextArrival':s.arrivalBeat=Math.min(2,(s.arrivalBeat||0)+1);break;
      case 'closeCard':closeChapterCard();return;
      case 'recoverLetters':setPhase('lesson');return;
      case 'resumeRoute':{
        const rec=s.returnLesson;
        if(rec.target==='lesson'){s.returnLesson=null;setPhase('lesson');return;}
        const missing=missingFor(s,rec.target);
        if(missing.length){rec.indices=missing;rec.at=0;rec.practice=[...new Set([...rec.practice,...(window.LessonGate?.practiceFor(s,rec.target)||[])])];setPhase('lesson');return;}
        if(rec.target==='rehearsal'){s.returnLesson=null;setPhase('brief');return;}
        // The separate transmitter drill no longer exists: a 'rehearsal' phase turned into the route briefing
        // and sent the player around the route again. A letter that is not ready is replayed on its plate instead.
        const unready=window.LessonGate&&!s.postscriptRadio?rec.practice.filter(k=>!window.LessonGate.fieldReady(k)):[];
        if(unready.length){rec.indices=unready;rec.at=0;setPhase('lesson');return;}
        const target=rec.target;s.returnLesson=null;setPhase(target);return;
      }
      case 'radioReview':s.postscriptRadio=true;setPhase('recall');return;
      case 'leaveTask':leaveTask();return;
      case 'notes':showNotes();return;
      case 'nextLine':s.step=Math.min(introRows().length,s.step+1);break;
      case 'previousLine':s.step=Math.max(0,s.step-1);break;
      case 'path':s.choices[s.chapter]=i;s.searchTalk='branch';fx('page');setPhase('search');return;
      case 'beginWalk':s.searchTalk=null;break;
      case 'firstPlates':s.searchTalk='ready';break;
      case 'leaveFinding':s.searchTalk=(s.clues.length===3 || (s.leg===0 && s.clues.includes(0)))?'ready':null;break;
      case 'learn':case 'reviewLetters':s.course=s.leg*2;fx('page');setPhase('lesson');return;
      case 'nextBridge':s.bridgeStep=(s.bridgeStep||0)+1;break;
      case 'previousBridge':s.bridgeStep=Math.max(0,(s.bridgeStep||0)-1);break;
      case 'secondLesson':s.leg=1;s.course=2;s.round=0;s.queue=[];s.secondSearch=true;s.searchTalk=null;fx('page');setPhase(s.clues.length===3?'lesson':'search');return;
      case 'plateNext':turnPlate(1);return;
      case 'platePrev':turnPlate(-1);return;
      case 'voiceName':listen('name');return;
      case 'quietCard':run.gate?.quiet();return;
      case 'depart':fx('page');setPhase('action');return;
      case 'retryTheory':run.feedback='';break;
      case 'theory':
        if(i===chapter().correct){fx('page');setPhase('resolution');return;}
        run.feedback=chapter().rebuttal[i];break;
      case 'review':run.review=0;break;
      case 'stopReview':run.review=null;break;
      case 'nextEvidence':run.review=(run.review+1)%3;break;
      case 'previousEvidence':run.review=(run.review+2)%3;break;
      case 'advance':fx('page');advance();return;
      case 'previousEnd':s.epilogueBeat=Math.max(0,(s.epilogueBeat||0)-1);break;
      case 'nextEnd':s.epilogueBeat=(s.epilogueBeat||0)+1;break;
      default:return;
    }
    saveLocation();fx('page');persist();show();
  }

  // The notebook: the chapter goal and a grid of clue pictures. A tap on a picture opens its title and text.
  // A picture placed at assets/art/clues/<chapter>-<n>.jpg (n = 1, 2, 3a, 3b) replaces the task backdrop.
  function clueCards(){
    const s=state();
    return (s.evidence||[]).filter(e=>Number.isInteger(e.chapter)&&CHAPTERS[e.chapter]).map(e=>{
      const c=CHAPTERS[e.chapter];
      let n=c.clues.findIndex(cl=>cl[0]===e.title),branch=0;
      if(n<0){branch=Math.max(0,c.paths.findIndex(p=>p[2]===e.title));n=2;}
      const code=(e.chapter+1)+'-'+(n<2?n+1:'3'+'ab'[branch]);
      return {...e,code,fresh:false,order:0,fallback:window.Casebook?.art?.(e.chapter,n,branch)||'assets/art/parchment.jpg'};
    }).map((e,i,all)=>({...e,order:i,fresh:i>=all.length-(run?.freshNotes||0)})).sort((a,b)=>b.chapter-a.chapter||b.order-a.order);
  }
  function notesGrid(){
    const s=state(),ch=chapter(),cards=clueCards();
    let body='<div class="ev-notes">';
    if(ch.goal)body+='<p class="ev-goal"><b>Цель главы '+(s.chapter+1)+':</b> '+esc(ch.goal)+'</p>';
    if(!cards.length)body+='<p class="ev-empty">Улик пока нет. Осматривай места, отмеченные знаком ✧.</p>';
    else body+='<div class="ev-grid">'+cards.map((e,i)=>'<button type="button" class="ev-cell" data-ev="open" data-n="'+i+'" aria-label="'+esc(e.title)+'">'+
      '<img src="assets/art/clues/'+e.code+'.jpg" data-fallback="'+esc(e.fallback)+'" alt="" loading="lazy" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\';}">'+
      '<span class="ev-tag">Гл. '+(e.chapter+1)+'</span>'+(e.fresh?'<span class="ev-new">Новая</span>':'')+'</button>').join('')+'</div>';
    return body+'</div>';
  }
  function noteCard(i){
    const e=clueCards()[i];if(!e)return notesGrid();
    return '<div class="ev-notes ev-detail"><img class="ev-big" src="assets/art/clues/'+e.code+'.jpg" data-fallback="'+esc(e.fallback)+'" alt="" onerror="if(this.dataset.fallback){this.src=this.dataset.fallback;this.dataset.fallback=\'\';}">'+
      '<h3 class="ev-title">'+esc(e.title)+'</h3><p class="ev-text">'+esc(e.text)+'</p>'+
      '<button type="button" class="btn ev-back" data-ev="back">'+port().icon('left',16)+' Все улики</button></div>';
  }
  // Clues found since the notebook was last opened light a counter on the button.
  function unseenNotes(){
    const s=state(),total=(s.evidence||[]).length;
    return Math.max(0,total-(Number(s.notesSeen)||0));
  }
  function notesBadge(){
    const badge=run?.main.querySelector('.ev-badge');if(!badge)return;
    const n=run.practice?0:unseenNotes();
    badge.hidden=!n;badge.textContent=n>9?'9+':String(n);
    badge.closest('button')?.setAttribute('aria-label',n?'Улики, новых: '+n:'Улики');
  }
  function showNotes() {
    const s=state();
    run.freshNotes=unseenNotes();
    port().modal({title:'Улики',body:notesGrid()});
    s.notesSeen=(s.evidence||[]).length;persist();notesBadge();
  }
  document.addEventListener('click',event=>{
    const b=event.target.closest?.('[data-ev]'),box=document.querySelector('#modal-content .menu-body');
    if(!b||!box||!box.contains(b))return;
    box.innerHTML=b.dataset.ev==='open'?noteCard(Number(b.dataset.n)):notesGrid();
    box.closest('#modal-content').scrollTop=0;
  });

  // Leave a route, a letter plate or the radio check and walk back into the chapter room.
  // The transmitter there resumes the same task where it stopped.
  function leaveTask() {
    const s=state(),phase=s.phase;
    if(run.practice){port().go('home');return;}
    if(!['lesson','action','recall','rehearsal','brief'].includes(phase))return;
    if(phase==='recall'&&s.postscriptRadio){s.postscriptRadio=false;setPhase('ending');return;}
    if(s.returnLesson){setPhase('reentry');return;}
    returnToRoom(s,phase,missingFor(s,phase));
    setPhase('reentry');
  }

  function turnDialogue(dir) {
    const action=dir<0?run.view?.left:run.view?.right;
    if(revealText() || !action)return;
    dispatch(action);
  }

  function click(event) {
    if(run.paused||run.puzzle)return;
    if(event.target.closest('.cp-chapter-card')){closeChapterCard();return;}
    const el=event.target.closest('button[data-cp]');
    if(!el){if(event.target.closest('.cp-line'))revealText();return;}
    if(!run.main.contains(el))return;
    const act=el.dataset.cp,n=Number(el.dataset.n);
    if(act==='near'){if(run.near!==null)inspect(run.near);return;}
    if(act==='inspect'){inspect(n);return;}
    if(act==='left'||act==='right') {
      if(event.detail===0 && freeWalk()){run.stage.beginWalk(act==='left'?-1:1);run.stage.endWalk();}return;
    }
    if(act==='dialogPrev'||act==='dialogNext'){turnDialogue(act==='dialogPrev'?-1:1);return;}
    if(el.closest('.cp-page') && revealText())return;
    dispatch(act,n);
  }

  function startHold(dir,source,button) {
    endHold();run.hold={source,button};
    button.classList.add('is-held');run.stage.beginWalk(dir);
  }

  function press(event) {
    if(!freeWalk()||run.paused || event.isPrimary===false || event.button!==0)return;
    const button=event.target.closest('.cp-foot .cp-arrow');
    if(!button)return;
    event.preventDefault();
    button.setPointerCapture?.(event.pointerId);
    startHold(button.dataset.cp==='left'?-1:1,event.pointerId,button);
  }
  function release(event) {if(run.hold?.source===event.pointerId)endHold();}

  function keyDown(event) {
    if(run.paused||run.puzzle||event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.target.closest?.('dialog,input,select,textarea'))return;
    const p=state().phase;
    if(p==='action'||p==='recall'||p==='rehearsal')return;
    const dir=directions[event.code];
    if(dir && freeWalk()) {
      event.preventDefault();
      if(!event.repeat)startHold(dir,event.code,query(dir<0?'.cp-left':'.cp-right'));
    } else if((event.code==='Space'||event.code==='Enter') && (!event.target.closest?.('button') || (run.view&&event.target.closest?.('.cp-foot .cp-arrow')))) {
      if(event.repeat)return;
      event.preventDefault();
      if(p==='lesson')turnPlate(1);
      else if(run.view)turnDialogue(1);
      else if(canInspect()&&run.near!==null)inspect(run.near);
    }
  }
  function keyUp(event){if(run.hold?.source===event.code)endHold();}

  function refreshPreferences() {
    if(!run)return;
    const prefs=port().save.settings;
    if(instantText())revealText();
    run.stage?.setReduced?.(prefs.reduced);
    run.deck?.setSettings?.({...prefs,muted:!prefs.sound || prefs.volume<=0 || prefs.voice===0});
    run.gate?.setSettings?.(prefs);run.rehearsal?.setSettings?.(prefs);run.recall?.setSettings?.(prefs);run.puzzle?.controller?.setSettings?.(prefs);
  }

  function pause(value) {
    if(!run)return;
    const wasPaused=run.paused;
    run.paused=Boolean(value);
    if(run.paused) {
      if(!wasPaused)run.resumeVoice=run.speaking;
      endHold();if(!run.gate)stopLesson();
      if(run.writer){cancelAnimationFrame(run.writer.frame);run.writer.last=0;}
      saveLocation();persist();
    } else if(run.writer) {
      cancelAnimationFrame(run.writer.frame);
      run.writer.last=0;run.writer.frame=requestAnimationFrame(tickText);
    }
    query('.cp-root').inert=run.paused;
    run.stage?.pause(run.paused || Boolean(run.puzzle));
    run.gate?.pause?.(run.paused);run.rehearsal?.pause?.(run.paused);
    run.deck?.pause?.(run.paused);run.recall?.pause?.(run.paused);run.puzzle?.controller?.pause?.(run.paused);
    if(!run.paused && run.resumeVoice) {
      const {kind,auto}=run.resumeVoice;run.resumeVoice=null;listen(kind,auto);
    }
  }

  return {open,train,destroy,pause,refreshPreferences};
})();
