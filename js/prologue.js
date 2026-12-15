'use strict';

window.Prologue=(()=>{
  const pages=[
    'Ночью от седьмого причала Орбитальной Казани ушёл катер.',
    'Он прошёл под аркой, и в ту же минуту погас маяк.',
    'Семь минут порт стоял без света. Потом маяк зажёгся, но катера уже не было.',
    'Вместе с катером пропала подлинная карта маршрутов, единственная полная карта города. Без неё катера не могут безопасно ходить между кольцами.',
    'Утром Картограф пришла в портовый архив, чтобы найти катер и вернуть карту.'
  ];
  const clamp=n=>Math.max(0,Math.min(1,n)),smooth=t=>t*t*(3-2*t);
  function mount(host,{done}){
    const P=window.Port;
    let page=P.save.filmVersion===4?Math.max(0,Math.min(pages.length-1,Number(P.save.filmPage)||0)):0;
    let elapsed=0,turn=0,last=0,frame=0,shown=0,paused=false,dead=false,sounded=false;
    let w=1,h=1,visibleLeft=0;
    host.innerHTML='<section class="film"><div class="film-world"><div class="film-plate"><img class="film-quay" src="assets/art/seventh-pier.jpg" alt="Ночная пристань с высокой аркой и светом маяка."><canvas class="film-water" aria-hidden="true"></canvas><i class="film-light"></i><div class="film-blackout"></div></div></div><div class="film-binding" aria-hidden="true">'+P.bookArt()+'</div><div class="film-from-black"></div>'+P.hud()+'<section class="film-words" aria-label="Предыстория"><p class="film-transcript" aria-live="polite"></p><p class="film-type" aria-hidden="true"></p><div class="film-turns"><button class="film-prev" aria-label="Предыдущее предложение">'+P.icon('left',17)+'</button><button class="film-next"></button></div></section></section>';
    const root=host.firstElementChild,plate=root.querySelector('.film-plate'),world=root.querySelector('.film-world');
    const cv=root.querySelector('canvas'),g=cv.getContext('2d'),words=root.querySelector('.film-type'),transcript=root.querySelector('.film-transcript');
    const blackout=root.querySelector('.film-blackout'),light=root.querySelector('.film-light'),next=root.querySelector('.film-next'),prev=root.querySelector('.film-prev');
    function resize(){
      const box=world.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);
      if(!box.width||!box.height)return;
      const scale=Math.max(box.width/1024,box.height/1536);w=1024*scale;h=1536*scale;
      const left=(box.width-w)*.65;visibleLeft=-left/w;
      Object.assign(plate.style,{width:w+'px',height:h+'px',left:left+'px',top:((box.height-h)*.51)+'px'});
      cv.width=Math.round(w*d);cv.height=Math.round(h*d);g.setTransform(cv.width/w,0,0,cv.height/h,0,0);
    }
    const observer=new ResizeObserver(resize);observer.observe(world);
    function print(n){
      const size=Math.max(shown,Math.min(pages[page].length,n));
      if(size!==shown){shown=size;words.textContent=pages[page].slice(0,shown);}
    }
    function openPage(index){
      page=index;elapsed=0;shown=0;sounded=false;words.textContent='';transcript.textContent=pages[page];
      prev.hidden=page===0;
      const label=page===pages.length-1?'В архив':'Дальше';
      next.innerHTML='<span>'+label+'</span>'+P.icon('right',17);next.setAttribute('aria-label',label);
      P.save.filmVersion=4;P.save.filmPage=page;P.persist();root.dataset.page=String(page);
      print(P.save.settings.instant||P.save.settings.reduced?pages[page].length:1);
      P.speak?.(pages[page]);
    }
    function forward(){
      if(dead||paused)return;
      if(shown<pages[page].length){print(pages[page].length);return;}
      window.Score?.fx('page');
      if(page===pages.length-1){done();return;}
      openPage(page+1);
    }
    function backward(){if(!dead&&!paused&&page>0){window.Score?.fx('page');openPage(page-1);}}
    function key(e){
      if(paused||dead||e.defaultPrevented||e.repeat||e.target.closest?.('button,input,[role=dialog]'))return;
      if(e.key==='Enter'||e.key===' '){e.preventDefault();forward();}
    }
    function draw(){
      const quiet=P.save.settings.reduced;g.clearRect(0,0,w,h);
      const u=smooth(clamp(elapsed/(quiet?.85:2.1))),from=visibleLeft-.058;
      let darkness=0,x=0,y=0,scale=0,alpha=0;
      if(page===0){x=from+(.445-from)*u;y=.691-.066*u;scale=w*(.00225-.00058*u);alpha=1;}
      if(page===1){
        x=.445+.258*u;y=.625-.074*u;scale=w*(.00167-.00079*u);
        darkness=smooth(clamp((elapsed-.64)/.56))*.87;alpha=1-smooth(clamp((elapsed-.70)/.51));
        if(elapsed>=.68&&!sounded){sounded=true;window.Score?.fx('beacon-out');}
      }
      if(page===2)darkness=(1-smooth(clamp(elapsed/.92)))*.87;
      if(page===3 && !sounded&&elapsed>.34){sounded=true;window.Score?.fx('port-chime');}
      g.save();g.globalAlpha=alpha;if(alpha>0)window.FlightDeck.drawSkiff(g,w*x,h*y,scale,turn,quiet?0:-.021*Math.sin(turn*.85),quiet);g.restore();
      for(let j=0;j<(quiet?3:14);j++){
        const a=(j*31.7+turn*(.7+j%3)*.52)%100,b=(j*17.331+turn*.48)%100;
        g.fillStyle='rgba(233,202,142,'+(.10+Math.abs(Math.sin(turn*.6+j))*.38)+')';g.beginPath();g.arc(w*a/100,h*(.2+.65*b/100),.45+(j%3)*.27,0,Math.PI*2);g.fill();
      }
      light.style.opacity=String((.52+.22*Math.sin(turn*(quiet?.55:1.55)))*(1-darkness));blackout.style.opacity=String(darkness);
    }
    function loop(now){
      if(dead)return;
      if(!paused){
        const dt=last?Math.min(.15,(now-last)/1000):0;turn+=dt;elapsed+=dt;
        print(P.save.settings.instant||P.save.settings.reduced?pages[page].length:1+Math.floor(elapsed*36));draw();
      }
      last=now;frame=requestAnimationFrame(loop);
    }
    function pause(value){paused=!!value;root.classList.toggle('film-paused',paused);last=0;}
    next.addEventListener('click',forward);prev.addEventListener('click',backward);document.addEventListener('keydown',key);
    resize();openPage(page);frame=requestAnimationFrame(loop);window.Score?.fx('page');
    return {pause,destroy(){
      if(dead)return;dead=true;P.hush?.();cancelAnimationFrame(frame);observer.disconnect();
      next.removeEventListener('click',forward);prev.removeEventListener('click',backward);document.removeEventListener('keydown',key);host.replaceChildren();
    }};
  }
  return {mount};
})();
