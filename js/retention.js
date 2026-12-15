'use strict';

window.Retention = (() => {
  const DAY = 86400000;
  const intervals = [1, 3, 7, 14, 30];
  // The game plays only letter names, so a letter is learned once its name is heard and matched both ways.
  // The former 'hearSound' skill could never be passed and kept the radio check running in circles.
  const skills = ['chooseVoice', 'hearName'];
  const families = [[1,2,3,24,27],[4,5,6],[7,8],[9,10],[11,12],[13,14],[15,16],[17,18],[19,20],[20,21],[5,6,25]];
  const roles = ['Картограф', 'Часовщик'];
  const handles = ['compass', 'sail', 'key'];
  const port = () => window.Port;
  const today = () => Math.floor(Date.now()/DAY);
  const isLetter = i => Number.isInteger(i) && i>=0 && i<LETTERS.length;
  const audible = () => {
    const s=port().save.settings;
    return s.sound && s.volume>0 && (s.voice??1)>0;
  };
  function shuffle(items) {
    const out=[...items];
    for(let i=out.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  function memory() {
    return port().save.memory ||= {version:1,turn:0,history:[],letters:{},checks:{},lastReturn:-1};
  }
  function entry(i) {
    const e=memory().letters[i] ||= {passes:[],last:0,lapses:0,due:0,spacing:0,day:-1,debt:false,needsRepair:false};
    e.repairs ||= e.needsRepair?['unknown']:[];
    if(e.passes.includes('hearSound') || e.repairs.includes('hearSound')){
      e.passes=e.passes.filter(k=>k!=='hearSound');
      e.repairs=e.repairs.filter(k=>k!=='hearSound');
      e.needsRepair=e.repairs.length>0;
    }
    return e;
  }
  function studied(chapter) {
    return window.LessonGate.fieldAllowed(LETTERS.filter(l=>l.index<(chapter+1)*4).map(l=>l.index));
  }
  // Another look at the answer, even with help, restarts the within-session gap.
  function intervening(i) {
    const after=entry(i).last;
    return new Set(memory().history.filter(e=>e.t>after && e.i!==i).map(e=>e.i));
  }
  const spaced = i => !entry(i).last || intervening(i).size>=2;
  const qualified = i => isLetter(i) && window.LessonGate.fieldVoiced(i) && !entry(i).needsRepair && skills.every(k=>entry(i).passes.includes(k));
  const deadline = e => e.nextReviewAt ?? (e.due||0)*DAY;

  function schedule(e, time, repairing) {
    if(e.day<0 || repairing || e.debt)e.spacing=0;
    else if(time<deadline(e))return;
    else e.spacing=Math.min(intervals.length-1,e.spacing+1);
    e.day=Math.floor(time/DAY);
    e.nextReviewAt=time+intervals[e.spacing]*DAY;
    e.due=Math.floor(e.nextReviewAt/DAY);
  }
  function observe(i, trial) {
    if(!isLetter(i) || !window.LessonGate.fieldReady(i) || typeof trial?.correct!=='boolean')return false;
    const m=memory(),e=entry(i),separated=spaced(i),time=Date.now();
    const mode=trial.direction==='reverse'?'chooseVoice':'hearName';
    const visual=Boolean(trial.visual)||!audible()||!window.LessonGate.fieldVoiced(i);
    const unaided=!visual && !trial.assisted;
    m.history.push({i,t:++m.turn});m.history=m.history.slice(-64);e.last=m.turn;
    if(Number.isInteger(trial.chapter))e.lastChapter=trial.chapter;
    if(visual)e.debt=true;
    let accepted=false;
    if(!trial.correct && unaided){
      e.lapses++;e.needsRepair=true;
      if(!e.repairs.includes(mode))e.repairs.push(mode);
      e.passes=e.passes.filter(k=>k!==mode);
      e.nextReviewAt=time+DAY;e.due=Math.floor(e.nextReviewAt/DAY);
    }else if(trial.correct && unaided && separated){
      if(!e.passes.includes(mode))e.passes.push(mode);
      const repairing=e.needsRepair;
      e.repairs=e.repairs.filter(k=>k!=='unknown' && k!==mode);
      e.needsRepair=e.repairs.length>0;
      if(!e.needsRepair)schedule(e,time,repairing);
      if(e.debt && qualified(i))e.debt=false;
      e.lastCredit=m.turn;accepted=true;
    }
    if(!trial.deferSave)port().persist();
    return accepted;
  }

  function older(chapter, limit) {
    if(chapter===0 || !limit)return [];
    const all=shuffle(studied(chapter-1));
    const age=(a,b)=>entry(a).last-entry(b).last;
    const unvisited=all.filter(i=>Math.floor(i/4)===chapter-1 && entry(i).lastChapter!==chapter).sort(age);
    // Across the two trips every letter of the preceding chapter gets a turn.
    const chosen=unvisited.slice(0,Math.min(2,limit));
    const difficult=all.filter(i=>!chosen.includes(i) && (entry(i).needsRepair||entry(i).debt)).sort(age);
    if(chosen.length<limit && difficult.length)chosen.push(difficult[0]);
    const remaining=all.filter(i=>!chosen.includes(i)).sort(age);
    return [...chosen,...remaining].slice(0,limit);
  }
  function route(chapter,leg,indices) {
    const current=window.LessonGate.fieldAllowed(indices).filter(i=>Math.floor(i/4)===chapter);
    const local=leg===1?studied(chapter).filter(i=>Math.floor(i/4)===chapter && !current.includes(i)):[];
    const cards=[...current,...current,...local,...older(chapter,chapter===6?4:3)];
    const remaining=new Map();
    for(const i of shuffle(cards))remaining.set(i,(remaining.get(i)||0)+1);
    const gap=Math.min(2,remaining.size-1),out=[];
    while(remaining.size){
      const ids=shuffle([...remaining.keys()]).sort((a,b)=>remaining.get(b)-remaining.get(a));
      const i=ids.find(k=>!out.slice(-gap).includes(k))??ids.find(k=>k!==out.at(-1))??ids[0];
      out.push(i);
      if(remaining.get(i)===1)remaining.delete(i);else remaining.set(i,remaining.get(i)-1);
    }
    return out;
  }
  function distractors(i,pool) {
    const available=shuffle(pool.filter(k=>k!==i));
    const near=available.filter(k=>families.some(g=>g.includes(i)&&g.includes(k)));
    return shuffle([i,...[...new Set([...near,...available])].slice(0,2)]);
  }
  function dueForReturn() {
    const m=memory(),ids=studied(port().save.chapter).filter(i=>window.LessonGate.fieldVoiced(i));
    if(!audible() || ids.length<3)return [];
    if(m.checks.return?.day===today() && !m.checks.return.done)return m.checks.return.targets.filter(i=>ids.includes(i));
    if(m.lastReturn===today())return [];
    const due=shuffle(ids).filter(i=>{
      const e=entry(i);
      return (e.debt && e.last>0) || ((e.needsRepair || e.day>=0) && Date.now()>=deadline(e));
    });
    return due.sort((a,b)=>entry(a).last-entry(b).last).slice(0,4);
  }

  function mount(host,{chapter,review,onComplete}) {
    const m=memory(),isReturn=Array.isArray(review),key=isReturn?'return':'chapter-'+chapter;
    const current=window.LessonGate.fieldAllowed(Array.from({length:4},(_,j)=>chapter*4+j));
    let visit=m.checks[key];
    if(!visit || (isReturn && (visit.day!==today() || visit.done))){
      visit=m.checks[key]={
        targets:isReturn?window.LessonGate.fieldAllowed(review).filter(i=>window.LessonGate.fieldVoiced(i)):[...current,...older(chapter,chapter===6?4:2)],
        book:[],visual:[],valid:[],seen:{},players:{},nextRole:0,round:null,done:false,day:today()
      };
    }
    // Older builds stored a joint relay without recording which partner answered.
    visit.players ||= {};
    visit.nextRole ||= 0;
    const pool=()=>studied(chapter);
    const voicePool=()=>pool().filter(i=>window.LessonGate.fieldVoiced(i));
    // Legacy guesses and old foils never introduce a new sound or symbol.
    visit.targets=visit.targets.filter(i=>pool().includes(i));
    if(visit.round){
      const q=visit.round,available=q.visual?pool():voicePool();
      if(!pool().includes(q.i))visit.round=null;
      else if(!Array.isArray(q.options) || !q.options.includes(q.i) || !q.options.every(i=>available.includes(i)))q.options=distractors(q.i,available);
    }
    let dead=false,paused=false,ticket=0,quietOnFailure=false,playing=null;
    const icon=(n,s)=>port().icon(n,s);
    const glyph=i=>'<bdi lang="ar" dir="rtl">'+LETTERS[i].glyph+'</bdi>';
    const quiet=i=>!audible() || quietOnFailure || !window.LessonGate.fieldVoiced(i) || voicePool().length<3;

    function needs(i) {
      if(quiet(i))return !visit.visual.includes(i) && !visit.valid.includes(i);
      if(isReturn || !current.includes(i))return !visit.valid.includes(i);
      return !qualified(i) || visit.players[i]!==3;
    }
    function chooseTarget(todo,all) {
      const byTurns=(a,b)=>(visit.seen[a]||0)-(visit.seen[b]||0);
      const ready=shuffle(todo).filter(spaced).sort(byTurns);
      if(ready.length)return ready.find(k=>assignRole(k)===visit.nextRole)??ready[0];
      // The least recently seen unfinished call grows one distinct intervening
      // letter per turn, even when it is the only one left in a return visit.
      const oldest=[...todo].sort((a,b)=>entry(a).last-entry(b).last)[0];
      const between=intervening(oldest);
      const spacer=shuffle(all).filter(i=>i!==oldest && !between.has(i)).sort(byTurns)[0];
      if(spacer!==undefined && all.length>=3)return spacer;
      return oldest;
    }
    function assignRole(i) {
      if(!isReturn && current.includes(i)){
        if(visit.players[i]===1)return 1;
        if(visit.players[i]===2)return 0;
      }
      return visit.nextRole;
    }
    function newTrial(){
      const all=pool(),todo=visit.targets.filter(i=>all.includes(i) && needs(i));
      if(!todo.length){
        visit.done=true;visit.round=null;
        if(isReturn)m.lastReturn=today();
        port().persist();return;
      }
      const i=chooseTarget(todo,all),e=entry(i),visual=quiet(i);
      const missing=e.repairs.find(k=>skills.includes(k)) || skills.find(k=>!e.passes.includes(k));
      const practice=missing||skills[(visit.seen[i]||0)%skills.length];
      visit.round={i,role:assignRole(i),visual,reverse:!visual && practice==='chooseVoice',kind:'name',
        options:distractors(i,visual?all:voicePool()),selected:null,heard:[],selectionReady:false,revealed:false,result:null,played:false};
      visit.seen[i]=(visit.seen[i]||0)+1;port().persist();
    }
    function play(i,kind,onPlayed) {
      const q=visit.round,serial=++ticket;
      playing=i;updateControls();
      const finish=ok=>{
        if(dead || paused || ticket!==serial || visit.round!==q)return;
        playing=null;
        if(ok)onPlayed?.();
        else if(q.result===null && !q.visual){q.blocked=true;paint();}
        updateControls();
      };
      try{Promise.resolve(port().audio(i,kind)).then(finish,()=>finish(false));}catch{finish(false);}
    }
    function hear(){
      const q=visit.round;
      if(q?.result===null && !q.visual && !q.reverse)play(q.i,q.kind,()=>{
        q.played=true;q.blocked=false;port().persist();updateControls();
      });
    }
    function selectionReady(q) {
      return q.selectionReady && q.heard.includes(q.selected) && q.heard.length>=Math.min(2,q.options.length);
    }
    function grade(pick) {
      const q=visit.round;
      if(paused || !q || q.result!==null || !q.options.includes(pick))return;
      if(q.visual && !q.concealed)return;
      if(!q.visual && !q.reverse && !q.played)return;
      if(q.reverse && !selectionReady(q))return;
      ++ticket;playing=null;port().stopAudio();
      const ok=pick===q.i;
      const accepted=observe(q.i,{chapter,kind:q.kind,direction:q.reverse?'reverse':'forward',correct:ok,
        assisted:q.visual||q.revealed,visual:q.visual,deferSave:true});
      if(ok && accepted){
        if(!visit.valid.includes(q.i))visit.valid.push(q.i);
        visit.players[q.i]=(visit.players[q.i]||0)|(1<<q.role);
      }
      if(ok && q.visual && !visit.visual.includes(q.i))visit.visual.push(q.i);
      if(!ok){
        visit.valid=visit.valid.filter(i=>i!==q.i);visit.visual=visit.visual.filter(i=>i!==q.i);
        visit.players[q.i]=(visit.players[q.i]||0)&~(1<<q.role);
      }
      visit.nextRole=1-q.role;visit.book.push(q.i);visit.book=visit.book.slice(-18);q.result=ok;
      port().persist();window.Score?.fx(ok?'success':'miss');
      paint();
      if(!ok && !q.visual && audible())play(q.i,q.kind);
    }
    function updateControls(){
      const q=visit.round;if(!q||dead)return;
      const go=host.querySelector('[data-rt="grade"]');
      if(go){
        go.disabled=!selectionReady(q);
        go.textContent=!go.disabled?'Выбрать запись':playing!==null?'Слушаем…':q.heard.length?'Послушай ещё одну':'Послушай две записи';
      }
      for(const b of host.querySelectorAll('[data-rt="choose"]'))b.disabled=!q.visual && !q.played;
      for(const b of host.querySelectorAll('[data-rt="sample"]')) {
        const i=Number(b.dataset.idx);
        b.classList.toggle('is-set',q.selected===i);
        b.classList.toggle('is-playing',playing===i);
        b.classList.toggle('was-heard',q.heard.includes(i));
        b.setAttribute('aria-pressed',String(q.selected===i));
      }
      host.querySelector('[data-rt="hear"]')?.classList.toggle('is-playing',playing===q.i);
      const fallback=host.querySelector('[data-rt="quiet"]');
      if(fallback)fallback.hidden=!q.blocked;
    }
    function paint(){
      if(dead)return;
      const focus=host.contains(document.activeElement)?document.activeElement?.dataset:null;
      if(visit.done){
        host.innerHTML='<section class="rt-page"><div class="rt-complete">'+icon('compass',55)+'<p>Связь установлена.</p><button class="btn" data-rt="finish">В путь '+icon('arrow',18)+'</button></div></section>';return;
      }
      const q=visit.round,who=roles[q.role??0];
      const prompt=q.result!==null?(q.result?'Позывной принят.':q.visual?'Вот знак с передатчика.':'Послушай этот знак ещё раз.') :
        who+', '+(q.visual?(q.concealed?'найди тот же знак.':'запомни знак.') : q.reverse?'подбери звучание к знаку.':'какой знак прозвучал?');
      let center='',controls='';
      if(q.result!==null){
        center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        controls=(!q.result && !q.visual?'<button class="rt-link" data-rt="again">'+icon('volume',15)+' Повторить</button>':'')+'<button class="btn" data-rt="next">Дальше '+icon('right',17)+'</button>';
      }else if(q.reverse){
        center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        controls='<div class="rt-voices">'+q.options.map((k,n)=>'<button data-rt="sample" data-idx="'+k+'" class="rt-cylinder" aria-label="Послушать запись '+(n+1)+'">'+icon(handles[n],21)+icon('volume',15)+'</button>').join('')+'</div><button class="btn" data-rt="grade" disabled>Выбрать запись</button>';
      }else if(q.visual && !q.concealed){
        center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        controls='<button class="btn" data-rt="conceal">Скрыть знак '+icon('right',17)+'</button>';
      }else{
        center=q.revealed && !q.visual?'<button class="rt-seal rt-repeat-seal" data-rt="hear" aria-label="Повторить запись">'+glyph(q.i)+'</button>':
          q.visual?'<div class="rt-covered">'+icon('eye',45)+'</div>':'<button class="rt-listen" data-rt="hear" aria-label="Повторить запись">'+icon('volume',46)+'</button>';
        controls='<div class="rt-glyphs">'+q.options.map(i=>'<button data-rt="choose" data-idx="'+i+'" aria-label="'+LETTERS[i].glyph+'">'+glyph(i)+'</button>').join('')+'</div>'+
          (!q.visual && !q.revealed?'<button class="rt-link" data-rt="help">Показать знак</button>':'');
      }
      if(q.result===null && !q.visual)controls+='<button class="rt-link" data-rt="quiet" hidden>Сверить без звука</button>';
      host.innerHTML='<section class="rt-page"><div class="rt-content"><p class="rt-question" aria-live="polite">'+prompt+'</p>'+center+'<div class="rt-controls">'+controls+'</div></div></section>';
      updateControls();
      if(focus?.rt){
        const id=focus.idx===undefined?'':'[data-idx="'+focus.idx+'"]';
        host.querySelector('[data-rt="'+focus.rt+'"]'+id+':not(:disabled)')?.focus({preventScroll:true});
      }
    }
    function toVisual(){
      const q=visit.round;
      ++ticket;playing=null;port().stopAudio();
      q.visual=true;q.reverse=false;q.revealed=true;q.concealed=false;q.blocked=false;port().persist();paint();
    }
    function start(){
      if(!visit.round && !visit.done)newTrial();
      if(visit.round){
        const q=visit.round;
        q.role??=assignRole(q.i);
        if(q.result===null){
          // A saved choice never stands in for hearing the recording on re-entry.
          q.played=false;q.heard=[];q.selected=null;q.selectionReady=false;
          if(quiet(q.i) && !q.visual)toVisual();
        }
      }
      paint();hear();
    }
    function click(event) {
      const b=event.target.closest('[data-rt]');
      if(!b||!host.contains(b)||b.disabled||dead||paused)return;
      const q=visit.round,i=Number(b.dataset.idx);
      switch(b.dataset.rt){
        case 'finish':onComplete?.();break;
        case 'next':++ticket;port().stopAudio();playing=null;visit.round=null;start();break;
        case 'hear':hear();break;
        case 'quiet':quietOnFailure=true;toVisual();break;
        case 'again':play(q.i,q.kind);break;
        case 'help':q.revealed=true;port().persist();paint();hear();break;
        case 'conceal':q.concealed=true;port().persist();paint();break;
        case 'choose':grade(i);break;
        case 'sample':
          if(!q.options.includes(i))return;
          q.selected=i;q.selectionReady=false;
          play(i,q.kind,()=>{
            if(!q.heard.includes(i))q.heard.push(i);
            q.selectionReady=true;q.blocked=false;port().persist();updateControls();
          });break;
        case 'grade':grade(q.selected);break;
      }
    }
    function preferences(){
      const q=visit.round;
      if(q?.result===null && !audible() && !q.visual)toVisual();
    }
    function pause(value){
      if(dead || paused===Boolean(value))return;paused=Boolean(value);
      if(paused){++ticket;playing=null;port().stopAudio();updateControls();}
      else{preferences();hear();}
    }
    function destroy(){
      if(dead)return;dead=true;++ticket;port().stopAudio();host.removeEventListener('click',click);host.replaceChildren();
    }
    host.addEventListener('click',click);start();
    return {pause,destroy,setSettings:preferences};
  }
  return {route,observe,qualified,dueForReturn,mount};
})();
