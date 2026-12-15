'use strict';

window.Casebook=(()=>{
  const path=(ask,clue,labels,way)=>({type:'path',ask,clue,labels,way});
  const order=(ask,clue,labels)=>({type:'order',ask,clue,labels});
  const link=(ask,clue,left,right)=>({type:'link',ask,clue,left,right});
  const dial=(ask,clue,rings)=>({type:'dial',ask,clue,rings});
  const rub=(ask,clue,mark,options)=>({type:'rub',ask,clue,mark,options});
  // Each object is examined twice. The heading says what to press; the hint holds the answer in plain words.
  const PATH='Нажимай места на карте по порядку, от начала пути до конца.';
  const ORDER='Нажимай карточки по порядку: сначала то, что было первым.';
  const LINK='Соедини пары: нажми слово слева, потом его пару справа.';
  const DIAL='Нажимай на каждое колёсико, пока не появится нужное значение, потом нажми «Совместить».';
  const RUB='Коснись четырёх серых участков, чтобы стереть пыль, потом выбери внизу такой же знак.';
  const files=[
    [
      ['chart',
        path('Повтори линию с карты дежурного. '+PATH,'Линия начинается у места «Седьмая арка». Дальше она идёт к месту «Фонарь», потом к месту «Мост» и кончается у места «Боковой ход». «Почту» и «Башню» линия обходит: их не нажимай.',['Седьмая арка','Фонарь','Почта','Мост','Башня','Боковой ход'],[0,1,3,5]),
        order('Разложи события той ночи. '+ORDER,'Сначала кто-то провёл линию на карте. Потом катер ушёл от седьмого причала. Затем погас маяк. Через семь минут маяк зажёгся снова.',['Линия на карте','Катер ушёл','Маяк погас','Маяк зажёгся'])],
      ['clock',
        dial('Отметь на ленте, когда маяк погас и когда зажёгся. '+DIAL,'Маяк погас в 03:17. Через семь минут, в 03:24, он зажёгся снова.',[['Погас',['03:07','03:17','03:24','03:27'],1],['Зажёгся',['03:14','03:21','03:24','03:31'],2]]),
        rub('Найди метку на ленте маяка. '+RUB,'Под пылью стоит метка старой записи. Она показывает: эти семь минут в эфир шла запись, а не живой маяк.','star',['tulip','star','moon'])],
    ],[
      ['capsules',
        path('Проведи капсулу назад, к месту отправки. '+PATH,'Начни там, где застряла капсула: «Рукав». Перед рукавом капсула прошла «Синий поворот», перед ним – место «Прямая труба», а отправили её из места «Сухой док». «Сад» и «Архив» не нажимай.',['Рукав','Сад','Синий поворот','Прямая труба','Сухой док','Архив'],[0,2,3,4]),
        dial('Настрой счётчик капсулы. '+DIAL,'Капсула шла против хода почты, значит, «Ход» – «Обратный». Пришла она из сухого дока, значит, «Откуда» – «Сухой док».',[['Ход',['Прямой','Обратный','Вбок','Стоп'],1],['Откуда',['Порт','Сад','Сухой док','Башня'],2]])],
      ['capsules',
        rub('Найди клеймо на колесе тележки. '+RUB,'В колесе застряла стружка. Под пылью клеймо сухого дока: его ставят на всё, что там выточено.','diamond',['moon','diamond','tulip']),
        order('Восстанови путь тележки той ночью. '+ORDER,'Сначала тележка выехала со станции. Потом доехала до сухого дока и набрала в колесо стружку. Потом вернулась на станцию.',['Выехала со станции','Доехала до дока','Вернулась на станцию'])],
    ],[
      ['blankets',
        rub('Загляни под заплату на парусе. '+RUB,'Под заплатой серебристая пыль, а под ней знак мастерской, которая обшивает жилые отсеки.','tulip',['star','moon','tulip']),
        link('Разбери, для чего каждый материал. '+LINK,'Серебристым утеплителем обшивают жилой отсек. Шерсть идёт на одеяло. Льняной ниткой шьют парус.',['Утеплитель','Шерсть','Льняная нитка'],['Жилой отсек','Одеяло','Парус'])],
      ['blankets',
        dial('Посчитай следы ремней на балке. '+DIAL,'На балке 3 перекладины. На каждой по 2 следа от ремней. Всего выходит 6 мест для носилок.',[['Перекладин',['2','3','4','6'],1],['Мест всего',['3','4','6','8'],2]]),
        order('Подготовь место для носилок. '+ORDER,'Сначала ставят раму носилок. Потом стелют одеяло. Последним затягивают ремень, чтобы человек не упал в полёте.',['Поставить раму','Постелить одеяло','Затянуть ремень'])],
    ],[
      ['astrolabe',
        dial('Наведи прибор на огонь. '+DIAL,'На внешнем кольце старая риска номер 3. Огонь в окуляре стоит на той же риске 3: Малое кольцо никуда не сдвигалось.',[['Старая риска',['1','2','3','4'],2],['Огонь сейчас',['2','3','4','5'],1]]),
        path('Проведи старую дугу до огня в окне. '+PATH,'Дуга начинается у места «Окуляр». Дальше она идёт к месту «Первый ориентир», потом к месту «Второй ориентир» и кончается у места «Огонь в окне». «Шпиль» и «Купол» не нажимай.',['Окуляр','Первый ориентир','Шпиль','Второй ориентир','Купол','Огонь в окне'],[0,1,3,5])],
      ['register',
        rub('Сотри новую краску со старой таблицы. '+RUB,'Под краской проступает знак «обслуживается». Им отмечали посты, где живут люди.','star',['drop','tulip','star']),
        order('Восстанови, как пост пропал с карты. '+ORDER,'В старой таблице у поста стояла пометка «обсл.». При переписывании её прочли как «закрыт». Пост вычеркнули. Новую карту нарисовали уже без него.',['Пометка «обсл.»','Прочли «закрыт»','Пост вычеркнули','Новая карта'])],
    ],[
      ['pump',
        path('Проследи, откуда насос берёт ток. '+PATH,'Начни у места «Воздуховод». По медной трубе дойди до места «Насос». От насоса кабель уходит под «Грядки», а оттуда тянется к месту «Маяк». «Батарею» и «Линзу» не нажимай.',['Воздуховод','Батарея','Насос','Грядки','Линза','Маяк'],[0,2,3,5]),
        link('Узнай, где стоит каждый манометр. '+LINK,'Левый манометр стоит у насоса. Средний – у бака с воздухом. Правый – в саду, где дышат люди.',['Левый','Средний','Правый'],['Насос','Бак','Сад'])],
      ['pump',
        rub('Сотри пыль с крышки батареи. '+RUB,'Пыль лежит толстым слоем: батарею давно никто не трогал. Под пылью знак мастерской.','diamond',['diamond','star','moon']),
        dial('Перенеси показания приборов. '+DIAL,'Батарея пустая: её заряд 0. Насос работает: его давление стоит на 2.',[['Батарея',['0','1','2','3'],0],['Насос',['0','1','2','3'],2]])],
    ],[
      ['clock',
        order('Восстанови, как работает педаль. '+ORDER,'Сначала в педаль вставляют ключ. Потом педаль нажимают, и маяк гаснет. Тут же в эфир идёт старая запись. Через семь минут звонит колокол, и эфир снова живой.',['Вставить ключ','Нажать педаль','Старая запись в эфире','Звонит колокол']),
        dial('Заведи механизм колокола. '+DIAL,'Пружина заведена на 7 минут. Когда они кончаются, раздаётся звонок.',[['Минут',['3','5','7','9'],2],['Что потом',['Тишина','Звонок','Запись','Тревога'],1]])],
      ['clock',
        rub('Найди знак мастера на колоколе. '+RUB,'Под пылью знак мастера. Такой же стоит на инструментах Часовщика: колокол сделал он.','moon',['tulip','moon','diamond']),
        link('Собери механизм. '+LINK,'Педаль тянет тягу. Пружина крутит анкер. Колокол звенит, когда по нему бьёт язык.',['Педаль','Пружина','Колокол'],['Тяга','Анкер','Язык'])],
    ],[
      ['chart',
        path('Проложи постоянный маршрут до сада. '+PATH,'Начни у места «Седьмая арка». Дальше иди к месту «Синий створ», потом к месту «Обход» – так ты обогнёшь шпиль – и закончи у места «Сад». «Шпиль» и «Док» не нажимай.',['Седьмая арка','Шпиль','Синий створ','Обход','Док','Сад'],[0,2,3,5]),
        dial('Впиши данные маршрута. '+DIAL,'Путь до сада занимает 7 минут. На посту живут 6 человек.',[['Минут',['5','6','7','8'],2],['Жителей',['4','5','6','7'],2]])],
      ['register',
        rub('Сними верхнюю печать с реестра. '+RUB,'Под печатью знак постоянного маршрута. Им отмечают пути, по которым катера ходят каждый день.','tulip',['tulip','diamond','drop']),
        order('Вложи улики в реестр в том порядке, как их находили. '+ORDER,'Сначала нашли карту дежурного. Потом варежку на капсуле. Потом одеяла с поста. Потом насос в саду. Последним нашёлся ключ.',['Карта дежурного','Варежка','Одеяла','Насос','Ключ'])],
    ]
  ];
  // The third object is the physical record left by the player's decision.
  const branchFiles=[
    [
      ['loupe',
        rub('Рассмотри линию под лупой. '+RUB,'Свежий грифель ещё блестит. Под ним отпечатался знак карандаша, которым провели линию.','moon',['drop','moon','star']),
        order('Проверь линию под лупой. '+ORDER,'Сначала наведи лупу на линию. Потом найди, где грифель блестит. В конце сравни со старой линией рядом: старая тусклая, а новая блестит.',['Навести лупу','Найти блеск','Сравнить со старой'])],
      ['protocol-copy',
        order('Сними копию карты. '+ORDER,'Сначала поставь лампу сбоку, чтобы стали видны вмятины от карандаша. Потом наложи кальку. В конце обведи линию.',['Поставить лампу','Наложить кальку','Обвести линию']),
        link('Разбери, что видно на копии. '+LINK,'Первую линию провели наугад: она неровная. Вторую поправили: она ровная и лежит поверх первой. Обе линии кончаются в боковом ходе.',['Первая линия','Вторая линия','Конец линий'],['Провели наугад','Поправили','Боковой ход'])],
    ],[
      ['postal-note',
        link('Узнай, чьи следы на записке. '+LINK,'Синяя шерстинка – от детской варежки. Стружка – из сухого дока. Чернильный палец – почтальона: записку писал он.',['Синяя шерстинка','Стружка','Чернильный палец'],['Варежка','Сухой док','Почтальон']),
        path('Отнеси записку в сухой док. '+PATH,'Начни у места «Окно почты». Спустись по месту «Трап», пройди через «Сухой док» и дойди до места «Стапель», где шьют тёплые вещи. «Архив» и «Маяк» не нажимай.',['Окно почты','Трап','Архив','Сухой док','Маяк','Стапель'],[0,1,3,5])],
      ['blue-waybill',
        order('Прочти штемпели на квитанции. '+ORDER,'Первый штемпель поставили в сухом доке, когда капсулу отправили. Второй – на развилке труб. Третий – в окне почты, где капсулу поймали.',['Сухой док','Развилка труб','Окно почты']),
        dial('Перенеси данные квитанции на капсулу. '+DIAL,'Отправитель – сухой док. Синяя стрелка на штемпеле значит, что капсула шла обратно.',[['Откуда',['Архив','Сухой док','Башня','Сад'],1],['Ход',['Вперёд','Вбок','Обратно','Вниз'],2]])],
    ],[
      ['blankets',
        order('Открой изнанку одеяла. '+ORDER,'Сначала развяжи узел у края. Потом вытяни нитку. Только тогда можно отогнуть край и увидеть вышивку.',['Развязать узел','Вытянуть нитку','Отогнуть край']),
        dial('Прочти вышивку на изнанке. '+DIAL,'По кругу вышито 6 имён. Посередине – название поста: «Малое кольцо».',[['Имён',['4','5','6','7'],2],['Пост',['Башня','Малое кольцо','Архив','Сад'],1]])],
      ['register',
        order('Сними копию стёртой строки. '+ORDER,'Сначала накрой строку чистым листом. Потом заштрихуй лист карандашом, и буквы проступят. В конце сними копию.',['Накрыть листом','Заштриховать','Снять копию']),
        link('Разбери строку из книги выдачи. '+LINK,'В графе «Выдано» – шесть одеял. В графе «Куда» – пост «Малое кольцо». Графа «Вернуть» пустая: возвращать одеяла никто не обещал.',['Выдано','Куда','Вернуть'],['Шесть одеял','Малое кольцо','Пустая клетка'])],
    ],[
      ['chart',
        path('Начерти путь до поста. '+PATH,'Начни у места «Окуляр». Дальше по месту «Старая дуга». Закрытый сектор облети через «Внешний обход» и закончи у места «Стеклянный сад». «Закрытый сектор» и «Причал» не нажимай.',['Окуляр','Старая дуга','Закрытый сектор','Внешний обход','Причал','Стеклянный сад'],[0,1,3,5]),
        link('Подпиши точки ручной карты. '+LINK,'Путь начинается у обсерватории. Поворот идёт по краю закрытого сектора. В конце – стеклянная крыша сада.',['Начало','Поворот','Конец'],['Обсерватория','Край сектора','Крыша сада'])],
      ['register',
        order('Впиши пост в звёздный атлас. '+ORDER,'Сначала сверь небо с атласом. Потом впиши место поста. Затем поставь дату. Последней ставится подпись Картографа.',['Сверить небо','Вписать место','Поставить дату','Подписать']),
        link('Проверь поля поправки. '+LINK,'В поле «Что» – пост «Малое кольцо». В поле «Когда» – сегодня. В поле «Кто» – подпись Картографа.',['Что','Когда','Кто'],['Малое кольцо','Сегодня','Картограф'])],
    ],[
      ['bedside',
        link('Собери, что заметила девочка. '+LINK,'За окном погас маяк. Под полом загудел насос. Над кроватью колыхнулся полог от свежего воздуха.',['За окном','Под полом','Над кроватью'],['Погас маяк','Загудел насос','Колыхнулся полог']),
        dial('Отметь, что было в ту минуту. '+DIAL,'Девочка говорит: «Маяк погас, и в тот же миг насос загудел». Значит, маяк – «Погас», а насос – «Гудит».',[['Маяк',['Горит','Мигает','Погас','Зажёгся'],2],['Насос',['Молчит','Гудит','Остыл','Стих'],1]])],
      ['pump',
        dial('Сними показания насоса. '+DIAL,'Рулевая читает журнал насоса: давление поднялось до 2 в 03:17, в ту минуту, когда погас маяк.',[['Время',['03:07','03:17','03:24','03:31'],1],['Давление',['0','1','2','3'],2]]),
        path('Найди, откуда насос взял ток. '+PATH,'Начни у места «Маяк». Кабель идёт к месту «Реле», от реле – к месту «Насос», а от насоса воздух уходит в «Сад». «Батарея» пустая, «Шкаф» не подключён: их не нажимай.',['Маяк','Батарея','Реле','Шкаф','Насос','Сад'],[0,2,4,5])],
    ],[
      ['keys',
        dial('Сложи две половины ключа. '+DIAL,'На половине Часовщика 2 зубца. На половине Рулевой 3 зубца.',[['У Часовщика',['1','2','3','4'],1],['У Рулевой',['1','2','3','4'],2]]),
        path('Проверь, что включает ключ. '+PATH,'Начни у места «Ключ». Ключ открывает «Педаль», педаль замыкает «Реле», а реле переключает место «Линия эфира». «Бак» и «Кран» не нажимай.',['Ключ','Бак','Педаль','Реле','Линия эфира','Кран'],[0,2,3,4])],
      ['dictation',
        order('Запиши рассказ Часовщика. '+ORDER,'Сначала Часовщик говорит, что педаль сделал он. Потом – что второй ключ отдал сестре. В конце он подписывает запись.',['Педаль сделал я','Ключ отдал сестре','Подпись']),
        link('Подпиши детали на чертеже. '+LINK,'Катушка хранит старую запись. Второй ключ был у Рулевой. Колокол возвращает живой эфир.',['Катушка','Второй ключ','Колокол'],['Старая запись','У Рулевой','Живой эфир'])],
    ],[
      ['consent',
        dial('Проверь согласия на эфир. '+DIAL,'На столе 6 записей. Все 6 жителей разрешили передать свою запись в эфир.',[['Записей',['4','5','6','7'],2],['Согласий',['5','6','7','8'],1]]),
        order('Подготовь эфир. '+ORDER,'Сначала каждый житель слушает свою запись. Потом говорит «да». Только после этого запись выходит в эфир.',['Прослушать запись','Сказать «да»','Выйти в эфир'])],
      ['sealed-list',
        link('Реши, куда отдать каждое сведение. '+LINK,'Имена жителей кладут в закрытый список для дежурных. Путь до поста наносят на общую карту. Причину аварии вешают на общую доску.',['Имена жителей','Путь до поста','Причина аварии'],['Закрытый список','Общая карта','Общая доска']),
        order('Запечатай список имён. '+ORDER,'Сначала сверь имена. Потом сложи лист. Затем обвяжи его шнуром. Последней ставь печать на узел.',['Сверить имена','Сложить лист','Обвязать шнуром','Поставить печать'])],
    ],
  ];
  const alternateBackdrops={
    'loupe':'clock','protocol-copy':'register','postal-note':'../post','blue-waybill':'capsules',
    'bedside':'../garden','dictation':'clock','consent':'../council','sealed-list':'register',
  };
  const signs={star:'star',moon:'moon',tulip:'tulip',diamond:'diamond',drop:'clover'};
  const seal=(m,size)=>window.Port.icon('seal-'+signs[m],size);
  const mix=n=>{const a=Array.from({length:n},(_,i)=>i);for(let i=n-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(n>1&&a.every((x,i)=>x===i))a.push(a.shift());return a;};
  const pos=[[16,21],[70,16],[42,39],[83,51],[18,72],[63,81]];
  const esc=val=>String(val).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  function mount(host,{chapter,clue,onComplete,onClose}){
    const P=window.Port, is=Number(clue), c=CHAPTERS[chapter];
    const branch=Number(P.save.choices?.[chapter])===1?1:0;
    const [art,...steps]=is===2?branchFiles[chapter][branch]:files[chapter][is];
    const picture=[art,alternateBackdrops[art]].filter(Boolean).map(name=>'url(assets/art/evidence/'+name+'.jpg)').join(',');
    const evidence=is<2?c.clues[is]:c.paths[branch].slice(2,4);
    const key=[chapter,is,is===2?branch:0].join('-');
    const record=P.save.objects ||= {};
    const state=record[key] ||= {part:0,turn:null};
    if(is===2 && !state.branchEdition){
      // Keep finished stages. An old shuffle can only resume on the same apparatus.
      const sameTurn=branch===0 && (Number(chapter)===5 || (Number(chapter)===0 && state.part===0));
      if(!sameTurn)state.turn=null;
      state.branchEdition=1;
      P.persist();
    }
    // The texts and answers were rewritten: an unfinished step saved before that starts afresh.
    if(state.textEdition!==2){state.turn=null;state.textEdition=2;P.persist();}
    let dead=false,paused=false,feedback='',pointer=null,swap=null,startPart=0,skipClickUntil=0,paintedPart=null;
    const current=()=>steps[state.part];
    function setup(){
      const spec=current();
      if(!spec||state.turn)return;
      const count=spec.labels?.length||spec.right?.length||spec.options?.length||0;
      state.turn={trail:[],matched:[],holes:[],rot:[0,0],order:mix(count),selected:null,clue:false};
      if(spec.type==='dial'){
        state.turn.rot=spec.rings.map(r=>(r[2]+2)%r[1].length);
      }
      P.persist();
    }
    const tokenBtn=(i,txt,cls='',attrs='')=>'<button class="cb-token '+cls+'" data-cb="token" data-i="'+i+'" '+attrs+'>'+(String(txt).startsWith('<img')?txt:esc(txt))+'</button>';
    function renderChart(s,t){
      const inTrail=new Set(t.trail), canvas='<canvas class="cb-chart-lines" aria-hidden="true"></canvas>';
      return '<div class="cb-chart" role="group" aria-label="Маршрут на карте">'+canvas+s.labels.map((n,i)=>'<button class="cb-place '+(inTrail.has(i)?'marked':'')+'" data-cb="token" data-i="'+i+'" style="left:'+pos[i][0]+'%;top:'+pos[i][1]+'%"><i></i><span>'+esc(n)+'</span></button>').join('')+'</div>';
    }
    function lines(s,t){
      const cv=host.querySelector('.cb-chart-lines');if(!cv)return;
      const b=cv.getBoundingClientRect();if(!b.width)return;
      const d=Math.min(devicePixelRatio||1,2);cv.width=b.width*d;cv.height=b.height*d;
      const g=cv.getContext('2d');g.scale(cv.width/b.width,cv.height/b.height);
      const coord=i=>[pos[i][0]*b.width/100,pos[i][1]*b.height/100-5];
      function ink(route,color,width,dash){
        g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.beginPath();route.forEach((v,j)=>g[j?'lineTo':'moveTo'](...coord(v)));g.stroke();
      }
      [[0,2,3,5],[0,1,3,4,0],[1,2,4,5],s.way].forEach(w=>ink(w,'#77634688',1.8,[4,4]));
      ink(t.trail,'#974d31',3,[]);
    }
    function apparatus(s,t){
      if(s.type==='path')return renderChart(s,t);
      if(s.type==='order')return '<div class="cb-stamps">'+s.labels.map((_,n)=>'<i class="'+(n<t.trail.length?'inked':'')+'">'+(n<t.trail.length?P.icon('stamp-done',26):'·')+'</i>').join('')+'</div><div class="cb-tags">'+t.order.map(i=>tokenBtn(i,s.labels[i],t.trail.includes(i)?'inked':'',t.trail.includes(i)?'disabled':'')).join('')+'</div>';
      if(s.type==='rub'){
        const visible=t.holes.length===4;
        return '<div class="cb-imprint" aria-label="Восковой оттиск"><span class="cb-sign">'+seal(s.mark,88)+'</span><div class="cb-dust">'+[0,1,2,3].map(i=>'<button data-cb="rub" data-i="'+i+'" class="'+(t.holes.includes(i)?'clean':'')+'" aria-label="Протереть часть '+(i+1)+'" '+(t.holes.includes(i)?'disabled':'')+'></button>').join('')+'</div></div>'+(visible?'<p class="cb-brief">Пыль стёрта. Выбери внизу такой же знак.</p><div class="cb-choices">'+t.order.map(i=>tokenBtn(i,seal(s.options[i],44),'cb-sym','aria-label="'+({'star':'Звезда','moon':'Полумесяц','tulip':'Тюльпан','diamond':'Ромб','drop':'Клевер'}[s.options[i]])+'"')).join('')+'</div>':'<p class="cb-brief">Коснись всех четырёх серых участков или проведи по ним пальцем.</p>');
      }
      if(s.type==='dial')return '<div class="cb-dials">'+s.rings.map(([label,choices],i)=>'<button data-cb="spin" data-i="'+i+'" class="cb-dial" aria-label="'+esc(label)+', '+esc(choices[t.rot[i]])+'"><b style="--angle:'+((t.rot[i]/choices.length)*360-135)+'deg"><i></i></b><em>'+esc(choices[t.rot[i]])+'</em><small>'+esc(label)+'</small></button>').join('')+'</div><button class="btn" data-cb="check">Совместить</button>';
      return '<div class="cb-wires">'+[false,true].map(right=>'<div>'+ (right?t.order:s.left.map((_,i)=>i)).map(i=>'<button class="cb-socket '+(t.selected===i&&!right?'selected ':'')+(t.matched.includes(i)?'inked':'')+'" data-cb="'+(right?'jack':'lead')+'" data-i="'+i+'" '+(t.matched.includes(i)?'disabled':'')+'>'+(!right?'<i></i>':'')+esc((right?s.right:s.left)[i])+(right?'<i></i>':'')+'</button>').join('')+'</div>').join('')+'</div>';
    }
    function paint(){
      if(dead)return; setup();
      const s=current(), t=state.turn;
      const framing=is===2?' data-branch-art="'+art+'"':'';
      const previousScroll=host.querySelector('.cb-scroll');
      const scrollTop=paintedPart===state.part?previousScroll?.scrollTop||0:0;
      const active=host.contains(document.activeElement)?document.activeElement:null;
      const control=paintedPart===state.part?active?.closest('[data-cb]'):null;
      const leafClass=paintedPart===null?'cb-scroll cb-enter':'cb-scroll';
      paintedPart=state.part;
      host.innerHTML='<section class="cb-page"><div class="'+leafClass+'"><div class="cb-photo"'+framing+' style="background-image:'+picture+'"><span>'+esc(evidence[0])+'</span></div><div class="cb-paper">'+(s?
        '<h2>'+esc(s.ask)+'</h2><p class="cb-hint">'+esc(s.clue)+'</p><div class="cb-tool">'+apparatus(s,t)+'</div><p class="cb-feedback" aria-live="polite">'+esc(feedback)+'</p>':
        '<h2>След найден</h2><p class="cb-hint">'+esc(evidence[1])+'</p><button class="btn" data-cb="claim">Забрать улику '+P.icon('right',17)+'</button>')+'</div></div><button class="cb-fold" data-cb="close" aria-label="Выйти из задания и вернуться в комнату">'+P.icon('left',17)+' Выйти</button></section>';
      const leaf=host.querySelector('.cb-scroll');
      if(scrollTop)leaf.scrollTop=scrollTop;
      if(control){
        const index=control.dataset.i===undefined?'':'[data-i="'+control.dataset.i+'"]';
        host.querySelector('[data-cb="'+control.dataset.cb+'"]'+index+':not(:disabled)')?.focus({preventScroll:true});
      }
      if(s?.type==='path')lines(s,t);
    }
    function next(){
      state.part++;state.turn=null;feedback='';P.persist();window.Score?.fx('clue');paint();
    }
    function bad(text){
      feedback=text;window.Score?.fx('miss');const src=host.querySelector('.cb-feedback');
      if(src)src.textContent=text;
    }
    function act(action,i){
      if(paused||dead)return;
      const s=current(),t=state.turn;
      if(action==='close'){onClose?.();return;}
      if(action==='claim' && !s){onComplete?.();return;}
      if(!s)return;
      if(action==='rub'&&s.type==='rub'){
        if(![0,1,2,3].includes(i)||t.holes.includes(i))return;t.holes.push(i);window.Score?.fx('page');
      }else if(action==='spin'&&s.type==='dial'){
        t.rot[i]=(t.rot[i]+1)%s.rings[i][1].length;window.Score?.fx('shift');
      }else if(action==='check'&&s.type==='dial'){
        if(s.rings.every((ring,j)=>t.rot[j]===ring[2])){next();return;}
        const wrong=s.rings.find((ring,j)=>t.rot[j]!==ring[2]);
        bad('Колёсико «'+wrong[0]+'» стоит не так. Найди в подсказке, что на нём должно быть, и нажимай на него, пока не появится это значение.');return;
      }else if(action==='lead'&&s.type==='link'){
        t.selected=i;window.Score?.fx('page');
      }else if(action==='jack'&&s.type==='link'){
        if(t.selected===null){bad('Сначала нажми слово в левом столбце, потом его пару справа.');return;}
        if(i!==t.selected){bad('«'+s.left[t.selected]+'» и «'+s.right[i]+'» – не пара. Найди в подсказке, с чем связано «'+s.left[t.selected]+'».');return;}
        if(!t.matched.includes(i))t.matched.push(i);t.selected=null;if(t.matched.length===s.left.length){next();return;}
      }else if(action==='token'){
        if(s.type==='rub'){if(t.holes.length!==4)return;if(s.options[i]===s.mark){next();return;}bad('Это другой знак. Выбери тот, что открылся под пылью.');return;}
        if(!['path','order'].includes(s.type)||t.trail.includes(i))return;
        const way=s.type==='path'?s.way:s.labels.map((_,j)=>j);
        if(way[t.trail.length]!==i){
          const last=t.trail.length?s.labels[t.trail[t.trail.length-1]]:null;
          if(s.type==='path')bad(last?'Это место не следующее. Найди в подсказке, куда путь идёт после места «'+last+'».':'Путь начинается не здесь. Найди в подсказке, откуда он начинается.');
          else bad(last?'Это не следующий шаг. Найди в подсказке, что было после «'+last+'».':'Это не первый шаг. Найди в подсказке, с чего всё началось.');
          return;
        }
        t.trail.push(i);if(t.trail.length===way.length){next();return;}window.Score?.fx('page');
      }else return;
      feedback='';P.persist();paint();
    }
    function click(e){
      const b=e.target.closest('[data-cb]');
      if(e.detail && performance.now()<skipClickUntil && b?.closest('.cb-chart,.cb-dust'))return;
      if(b&&host.contains(b))act(b.dataset.cb,Number(b.dataset.i));
    }
    function down(e){
      if(paused||dead||!e.isPrimary||!e.target.closest('.cb-chart,.cb-dust'))return;
      pointer=e.pointerId;swap=null;startPart=state.part;host.setPointerCapture?.(pointer);drag(e);
    }
    function drag(e){
      if(pointer!==e.pointerId||dead||paused||state.part!==startPart)return;
      const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cb]');
      if(b&&host.contains(b)&&['rub','token'].includes(b.dataset.cb)){
        const key=b.dataset.cb+b.dataset.i;if(key===swap)return;swap=key;act(b.dataset.cb,Number(b.dataset.i));
      }
    }
    function up(e){
      if(pointer===null||(e&&e.pointerId!==pointer))return;
      if(host.hasPointerCapture?.(pointer))host.releasePointerCapture(pointer);
      skipClickUntil=performance.now()+240;pointer=null;swap=null;
    }
    function resize(){const s=current();if(s?.type==='path')lines(s,state.turn);}
    const ro=new ResizeObserver(resize);ro.observe(host);
    host.addEventListener('click',click);host.addEventListener('pointerdown',down);host.addEventListener('pointermove',drag);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    paint();
    return {pause(v){paused=!!v;up();},destroy(){dead=true;ro.disconnect();host.removeEventListener('click',click);host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',drag);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up);host.replaceChildren();}};
  }
  // Picture of a clue for the notebook: clue 0 and 1 of a chapter, or the branch clue 2 of the chosen branch.
  function art(chapter,clue,branch=0){
    const row=clue===2?branchFiles[chapter]?.[branch]:files[chapter]?.[clue];
    return row?'assets/art/evidence/'+row[0]+'.jpg':'';
  }
  return {mount,art};
})();
