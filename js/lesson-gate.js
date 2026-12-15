'use strict';

window.LessonGate = (() => {
  const port=()=>window.Port;
  const state=()=>port().save;
  const isLetter=i=>Number.isInteger(i) && i>=0 && i<LETTERS.length;
  const unique=ids=>[...new Set((ids||[]).filter(isLetter))];
  const audible=s=>s.settings.sound && s.settings.volume>0 && (s.settings.voice??1)>0;
  // A blocked speaker can be bypassed explicitly on this card for this visit.
  // A new audible session offers the missing recordings again.
  const allowedQuiet=new WeakMap();
  function quietChoices(s){
    if(!allowedQuiet.has(s))allowedQuiet.set(s,new Set());
    return allowedQuiet.get(s);
  }
  const card=(i,s=state())=>s.lessonCards?.[i];
  const shown=(i,s=state())=>isLetter(i) && card(i,s)?.shown===true;
  const heard=(i,kind,s=state())=>shown(i,s) && ['sound','name'].includes(kind) && card(i,s)[kind]===true;
  const voiced=(i,s=state())=>heard(i,'name',s);
  const ready=(i,s=state())=>voiced(i,s) || (shown(i,s) && card(i,s).quiet===true && (!audible(s) || quietChoices(s).has(i)));
  const allowed=(ids,s=state())=>unique(ids).filter(i=>ready(i,s));
  const need=(ids,s=state())=>unique(ids).filter(i=>!ready(i,s));
  function modeReady(mark,i,s) {
    return mark?.voice===true || (mark?.visual===true && (!audible(s) || !voiced(i,s) || quietChoices(s).has(i)));
  }
  const fieldReady=(i,s=state())=>ready(i,s);
  const fieldVoiced=(i,s=state())=>voiced(i,s);
  const fieldAllowed=(ids,s=state())=>unique(ids).filter(i=>fieldReady(i,s));
  const key=(ch,leg)=>ch+'-'+leg;
  function pair(ch,leg){
    const first=ch*4+(leg===1?2:0);
    return [first,first+1].filter(isLetter);
  }
  function focus(s,phase=s.phase){
    if(!['brief','action','recall','rehearsal'].includes(phase))return [];
    const ch=s.chapter,leg=s.leg===1?1:0,base=pair(ch,leg);
    const previous=ch>0?pair(ch-1,leg).filter(i=>shown(i,s) || s.known?.[i]?.seen):[];
    if(phase==='recall'){
      const visit=s.memory?.checks?.['chapter-'+ch];
      if(visit?.done)return [];
      return unique([...pair(ch,0),...pair(ch,1),...(visit?.targets||[]),visit?.round?.i,...previous]);
    }
    const queue=Array.isArray(s.queue)?s.queue:[];
    const pending=queue.slice(Math.max(0,Number(s.round)||0));
    // Preserve the remaining order, including a returning letter in an old save.
    return unique([...pending,...base,...previous]);
  }
  const requiredFor=(s,phase)=>need(focus(s,phase),s);
  function practiceFor(s,phase=s.phase){
    const targets=focus(s,phase);
    if(!targets.length)return [];
    return unique([...pair(s.chapter,s.leg),...targets.filter(i=>!fieldReady(i,s))]);
  }
  // The separate transmitter drill was replaced by the call-sign console inside each route.
  function rehearsed(ch,leg,indices=pair(ch,leg),s=state()){return unique(indices).every(i=>fieldReady(i,s));}

  function mount(i,{onChange,onReady}={}){
    if(!isLetter(i))throw new RangeError('Неизвестная буква');
    const p=port(),s=state();
    const cards=s.lessonCards ||= {};
    const e=cards[i] ||= {shown:false,sound:false,name:false,quiet:false};
    let dead=false,paused=document.hidden,ticket=0,phase='off',playing=null,readyNotified=false,enabling=false;
    const status=()=>({shown:shown(i,s),sound:heard(i,'sound',s),name:heard(i,'name',s),ready:ready(i,s),
      quiet:e.quiet && !voiced(i,s),phase,playing,canQuiet:!voiced(i,s) && (!audible(s) || phase==='needsGesture')});
    function send(){
      if(dead)return;
      const snapshot=status();
      onChange?.(snapshot);
      if(!dead && snapshot.ready && !readyNotified){readyNotified=true;onReady?.(snapshot);}
    }
    function present(){
      if(!e.shown && !paused && !document.hidden){
        e.shown=true;p.persist();
        if(!s.known?.[i]?.seen)p.study?.(i);
      }
    }
    function cancel(){
      ++ticket;
      if(playing)p.stopAudio();
      playing=null;
    }
    function playSeries(kind=null,manual=false,replay=false){
      if(dead || paused || document.hidden)return;
      if(manual){
        quietChoices(s).delete(i);
        if(!audible(s)){enabling=true;try{p.enableLetters?.();}finally{enabling=false;}}
      }
      present();cancel();
      if(!audible(s)){phase=ready(i,s)?'complete':'off';send();return;}
      if(!manual && ready(i,s) && !voiced(i,s)){phase='complete';send();return;}
      // The first hearing always starts with the sound, even when the name key
      // is tapped first. A completed clip survives a pause or closed WebView.
      const kinds=!heard(i,'name',s)||manual||replay?['name']:[];
      if(!kinds.length){phase='complete';send();return;}
      const stamp=ticket;
      function next(pos){
        if(dead || paused || ticket!==stamp)return;
        if(pos===kinds.length){playing=null;phase='complete';send();return;}
        const part=kinds[pos];playing=part;phase=part==='sound'?'listeningSound':'listeningName';send();
        if(dead || paused || ticket!==stamp)return;
        function ended(ok){
          if(dead || paused || ticket!==stamp)return;
          playing=null;
          if(ok!==true || document.hidden || !audible(s)){
            phase=audible(s)?'needsGesture':'off';send();return;
          }
          e[part]=true;
          if(voiced(i,s)){e.quiet=false;quietChoices(s).delete(i);}
          p.persist();next(pos+1);
        }
        try{Promise.resolve(p.audio(i,part)).then(ended,()=>ended(false));}catch{ended(false);}
      }
      next(0);
    }
    function quiet(){
      if(dead || paused || !status().canQuiet)return false;
      present();cancel();e.quiet=true;
      if(audible(s))quietChoices(s).add(i);
      phase='complete';p.persist();send();return true;
    }
    function pause(value){
      if(dead || paused===Boolean(value))return;paused=Boolean(value);
      if(paused){cancel();phase=ready(i,s)?'complete':'off';send();}
      else{present();playSeries();}
    }
    function setSettings(){
      if(dead || paused || enabling)return;
      if(!audible(s)){cancel();phase=ready(i,s)?'complete':'off';send();return;}
      if(!playing)playSeries();
    }
    function destroy(){if(dead)return;dead=true;cancel();}
    present();if(!paused)playSeries(null,false,true);else send();
    return {status,pause,setSettings,destroy,quiet,play:()=>playSeries('name',true)};
  }

  function rehearse(host,{chapter,leg,indices=pair(chapter,leg),onComplete}){
    const p=port(),s=state(),id=key(chapter,leg),table=s.preflights ||= {};
    const visit=table[id] ||= {targets:[],answers:{},round:null};
    const targets=unique(indices);
    const base=pair(chapter,leg);
    const canUse=i=>ready(i,s);
    visit.targets=unique([...visit.targets.filter(canUse),...targets.filter(canUse)]);
    let dead=false,paused=document.hidden,ticket=0,playing=false;
    const icon=(name,size)=>p.icon(name,size);
    const glyph=i=>'<bdi lang="ar" dir="rtl">'+LETTERS[i].glyph+'</bdi>';
    const marked=i=>fieldReady(i,s) && modeReady(visit.answers[i],i,s);
    const undecided=()=>visit.targets.filter(i=>canUse(i)&&!marked(i));
    function stop(){
      ++ticket;if(playing)p.stopAudio();playing=false;
    }
    function audio(q,feedback=false){
      if(!q||paused||dead||q.visual||!audible(s)||!voiced(q.i,s))return;
      const serial=++ticket;playing=true;controls();
      const ended=ok=>{
        if(dead||paused||serial!==ticket||visit.round!==q)return;
        playing=false;
        if(!feedback){
          q.played=ok===true && audible(s) && !document.hidden;
          q.blocked=!q.played;p.persist();
          if(q.blocked)paint();
        }
        controls();
      };
      try{Promise.resolve(p.audio(q.i,q.kind)).then(ended,()=>ended(false));}catch{ended(false);}
    }
    function next(){
      const todo=undecided(),i=todo[0];
      if(i===undefined){visit.round=null;p.persist();return;}
      const order=visit.targets.indexOf(i);
      let pool=allowed([...visit.targets,...base,...LETTERS.map(l=>l.index)],s).filter(k=>k!==i);
      const visual=!audible(s) || !voiced(i,s) || !pool.some(k=>voiced(k,s));
      if(!visual)pool=pool.filter(k=>voiced(k,s));
      const mate=pool[0];
      const opts=mate===undefined?[i]:Math.random()<.5?[i,mate]:[mate,i];
      visit.round={i,role:order%2,kind:'name',options:opts,visual,concealed:false,
        blocked:false,played:false,result:null,tries:0};
      p.persist();
    }
    function controls(){
      const q=visit.round;
      if(!q||dead)return;
      for(const b of host.querySelectorAll('[data-lg="choose"]'))b.disabled=!q.visual&&!q.played;
      host.querySelector('[data-lg="listen"]')?.classList.toggle('is-playing',playing);
    }
    function paint(){
      if(dead)return;
      const q=visit.round;
      if(!q){
        host.innerHTML='<section class="rt-page lg-page"><div class="rt-complete">'+icon('transmitter-done',64)+'<p>Передатчик настроен.</p><button class="btn" data-lg="finish">В путь '+icon('arrow',17)+'</button></div></section>';return;
      }
      const who=q.role?'Часовщик':'Картограф';
      let prompt,center,buttons;
      if(q.result===false){
        prompt='Вот нужный знак.';center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        buttons=(!q.visual?'<button class="rt-link" data-lg="again">'+icon('volume',15)+' Повторить</button>':'')+'<button class="btn" data-lg="retry">Ещё раз '+icon('right',17)+'</button>';
      }else if(q.result===true){
        prompt='Передатчик принял знак.';center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        buttons='<button class="btn" data-lg="next">Дальше '+icon('right',17)+'</button>';
      }else if(q.visual && !q.concealed){
        prompt=who+', запомни знак передатчика.';center='<div class="rt-seal">'+glyph(q.i)+'</div>';
        buttons='<button class="btn" data-lg="hide">Скрыть знак '+icon('right',17)+'</button>';
      }else{
        prompt=q.visual?who+', найди тот же знак.':who+', настрой передатчик по звуку.';
        center=q.visual?'<div class="rt-covered">'+icon('sign-hidden',60)+'</div>':'<button class="rt-listen" data-lg="listen" aria-label="Послушать сигнал">'+icon('listen-big',64)+'</button>';
        buttons='<div class="rt-glyphs">'+q.options.map(i=>'<button data-lg="choose" data-idx="'+i+'" aria-label="'+LETTERS[i].glyph+'">'+glyph(i)+'</button>').join('')+'</div>';
        if(q.blocked)buttons+='<button class="rt-link" data-lg="silent">Сверить по виду</button>';
      }
      host.innerHTML='<section class="rt-page lg-page"><div class="rt-content"><p class="rt-question" aria-live="polite">'+prompt+'</p>'+center+'<div class="rt-controls">'+buttons+'</div></div></section>';
      controls();
    }
    function start(){
      if(!visit.round)next();
      const q=visit.round;
      if(q && q.result===null){
        q.played=false;
        const safe=q.visual?canUse:k=>canUse(k) && voiced(k,s);
        if(!Array.isArray(q.options) || !q.options.includes(q.i) || !q.options.every(safe)){visit.round=null;next();paint();audio(visit.round);return;}
        if(!audible(s)||!voiced(q.i,s)){q.visual=true;q.concealed=false;}
      }
      paint();if(q?.result===null)audio(q);
    }
    function mark(q){
      const mode=q.visual?'visual':'voice',e=card(q.i,s);
      (e.practice ||= {})[mode]=true;
      (visit.answers[q.i] ||= {})[mode]=true;
      if(q.visual && audible(s))quietChoices(s).add(q.i);
    }
    function click(event){
      const button=event.target.closest('[data-lg]');if(!button||!host.contains(button)||button.disabled||paused||dead)return;
      const q=visit.round;
      switch(button.dataset.lg){
        case 'listen':audio(q);break;
        case 'again':audio(q,true);break;
        case 'silent':stop();q.visual=true;q.concealed=false;q.blocked=false;quietChoices(s).add(q.i);p.persist();paint();break;
        case 'hide':q.concealed=true;p.persist();paint();break;
        case 'choose':{
          const answer=Number(button.dataset.idx);
          if(q.result!==null||!q.options.includes(answer)||!canUse(q.i)||(!q.visual&&!q.played)||(q.visual&&!q.concealed))return;
          stop();q.result=answer===q.i;
          if(q.result){mark(q);window.Score?.fx('success');}
          else{q.tries++;window.Score?.fx('miss');}
          p.persist();paint();
          if(!q.result)audio(q,true);
          break;
        }
        case 'retry':
          stop();q.result=null;q.played=false;q.concealed=false;q.options.reverse();p.persist();paint();audio(q);break;
        case 'next':
          stop();visit.round=null;start();break;
        case 'finish':if(rehearsed(chapter,leg,targets,s))onComplete?.();break;
      }
    }
    function preferences(){
      const q=visit.round;
      if(dead||!q||q.result!==null)return;
      if((!audible(s)||!voiced(q.i,s))&&!q.visual){stop();q.visual=true;q.concealed=false;p.persist();paint();}
    }
    function pause(value){
      if(dead || paused===Boolean(value))return;paused=Boolean(value);
      if(paused){stop();controls();}
      else{preferences();if(visit.round?.result===null)audio(visit.round);}
    }
    function destroy(){if(dead)return;dead=true;stop();host.removeEventListener('click',click);host.replaceChildren();}
    host.addEventListener('click',click);start();
    return {pause,destroy,setSettings:preferences};
  }
  return {shown,heard,voiced,ready,allowed,need,fieldReady,fieldVoiced,fieldAllowed,requiredFor,practiceFor,rehearsed,mount,rehearse};
})();
