(function(){
  'use strict';

  const $=selector=>document.querySelector(selector);
  const $$=selector=>Array.from(document.querySelectorAll(selector));
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const TAU=Math.PI*2;

  const CONFIG={
    questionsPerWorld:25,
    hullMax:5,
    passScore:3,
    maxIntegrity:5,
    dataSpawnMin:180,
    dataSpawnMax:340,
    maxQuestionAsteroids:12,
    hazardSpawnMin:150,
    hazardSpawnMax:280,
    maxHazards:34,
    maxActiveAstros:2,
    anomalySpawnMin:3600,
    anomalySpawnMax:6200,
    fireCooldown:190,
    fieldSpeed:1.12,
    worldBossBaseHp:13,
    finalBossHp:[18,22,26,30]
  };

  const els={
    boot:$('#bootScreen'),game:$('#gameScreen'),bootCanvas:$('#bootCanvas'),canvas:$('#gameCanvas'),mini:$('#miniCanvas'),
    name:$('#studentName'),launch:$('#launchBtn'),how:$('#howBtn'),chooseTopics:$('#chooseTopicsBtn'),selectedTopics:$('#selectedTopicsCompact'),
    worldLabel:$('#worldLabel'),worldLadder:$('#worldLadder'),hullBars:$('#hullBars'),hullText:$('#hullText'),score:$('#scoreText'),integrity:$('#integrityText'),sound:$('#soundBtn'),helpHud:$('#helpHudBtn'),
    phaseTag:$('#phaseTag'),sectorCounter:$('#sectorCounter'),missionTitle:$('#missionTitle'),missionTarget:$('#missionTarget'),routeFill:$('#routeFill'),
    questionProgressText:$('#questionProgressText'),objectCountText:$('#objectCountText'),enemyCountText:$('#enemyCountText'),streakText:$('#streakText'),
    eventChip:$('#eventChip'),bossHud:$('#bossHud'),bossPhase:$('#bossPhaseText'),bossName:$('#bossNameText'),bossHealthFill:$('#bossHealthFill'),bossHealthText:$('#bossHealthText'),
    anomalyCompass:$('#anomalyCompass'),compassArrow:$('#compassArrow'),anomalyName:$('#anomalyName'),anomalyDistance:$('#anomalyDistance'),
    combatPrompt:$('#combatPrompt'),cooldownFill:$('#cooldownFill'),scoreFloatLayer:$('#scoreFloatLayer'),fire:$('#fireBtn'),teacher:$('#teacherBtn'),pause:$('#pauseBtn'),
    drawer:$('#challengeDrawer'),messageKind:$('#messageKind'),qCounter:$('#questionCounter'),qBadge:$('#questionBadge'),qValue:$('#questionValue'),
    visualCaption:$('#visualCaption'),qBody:$('#questionBody'),answers:$('#answerArea'),feedback:$('#feedbackBox'),feedbackText:$('#feedbackText'),
    hint:$('#hintBtn'),submit:$('#submitBtn'),continue:$('#continueBtn'),finish:$('#finishBtn'),
    modal:$('#modal'),modalTitle:$('#modalTitle'),modalContent:$('#modalContent'),modalActions:$('#modalActions'),modalClose:$('#modalClose'),
    toast:$('#toast'),fullscreenGate:$('#fullscreenGate'),reenterFullscreen:$('#reenterFullscreenBtn'),
    securityGate:$('#securityGate'),securityGateTitle:$('#securityGateTitle'),securityGateCount:$('#securityGateCount'),securityGateText:$('#securityGateText'),securityGateDetail:$('#securityGateDetail'),securityPasswordInput:$('#securityPasswordInput'),securityPasswordFeedback:$('#securityPasswordFeedback'),securityGateBtn:$('#securityGateBtn')
  };

  const ctx=els.canvas.getContext('2d');
  const bctx=els.bootCanvas.getContext('2d');
  const mctx=els.mini.getContext('2d');

  const held={left:false,right:false,up:false,down:false};
  const bootStars=Array.from({length:130},(_,i)=>({
    x:(Math.sin(i*91.731)*43758.5453)%1,
    y:(Math.sin(i*47.117+2)*24634.6345)%1,
    z:.15+((i*37)%100)/100,
    s:.2+((i*13)%11)/8
  })).map(s=>({...s,x:Math.abs(s.x),y:Math.abs(s.y)}));

  let state=createInitialState();
  let missionPools=null;
  let gameRng=Math.random;
  let selectedAnswer=null;
  let answerLocked=true;
  let questionStartedAt=0;
  let pendingContinue=null;
  let lastFrame=0;
  let raf=0;
  let audioContext=null;
  let audioOn=true;
  let toastTimer=0;
  let modalLocked=false;
  const SECURITY_CONFIG={graceIncidents:1,penaltyPerIncident:.05,disqualifyAt:5,duplicateWindowMs:1400,blurDelayMs:320};
  let securityLastAt=0;
  let securityIgnoreUntil=0;
  let securityPaused=false;
  let integrityRulesAccepted=false;
  let reportDownloaded=false;

  function createInitialState(){
    return {
      student:'',mode:'practice',seed:0,selectedWorlds:[1,2,3,4],worldIndex:0,worldProgress:0,
      completedWorlds:[],score:0,lockedScore:0,hull:CONFIG.hullMax,integrity:0,integrityLog:[],
      streak:0,maxStreak:0,hints:0,answers:[],questionSerial:0,normalResolved:0,
      startedAt:null,endedAt:null,completed:false,disqualified:false,phase:'boot',phaseBeforePause:'flight',pausedAt:0,
      anomalyUsed:{},bossAttempts:{},grading:null,space:null,
      stats:{
        dataCaptured:0,dataLost:0,minesDestroyed:0,minesHit:0,scrapDestroyed:0,scrapHit:0,
        enemiesDestroyed:0,enemyShotsDodged:0,bossesDestroyed:0,anomaliesSolved:0,anomaliesFailed:0,
        waveChecksCorrect:0,waveChecksFailed:0,finalLivesValidated:0,finalLifeFailures:0,
        normalCorrect:0,normalFailed:0,totalDamage:0,emergencyResets:0,shotsFired:0
      }
    };
  }

  function init(){
    FCScorm.init();
    const scormName=FCScorm.getStudentName();
    if(scormName)els.name.value=scormName;
    bind();
    updateTopicSummary();
    resizeAll();
    renderHull();
    animate(performance.now());
    exposeDebugApi();
  }

  function bind(){
    els.launch.addEventListener('click',launchGame);
    els.how.addEventListener('click',showHow);
    els.chooseTopics.addEventListener('click',openTopicSelector);
    els.sound.addEventListener('click',toggleSound);
    els.helpHud?.addEventListener('click',showHow);
    els.fire.addEventListener('pointerdown',event=>{event.preventDefault();firePulse();});
    els.canvas.addEventListener('pointerdown',event=>{if(state.phase==='flight'&&!els.drawer.hidden){return;}if(state.phase==='flight'){event.preventDefault();firePulse();}});
    els.hint.addEventListener('click',showHint);
    els.submit.addEventListener('click',submitAnswer);
    els.continue.addEventListener('click',continueAfterFeedback);
    els.finish.addEventListener('click',()=>confirmFinish(false));
    els.pause?.addEventListener('click',togglePause);
    els.teacher.addEventListener('click',()=>requestTeacherAccess('panel'));
    els.modalClose.addEventListener('click',()=>{if(!modalLocked)closeModal();});
    $('.modal-backdrop').addEventListener('click',()=>{if(!modalLocked)closeModal();});
    els.reenterFullscreen.addEventListener('click',reenterFullscreen);
    els.securityGateBtn.addEventListener('click',validateIntegrityUnlock);
    els.securityPasswordInput.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();validateIntegrityUnlock();}});

    $$('[data-panel]').forEach(button=>button.addEventListener('click',()=>openPanel(button.dataset.panel)));
    $$('[data-move]').forEach(button=>{
      const direction=button.dataset.move;
      const down=event=>{event.preventDefault();held[direction]=true;};
      const up=event=>{event.preventDefault();held[direction]=false;};
      button.addEventListener('pointerdown',down);
      button.addEventListener('pointerup',up);
      button.addEventListener('pointercancel',up);
      button.addEventListener('pointerleave',up);
    });

    document.addEventListener('keydown',onKeyDown,{passive:false,capture:true});
    document.addEventListener('keyup',onKeyUp,{passive:false,capture:true});
    window.addEventListener('resize',resizeAll);
    window.addEventListener('orientationchange',()=>setTimeout(resizeAll,220));
    window.visualViewport?.addEventListener('resize',()=>setTimeout(resizeAll,100));
    window.addEventListener('beforeunload',saveProgress);
    window.addEventListener('beforeprint',()=>{
      if(evaluationActive())integrityStrike('Intento de impresión o captura','El navegador abrió el flujo de impresión o guardado del contenido.');
    });
    window.addEventListener('blur',()=>{
      Object.keys(held).forEach(key=>held[key]=false);
      setTimeout(()=>{
        if(evaluationActive()&&!document.hidden&&!document.hasFocus())integrityStrike('Cambio de foco','La ventana del juego perdió el foco.');
      },SECURITY_CONFIG.blurDelayMs);
    });
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden&&evaluationActive())integrityStrike('Cambio de pestaña o minimización','La pestaña quedó oculta o la ventana fue minimizada.');
    });
    document.addEventListener('contextmenu',event=>{
      if(!evaluationActive())return;
      event.preventDefault();
      integrityStrike('Intento de clic derecho','Se intentó abrir el menú contextual dentro de la evaluación.');
    },{capture:true});
    document.addEventListener('pointerdown',event=>{
      if(!evaluationActive()||event.button!==2)return;
      event.preventDefault();event.stopPropagation();
      integrityStrike('Intento de clic derecho','Se detectó el botón secundario del dispositivo apuntador.');
    },{capture:true,passive:false});
    document.addEventListener('auxclick',event=>{
      if(!evaluationActive()||event.button!==2)return;
      event.preventDefault();event.stopPropagation();
      integrityStrike('Intento de clic derecho','Se intentó usar el botón secundario dentro de la misión.');
    },{capture:true});
    ['copy','cut','paste'].forEach(type=>document.addEventListener(type,event=>{
      if(!evaluationActive())return;
      event.preventDefault();
      const labels={copy:'Intento de copiar contenido',cut:'Intento de cortar contenido',paste:'Intento de pegar contenido'};
      integrityStrike(labels[type],'La acción fue bloqueada durante la evaluación.');
    },{capture:true}));
    document.addEventListener('dragstart',event=>{if(evaluationActive())event.preventDefault();},{capture:true});
    document.addEventListener('selectstart',event=>{if(evaluationActive())event.preventDefault();},{capture:true});
    window.addEventListener('popstate',()=>{
      if(!evaluationActive())return;
      try{history.pushState({pulso:true},'',location.href);}catch(_e){}
      integrityStrike('Intento de navegación','Se intentó abandonar la evaluación con los controles del navegador.');
    });
    document.addEventListener('fullscreenchange',handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange',handleFullscreenChange);
  }


  function evaluationActive(){
    // El control de integridad funciona durante toda misión iniciada, igual que
    // en Conquista Integral. No depende de que el usuario haya dejado marcado
    // Entrenamiento o Evaluación en la pantalla inicial.
    return !!state.startedAt&&!state.completed&&!state.disqualified&&!els.game.hidden;
  }

  function onKeyDown(event){
    if(evaluationActive()){
      const key=String(event.key||'').toLowerCase();
      const restricted=['F12','F5','Escape'].includes(event.key)
        ||((event.ctrlKey||event.metaKey)&&['c','x','s','p','u','a','w','r','v'].includes(key))
        ||(event.ctrlKey&&event.shiftKey&&['i','j','c','k','t','s'].includes(key))
        ||(event.altKey&&['arrowleft','arrowright'].includes(key));
      if(restricted){
        event.preventDefault();event.stopPropagation();
        const label=event.key==='Escape'?'Intento de salir con Escape':`Atajo restringido: ${[event.ctrlKey||event.metaKey?'Ctrl/⌘':'',event.shiftKey?'Shift':'',event.key].filter(Boolean).join('+')}`;
        integrityStrike(label,event.key==='Escape'?'Se presionó Escape durante la evaluación. La sesión debe permanecer en pantalla completa.':'El atajo fue bloqueado durante la evaluación.');
        return;
      }
      if(event.key==='PrintScreen'){
        event.preventDefault();
        try{navigator.clipboard?.writeText('');}catch(_e){}
        integrityStrike('Intento de captura de pantalla','Se detectó la tecla PrintScreen.');
        return;
      }
    }

    const target=event.target;
    const typing=target&&['INPUT','TEXTAREA'].includes(target.tagName);
    if(typing&&event.key!=='Enter')return;
    const key=event.key.toLowerCase();
    if(['arrowleft','a'].includes(key)){event.preventDefault();held.left=true;}
    if(['arrowright','d'].includes(key)){event.preventDefault();held.right=true;}
    if(['arrowup','w'].includes(key)){event.preventDefault();held.up=true;}
    if(['arrowdown','s'].includes(key)){event.preventDefault();held.down=true;}
    if(event.code==='Space'&&!typing){event.preventDefault();if(!event.repeat)firePulse();}
    if(event.key==='Enter'&&state.phase==='question')submitAnswer();
  }

  function onKeyUp(event){
    if(evaluationActive()&&event.key==='PrintScreen'){
      event.preventDefault();
      try{navigator.clipboard?.writeText('');}catch(_e){}
      integrityStrike('Intento de captura de pantalla','Se detectó la tecla de captura de pantalla.');
    }
    const key=event.key.toLowerCase();
    if(['arrowleft','a'].includes(key))held.left=false;
    if(['arrowright','d'].includes(key))held.right=false;
    if(['arrowup','w'].includes(key))held.up=false;
    if(['arrowdown','s'].includes(key))held.down=false;
  }

  function resizeCanvas(canvas){
    const rect=canvas.getBoundingClientRect();
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const width=Math.max(1,Math.round(rect.width*dpr));
    const height=Math.max(1,Math.round(rect.height*dpr));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
    canvas._dpr=dpr;
  }

  function resizeAll(){
    [els.bootCanvas,els.canvas,els.mini].forEach(resizeCanvas);
    if(!els.drawer.hidden)requestAnimationFrame(drawCurrentVisual);
  }

  function prepCanvas(canvas,context){
    const rect=canvas.getBoundingClientRect();
    const dpr=canvas._dpr||Math.min(window.devicePixelRatio||1,2);
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,rect.width,rect.height);
    return {w:rect.width,h:rect.height,dpr};
  }

  async function launchGame(){
    if(!globalThis.FCQuestions){toast('El banco de preguntas no está disponible.');return;}
    const student=els.name.value.trim()||FCScorm.getStudentName()||'Estudiante';
    const mode=document.querySelector('input[name="mode"]:checked')?.value||'practice';
    const selected=state.selectedWorlds.slice();
    if(selected.length<2||selected.length>4){toast('Selecciona entre 2 y 4 sectores.');return;}

    if(!integrityRulesAccepted){
      showModal('Reglas de integridad de la evaluación',`<div class="integrity-rule-panel"><p>Durante toda la misión se registran los intentos detectables de:</p><ul><li>salir de pantalla completa con Escape o controles del navegador;</li><li>capturar la pantalla con PrintScreen;</li><li>usar clic derecho;</li><li>cambiar de pestaña, minimizar o perder el foco;</li><li>copiar, cortar, pegar, imprimir, navegar o usar atajos restringidos.</li></ul><div class="integrity-rule-critical">AL QUINTO BLOQUEO EL QUIZ SE ANULA Y LA NOTA ENVIADA A BRIGHTSPACE QUEDA EN 0.00.</div><p>Cada bloqueo detiene la partida y solo puede ser levantado por el docente.</p></div>`,[
        {label:'VOLVER',action:closeModal},
        {label:'ENTENDIDO · INICIAR',primary:true,action:()=>{integrityRulesAccepted=true;modalLocked=false;closeModal();launchGame();}}
      ],true);
      modalLocked=false;
      els.modalClose.hidden=false;
      return;
    }

    const fullscreenAvailable=!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
    const fullscreenOk=await requestFullscreen();
    if(fullscreenAvailable&&!fullscreenOk){
      showModal('Pantalla completa obligatoria',`<p>La evaluación no puede comenzar sin pantalla completa.</p><p>Autoriza el permiso del navegador y vuelve a pulsar <strong>INICIAR MISIÓN</strong>.</p>`,[{label:'ENTENDIDO',primary:true,action:closeModal}],true);
      modalLocked=false;els.modalClose.hidden=false;
      return;
    }

    state=createInitialState();
    securityPaused=false;securityLastAt=0;securityIgnoreUntil=0;
    els.securityGate.hidden=true;els.fullscreenGate.hidden=true;document.documentElement.classList.remove('integrity-alarm-active');
    state.student=student;
    state.mode=mode;
    state.selectedWorlds=selected;
    state.seed=(Date.now()^Math.floor(Math.random()*0x7fffffff))>>>0;
    state.startedAt=new Date();
    state.phase='flight';
    gameRng=FCQuestions.helpers.mulberry32(state.seed^0x51ACE);
    buildMission();

    // Inicializa el espacio ANTES de mostrar el Canvas. De este modo el primer
    // requestAnimationFrame nunca intenta dibujar un estado espacial nulo.
    startWorld(0);

    document.body.classList.add('playing','immersive');
    els.boot.hidden=true;
    els.game.hidden=false;
    reportDownloaded=false;
    try{history.pushState({pulso:true},'',location.href);}catch(_e){}

    resizeAll();
    requestAnimationFrame(()=>resizeAll());
    setTimeout(()=>{resizeAll();ensureMissionRunning();},180);
    setTimeout(()=>{resizeAll();ensureMissionRunning();},520);
    setTimeout(ensureMissionRunning,1200);

    // El bloqueo de orientación es opcional y no debe detener el arranque.
    try{
      const lockPromise=screen.orientation?.lock?.('landscape');
      if(lockPromise?.catch)lockPromise.catch(()=>{});
    }catch(_e){}

    saveProgress();
    beep(360,.08,'sine');
  }

  function ensureMissionRunning(){
    if(!state.startedAt||state.completed||els.game.hidden)return;
    if(!state.space){
      initSpace('field');
      state.phase='flight';
    }
    if(state.space.stage==='field'&&state.phase!=='question'&&state.phase!=='feedback'&&state.phase!=='paused'){
      state.phase='flight';
      const questions=state.space.objects.filter(object=>object.kind==='data').length;
      const hazards=state.space.objects.filter(object=>object.kind==='mine'||object.kind==='scrap').length;
      if(questions<5){
        for(let i=questions;i<5;i++)spawnFieldObject('data',{x:.12+i*.18,y:.08-i*.08,speed:.11+i*.006,drift:(i%2?1:-1)*.012});
      }
      if(hazards<7){
        for(let i=hazards;i<7;i++)spawnFieldObject(i%3===0?'mine':'scrap',{x:.09+(i%6)*.15,y:-.02-i*.065,speed:.16+i*.004,drift:(i%2?-.01:.01)});
      }
    }
    resizeAll();
  }

  function buildMission(){
    const normal=FCQuestions.build(state.seed);
    const anomalies=FCQuestions.buildAnomalies(state.seed);
    const bosses=FCQuestions.buildBosses(state.seed);
    const combatChecks=FCQuestions.buildCombatChecks(state.seed);
    const finalChallenges=FCQuestions.buildFinalChallenges(state.seed);
    const rng=FCQuestions.helpers.mulberry32(state.seed^0xCA1C);
    missionPools={normal:{},anomaly:{},boss:{},bossCursor:{},combatChecks:{},combatCheckCursor:{},finalBoss:[],finalBossCursor:0,finalLives:[],finalLifeCursor:0};

    for(const world of state.selectedWorlds){
      const selected=balancedDifficultySelection(normal.filter(q=>q.world===world),CONFIG.questionsPerWorld,rng);
      missionPools.normal[world]=spreadCorrectAnswerPositions(expandQuestionPool(selected,CONFIG.questionsPerWorld,rng).map((q,index)=>annotateQuestion(q,'normal',world,index)),rng);
      missionPools.anomaly[world]=spreadCorrectAnswerPositions(shuffleCopy(anomalies.filter(q=>q.world===world),rng).map((q,index)=>annotateQuestion(q,'anomaly',world,index)),rng);
      missionPools.boss[world]=spreadCorrectAnswerPositions(shuffleCopy(bosses.filter(q=>q.world===world),rng).map((q,index)=>annotateQuestion(q,'boss',world,index)),rng);
      missionPools.bossCursor[world]=0;
      missionPools.combatChecks[world]=spreadCorrectAnswerPositions(shuffleCopy(combatChecks.filter(q=>q.world===world),rng).map((q,index)=>annotateQuestion(q,'waveCheckpoint',world,index)),rng);
      missionPools.combatCheckCursor[world]=0;
    }
    missionPools.finalBoss=spreadCorrectAnswerPositions(shuffleCopy(bosses.filter(q=>state.selectedWorlds.includes(q.world)),rng)
      .map((q,index)=>annotateQuestion(q,'finalBoss',q.world,index)),rng);
    missionPools.finalLives=spreadCorrectAnswerPositions(shuffleCopy(finalChallenges.filter(q=>state.selectedWorlds.includes(q.world)),rng)
      .map((q,index)=>annotateQuestion(q,'finalBossLife',q.world,index)),rng);

    const worldCount=state.selectedWorlds.length;
    const worldValue=5/worldCount;
    state.grading={
      worldCount,
      worldValue,
      normalValue:(worldValue*.80)/CONFIG.questionsPerWorld,
      worldBossValue:worldValue*.15,
      finalBossValue:worldValue*.05,
      normalShare:.80,
      worldBossShare:.15,
      finalBossShare:.05
    };
    state.lockedScore=clamp(Number(state.lockedScore||0),0,5);
    state.score=clamp(Number(state.score||0),state.lockedScore,currentScoreCeiling());
  }

  function progressiveTake(pool,count,rng){
    const groups=new Map();
    pool.forEach(q=>{const key=q.difficulty||1;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);});
    const ordered=[];
    Array.from(groups.keys()).sort((a,b)=>a-b).forEach(key=>ordered.push(...shuffleCopy(groups.get(key),rng)));
    return ordered.slice(0,count).map(deepClone);
  }

  function shuffleByDifficulty(pool,rng){
    const groups=new Map();
    pool.forEach(q=>{const key=q.difficulty||1;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);});
    const output=[];
    Array.from(groups.keys()).sort((a,b)=>a-b).forEach(key=>output.push(...shuffleCopy(groups.get(key),rng)));
    return output;
  }

  function balancedDifficultySelection(pool,count,rng){
    const groups=new Map();
    pool.forEach(q=>{const key=Number(q.difficulty||1);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(q);});
    const keys=Array.from(groups.keys()).sort((a,b)=>a-b);
    if(!keys.length)return [];
    const chosen=[];
    let remaining=count;
    keys.forEach((key,index)=>{
      const groupsLeft=keys.length-index;
      const quota=Math.max(1,Math.ceil(remaining/groupsLeft));
      const candidates=shuffleCopy(groups.get(key),rng);
      chosen.push(...candidates.slice(0,Math.min(quota,candidates.length)));
      remaining=count-chosen.length;
    });
    if(chosen.length<count){
      const used=new Set(chosen.map(q=>q.id));
      chosen.push(...shuffleCopy(pool.filter(q=>!used.has(q.id)),rng).slice(0,count-chosen.length));
    }
    return shuffleByDifficulty(chosen.slice(0,count),rng);
  }

  function expandQuestionPool(basePool,count,rng){
    const source=basePool.length?basePool:[];
    if(!source.length)return [];
    const expanded=[];
    let cycle=0;
    while(expanded.length<count){
      const pass=shuffleCopy(source,rng).map(item=>{
        const q=deepClone(item);
        q.cloneCycle=cycle;
        return rerollRomanQuestion(q,rng);
      });
      expanded.push(...pass);
      cycle++;
    }
    return expanded.slice(0,count);
  }

  function romanLabel(indices){
    const symbols=['I','II','III','IV'];
    const values=indices.map(index=>symbols[index]);
    if(values.length===4)return 'Todas';
    if(values.length===0)return 'Ninguna';
    if(values.length===1)return values[0];
    return `${values.slice(0,-1).join(', ')} y ${values.at(-1)}`;
  }

  function romanCorrectIndices(label){
    const clean=String(label||'').trim();
    if(clean==='Todas')return [0,1,2,3];
    if(clean==='Ninguna')return [];
    const symbols=['I','II','III','IV'];
    return symbols.map((symbol,index)=>clean.split(/\s*(?:,|y)\s*/).includes(symbol)?index:-1).filter(index=>index>=0);
  }

  function rerollRomanQuestion(question,rng){
    if(question.type!=='roman'||!Array.isArray(question.options))return question;
    const items=Array.from(String(question.prompt).matchAll(/<li>([\s\S]*?)<\/li>/g)).map(match=>match[1]);
    if(items.length!==4)return question;
    const truths=Array.isArray(question.romanTruths)&&question.romanTruths.length===4
      ? question.romanTruths.map(Boolean)
      : items.map((_html,index)=>romanCorrectIndices(question.options[question.answer]?.html||'').includes(index));
    const entries=items.map((html,index)=>({html,truth:truths[index]}));
    const shuffled=FCQuestions.helpers.shuffle(entries,rng);
    const correct=romanLabel(shuffled.map((entry,index)=>entry.truth?index:-1).filter(index=>index>=0));
    const candidates=['I','II','III','IV','I y II','I y III','I y IV','II y III','II y IV','III y IV','I, II y III','I, II y IV','I, III y IV','II, III y IV','Todas','Ninguna'].filter(label=>label!==correct);
    const labels=FCQuestions.helpers.shuffle([correct,...FCQuestions.helpers.shuffle(candidates,rng).slice(0,5)],rng);
    question.prompt=String(question.prompt).replace(/<ol class="roman-list" type="I">[\s\S]*?<\/ol>/,`<ol class="roman-list" type="I">${shuffled.map(entry=>`<li>${entry.html}</li>`).join('')}</ol>`);
    question.romanTruths=shuffled.map(entry=>entry.truth);
    question.options=labels.map((html,index)=>({letter:String.fromCharCode(65+index),html,value:index}));
    question.answer=labels.indexOf(correct);
    question.explanation=`Las afirmaciones correctas son ${correct}. Cada enunciado fue verificado de manera independiente.`;
    return question;
  }

  function shuffleCopy(array,rng){return FCQuestions.helpers.shuffle(array.map(deepClone),rng);}
  function deepClone(value){return JSON.parse(JSON.stringify(value));}
  function annotateQuestion(question,event,world,index){
    question.sourceId=question.id;
    question.id=`${event.toUpperCase()}-W${world}-${String(index+1).padStart(2,'0')}-${question.id}`;
    question.event=event;
    question.world=world;
    return question;
  }

  function spreadCorrectAnswerPositions(pool,rng){
    let previous=-1;
    for(const question of pool){
      if(!Array.isArray(question.options)||question.options.length<2||!Number.isInteger(question.answer))continue;
      if(question.answer===previous){
        const size=question.options.length;
        const shift=1+Math.floor(rng()*(size-1));
        question.options=question.options.slice(shift).concat(question.options.slice(0,shift));
        question.answer=(question.answer-shift+size)%size;
        question.options.forEach((option,index)=>{option.letter=String.fromCharCode(65+index);option.value=index;});
      }
      previous=question.answer;
    }
    return pool;
  }

  function startWorld(index){
    if(state.completed)return;
    state.worldIndex=index;
    state.worldProgress=0;
    state.phase='flight';
    const world=currentWorldId();
    state.anomalyUsed[world]=0;
    initSpace('field');
    buildWorldLadder();
    updateHUD(performance.now());
    showEvent(`${String(index+1).padStart(2,'0')} · ${worldMeta(world).title.toUpperCase()}`,'good',1700);
    beep(430+index*70,.12,'triangle');
  }

  function initSpace(stage){
    const now=performance.now();
    const stars=Array.from({length:115},()=>({x:gameRng(),y:gameRng(),z:.2+gameRng()*.8,speed:.02+gameRng()*.13,size:.5+gameRng()*1.8}));
    state.space={
      stage,
      player:{x:.5,y:.82,vx:0,vy:0,tilt:0},
      stars,celestials:createCelestials(),objects:[],projectiles:[],enemyProjectiles:[],enemies:[],explosions:[],boss:null,
      nextDataAt:now+520,nextHazardAt:now+240,nextAnomalyAt:now+CONFIG.anomalySpawnMin+gameRng()*(CONFIG.anomalySpawnMax-CONFIG.anomalySpawnMin),
      nextFireAt:0,invulnerableUntil:0,flashUntil:0,transitionAt:0,transitionTarget:null,
      route:0,questionCursor:0,worldStartedAt:now,waveCleared:false,worldBossCleared:false,finalForm:0
    };
    if(stage==='field'){
      for(let i=0;i<5;i++)spawnFieldObject('data',{x:.12+i*.18,y:.05-i*.09,speed:.105+i*.007,drift:(i%2?1:-1)*.011});
      for(let i=0;i<7;i++)spawnFieldObject(i%3===0?'mine':'scrap',{x:.08+(i%6)*.16,y:-.06-i*.07,speed:.16+i*.006,drift:(i%2?-.012:.012)});
    }
  }

  function createCelestials(){
    const palette=['#20e3ff','#b7ff3c','#ff4fd8','#7f6bff'];
    return Array.from({length:6},(_,index)=>({
      x:.08+gameRng()*.84,
      y:.05+gameRng()*.55,
      r:.018+gameRng()*.055,
      depth:.2+gameRng()*.65,
      drift:(gameRng()-.5)*.004,
      phase:gameRng()*TAU,
      rings:index%3===0,
      color:palette[(currentWorldId()+index-1)%palette.length]
    }));
  }

  function currentWorldId(){return state.selectedWorlds[state.worldIndex]||state.selectedWorlds.at(-1)||1;}
  function worldMeta(id=currentWorldId()){return FCQuestions.catalog.find(item=>item.id===id)||FCQuestions.catalog[0];}

  function buildWorldLadder(){
    els.worldLadder.innerHTML=state.selectedWorlds.map((world,index)=>{
      const done=state.completedWorlds.includes(world);
      const active=index===state.worldIndex&&!state.completed;
      const locked=index>state.worldIndex;
      return `<button class="world-node ${done?'done':''} ${active?'active':''} ${locked?'locked':''}" type="button" title="${escapeHtml(worldMeta(world).title)}">${String(index+1).padStart(2,'0')}</button>`;
    }).join('');
  }

  function updateSpace(dt,now,w,h){
    if(!state.space||state.completed)return;
    updateStars(dt);
    if(state.phase==='paused'||state.phase==='question'||state.phase==='feedback'||state.phase==='finished')return;
    if(state.space.stage==='transition'){updateTransition(now);return;}

    updatePlayer(dt);
    updateProjectiles(dt,now,w,h);
    updateEnemyProjectiles(dt,now,w,h);
    updateExplosions(dt);

    if(state.space.stage==='field')updateField(dt,now,w,h);
    else if(state.space.stage==='wave')updateEnemyWave(dt,now,w,h);
    else if(state.space.stage==='worldBoss'||state.space.stage==='finalBoss')updateBoss(dt,now,w,h);
  }

  function updateStars(dt){
    const speed=state.space?.stage==='transition' ? .9 : .15;
    for(const star of state.space.stars){
      star.y+=star.speed*dt*speed;
      if(star.y>1.05){star.y=-.03;star.x=gameRng();}
    }
  }

  function updatePlayer(dt){
    const player=state.space.player;
    const accel=1.55;
    if(held.left)player.vx-=accel*dt;
    if(held.right)player.vx+=accel*dt;
    if(held.up)player.vy-=accel*dt;
    if(held.down)player.vy+=accel*dt;
    const damping=Math.pow(.0008,dt);
    player.vx*=damping;
    player.vy*=damping;
    player.vx=clamp(player.vx,-.58,.58);
    player.vy=clamp(player.vy,-.58,.58);
    player.x=clamp(player.x+player.vx*dt,.055,.945);
    player.y=clamp(player.y+player.vy*dt,.18,.91);
    player.tilt=lerp(player.tilt,clamp(player.vx*1.9,-.55,.55),Math.min(1,dt*7));
  }

  function updateField(dt,now,w,h){
    const space=state.space;
    if(state.worldProgress>=CONFIG.questionsPerWorld){
      if(!space.transitionAt)space.transitionAt=now+900;
      if(now>=space.transitionAt)beginEnemyWave();
      return;
    }

    const dataCount=space.objects.filter(object=>object.kind==='data').length;
    if(now>=space.nextDataAt&&dataCount<CONFIG.maxQuestionAsteroids){
      spawnQuestionFormation();
      space.nextDataAt=now+CONFIG.dataSpawnMin+gameRng()*(CONFIG.dataSpawnMax-CONFIG.dataSpawnMin);
    }

    const hazardCount=space.objects.filter(object=>object.kind==='mine'||object.kind==='scrap').length;
    if(now>=space.nextHazardAt&&hazardCount<CONFIG.maxHazards){
      spawnHazardFormation();
      space.nextHazardAt=now+CONFIG.hazardSpawnMin+gameRng()*(CONFIG.hazardSpawnMax-CONFIG.hazardSpawnMin);
    }

    const world=currentWorldId();
    const activeAstros=space.objects.filter(object=>object.kind==='anomaly').length;
    if(state.worldProgress>=1&&state.worldProgress<CONFIG.questionsPerWorld&&activeAstros<CONFIG.maxActiveAstros&&now>=space.nextAnomalyAt){
      spawnFieldObject('anomaly',{x:.13+gameRng()*.74,y:-.12});
      space.nextAnomalyAt=now+CONFIG.anomalySpawnMin+gameRng()*(CONFIG.anomalySpawnMax-CONFIG.anomalySpawnMin);
    }

    for(const celestial of space.celestials||[]){
      celestial.x+=celestial.drift*dt;
      celestial.phase+=dt*.25;
      if(celestial.x<-.08)celestial.x=1.08;
      if(celestial.x>1.08)celestial.x=-.08;
    }

    for(const object of space.objects){
      object.y+=object.speed*dt*CONFIG.fieldSpeed;
      object.x+=object.drift*dt;
      object.rotation+=object.spin*dt;
      object.phase+=dt;
      if(object.x<object.r||object.x>1-object.r)object.drift*=-1;
      if(object.y>1.16)object.dead=true;
    }

    for(const object of space.objects){
      if(object.dead||object.challengeActive)continue;
      if(collidesNormalized(space.player,.027,object,object.r,w,h)){
        if(object.kind==='data'){captureDataObject(object);break;}
        if(object.kind==='anomaly'){captureAnomaly(object);break;}
        if(object.kind==='mine'){
          object.dead=true;state.stats.minesHit++;addExplosion(object.x,object.y,object.r,'danger');damagePlayer(1,'asteroide inestable');applyScore(-.02,'IMPACTO −0.02',object.x,object.y,'bad');
        }else{
          object.dead=true;state.stats.scrapHit++;addExplosion(object.x,object.y,object.r,'scrap');damagePlayer(.5,'fragmento orbital');applyScore(-.01,'FRAGMENTO −0.01',object.x,object.y,'bad');
        }
      }
    }

    const before=space.objects.length;
    for(const object of space.objects){
      if(object.dead&&object.y>1&&object.kind==='data')state.stats.dataLost++;
    }
    space.objects=space.objects.filter(object=>!object.dead);
    if(before!==space.objects.length)saveProgress();
  }

  function spawnQuestionFormation(){
    const active=state.space.objects.filter(object=>object.kind==='data').length;
    const available=Math.max(0,CONFIG.maxQuestionAsteroids-active);
    if(!available)return;
    const roll=gameRng();
    if(roll<.34){
      const lanes=7;
      const gap=Math.floor(gameRng()*lanes);
      let spawned=0;
      for(let lane=0;lane<lanes && spawned<available;lane++){
        if(lane===gap)continue;
        spawnFieldObject('data',{x:.08+lane*(.84/(lanes-1)),y:-.08-Math.abs(lane-gap)*.03,speed:.12+gameRng()*.025,drift:(lane-gap)*.002});
        spawned++;
      }
    }else if(roll<.67){
      const amount=Math.min(available,3+Math.floor(gameRng()*3));
      const dir=gameRng()<.5?-1:1;
      const start=dir>0?.15:.85;
      for(let i=0;i<amount;i++)spawnFieldObject('data',{x:clamp(start+dir*i*.12,.07,.93),y:-.08-i*.07,speed:.125+gameRng()*.025,drift:-dir*.012});
    }else{
      const amount=Math.min(available,3+Math.floor(gameRng()*4));
      const center=.16+gameRng()*.68;
      for(let i=0;i<amount;i++){
        spawnFieldObject('data',{x:clamp(center+(gameRng()-.5)*.24,.07,.93),y:-.08-i*.06,speed:.13+gameRng()*.03,drift:(gameRng()-.5)*.03});
      }
    }
  }

  function spawnHazardFormation(){
    const roll=gameRng();
    if(roll<.34){
      // Muro con un corredor visible: obliga a leer la trayectoria y maniobrar.
      const lanes=7;
      const gap=Math.floor(gameRng()*lanes);
      for(let lane=0;lane<lanes;lane++){
        if(lane===gap||Math.abs(lane-gap)===1&&gameRng()<.34)continue;
        spawnFieldObject(gameRng()<.35?'mine':'scrap',{x:.08+lane*(.84/(lanes-1)),y:-.08-Math.abs(lane-gap)*.012,speed:.18+gameRng()*.045,drift:0});
      }
    }else if(roll<.68){
      // Diagonal móvil.
      const dir=gameRng()<.5?-1:1;
      const amount=3+Math.floor(gameRng()*3);
      const start=dir>0?.14:.86;
      for(let i=0;i<amount;i++)spawnFieldObject(i%3===0?'mine':'scrap',{x:clamp(start+dir*i*.13,.07,.93),y:-.08-i*.07,speed:.19+i*.006,drift:-dir*.012});
    }else{
      // Racimo irregular con huecos suficientes para esquivar.
      const amount=2+Math.floor(gameRng()*3);
      const center=.16+gameRng()*.68;
      for(let i=0;i<amount;i++)spawnFieldObject(gameRng()<.42?'mine':'scrap',{x:clamp(center+(gameRng()-.5)*.22,.07,.93),y:-.08-i*.06,speed:.2+gameRng()*.055,drift:(gameRng()-.5)*.04});
    }
  }

  function spawnFieldObject(kind,overrides={}){
    const world=currentWorldId();
    const astroIndex=kind==='anomaly'?Number(state.space?.anomalySpawnSerial||0):Number(state.anomalyUsed[world]||0);
    if(kind==='anomaly'&&state.space)state.space.anomalySpawnSerial=astroIndex+1;
    const base={uid:`OBJ-${Date.now()}-${Math.floor(gameRng()*1e7)}`,kind,x:.08+gameRng()*.84,y:-.09,rotation:gameRng()*TAU,phase:gameRng()*TAU,drift:(gameRng()-.5)*.055,spin:(gameRng()-.5)*2.2,dead:false,world,challengeActive:false};
    if(kind==='data')Object.assign(base,{r:.036+gameRng()*.007,speed:.135+gameRng()*.028,hp:999,label:world<=2?'d/dx':'∫'});
    if(kind==='mine')Object.assign(base,{r:.03+gameRng()*.013,speed:.20+gameRng()*.075,hp:2,label:'ERROR'});
    if(kind==='scrap')Object.assign(base,{r:.024+gameRng()*.018,speed:.18+gameRng()*.08,hp:1,label:'RIESGO',vertices:7+Math.floor(gameRng()*4)});
    if(kind==='anomaly'){const label=anomalyLabel(world,astroIndex);Object.assign(base,{r:.056+gameRng()*.006,speed:.088,drift:(gameRng()-.5)*.018,hp:999,label,glow:1,astroIndex,color:anomalyColor(label,astroIndex),alertTier:0});}
    Object.assign(base,overrides);
    state.space.objects.push(base);
  }

  function anomalyLabel(world,index=0){
    const labels={
      1:['NEWTON','EULER'],
      2:['LEIBNIZ','LAGRANGE'],
      3:['CAVALIERI','BERNOULLI'],
      4:['TABULAR','HEAVISIDE']
    };
    const pool=labels[world]||['CÁLCULO'];
    return pool[index%pool.length];
  }

  function anomalyColor(label,index=0){
    const colors={
      NEWTON:'#36f1ff',EULER:'#b7ff3c',LEIBNIZ:'#ff5ad9',LAGRANGE:'#9c7cff',
      CAVALIERI:'#ffca3a',BERNOULLI:'#ff7b42',TABULAR:'#54f0b4',HEAVISIDE:'#ff6f91'
    };
    const palette=['#36f1ff','#b7ff3c','#ff5ad9','#9c7cff','#ffca3a','#ff7b42','#54f0b4','#ff6f91'];
    return colors[label]||palette[index%palette.length];
  }

  function directionName(dx,dy){
    const horizontal=Math.abs(dx)>.12?(dx>0?'DERECHA':'IZQUIERDA'):'';
    const vertical=Math.abs(dy)>.12?(dy>0?'ABAJO':'ARRIBA'):'';
    return [vertical,horizontal].filter(Boolean).join('–')||'MUY CERCA';
  }

  function captureDataObject(object){
    if(state.phase!=='flight'||state.worldProgress>=CONFIG.questionsPerWorld||object.challengeActive)return;
    object.challengeActive=true;
    object.speed=0;object.drift=0;object.spin=0;
    state.stats.dataCaptured++;
    showEvent('COLISIÓN CON ASTEROIDE DE PREGUNTA','good',900);
    beep(720,.08,'triangle');
    const pool=missionPools.normal[currentWorldId()];
    const cursor=state.space.questionCursor||0;
    const q=pool[cursor%pool.length];
    state.space.questionCursor=cursor+1;
    openChallenge(q,'normal',{
      reward:state.grading.normalValue,
      penalty:state.grading.normalValue*.5,
      cover:1,
      target:{uid:object.uid,x:object.x,y:object.y,r:object.r,label:object.label,kind:'data'}
    });
  }

  function captureAnomaly(object){
    if(state.phase!=='flight'||object.challengeActive)return;
    const world=currentWorldId();
    const used=Number(state.anomalyUsed[world]||0);
    state.anomalyUsed[world]=used+1;
    object.challengeActive=true;
    object.speed=0;object.drift=0;object.spin=0;
    const pool=missionPools.anomaly[world];
    const q=pool[used%pool.length];
    const cover=3;
    showEvent(`ASTRO ${object.label} · BONO EQUIVALENTE A 3 ASTEROIDES`,'good',1400);
    beep(920,.13,'triangle');
    openChallenge(q,'anomaly',{
      reward:state.grading.normalValue*3,
      penalty:state.grading.normalValue,
      cover,
      target:{uid:object.uid,x:object.x,y:object.y,r:object.r,label:object.label,kind:'anomaly'}
    });
  }

  function beginEnemyWave(){
    if(state.completed||state.space.stage!=='field')return;
    const space=state.space;
    space.stage='wave';
    space.transitionAt=0;
    space.objects=[];
    space.enemyProjectiles=[];
    const count=8+state.worldIndex*2;
    space.waveInitialCount=count;
    space.waveDestroyedCount=0;
    space.waveCheckpointPassed=false;
    space.waveCheckpointPending=false;
    space.waveCheckpointAttempts=0;
    for(let i=0;i<count;i++)spawnEnemy(i,count);
    showEvent(`ESCUADRA DE ${count} INTERCEPTORES ENTRANTE`,'danger',1600);
    beep(150,.22,'sawtooth');
    updateHUD(performance.now());
  }

  function spawnEnemy(index,total){
    const world=currentWorldId();
    const columns=Math.min(7,total);
    const row=Math.floor(index/columns);
    const col=index%columns;
    const rowCount=Math.ceil(total/columns);
    const spacing=.76/Math.max(1,columns-1);
    const baseX=columns===1?.5:.12+col*spacing;
    const baseY=.13+row*.105+(rowCount>1&&col%2?.025:0);
    state.space.enemies.push({
      id:`E-${world}-${index}-${Date.now()}-${Math.floor(gameRng()*1e5)}`,
      kind:['broker','cartel','arbitrage','oracle'][world-1]||'broker',
      x:baseX,y:baseY,baseX,baseY,
      r:.031+(world-1)*.002,hp:2+(world>=3?1:0),maxHp:2+(world>=3?1:0),
      phase:gameRng()*TAU,frequency:.7+gameRng()*.55,amplitude:.025+gameRng()*.04,
      nextShot:performance.now()+700+gameRng()*1200,dead:false
    });
  }

  function triggerWaveCheckpointQuestion(){
    const space=state.space;
    if(!space||space.stage!=='wave'||space.waveCheckpointPassed||space.waveCheckpointPending||state.phase!=='flight')return;
    const threshold=Math.ceil((space.waveInitialCount||space.enemies.length)/2);
    if((space.waveDestroyedCount||0)<threshold)return;
    space.waveCheckpointPending=true;
    space.waveCheckpointAttempts=(space.waveCheckpointAttempts||0)+1;
    const world=currentWorldId();
    const pool=missionPools.combatChecks[world]||[];
    const cursor=missionPools.combatCheckCursor[world]||0;
    missionPools.combatCheckCursor[world]=cursor+1;
    const q=deepClone(pool[cursor%pool.length]);
    q.id=`WAVE-CHECK-${world}-${cursor+1}-${q.sourceId||q.id}`;
    showEvent('50 % DE LA ESCUADRA DESTRUIDA · CONTROL MATEMÁTICO','danger',1500);
    openChallenge(q,'waveCheckpoint',{
      reward:state.grading.normalValue*2,
      penalty:state.grading.normalValue,
      cover:0,
      waveDestroyed:space.waveDestroyedCount,
      waveThreshold:threshold
    });
  }

  function respawnWaveDestroyedEnemies(){
    const space=state.space;
    if(!space)return;
    const count=Math.max(1,Number(space.waveDestroyedCount||0));
    const current=space.enemies.length;
    for(let i=0;i<count;i++)spawnEnemy(current+i,current+count);
    space.waveDestroyedCount=0;
    space.waveCheckpointPassed=false;
    space.waveCheckpointPending=false;
    space.enemyProjectiles=[];
    showEvent(`${count} INTERCEPTORES RECONSTRUIDOS POR ERROR MATEMÁTICO`,'danger',1800);
  }

  function updateEnemyWave(dt,now,w,h){
    const space=state.space;
    for(const enemy of space.enemies){
      enemy.phase+=dt*enemy.frequency;
      enemy.x=clamp(enemy.baseX+Math.sin(enemy.phase)*enemy.amplitude,.06,.94);
      enemy.y=enemy.baseY+Math.cos(enemy.phase*.7)*.018;
      if(now>=enemy.nextShot){spawnEnemyShot(enemy,false);enemy.nextShot=now+900+gameRng()*1050;}
      if(collidesNormalized(space.player,.03,enemy,enemy.r,w,h)){
        enemy.dead=true;space.waveDestroyedCount=(space.waveDestroyedCount||0)+1;addExplosion(enemy.x,enemy.y,enemy.r,'danger');damagePlayer(1,'colisión con interceptor');
      }
    }
    space.enemies=space.enemies.filter(enemy=>!enemy.dead);
    triggerWaveCheckpointQuestion();
    if(!space.enemies.length&&space.waveCheckpointPassed){
      if(!space.waveCleared){space.waveCleared=true;space.transitionAt=now+1050;showEvent('ESCUADRA DESMANTELADA','good',1000);beep(620,.12,'triangle');}
      if(now>=space.transitionAt)beginWorldBoss();
    }
  }

  function spawnEnemyShot(source,bossShot){
    const player=state.space.player;
    const dx=player.x-source.x,dy=player.y-source.y;
    const length=Math.hypot(dx,dy)||1;
    const speed=bossShot?.43:.32;
    const count=bossShot&&source.pattern==='spread'?3:1;
    for(let i=0;i<count;i++){
      const offset=count===1?0:(i-1)*.08;
      state.space.enemyProjectiles.push({x:source.x,y:source.y+(source.r||.04)*.65,vx:dx/length*speed+offset,vy:dy/length*speed,r:bossShot?.008:.006,damage:bossShot?.75:.5,life:4,kind:bossShot?'boss':'enemy',dead:false});
    }
  }

  function guardianLayout(count){
    const layouts={
      1:[[.50,.24]],
      2:[[.34,.23],[.66,.23]],
      3:[[.23,.22],[.50,.27],[.77,.22]],
      4:[[.16,.22],[.39,.27],[.61,.27],[.84,.22]]
    };
    return layouts[count]||layouts[1];
  }

  function syncBossAggregate(boss){
    if(!boss?.members)return boss;
    boss.hp=boss.members.reduce((sum,member)=>sum+Math.max(0,member.hp),0);
    boss.maxHp=boss.members.reduce((sum,member)=>sum+member.maxHp,0);
    boss.dead=boss.members.every(member=>member.dead||member.hp<=0);
    boss.livingCount=boss.members.filter(member=>!member.dead&&member.hp>0).length;
    return boss;
  }

  function beginWorldBoss(){
    if(state.completed)return;
    const world=currentWorldId();
    const names={1:'TITÁN POTENCIAL',2:'HIDRAS GEMELAS',3:'TRÍADA ANTIDERIVADA',4:'CUADRIGA DE INTEGRACIÓN'};
    const models=['ledger','parabola','harmonic','oracle'];
    const count=world;
    const layout=guardianLayout(count);
    const totalHp=CONFIG.worldBossBaseHp+world*4;
    const hpPerGuardian=Math.ceil(totalHp/count);
    const members=layout.map(([baseX,baseY],index)=>({
      id:`GUARDIAN-${world}-${index+1}`,
      x:baseX,y:baseY,baseX,baseY,
      r:Math.max(.052,.082-count*.006),
      hp:hpPerGuardian,maxHp:hpPerGuardian,
      vx:(index%2?1:-1)*(.025+.006*world),phase:index*1.7,
      model:models[world-1],variant:index,dead:false,
      pattern:world>=3?'spread':'single'
    }));
    state.space.stage='worldBoss';
    state.space.enemyProjectiles=[];
    state.space.enemies=[];
    state.space.boss={
      kind:'world',model:models[world-1],name:names[world],count,members,
      x:.5,y:.24,r:.082,hp:hpPerGuardian*count,maxHp:hpPerGuardian*count,
      vx:.12+.025*world,phase:0,shielded:true,challengePending:true,challengeAt:performance.now()+650,
      nextShot:performance.now()+1800,pattern:world>=3?'spread':'single',dead:false,livingCount:count
    };
    state.space.waveCleared=false;
    showEvent(`${names[world]} · ${count} GUARDIÁN${count>1?'ES':''} · ESCUDO MATEMÁTICO`,'danger',1700);
    updateBossHud();
  }

  function beginFinalBoss(){
    state.phase='flight';
    state.space.stage='finalBoss';
    state.space.objects=[];
    state.space.enemies=[];
    state.space.enemyProjectiles=[];
    state.space.finalMaxLives=4;
    state.space.finalLives=4;
    state.space.finalRound=1;
    state.space.finalDefeatPending=false;
    spawnFinalBossRound();
    showEvent('GUARDIÁN FINAL · 4 VIDAS MATEMÁTICAS','danger',1900);
    beep(95,.35,'sawtooth');
    updateBossHud();
  }

  function spawnFinalBossRound(){
    const space=state.space;
    const round=clamp(Number(space.finalRound||1),1,4);
    const remaining=clamp(Number(space.finalLives||4),1,4);
    const model=round%2===1?'swan':'leviathan';
    const names=['SINGULARIDAD DELTA','SINGULARIDAD SIGMA','NÚCLEO OMEGA','GUARDIÁN DEL INFINITO'];
    const hp=CONFIG.finalBossHp[round-1]||CONFIG.finalBossHp.at(-1);
    space.boss={
      kind:'final',model,name:names[round-1],form:round,x:.5,y:.16,r:.10+round*.008,
      hp,maxHp:hp,vx:.15+round*.025,phase:0,
      shielded:false,challengePending:false,challengeAt:0,nextShot:performance.now()+1500,
      pattern:round>=2?'spread':'single',dead:false,livesRemaining:remaining
    };
    space.enemyProjectiles=[];
    space.finalDefeatPending=false;
    showEvent(`${names[round-1]} · VIDA ${remaining} / 4`,'danger',1300);
  }

  function triggerFinalLifeQuestion(){
    const space=state.space;
    if(!space||space.stage!=='finalBoss'||space.finalDefeatPending)return;
    space.finalDefeatPending=true;
    const pool=missionPools.finalLives||[];
    const cursor=missionPools.finalLifeCursor||0;
    missionPools.finalLifeCursor=cursor+1;
    const q=deepClone(pool[cursor%pool.length]);
    q.id=`FINAL-LIFE-${cursor+1}-${q.sourceId||q.id}`;
    openChallenge(q,'finalBossLife',{
      reward:(state.grading.finalBossValue||0)/4,
      penalty:Math.max(state.grading.normalValue||.03,(state.grading.finalBossValue||.1)/4),
      cover:0,
      lifeBefore:space.finalLives,
      round:space.finalRound
    });
  }

  function updateBoss(dt,now,w,h){
    const boss=state.space.boss;
    if(!boss||boss.dead)return;
    boss.phase+=dt;

    if(boss.members){
      for(const member of boss.members){
        if(member.dead)continue;
        member.phase+=dt*(1.05+member.variant*.08);
        member.x=clamp(member.baseX+Math.sin(member.phase)*(.035+.005*member.variant),.07,.93);
        member.y=member.baseY+Math.cos(member.phase*.75)*.018;
        if(!boss.shielded&&collidesNormalized(state.space.player,.03,member,member.r*.78,w,h))damagePlayer(1.25,`colisión con guardián ${member.variant+1}`);
      }
      syncBossAggregate(boss);
    }else{
      boss.x+=boss.vx*dt;
      if(boss.x<.16||boss.x>.84){boss.vx*=-1;boss.x=clamp(boss.x,.16,.84);}
      boss.y=.20+Math.sin(boss.phase*(boss.kind==='final'?1.8:1.25))*.025;
      if(!boss.shielded&&collidesNormalized(state.space.player,.03,boss,boss.r*.78,w,h))damagePlayer(1.25,'colisión con el guardián del sector');
    }

    if(boss.challengePending&&now>=boss.challengeAt&&state.phase==='flight'){
      boss.challengePending=false;
      triggerBossQuestion(boss.kind==='final'?'finalBoss':'worldBoss');
      return;
    }
    if(!boss.shielded&&now>=boss.nextShot){
      spawnBossPattern(boss);
      boss.nextShot=now+(boss.kind==='final'?700:1050)-Math.min(250,(boss.form||1)*100)+gameRng()*380;
    }
  }

  function spawnBossPattern(boss){
    if(boss.members){
      const living=boss.members.filter(member=>!member.dead&&member.hp>0);
      for(const member of living)spawnEnemyShot(member,true);
      return;
    }
    if(boss.kind==='final'&&boss.form>=2){
      const player=state.space.player;
      const dx=player.x-boss.x,dy=player.y-boss.y;const len=Math.hypot(dx,dy)||1;
      for(let i=-2;i<=2;i++)state.space.enemyProjectiles.push({x:boss.x,y:boss.y+.05,vx:dx/len*.38+i*.055,vy:dy/len*.38,r:.008,damage:.7,life:4,kind:'boss',dead:false});
    }else spawnEnemyShot(boss,true);
  }

  function triggerBossQuestion(kind){
    const world=currentWorldId();
    let pool,cursor;
    if(kind==='finalBoss'){
      pool=missionPools.finalBoss;
      cursor=missionPools.finalBossCursor||0;
      missionPools.finalBossCursor=cursor+1;
    }else{
      pool=missionPools.boss[world];
      cursor=missionPools.bossCursor[world]||0;
      missionPools.bossCursor[world]=cursor+1;
    }
    const q=deepClone(pool[cursor%pool.length]);
    q.id=`${kind.toUpperCase()}-${q.world}-${cursor+1}-${q.sourceId||q.id}`;
    const reward=kind==='finalBoss'?state.grading.finalBossValue:state.grading.worldBossValue;
    openChallenge(q,kind,{reward,cover:0});
  }

  function updateProjectiles(dt,now,w,h){
    const space=state.space;
    for(const projectile of space.projectiles){
      projectile.x+=projectile.vx*dt;
      projectile.y+=projectile.vy*dt;
      projectile.life-=dt;
      if(projectile.life<=0||projectile.y<-.08||projectile.x<-.05||projectile.x>1.05)projectile.dead=true;
    }

    if(space.stage==='field'){
      outer:for(const projectile of space.projectiles){
        if(projectile.dead)continue;
        for(const object of space.objects){
          if(object.dead)continue;
          if(collidesNormalized(projectile,projectile.r,object,object.r,w,h)){
            if(object.kind==='data'||object.kind==='anomaly'){
              projectile.dead=true;
              addScoreFloat('SIN EFECTO',projectile.x,projectile.y,'info');
              break;
            }
            projectile.dead=true;
            object.hp--;
            addExplosion(object.x,object.y,object.r*.6,'pulse');
            if(object.hp<=0){
              object.dead=true;
              if(object.kind==='mine'){state.stats.minesDestroyed++;addScoreFloat('MINA NEUTRALIZADA',object.x,object.y,'info');}
              else{state.stats.scrapDestroyed++;addScoreFloat('RIESGO DISUELTO',object.x,object.y,'info');}
              beep(260,.055,'square');
            }
            break;
          }
        }
      }
      space.objects=space.objects.filter(object=>!object.dead);
    }

    if(space.stage==='wave'){
      for(const projectile of space.projectiles){
        if(projectile.dead)continue;
        for(const enemy of space.enemies){
          if(enemy.dead)continue;
          if(collidesNormalized(projectile,projectile.r,enemy,enemy.r,w,h)){
            projectile.dead=true;enemy.hp--;addExplosion(projectile.x,projectile.y,.014,'pulse');
            if(enemy.hp<=0){enemy.dead=true;space.waveDestroyedCount=(space.waveDestroyedCount||0)+1;state.stats.enemiesDestroyed++;addExplosion(enemy.x,enemy.y,enemy.r,'danger');addScoreFloat('INTERCEPTOR −1',enemy.x,enemy.y,'good');beep(390,.08,'square');}
            break;
          }
        }
      }
      space.enemies=space.enemies.filter(enemy=>!enemy.dead);
      triggerWaveCheckpointQuestion();
    }

    if((space.stage==='worldBoss'||space.stage==='finalBoss')&&space.boss&&!space.boss.shielded){
      const boss=space.boss;
      for(const projectile of space.projectiles){
        if(projectile.dead)continue;
        if(boss.members){
          const target=boss.members.find(member=>!member.dead&&member.hp>0&&collidesNormalized(projectile,projectile.r,member,member.r,w,h));
          if(!target)continue;
          projectile.dead=true;target.hp--;addExplosion(projectile.x,projectile.y,.018,'pulse');
          if(target.hp<=0){
            target.hp=0;target.dead=true;
            addExplosion(target.x,target.y,target.r*1.35,'boss');
            addScoreFloat(`GUARDIÁN ${target.variant+1} DESTRUIDO`,target.x,target.y,'good');
            beep(120,.22,'sawtooth');
          }
          syncBossAggregate(boss);
          if(boss.dead){defeatBoss();break;}
        }else if(collidesNormalized(projectile,projectile.r,boss,boss.r,w,h)){
          projectile.dead=true;boss.hp--;addExplosion(projectile.x,projectile.y,.018,'pulse');
          if(boss.hp<=0){defeatBoss();break;}
        }
      }
    }
    space.projectiles=space.projectiles.filter(projectile=>!projectile.dead);
  }

  function updateEnemyProjectiles(dt,now,w,h){
    const space=state.space;
    for(const projectile of space.enemyProjectiles){
      projectile.x+=projectile.vx*dt;
      projectile.y+=projectile.vy*dt;
      projectile.life-=dt;
      if(projectile.life<=0||projectile.x<-.08||projectile.x>1.08||projectile.y<-.1||projectile.y>1.1){projectile.dead=true;continue;}
      if(now<space.invulnerableUntil)continue;
      if(collidesNormalized(projectile,projectile.r,space.player,.029,w,h)){
        projectile.dead=true;damagePlayer(projectile.damage,projectile.kind==='boss'?'pulso del jefe':'disparo interceptor');
      }
    }
    space.enemyProjectiles=space.enemyProjectiles.filter(projectile=>!projectile.dead);
  }

  function firePulse(){
    if(!state.space||state.completed||state.phase!=='flight'||state.space.stage==='transition')return;
    const now=performance.now();
    if(now<state.space.nextFireAt)return;
    state.space.nextFireAt=now+CONFIG.fireCooldown;
    const player=state.space.player;
    state.space.projectiles.push({x:player.x-.014,y:player.y-.04,vx:-.025,vy:-1.05,r:.005,life:1.6,dead:false});
    state.space.projectiles.push({x:player.x+.014,y:player.y-.04,vx:.025,vy:-1.05,r:.005,life:1.6,dead:false});
    state.stats.shotsFired+=2;
    beep(610,.035,'square',.025);
  }

  function damagePlayer(amount,source){
    const now=performance.now();
    if(!state.space||now<state.space.invulnerableUntil||state.completed)return;
    state.hull=clamp(Math.round((state.hull-amount)*2)/2,0,CONFIG.hullMax);
    state.stats.totalDamage+=amount;
    state.streak=0;
    state.space.invulnerableUntil=now+850;
    state.space.flashUntil=now+360;
    addExplosion(state.space.player.x,state.space.player.y,.035,'danger');
    addScoreFloat(`DAÑO · ${source.toUpperCase()}`,state.space.player.x,state.space.player.y,'bad');
    beep(120,.16,'sawtooth');
    if(state.hull<=0){
      state.hull=2;
      state.stats.emergencyResets++;
      state.space.enemyProjectiles=[];
      applyScore(-.15,'REINICIO −0.15',state.space.player.x,state.space.player.y,'bad');
      showEvent('REINICIO DE EMERGENCIA · BLINDAJE 2/5','danger',1500);
    }
    updateHUD(now);
    saveProgress();
  }

  function defeatBoss(){
    const boss=state.space.boss;
    if(!boss)return;
    if(!boss.members&&boss.dead)return;
    if(boss.members&&!boss.members.every(member=>member.dead||member.hp<=0))return;
    boss.dead=true;
    state.stats.bossesDestroyed++;
    if(boss.members){
      for(const member of boss.members)addExplosion(member.x,member.y,member.r*1.15,'boss');
    }else addExplosion(boss.x,boss.y,boss.r*1.3,'boss');
    beep(90,.5,'sawtooth');

    if(state.space.stage==='worldBoss'){
      const world=currentWorldId();
      if(!state.completedWorlds.includes(world))state.completedWorlds.push(world);
      const isLastSelectedWorld=state.worldIndex===state.selectedWorlds.length-1;
      if(!isLastSelectedWorld){
        const secured=state.completedWorlds.length*state.grading.worldValue;
        secureScoreFloor(secured,'MUNDO SUPERADO · PISO FIJO');
      }else{
        showEvent(`${boss.name} DESMANTELADO · FALTA EL NIVEL FINAL`,'good',1700);
      }
      state.space.stage='transition';
      state.phase='transition';
      state.space.transitionAt=performance.now()+2100;
      state.space.transitionTarget=isLastSelectedWorld?'finalBoss':'nextWorld';
      buildWorldLadder();
      saveProgress();
      return;
    }

    if(state.space.stage==='finalBoss'){
      state.space.finalLives=Math.max(0,Number(state.space.finalLives||4)-1);
      state.space.finalRound=Math.min(4,Number(state.space.finalRound||1));
      showEvent(`GUARDIÁN DESTRUIDO · VALIDA LA VIDA ${state.space.finalRound}`,'danger',1500);
      triggerFinalLifeQuestion();
      return;
    }
  }

  function updateTransition(now){
    if(now<state.space.transitionAt)return;
    const target=state.space.transitionTarget;
    if(target==='nextWorld')startWorld(state.worldIndex+1);
    else if(target==='finalBoss'){
      state.phase='flight';
      state.space.transitionTarget=null;
      beginFinalBoss();
    }
  }

  function collidesNormalized(a,ar,b,br,w,h){
    const dx=(a.x-b.x)*w,dy=(a.y-b.y)*h;
    return Math.hypot(dx,dy)<(ar+br)*Math.min(w,h)*.88;
  }

  function addExplosion(x,y,r,kind){
    if(!state.space)return;
    state.space.explosions.push({x,y,r,kind,life:1,age:0,seed:gameRng()*TAU});
  }

  function updateExplosions(dt){
    for(const explosion of state.space.explosions){explosion.age+=dt;explosion.life-=dt*1.45;}
    state.space.explosions=state.space.explosions.filter(explosion=>explosion.life>0);
  }

  function openChallenge(question,kind,config){
    if(!question||state.completed)return;
    state.phase='question';
    state.questionSerial++;
    const q=deepClone(question);
    q._hintUsed=false;
    q._attempts=0;
    state.currentChallenge={question:q,kind,reward:config.reward,penalty:config.penalty??null,cover:config.cover||0,resolved:false,target:config.target||null};
    selectedAnswer=null;
    answerLocked=false;
    pendingContinue=null;
    questionStartedAt=Date.now();

    els.drawer.hidden=false;
    els.continue.hidden=true;
    els.submit.hidden=false;
    els.submit.disabled=false;
    els.hint.disabled=false;
    els.messageKind.textContent=challengeLabel(kind);
    els.qCounter.textContent=questionCounterLabel(kind);
    els.qBadge.textContent=q.badge;
    const risk=config.penalty??defaultPenalty(kind,config.reward);
    els.qValue.textContent=`+${config.reward.toFixed(2)} / −${risk.toFixed(2)}`;
    els.visualCaption.textContent=visualCaption(q.visual);
    els.qBody.innerHTML=q.prompt;
    renderAnswerArea(q);
    setFeedback('Selecciona o escribe una respuesta y luego valida el procedimiento.','neutral');
    typeset().then(()=>{resizeCanvas(els.mini);drawCurrentVisual();});
    updateHUD(performance.now());
  }

  function challengeLabel(kind){
    return ({normal:'ASTEROIDE DE PREGUNTA',anomaly:'ASTRO MATEMÁTICO',waveCheckpoint:'CONTROL DE MEDIA ESCUADRA',worldBoss:'ESCUDO DEL GUARDIÁN',finalBoss:'SINGULARIDAD FINAL',finalBossLife:'VALIDACIÓN DE VIDA FINAL'})[kind]||'DESAFÍO';
  }

  function questionCounterLabel(kind){
    if(kind==='normal')return `ASTEROIDE ${state.worldProgress+1} / ${CONFIG.questionsPerWorld} DEL SECTOR`;
    if(kind==='anomaly')return `ASTRO ESPECIAL ILIMITADO · BONO ×${state.currentChallenge?.cover||3}`;
    if(kind==='waveCheckpoint')return `CONTROL 50 % · INTENTO ${state.space?.waveCheckpointAttempts||1}`;
    if(kind==='worldBoss')return `GUARDIÁN ${state.worldIndex+1} / ${state.selectedWorlds.length}`;
    if(kind==='finalBossLife')return `GUARDIÁN FINAL · VIDA ${state.space?.finalRound||1} DE 4`;
    return `JEFE FINAL`;
  }

  function visualCaption(visual){
    const labels={plot:'GRÁFICA MATEMÁTICA',mapping:'RELACIÓN ENTRE VARIABLES',model:'TABLERO DE CÁLCULO',composition:'SECUENCIA DE OPERACIONES',table:'TABLA DE PROCEDIMIENTO',catalog:'CATÁLOGO DE REGLAS',sets:'INTERSECCIÓN DE CONDICIONES',transformCards:'PROTOCOLO MATEMÁTICO',piecewise:'MODELO POR TRAMOS'};
    return labels[visual?.kind]||'LECTURA MATEMÁTICA';
  }

  function calculatorMarkup(inputId,previewId,{answerMode=false}={}){
    const label=answerMode?'RESPUESTA MATEMÁTICA':'CALCULADORA DE APOYO';
    const help=answerMode
      ?'Escribe o construye una respuesta exacta. Se aceptan π, e, raíces, potencias, fracciones y paréntesis.'
      :'Utiliza este teclado como borrador de cálculo. La selección de la respuesta se realiza en las opciones superiores.';
    return `<div class="math-calculator ${answerMode?'answer-calculator':'scratch-calculator'}" aria-label="${label}">
      <div class="calculator-title"><strong>${label}</strong><span>${answerMode?'ENTRADA EVALUADA':'BORRADOR NO EVALUADO'}</span></div>
      <div class="math-entry-row">
        <input id="${inputId}" class="numeric-input math-expression-input" type="text" inputmode="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${label}" placeholder="Ej. π, 3π/2, sqrt(2), e^2">
        <div id="${previewId}" class="math-expression-preview" aria-live="polite">\(\text{Escribe una expresión}\)</div>
      </div>
      <div class="math-keypad" role="group" aria-label="Teclado matemático">
        <button type="button" data-math-key="7">7</button><button type="button" data-math-key="8">8</button><button type="button" data-math-key="9">9</button><button type="button" data-math-key="/">÷</button><button type="button" data-math-key="pi" class="constant-key">π</button>
        <button type="button" data-math-key="4">4</button><button type="button" data-math-key="5">5</button><button type="button" data-math-key="6">6</button><button type="button" data-math-key="*">×</button><button type="button" data-math-key="e" class="constant-key">e</button>
        <button type="button" data-math-key="1">1</button><button type="button" data-math-key="2">2</button><button type="button" data-math-key="3">3</button><button type="button" data-math-key="-">−</button><button type="button" data-math-key="^">xʸ</button>
        <button type="button" data-math-key="0">0</button><button type="button" data-math-key=".">.</button><button type="button" data-math-key="(">(</button><button type="button" data-math-key=")">)</button><button type="button" data-math-key="+">+</button>
        <button type="button" data-math-key="sqrt(" class="function-key">√</button><button type="button" data-math-key="BACK" class="utility-key">⌫</button><button type="button" data-math-key="CLEAR" class="utility-key wide-key">LIMPIAR</button>
      </div>
      <span class="numeric-help">${help}</span>
    </div>`;
  }

  function attachMathCalculator(inputId,previewId,{submitOnEnter=false}={}){
    const input=$(`#${inputId}`);
    const preview=$(`#${previewId}`);
    if(!input||!preview)return;
    input.addEventListener('keydown',event=>{
      if(event.key==='Enter'&&submitOnEnter){event.preventDefault();submitAnswer();}
    });
    input.addEventListener('input',()=>updateMathExpressionPreview(inputId,previewId));
    const calculator=input.closest('.math-calculator');
    $$('.math-keypad button',calculator).forEach(button=>button.addEventListener('click',()=>handleMathKey(button.dataset.mathKey||'',inputId,previewId)));
    requestAnimationFrame(()=>updateMathExpressionPreview(inputId,previewId));
  }

  function renderAnswerArea(q){
    if(q.type==='numeric'){
      els.answers.innerHTML=calculatorMarkup('numericAnswer','mathExpressionPreview',{answerMode:true});
      attachMathCalculator('numericAnswer','mathExpressionPreview',{submitOnEnter:true});
      requestAnimationFrame(()=>$('#numericAnswer')?.focus());
      return;
    }
    let answerHtml='';
    if(q.type==='tf'){
      answerHtml=`<div class="option-grid tf-grid"><button class="option-btn" type="button" data-value="true"><span class="option-letter">V</span><span class="option-content">VERDADERO</span></button><button class="option-btn" type="button" data-value="false"><span class="option-letter">F</span><span class="option-content">FALSO</span></button></div>`;
    }else{
      answerHtml=`<div class="option-grid">${q.options.map((option,index)=>`<button class="option-btn" type="button" data-value="${index}"><span class="option-letter">${option.letter||String.fromCharCode(65+index)}</span><span class="option-content">${option.html}</span></button>`).join('')}</div>`;
    }
    els.answers.innerHTML=answerHtml;
    $$('.option-btn').forEach(button=>button.addEventListener('click',()=>selectAnswer(button.dataset.value,button)));
  }

  function selectAnswer(raw,button){
    if(answerLocked||button.disabled)return;
    const q=state.currentChallenge?.question;
    selectedAnswer=q.type==='tf'?raw==='true':Number(raw);
    $$('.option-btn').forEach(item=>item.classList.remove('selected'));
    button.classList.add('selected');
    beep(510,.035,'sine',.025);
  }

  function submitAnswer(){
    if(answerLocked||!state.currentChallenge)return;
    const challenge=state.currentChallenge;
    const q=challenge.question;
    let value=selectedAnswer;
    if(q.type==='numeric'){
      const input=$('#numericAnswer');
      value=parseNumeric(input?.value||'');
      if(!Number.isFinite(value)){toast('Escribe una respuesta numérica válida.');return;}
    }else if(value===null){toast('Selecciona una respuesta.');return;}

    q._attempts++;
    const correct=isCorrect(q,value);
    if(correct)resolveCorrectAnswer(challenge,value);
    else resolveWrongAnswer(challenge,value);
  }

  function handleMathKey(key,inputId='numericAnswer',previewId='mathExpressionPreview'){
    const input=$(`#${inputId}`);
    if(!input)return;
    const start=input.selectionStart??input.value.length;
    const end=input.selectionEnd??start;
    if(key==='CLEAR'){
      input.value='';
      input.setSelectionRange(0,0);
    }else if(key==='BACK'){
      if(start!==end)input.setRangeText('',start,end,'end');
      else if(start>0)input.setRangeText('',start-1,start,'end');
    }else input.setRangeText(key,start,end,'end');
    input.focus();
    input.dispatchEvent(new Event('input',{bubbles:true}));
    updateMathExpressionPreview(inputId,previewId);
    beep(470,.025,'sine',.018);
  }

  function updateMathExpressionPreview(inputId='numericAnswer',previewId='mathExpressionPreview'){
    const input=$(`#${inputId}`);
    const preview=$(`#${previewId}`);
    if(!input||!preview)return;
    const raw=input.value.trim();
    if(!raw){preview.classList.remove('invalid');preview.innerHTML='\\(\\text{Escribe una expresión}\\)';typeset([preview]);return;}
    try{
      const parsed=parseMathExpression(raw,true);
      preview.classList.remove('invalid');
      preview.innerHTML=`\\[${mathAstToLatex(parsed.ast)}\\]`;
    }catch(_error){
      preview.classList.add('invalid');
      preview.innerHTML='\\(\\text{Expresión incompleta o no válida}\\)';
    }
    typeset([preview]);
  }

  function tokenizeMathExpression(raw){
    const source=String(raw??'')
      .trim()
      .replace(/,/g,'.')
      .replace(/[×·]/g,'*')
      .replace(/÷/g,'/')
      .replace(/−/g,'-')
      .replace(/π/gi,'pi')
      .replace(/√/g,'sqrt');
    const tokens=[];
    let i=0;
    while(i<source.length){
      const ch=source[i];
      if(/\s/.test(ch)){i++;continue;}
      if(/[0-9.]/.test(ch)){
        const match=source.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);
        if(!match)throw new Error('Número inválido');
        const value=Number(match[0]);
        if(!Number.isFinite(value))throw new Error('Número inválido');
        tokens.push({type:'number',value,raw:match[0]});i+=match[0].length;continue;
      }
      if(/[A-Za-z]/.test(ch)){
        const match=source.slice(i).match(/^[A-Za-z]+/);
        const name=match[0].toLowerCase();
        if(!['pi','e','sqrt'].includes(name))throw new Error('Símbolo no permitido');
        tokens.push({type:name==='sqrt'?'function':'constant',value:name});i+=match[0].length;continue;
      }
      if('+-*/^()'.includes(ch)){tokens.push({type:ch});i++;continue;}
      throw new Error('Carácter no permitido');
    }
    const expanded=[];
    const endsValue=t=>t&&(t.type==='number'||t.type==='constant'||t.type===')');
    const startsValue=t=>t&&(t.type==='number'||t.type==='constant'||t.type==='function'||t.type==='(');
    tokens.forEach((token,index)=>{
      const previous=expanded.at(-1);
      if(endsValue(previous)&&startsValue(token))expanded.push({type:'*'});
      expanded.push(token);
    });
    return expanded;
  }

  function parseMathExpression(raw,withAst=false){
    const tokens=tokenizeMathExpression(raw);
    let position=0;
    const peek=()=>tokens[position];
    const take=type=>peek()?.type===type?tokens[position++]:null;
    const parseExpression=()=>{
      let node=parseTerm();
      while(peek()&&['+','-'].includes(peek().type)){
        const op=tokens[position++].type;node={type:'binary',op,left:node,right:parseTerm()};
      }
      return node;
    };
    const parseTerm=()=>{
      let node=parseUnary();
      while(peek()&&['*','/'].includes(peek().type)){
        const op=tokens[position++].type;node={type:'binary',op,left:node,right:parseUnary()};
      }
      return node;
    };
    const parseUnary=()=>{
      if(take('+'))return parseUnary();
      if(take('-'))return{type:'unary',op:'-',value:parseUnary()};
      return parsePower();
    };
    const parsePower=()=>{
      let node=parsePrimary();
      if(take('^'))node={type:'binary',op:'^',left:node,right:parseUnary()};
      return node;
    };
    const parsePrimary=()=>{
      const token=peek();
      if(!token)throw new Error('Expresión incompleta');
      if(token.type==='number'){position++;return{type:'number',value:token.value,raw:token.raw};}
      if(token.type==='constant'){position++;return{type:'constant',name:token.value};}
      if(token.type==='function'){
        position++;
        const argument=take('(')?(()=>{const node=parseExpression();if(!take(')'))throw new Error('Falta paréntesis');return node;})():parsePrimary();
        return{type:'function',name:token.value,argument};
      }
      if(take('(')){
        const node=parseExpression();if(!take(')'))throw new Error('Falta paréntesis');return{type:'group',value:node};
      }
      throw new Error('Expresión no válida');
    };
    const ast=parseExpression();
    if(position!==tokens.length)throw new Error('Expresión no válida');
    const evaluate=node=>{
      switch(node.type){
        case'number':return node.value;
        case'constant':return node.name==='pi'?Math.PI:Math.E;
        case'group':return evaluate(node.value);
        case'unary':return-evaluate(node.value);
        case'function':{
          const value=evaluate(node.argument);return node.name==='sqrt'&&value>=0?Math.sqrt(value):NaN;
        }
        case'binary':{
          const a=evaluate(node.left),b=evaluate(node.right);
          if(node.op==='+')return a+b;if(node.op==='-')return a-b;if(node.op==='*')return a*b;if(node.op==='/')return b===0?NaN:a/b;if(node.op==='^')return Math.pow(a,b);
        }
      }
      return NaN;
    };
    const value=evaluate(ast);
    if(!Number.isFinite(value))throw new Error('Resultado no finito');
    return withAst?{value,ast}:value;
  }

  function mathAstToLatex(node,parentPrecedence=0){
    const precedence={'+':1,'-':1,'*':2,'/':2,'^':3};
    if(node.type==='number')return node.raw||String(node.value);
    if(node.type==='constant')return node.name==='pi'?'\\pi':'e';
    if(node.type==='group')return`\\left(${mathAstToLatex(node.value)}\\right)`;
    if(node.type==='unary')return`-${mathAstToLatex(node.value,4)}`;
    if(node.type==='function')return`\\sqrt{${mathAstToLatex(node.argument)}}`;
    if(node.type==='binary'){
      const current=precedence[node.op];
      let latex;
      if(node.op==='/')latex=`\\dfrac{${mathAstToLatex(node.left)}}{${mathAstToLatex(node.right)}}`;
      else if(node.op==='^')latex=`${mathAstToLatex(node.left,current)}^{${mathAstToLatex(node.right)}}`;
      else{
        const operator=node.op==='*'?'\\cdot':node.op;
        latex=`${mathAstToLatex(node.left,current)} ${operator} ${mathAstToLatex(node.right,current+(node.op==='-'?1:0))}`;
      }
      return current<parentPrecedence?`\\left(${latex}\\right)`:latex;
    }
    return'';
  }

  function parseNumeric(raw){
    try{return parseMathExpression(raw,false);}catch(_error){return NaN;}
  }

  function isCorrect(q,value){
    if(q.type==='numeric')return Math.abs(Number(value)-Number(q.answerValue))<=(q.tolerance??1e-9);
    if(q.type==='tf')return value===q.answer;
    return Number(value)===Number(q.answer);
  }

  function defaultPenalty(kind,reward){
    if(kind==='normal')return state.grading?.normalValue*.5||Math.max(.02,reward*.5);
    if(kind==='anomaly')return state.grading?.normalValue||Math.max(.03,reward/3);
    return Math.min(kind.includes('Boss')?.08:.05,Math.max(.02,reward*.35));
  }

  function resolveCorrectAnswer(challenge,value){
    answerLocked=true;
    challenge.resolved=true;
    const q=challenge.question;
    const hintMultiplier=q._hintUsed?.75:1;
    const attemptMultiplier=q._attempts>1?.60:1;
    const reward=challenge.reward*hintMultiplier*attemptMultiplier;
    state.streak++;
    state.maxStreak=Math.max(state.maxStreak,state.streak);
    if(challenge.kind==='normal')state.stats.normalCorrect++;
    if(challenge.kind==='anomaly')state.stats.anomaliesSolved++;
    applyScore(reward,`+${reward.toFixed(2)}`,.5,.45,'good');
    recordAnswer(q,challenge,true,value,reward);
    revealCorrectState(q,value,true);
    const adjustments=[];
    if(q._hintUsed)adjustments.push('la pista conservó el 75% del valor');
    if(q._attempts>1)adjustments.push('el segundo intento conservó el 60% del valor');
    setFeedback(`<strong>Respuesta validada.</strong> ${q.explanation}${adjustments.length?`<br><em>${adjustments.join(' y ')}.</em>`:''}`,'good');
    els.submit.disabled=true;
    els.hint.disabled=true;
    els.continue.hidden=false;
    els.continue.textContent=continueLabel(challenge.kind,true);
    pendingContinue=()=>completeChallenge(challenge,true);
    beep(760,.13,'triangle');
    saveProgress();
  }

  function resolveWrongAnswer(challenge,value){
    const q=challenge.question;
    const penalty=challenge.penalty??defaultPenalty(challenge.kind,challenge.reward);
    state.streak=0;
    applyScore(-penalty,`−${penalty.toFixed(2)}`,.5,.45,'bad');
    damagePlayer(challenge.kind.includes('Boss')?1:.75,'respuesta incorrecta');
    recordAnswer(q,challenge,false,value,-penalty);
    revealCorrectState(q,value,false,q._attempts>=2);

    const maxAttempts=(challenge.kind==='waveCheckpoint'||challenge.kind==='finalBossLife')?1:(state.mode==='exam'?1:2);
    if(q._attempts<maxAttempts){
      setFeedback(`<strong>La respuesta no coincide.</strong> Revisa el procedimiento e inténtalo una vez más. ${q._hintUsed?'Usa la explicación de la pista.':'La pista sigue disponible.'}`,'bad');
      selectedAnswer=null;
      if(q.type==='numeric'){
        const input=$('#numericAnswer');if(input){input.value='';input.focus();}
      }else{
        const chosen=findOptionButton(q,value);if(chosen){chosen.disabled=true;chosen.classList.add('wrong');}
        $$('.option-btn').forEach(item=>item.classList.remove('selected'));
      }
      beep(170,.13,'sawtooth');
      saveProgress();
      return;
    }

    answerLocked=true;
    challenge.resolved=false;
    if(challenge.kind==='normal')state.stats.normalFailed++;
    if(challenge.kind==='anomaly')state.stats.anomaliesFailed++;
    setFeedback(`<strong>Desafío no resuelto.</strong> ${q.explanation}`,'bad');
    els.submit.disabled=true;
    els.hint.disabled=true;
    els.continue.hidden=false;
    els.continue.textContent=continueLabel(challenge.kind,false);
    pendingContinue=()=>completeChallenge(challenge,false);
    beep(120,.22,'sawtooth');
    saveProgress();
  }

  function revealCorrectState(q,value,correct,revealAnswer=false){
    if(q.type==='numeric')return;
    $$('.option-btn').forEach(button=>{
      const candidate=q.type==='tf'?button.dataset.value==='true':Number(button.dataset.value);
      if(candidate===value)button.classList.add(correct?'correct':'wrong');
      if(revealAnswer&&candidate===q.answer)button.classList.add('correct');
    });
  }

  function findOptionButton(q,value){
    return $$('.option-btn').find(button=>(q.type==='tf'?button.dataset.value==='true':Number(button.dataset.value))===value)||null;
  }

  function continueLabel(kind,success){
    if(kind==='normal')return success?'ASEGURAR RESPUESTA Y VOLAR':'REGISTRAR PÉRDIDA Y VOLAR';
    if(kind==='anomaly')return success?'ABSORBER ENERGÍA DEL ASTRO':'ABANDONAR EL ASTRO';
    if(kind==='waveCheckpoint')return success?'CONFIRMAR MEDIA ESCUADRA':'RECONSTRUIR ENEMIGOS';
    if(kind==='finalBossLife')return success?'ELIMINAR VIDA DEFINITIVAMENTE':'RESTAURAR VIDA DEL GUARDIÁN';
    if(kind==='worldBoss'||kind==='finalBoss')return success?'DESACTIVAR ESCUDO':'REINTENTAR ESCUDO';
    return 'CONTINUAR';
  }

  function continueAfterFeedback(){
    if(typeof pendingContinue!=='function')return;
    const action=pendingContinue;
    pendingContinue=null;
    action();
  }

  function resolveQuestionTarget(challenge,success){
    const target=challenge?.target;
    if(!target||!state.space)return;
    const object=state.space.objects.find(item=>item.uid===target.uid);
    if(success){
      if(object){object.dead=true;object.challengeActive=false;}
      addExplosion(target.x,target.y,target.r*1.25,'data');
      addScoreFloat(target.kind==='anomaly'?'BONO ×3 · ASTRO PURIFICADO':'PULSO SIGMA · ASTEROIDE DESTRUIDO',target.x,target.y,'good');
      showEvent(target.kind==='anomaly'?'ASTRO PURIFICADO · BONO ×3':'ASTEROIDE MATEMÁTICO DESTRUIDO','good',1100);
      beep(980,.12,'triangle');
    }else{
      if(object){
        object.challengeActive=false;
        object.y=Math.max(-.12,object.y-.18);
        object.x=clamp(object.x+(gameRng()<.5?-.14:.14),.07,.93);
        object.speed=target.kind==='anomaly'?.12:.17;
        object.drift=(gameRng()-.5)*.045;
        object.spin=(gameRng()-.5)*2.4;
      }
      addExplosion(target.x,target.y,target.r*.7,target.kind==='anomaly'?'scrap':'danger');
      addScoreFloat(target.kind==='anomaly'?'ASTRO FALLADO · PENALIZACIÓN':'ERROR · PENALIZACIÓN',target.x,target.y,'bad');
      showEvent(target.kind==='anomaly'?'EL ASTRO ESCAPA; APARECERÁ OTRO':'RESPUESTA INCORRECTA · EL ASTEROIDE ESCAPA','danger',1100);
      beep(140,.12,'sawtooth');
    }
    state.space.objects=state.space.objects.filter(item=>!item.dead);
  }

  function completeChallenge(challenge,success){
    hideChallenge();
    const kind=challenge.kind;
    if(kind==='normal'){
      resolveQuestionTarget(challenge,success);
      if(success){
        state.worldProgress=Math.min(CONFIG.questionsPerWorld,state.worldProgress+1);
        state.normalResolved++;
      }
      state.phase='flight';
      if(state.worldProgress>=CONFIG.questionsPerWorld){state.space.objects=[];state.space.transitionAt=performance.now()+850;showEvent('25 ASTEROIDES MATEMÁTICOS DESTRUIDOS','good',1300);}
    }else if(kind==='anomaly'){
      resolveQuestionTarget(challenge,success);
      if(success){
        const advance=Math.min(3,Math.max(0,CONFIG.questionsPerWorld-state.worldProgress));
        state.worldProgress=Math.min(CONFIG.questionsPerWorld,state.worldProgress+advance);
        state.normalResolved+=advance;
        showEvent(`ASTRO SUPERADO · +${advance} DESAFÍOS DE AVANCE`,'good',1450);
      }
      state.phase='flight';
      if(state.worldProgress>=CONFIG.questionsPerWorld){
        state.space.objects=[];
        state.space.transitionAt=performance.now()+850;
        showEvent('SECTOR COMPLETADO CON ENERGÍA ASTRAL','good',1500);
      }
    }else if(kind==='waveCheckpoint'){
      state.phase='flight';
      if(success){
        state.space.waveCheckpointPassed=true;
        state.space.waveCheckpointPending=false;
        state.stats.waveChecksCorrect++;
        showEvent('CONTROL SUPERADO · LA ESCUADRA NO PUEDE RECONSTRUIRSE','good',1500);
      }else{
        state.stats.waveChecksFailed++;
        respawnWaveDestroyedEnemies();
      }
    }else if(kind==='finalBossLife'){
      state.phase='flight';
      const space=state.space;
      if(success){
        state.stats.finalLivesValidated++;
        space.finalDefeatPending=false;
        if(space.finalLives<=0){
          state.lockedScore=5;
          state.score=5;
          showEvent('CUATRO VIDAS ELIMINADAS · NOTA 5.00 ASEGURADA','good',2200);
          updateHUD(performance.now());
          saveProgress();
          setTimeout(()=>finishMission(false),1200);
        }else{
          space.finalRound=Math.min(4,(space.finalRound||1)+1);
          spawnFinalBossRound();
        }
      }else{
        state.stats.finalLifeFailures++;
        space.finalLives=Math.min(space.finalMaxLives||4,(space.finalLives||0)+1);
        space.finalDefeatPending=false;
        showEvent(`RESPUESTA INCORRECTA · EL GUARDIÁN RECUPERA UNA VIDA (${space.finalLives}/4)`,'danger',1900);
        spawnFinalBossRound();
      }
    }else if(kind==='worldBoss'||kind==='finalBoss'){
      state.phase='flight';
      const boss=state.space.boss;
      if(success&&boss){
        boss.shielded=false;
        boss.challengePending=false;
        state.space.invulnerableUntil=performance.now()+700;
        showEvent('ESCUDO MATEMÁTICO DESACTIVADO','good',1000);
      }else if(boss){
        boss.shielded=true;
        boss.challengePending=true;
        boss.challengeAt=performance.now()+650;
        showEvent('EL ESCUDO SE RECONFIGURA','danger',900);
      }
    }
    selectedAnswer=null;
    updateHUD(performance.now());
    saveProgress();
  }

  function hideChallenge(){
    els.drawer.hidden=true;
    els.qBody.innerHTML='';
    els.answers.innerHTML='';
    mctx.clearRect(0,0,els.mini.width,els.mini.height);
    state.currentChallenge=null;
    answerLocked=true;
    els.continue.hidden=true;
    els.submit.hidden=false;
  }

  function showHint(){
    const q=state.currentChallenge?.question;
    if(!q||q._hintUsed||answerLocked)return;
    q._hintUsed=true;
    state.hints++;
    els.hint.disabled=true;
    const reduced=state.currentChallenge.reward*.75;
    const risk=state.currentChallenge.penalty??defaultPenalty(state.currentChallenge.kind,state.currentChallenge.reward);
    els.qValue.textContent=`+${reduced.toFixed(2)} / −${risk.toFixed(2)}`;
    setFeedback(`<strong>Pista:</strong> ${q.hint}`,'hinting');
    typeset();
    saveProgress();
  }

  function recordAnswer(q,challenge,correct,value,delta){
    state.answers.push({
      id:q.id,sourceId:q.sourceId||q.id,world:q.world,badge:q.badge,event:challenge.kind,
      correct,value:formatResponseValue(q,value),expected:correctAnswerText(q),delta:Number(delta.toFixed(4)),
      valueHtml:responseHtml(q,value),expectedHtml:correctAnswerHtml(q),
      attempt:q._attempts,hint:!!q._hintUsed,hintText:q.hint||'',timeSec:Math.max(0,Math.round((Date.now()-questionStartedAt)/1000)),
      prompt:stripHtml(q.prompt),promptHtml:q.prompt||'',explanation:stripHtml(q.explanation),explanationHtml:q.explanation||''
    });
  }

  function formatResponseValue(q,value){
    if(q.type==='tf')return value?'Verdadero':'Falso';
    if(q.type==='numeric')return cleanDisplayNumber(value);
    return stripHtml(q.options?.[Number(value)]?.html||String(value));
  }

  function correctAnswerText(q){
    if(q.type==='numeric')return cleanDisplayNumber(q.answerValue);
    if(q.type==='tf')return q.answer?'Verdadero':'Falso';
    return stripHtml(q.options?.[q.answer]?.html||'');
  }

  function responseHtml(q,value){
    if(q.type==='numeric')return escapeHtml(cleanDisplayNumber(value));
    if(q.type==='tf')return value?'Verdadero':'Falso';
    return q.options?.[Number(value)]?.html||escapeHtml(String(value));
  }

  function correctAnswerHtml(q){
    if(q.type==='numeric')return escapeHtml(cleanDisplayNumber(q.answerValue));
    if(q.type==='tf')return q.answer?'Verdadero':'Falso';
    return q.options?.[q.answer]?.html||'';
  }

  function cleanDisplayNumber(value){
    const number=Number(value);
    return Number.isInteger(number)?String(number):String(Number(number.toFixed(6)));
  }

  function securedFloor(){
    return clamp(Number(state.lockedScore||0),0,5);
  }

  function currentScoreCeiling(){
    const floor=securedFloor();
    const worldValue=Number(state.grading?.worldValue||5);
    const isLastWorld=state.worldIndex===state.selectedWorlds.length-1;
    const stage=state.space?.stage||'field';
    const reserveFinalBoss=isLastWorld&&stage!=='finalBoss'&&!state.completed;
    const available=reserveFinalBoss?worldValue*.90:worldValue;
    return clamp(floor+available,floor,5);
  }

  function secureScoreFloor(target,label='PUNTAJE ASEGURADO'){
    const next=clamp(Number(target)||0,0,5);
    if(next<=securedFloor()+1e-9)return false;
    state.lockedScore=next;
    state.score=Math.max(state.score,next);
    addScoreFloat(`${label} ${next.toFixed(2)}`,state.space?.player?.x??.5,state.space?.player?.y??.42,'good');
    showEvent(`${label} · ${next.toFixed(2)} / 5.00`,'good',1650);
    updateHUD(performance.now());
    saveProgress();
    return true;
  }

  function applyScore(delta,label,x=.5,y=.5,kind=delta>=0?'good':'bad'){
    const before=state.score;
    const floor=state.disqualified?0:securedFloor();
    const ceiling=state.disqualified?5:currentScoreCeiling();
    state.score=clamp(state.score+delta,floor,ceiling);
    const applied=state.score-before;
    if(Math.abs(applied)>1e-9)addScoreFloat(label||`${applied>=0?'+':''}${applied.toFixed(2)}`,x,y,kind);
    else if(delta<0&&before<=floor+1e-9)addScoreFloat(`PISO FIJO ${floor.toFixed(2)}`,x,y,'info');
    updateHUD(performance.now());
    return applied;
  }

  function addScoreFloat(text,x,y,kind='info'){
    const node=document.createElement('span');
    node.className=`score-float ${kind}`;
    node.textContent=text;
    node.style.left=`${clamp(x,0,1)*100}%`;
    node.style.top=`${clamp(y,0,1)*100}%`;
    els.scoreFloatLayer.appendChild(node);
    setTimeout(()=>node.remove(),1250);
  }

  function showEvent(text,kind='info',duration=1100){
    els.eventChip.textContent=text;
    els.eventChip.className=`event-chip ${kind}`;
    els.eventChip.hidden=false;
    clearTimeout(els.eventChip._timer);
    els.eventChip._timer=setTimeout(()=>{els.eventChip.hidden=true;},duration);
  }

  function setFeedback(html,kind='neutral'){
    els.feedback.className=`feedback-box ${kind}`;
    els.feedbackText.innerHTML=html;
    typeset();
  }

  function typeset(customNodes){
    const nodes=(Array.isArray(customNodes)&&customNodes.length?customNodes:[els.qBody,els.answers,els.feedback,els.modalContent]).filter(Boolean);
    const render=()=>{
      if(!window.MathJax?.typesetPromise)return Promise.resolve();
      try{window.MathJax.typesetClear?.(nodes);}catch(_e){}
      return window.MathJax.typesetPromise(nodes).catch(error=>console.warn('MathJax:',error));
    };
    if(window.MathJax?.startup?.promise)return window.MathJax.startup.promise.then(render).catch(error=>{console.warn('MathJax startup:',error);return render();});
    return render();
  }

  function updateHUD(now){
    if(!state.startedAt)return;
    const world=currentWorldId();
    const meta=worldMeta(world);
    const stage=state.space?.stage||'field';
    els.worldLabel.textContent=`${String(state.worldIndex+1).padStart(2,'0')} · ${meta.title.toUpperCase()}`;
    els.sectorCounter.textContent=`SECTOR ${state.worldIndex+1} / ${state.selectedWorlds.length}`;
    els.score.textContent=`${state.score.toFixed(2)} / 5.00 · FIJO ${securedFloor().toFixed(2)}`;
    els.integrity.textContent=`${state.integrity} / ${CONFIG.maxIntegrity}`;
    els.questionProgressText.textContent=`${state.worldProgress} / ${CONFIG.questionsPerWorld}`;
    els.objectCountText.textContent=String(state.space?.objects?.length||0);
    els.enemyCountText.textContent=String((state.space?.enemies?.length||0)+(state.space?.boss&&!state.space.boss.dead?1:0));
    els.streakText.textContent=String(state.streak);
    els.routeFill.style.width=`${stage==='field'?state.worldProgress/CONFIG.questionsPerWorld*100:100}%`;
    renderHull();
    updateMissionText(stage);
    updateBossHud();
    updateAnomalyCompass(now);
    updateCooldown(now);
    buildWorldLadder();
    syncPauseButton();
  }

  function updateMissionText(stage){
    if(state.phase==='transition'||stage==='transition'){
      els.phaseTag.textContent='SALTO ORBITAL';els.missionTitle.textContent='RECONFIGURANDO SECTOR';els.missionTarget.textContent='La Náyade DX cruza la frontera hacia el siguiente núcleo matemático.';return;
    }
    if(stage==='field'){
      els.phaseTag.textContent='NAVEGACIÓN';
      els.missionTitle.textContent=state.worldProgress>=CONFIG.questionsPerWorld?'RUTA DE COMBATE CALCULADA':'CRUZANDO EL CINTURÓN DE ASTEROIDES';
      els.missionTarget.textContent=state.worldProgress>=CONFIG.questionsPerWorld?'Prepárate para la escuadra de interceptores.':'Esquiva el campo masivo. Cada asteroide correcto suma puntos y es destruido por el Pulso Sigma; cada error resta puntos y el asteroide escapa. Los astros matemáticos aparecen ilimitadamente; cada respuesta correcta otorga bono ×3 y avanza tres desafíos obligatorios del sector.';
    }else if(stage==='wave'){
      els.phaseTag.textContent='COMBATE';els.missionTitle.textContent='ESCUADRA DE INTERCEPTORES';els.missionTarget.textContent=state.space.waveCheckpointPassed?'Destruye los interceptores restantes. El control del 50 % ya fue superado.':'Al destruir la mitad aparecerá una pregunta avanzada. Si fallas, reaparecerán todos los enemigos destruidos.';
    }else if(stage==='worldBoss'){
      els.phaseTag.textContent='GUARDIANES';els.missionTitle.textContent=state.space.boss?.shielded?'ESCUDO MATEMÁTICO ACTIVO':`${state.space.boss?.livingCount||1} GUARDIÁN(ES) ACTIVOS`;els.missionTarget.textContent=state.space.boss?.shielded?'Resuelve el desafío para desactivar el blindaje conjunto.':'Destruye simultáneamente todos los guardianes del nivel.';
    }else if(stage==='finalBoss'){
      els.phaseTag.textContent='CRISIS FINAL';els.missionTitle.textContent=state.space.boss?.name||'AMENAZA FINAL';els.missionTarget.textContent=`Destruye al guardián cuatro veces. Cada destrucción exige una pregunta altamente compleja; un error restaura una vida.`;
    }
  }

  function renderHull(){
    const full=Math.floor(state.hull);
    const partial=state.hull-full>=.5;
    els.hullBars.innerHTML=Array.from({length:CONFIG.hullMax},(_,index)=>{
      const active=index<full||index===full&&partial;
      const danger=active&&state.hull<=2;
      return `<i class="${active?'on':''} ${danger?'danger':''}" style="${index===full&&partial?'opacity:.55':''}"></i>`;
    }).join('');
    els.hullText.textContent=`${state.hull.toFixed(state.hull%1?1:0)} / ${CONFIG.hullMax}`;
  }

  function updateBossHud(){
    const boss=state.space?.boss;
    if(boss?.members)syncBossAggregate(boss);
    const visible=boss&&!boss.dead&&(state.space.stage==='worldBoss'||state.space.stage==='finalBoss');
    els.bossHud.hidden=!visible;
    if(!visible)return;
    if(state.space.stage==='finalBoss')els.bossPhase.textContent=`GUARDIÁN FINAL · VIDA ${state.space.finalLives||0} / 4 · RONDA ${state.space.finalRound||1}`;
    else els.bossPhase.textContent=`GUARDIANES DEL SECTOR · ${boss.livingCount||boss.count||1} ACTIVOS`;
    els.bossName.textContent=`${boss.name}${boss.shielded?' · ESCUDO ACTIVO':''}`;
    const ratio=clamp(boss.hp/boss.maxHp,0,1);
    els.bossHealthFill.style.width=`${ratio*100}%`;
    els.bossHealthText.textContent=boss.shielded?'ESCUDO':`${Math.round(ratio*100)}%`;
  }

  function updateAnomalyCompass(){
    const player=state.space?.player;
    if(!player){els.anomalyCompass.hidden=true;return;}
    const anomaly=(state.space?.objects||[])
      .filter(object=>object.kind==='anomaly'&&!object.dead)
      .sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
    els.anomalyCompass.hidden=!anomaly||state.phase!=='flight';
    if(!anomaly)return;
    const dx=anomaly.x-player.x,dy=anomaly.y-player.y;
    const rawDistance=Math.hypot(dx,dy);
    const angle=Math.atan2(dy,dx)*180/Math.PI+90;
    const distance=Math.round(rawDistance*1000);
    const direction=directionName(dx,dy);
    const color=anomaly.color||'#b7ff3c';
    els.compassArrow.style.transform=`rotate(${angle}deg)`;
    els.anomalyCompass.style.setProperty('--astro-color',color);
    els.anomalyCompass.dataset.proximity=distance<90?'critical':distance<180?'near':'far';
    els.anomalyName.textContent=anomaly.label;
    els.anomalyDistance.textContent=`${direction} · DISTANCIA ${distance} · BONO ×3`;

    const tier=distance<70?3:distance<135?2:distance<230?1:0;
    if(tier>Number(anomaly.alertTier||0)){
      anomaly.alertTier=tier;
      const messages={1:`ASTRO ${anomaly.label} DETECTADO · SIGUE LA FLECHA`,2:`ASTRO ${anomaly.label} CERCA · PREPÁRATE`,3:`ASTRO ${anomaly.label} MUY CERCA · INTERCEPTA AHORA`};
      showEvent(messages[tier],tier===3?'good':'info',900);
      beep(tier===3?980:tier===2?780:620,.07,'triangle');
    }
  }

  function updateCooldown(now){
    if(!state.space)return;
    const remaining=clamp((state.space.nextFireAt-now)/CONFIG.fireCooldown,0,1);
    els.cooldownFill.style.width=`${(1-remaining)*100}%`;
  }

  let animationErrorShown=false;

  function animate(time){
    const dt=Math.min(.04,Math.max(0,(time-lastFrame)/1000||0));
    lastFrame=time;
    try{
      if(!els.boot.hidden)drawBoot(time);
      if(!els.game.hidden){
        const {w,h}=prepCanvas(els.canvas,ctx);
        if(state.space){
          updateSpace(dt,time,w,h);
          drawGame(time,w,h);
          updateHUD(time);
        }else{
          drawStartupField(ctx,w,h,time);
        }
      }
    }catch(error){
      console.error('Pulso Infinito · error recuperable de animación:',error);
      drawRuntimeRecovery(ctx,els.canvas,error);
      if(!animationErrorShown){
        animationErrorShown=true;
        toast('Se recuperó un error gráfico. La misión continúa.');
      }
    }finally{
      raf=requestAnimationFrame(animate);
    }
  }

  function drawStartupField(context,w,h,time){
    const gradient=context.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#071a34');
    gradient.addColorStop(1,'#020814');
    context.fillStyle=gradient;
    context.fillRect(0,0,w,h);
    context.save();
    context.fillStyle='rgba(32,227,255,.8)';
    context.font='900 18px Arial';
    context.textAlign='center';
    context.fillText('INICIALIZANDO CAMPO DEL CÁLCULO…',w/2,h/2);
    context.restore();
  }

  function drawRuntimeRecovery(context,canvas,error){
    try{
      const rect=canvas.getBoundingClientRect();
      const w=Math.max(1,rect.width),h=Math.max(1,rect.height);
      context.setTransform(canvas._dpr||1,0,0,canvas._dpr||1,0,0);
      context.fillStyle='#020814';
      context.fillRect(0,0,w,h);
      context.fillStyle='#20e3ff';
      context.font='900 17px Arial';
      context.textAlign='center';
      context.fillText('RECUPERANDO CAMPO DE VUELO…',w/2,h/2-8);
      context.fillStyle='#9bb6ca';
      context.font='12px Arial';
      context.fillText(String(error?.message||'Error gráfico').slice(0,110),w/2,h/2+18);
    }catch(_e){}
  }

  function drawBoot(time){
    const {w,h}=prepCanvas(els.bootCanvas,bctx);
    const t=time*.001;
    bctx.save();
    for(const star of bootStars){
      const y=(star.y+t*star.z*.008)%1;
      const x=(star.x+Math.sin(t*.12+star.y*6)*.004)%1;
      bctx.fillStyle=`rgba(255,244,223,${.12+star.z*.55})`;
      bctx.beginPath();bctx.arc(x*w,y*h,star.s,0,TAU);bctx.fill();
    }
    bctx.strokeStyle='rgba(72,239,189,.08)';bctx.lineWidth=1;
    for(let k=0;k<3;k++){
      bctx.beginPath();
      for(let x=0;x<=w;x+=8){
        const y=h*(.68+k*.08)+Math.sin(x*.012+t*(.35+k*.15))*18*(k+1);
        if(x===0)bctx.moveTo(x,y);else bctx.lineTo(x,y);
      }
      bctx.stroke();
    }
    bctx.restore();
  }

  function drawGame(time,w,h){
    if(!state.space){drawStartupField(ctx,w,h,time);return;}
    drawSpaceBackground(ctx,w,h,time);
    if(state.space.stage==='transition')drawWarpTransition(ctx,w,h,time);
    else{
      drawObjects(ctx,w,h,time);
      drawEnemies(ctx,w,h,time);
      drawBoss(ctx,w,h,time);
      drawProjectiles(ctx,w,h,time);
      drawEnemyProjectiles(ctx,w,h,time);
      drawPlayer(ctx,w,h,time);
      drawExplosions(ctx,w,h,time);
    }
    if(state.space.flashUntil>time){
      const alpha=(state.space.flashUntil-time)/360;
      ctx.fillStyle=`rgba(255,65,105,${alpha*.28})`;ctx.fillRect(0,0,w,h);
    }
    if(state.phase==='question'||state.phase==='feedback'){
      ctx.fillStyle='rgba(8,4,13,.28)';ctx.fillRect(0,0,w,h);
    }
  }

  function drawSpaceBackground(c,w,h,time){
    const world=currentWorldId();
    const accents=['#20e3ff','#b7ff3c','#ff4fd8','#7f6bff'];
    const accent=accents[(world-1)%accents.length];
    const gradient=c.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,'#170b21');gradient.addColorStop(.5,'#0d0714');gradient.addColorStop(1,'#050309');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    const nebula=c.createRadialGradient(w*.72,h*.28,0,w*.72,h*.28,Math.max(w,h)*.55);
    nebula.addColorStop(0,hexToRgba(accent,.12));nebula.addColorStop(.42,hexToRgba(accent,.035));nebula.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=nebula;c.fillRect(0,0,w,h);

    c.save();
    for(const star of state.space.stars){
      c.fillStyle=`rgba(255,245,226,${.2+star.z*.55})`;
      c.beginPath();c.arc(star.x*w,star.y*h,star.size,0,TAU);c.fill();
    }
    c.strokeStyle=hexToRgba(accent,.055);c.lineWidth=1;
    const perspectiveY=h*.05;
    for(let i=-5;i<=5;i++){
      c.beginPath();c.moveTo(w*.5+i*w*.04,perspectiveY);c.lineTo(w*.5+i*w*.18,h);c.stroke();
    }
    for(let y=.12;y<1;y+=.11){
      const py=perspectiveY+(h-perspectiveY)*Math.pow(y,1.75);
      c.beginPath();c.moveTo(0,py);c.lineTo(w,py);c.stroke();
    }
    c.restore();
    drawCelestials(c,w,h,time);
  }

  function drawCelestials(c,w,h,time){
    for(const body of state.space.celestials||[]){
      const x=body.x*w,y=body.y*h,r=body.r*Math.min(w,h)*(1.1-body.depth*.35);
      c.save();c.translate(x,y);
      c.globalAlpha=.12+body.depth*.28;
      const glow=c.createRadialGradient(-r*.28,-r*.32,r*.05,0,0,r);
      glow.addColorStop(0,'rgba(255,255,255,.9)');
      glow.addColorStop(.18,hexToRgba(body.color,.8));
      glow.addColorStop(1,hexToRgba(body.color,0));
      c.fillStyle=glow;c.beginPath();c.arc(0,0,r*1.9,0,TAU);c.fill();
      c.globalAlpha=.35+body.depth*.35;c.fillStyle=hexToRgba(body.color,.34);c.strokeStyle=hexToRgba(body.color,.55);c.lineWidth=1;
      c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.stroke();
      if(body.rings){c.rotate(body.phase*.08);c.strokeStyle=hexToRgba(body.color,.42);c.beginPath();c.ellipse(0,0,r*1.65,r*.43,.28,0,TAU);c.stroke();}
      c.restore();
    }
  }

  function drawObjects(c,w,h,time){
    for(const object of state.space.objects){
      if(object.kind==='data')drawDataCrystal(c,w,h,object,time);
      else if(object.kind==='mine')drawDebtMine(c,w,h,object,time);
      else if(object.kind==='scrap')drawScrap(c,w,h,object,time);
      else if(object.kind==='anomaly')drawAnomaly(c,w,h,object,time);
    }
  }

  function drawDataCrystal(c,w,h,object,time){
    const x=object.x*w,y=object.y*h,r=object.r*Math.min(w,h);
    c.save();c.translate(x,y);c.rotate(object.rotation);
    c.shadowColor='rgba(32,227,255,.82)';c.shadowBlur=22;
    c.beginPath();
    const vertices=11;
    for(let i=0;i<vertices;i++){
      const angle=i*TAU/vertices;
      const radius=r*(.76+.25*Math.sin(object.phase*1.7+i*2.31));
      const px=Math.cos(angle)*radius,py=Math.sin(angle)*radius;
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();
    const rock=c.createRadialGradient(-r*.28,-r*.32,r*.08,0,0,r);
    rock.addColorStop(0,'#527a94');rock.addColorStop(.38,'#17374d');rock.addColorStop(1,'#061521');
    c.fillStyle=rock;c.fill();c.strokeStyle='#71eaff';c.lineWidth=1.7;c.stroke();
    c.shadowBlur=0;
    for(let i=0;i<4;i++){
      const a=object.phase+i*1.61;c.fillStyle='rgba(2,7,16,.48)';c.beginPath();c.ellipse(Math.cos(a)*r*.36,Math.sin(a)*r*.31,r*.16,r*.1,a,0,TAU);c.fill();
    }
    c.rotate(-object.rotation);
    const pulse=1+Math.sin(time*.006+object.phase)*.08;
    c.shadowColor=currentWorldId()<=2?'rgba(32,227,255,.95)':'rgba(183,255,60,.95)';c.shadowBlur=18;
    c.fillStyle=currentWorldId()<=2?'#9af4ff':'#dfff9f';
    c.beginPath();c.arc(0,0,r*.36*pulse,0,TAU);c.fill();
    c.shadowBlur=0;c.fillStyle='#03111f';c.font=`900 ${Math.max(10,r*.42)}px Georgia`;c.textAlign='center';c.textBaseline='middle';c.fillText(object.label,0,1);
    c.fillStyle='#eafaff';c.font=`800 ${Math.max(7,r*.19)}px Arial`;c.fillText('PREGUNTA',0,r*1.45);
    c.restore();
  }

  function drawDebtMine(c,w,h,object,time){
    const x=object.x*w,y=object.y*h,r=object.r*Math.min(w,h);
    c.save();c.translate(x,y);c.rotate(object.rotation);
    c.shadowColor='rgba(255,92,126,.55)';c.shadowBlur=14;
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);c.fillStyle=i%2?'#a23352':'#d97052';
      c.beginPath();c.moveTo(r*.65,-r*.12);c.lineTo(r*1.45,0);c.lineTo(r*.65,r*.12);c.closePath();c.fill();
    }
    const grad=c.createRadialGradient(-r*.25,-r*.25,r*.1,0,0,r);
    grad.addColorStop(0,'#ffb073');grad.addColorStop(.38,'#8f2a46');grad.addColorStop(1,'#2d1021');
    c.fillStyle=grad;c.beginPath();c.arc(0,0,r*.78,0,TAU);c.fill();
    c.strokeStyle='rgba(255,225,195,.35)';c.lineWidth=1;c.stroke();
    c.fillStyle='#ffd2dc';c.font=`800 ${Math.max(7,r*.22)}px Arial`;c.textAlign='center';c.fillText('ERROR',0,r*1.75);
    c.restore();
  }

  function drawScrap(c,w,h,object){
    const x=object.x*w,y=object.y*h,r=object.r*Math.min(w,h);
    c.save();c.translate(x,y);c.rotate(object.rotation);
    const colors=['#143c5a','#205174','#0d2a46','#2d6a8b'];
    c.beginPath();
    for(let i=0;i<object.vertices;i++){
      const angle=i*TAU/object.vertices;
      const radius=r*(.72+.32*Math.sin(object.phase+i*2.17)*.5+.16);
      const px=Math.cos(angle)*radius,py=Math.sin(angle)*radius;
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();
    c.fillStyle=colors[object.vertices%colors.length];c.fill();
    c.strokeStyle='rgba(255,213,139,.2)';c.lineWidth=1;c.stroke();
    for(let i=0;i<3;i++){
      const angle=object.phase+i*2.1;c.fillStyle='rgba(15,8,20,.38)';c.beginPath();c.ellipse(Math.cos(angle)*r*.34,Math.sin(angle)*r*.3,r*.17,r*.11,angle,0,TAU);c.fill();
    }
    c.restore();
  }

  function drawAnomaly(c,w,h,object,time){
    const x=object.x*w,y=object.y*h,r=object.r*Math.min(w,h);
    const color=object.color||'#b7ff3c';
    const pulse=1+Math.sin(time*.006+object.phase)*.11;
    c.save();c.translate(x,y);

    // Halo exterior y rayos para que sea visible desde lejos.
    const halo=c.createRadialGradient(0,0,r*.15,0,0,r*2.8);
    halo.addColorStop(0,hexToRgba(color,.82));
    halo.addColorStop(.28,hexToRgba(color,.3));
    halo.addColorStop(1,hexToRgba(color,0));
    c.fillStyle=halo;c.beginPath();c.arc(0,0,r*2.8*pulse,0,TAU);c.fill();
    c.save();c.rotate(time*.00055+object.rotation);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      c.fillStyle=hexToRgba(color,.38);
      c.beginPath();c.moveTo(r*1.05,0);c.lineTo(r*2.05,-r*.08);c.lineTo(r*2.05,r*.08);c.closePath();c.fill();
    }
    c.restore();

    // Órbitas multicolores.
    for(let i=0;i<4;i++){
      c.save();c.rotate(time*(.00022+i*.00006)+(i*.7));
      c.strokeStyle=i===3?'rgba(255,255,255,.72)':hexToRgba(color,.78-i*.12);
      c.lineWidth=Math.max(1.2,r*.035);
      c.beginPath();c.ellipse(0,0,r*(1.2+i*.24),r*(.48+i*.11),i*.45,0,TAU);c.stroke();
      c.restore();
    }

    // Núcleo cristalino.
    c.shadowColor=color;c.shadowBlur=34;
    const core=c.createRadialGradient(-r*.25,-r*.28,r*.06,0,0,r*1.05);
    core.addColorStop(0,'#ffffff');core.addColorStop(.18,color);core.addColorStop(.65,hexToRgba(color,.72));core.addColorStop(1,'rgba(2,8,20,.9)');
    c.fillStyle=core;c.strokeStyle='#ffffff';c.lineWidth=Math.max(2,r*.05);
    c.beginPath();
    for(let i=0;i<8;i++){
      const a=-Math.PI/2+i*TAU/8;
      const rr=i%2===0?r*pulse:r*.68*pulse;
      const px=Math.cos(a)*rr,py=Math.sin(a)*rr;
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();c.fill();c.stroke();
    c.shadowBlur=0;
    c.fillStyle='#07111f';c.font=`900 ${Math.max(13,r*.38)}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillText('∑',0,1);

    // Placa de nombre legible.
    const nameSize=Math.max(10,r*.22);
    c.font=`900 ${nameSize}px Arial`;
    const width=Math.max(r*2.2,c.measureText(object.label).width+22);
    const py=r*1.55;
    c.fillStyle='rgba(2,10,24,.9)';c.strokeStyle=hexToRgba(color,.9);c.lineWidth=1.5;
    roundedRectPath(c,-width/2,py,width,nameSize*2.35,7);c.fill();c.stroke();
    c.fillStyle='#ffffff';c.textBaseline='alphabetic';c.fillText(object.label,0,py+nameSize*.95);
    c.fillStyle=color;c.font=`800 ${Math.max(8,nameSize*.62)}px Arial`;c.fillText('ASTRO MATEMÁTICO · BONO ×3',0,py+nameSize*1.82);
    c.restore();
  }

  function drawEnemies(c,w,h,time){
    for(const enemy of state.space.enemies)drawEnemy(c,w,h,enemy,time);
  }

  function drawEnemy(c,w,h,enemy,time){
    const x=enemy.x*w,y=enemy.y*h,r=enemy.r*Math.min(w,h);
    c.save();c.translate(x,y);c.rotate(Math.sin(enemy.phase)*.12);
    c.shadowColor='rgba(255,92,126,.5)';c.shadowBlur=12;
    if(enemy.kind==='broker'){
      c.fillStyle='#7e2445';c.beginPath();c.moveTo(0,r);c.lineTo(-r*1.25,-r*.45);c.lineTo(-r*.25,-r*.15);c.lineTo(0,-r*.85);c.lineTo(r*.25,-r*.15);c.lineTo(r*1.25,-r*.45);c.closePath();c.fill();
    }else if(enemy.kind==='cartel'){
      c.fillStyle='#902b59';c.beginPath();c.moveTo(0,-r);c.lineTo(r*1.15,r*.7);c.lineTo(r*.25,r*.45);c.lineTo(0,r*.95);c.lineTo(-r*.25,r*.45);c.lineTo(-r*1.15,r*.7);c.closePath();c.fill();
    }else if(enemy.kind==='arbitrage'){
      c.fillStyle='#6f2b63';c.fillRect(-r*1.15,-r*.38,r*.8,r*.9);c.fillRect(r*.35,-r*.38,r*.8,r*.9);c.fillStyle='#bd4d82';c.beginPath();c.moveTo(-r*.4,-r*.7);c.lineTo(r*.4,-r*.7);c.lineTo(r*.65,r*.65);c.lineTo(-r*.65,r*.65);c.closePath();c.fill();
    }else{
      c.strokeStyle='#ff6f96';c.lineWidth=Math.max(2,r*.16);c.beginPath();c.arc(0,0,r*.75,0,TAU);c.stroke();c.fillStyle='#522144';c.beginPath();polygon(c,0,0,r*.72,5,-Math.PI/2);c.fill();
    }
    c.shadowBlur=0;c.fillStyle='#ffcfda';c.beginPath();c.arc(0,-r*.12,r*.2,0,TAU);c.fill();
    c.fillStyle='rgba(8,3,12,.75)';c.fillRect(-r*.65,r*1.13,r*1.3,4);c.fillStyle=enemy.hp/enemy.maxHp>.5?'#b7ff3c':'#ff4fd8';c.fillRect(-r*.65,r*1.13,r*1.3*(enemy.hp/enemy.maxHp),4);
    c.restore();
  }

  function drawBoss(c,w,h,time){
    const boss=state.space.boss;
    if(!boss||boss.dead)return;
    const drawOne=(member,shielded)=>{
      if(member.dead)return;
      const x=member.x*w,y=member.y*h,r=member.r*Math.min(w,h);
      c.save();c.translate(x,y);
      c.filter=`hue-rotate(${(member.variant||0)*62}deg)`;
      if(member.model==='swan')drawSwanBoss(c,r,time);
      else if(member.model==='leviathan')drawLeviathanBoss(c,r,time);
      else drawWorldBossModel(c,r,member.model,time+(member.variant||0)*310);
      c.filter='none';
      if(shielded){
        c.strokeStyle=`rgba(72,239,189,${.45+.25*Math.sin(time*.006+(member.variant||0))})`;c.lineWidth=3;
        c.beginPath();c.ellipse(0,0,r*1.45,r*1.05,time*.0006,0,TAU);c.stroke();
        c.beginPath();c.ellipse(0,0,r*1.08,r*1.4,-time*.0005,0,TAU);c.stroke();
      }
      if(boss.members){
        c.fillStyle='rgba(3,10,24,.88)';c.strokeStyle='rgba(32,227,255,.38)';c.lineWidth=1;
        c.beginPath();c.roundRect(-r*.72,r*1.08,r*1.44,16,6);c.fill();c.stroke();
        c.fillStyle='#dffbff';c.font='900 9px system-ui';c.textAlign='center';c.fillText(`G${(member.variant||0)+1}`,0,r*1.08+11);
      }
      c.restore();
    };
    if(boss.members){
      for(const member of boss.members)drawOne(member,boss.shielded);
      return;
    }
    drawOne(boss,boss.shielded);
  }

  function drawWorldBossModel(c,r,model,time){
    c.shadowColor='rgba(255,92,126,.55)';c.shadowBlur=24;
    if(model==='ledger'){
      c.fillStyle='#7b2947';c.beginPath();c.moveTo(0,r);c.lineTo(-r*1.4,-r*.55);c.lineTo(-r*.42,-r*.25);c.lineTo(0,-r);c.lineTo(r*.42,-r*.25);c.lineTo(r*1.4,-r*.55);c.closePath();c.fill();
      c.strokeStyle='#20e3ff';c.lineWidth=3;c.beginPath();c.moveTo(-r*.8,0);c.lineTo(r*.8,0);c.moveTo(0,-r*.65);c.lineTo(0,r*.6);c.stroke();
    }else if(model==='parabola'){
      c.fillStyle='#6f2c63';c.beginPath();c.moveTo(-r*1.2,-r*.45);c.quadraticCurveTo(0,r*1.2,r*1.2,-r*.45);c.lineTo(r*.65,-r*.95);c.quadraticCurveTo(0,r*.2,-r*.65,-r*.95);c.closePath();c.fill();
      c.strokeStyle='#20e3ff';c.lineWidth=3;c.beginPath();c.arc(0,-r*.2,r*.34,0,TAU);c.stroke();
    }else if(model==='harmonic'){
      c.fillStyle='#872e55';for(let i=0;i<3;i++){c.save();c.rotate(i*TAU/3+time*.0004);c.beginPath();c.ellipse(0,-r*.45,r*.35,r*1.05,0,0,TAU);c.fill();c.restore();}
      c.fillStyle='#20e3ff';c.beginPath();c.arc(0,0,r*.35,0,TAU);c.fill();
    }else{
      c.strokeStyle='#aa63ff';c.lineWidth=r*.22;c.beginPath();c.arc(0,0,r*.78,0,TAU);c.stroke();
      c.fillStyle='#481c48';c.beginPath();polygon(c,0,0,r*.8,6,time*.0008);c.fill();
      c.fillStyle='#b7ff3c';c.beginPath();c.arc(0,0,r*.25,0,TAU);c.fill();
    }
    c.shadowBlur=0;
  }

  function drawSwanBoss(c,r,time){
    c.shadowColor='rgba(167,108,255,.75)';c.shadowBlur=30;
    c.fillStyle='#1d132d';
    c.beginPath();c.moveTo(0,-r*.8);c.bezierCurveTo(-r*.2,-r*.4,-r*.2,-r*.05,-r*.05,r*.25);c.bezierCurveTo(-r*.55,r*.12,-r*1.2,-r*.15,-r*1.5,-r*.65);c.bezierCurveTo(-r*1.2,r*.45,-r*.55,r*.95,0,r*.75);c.bezierCurveTo(r*.55,r*.95,r*1.2,r*.45,r*1.5,-r*.65);c.bezierCurveTo(r*1.2,-r*.15,r*.55,r*.12,r*.05,r*.25);c.bezierCurveTo(r*.2,-r*.05,r*.2,-r*.4,0,-r*.8);c.fill();
    c.strokeStyle='#7f6bff';c.lineWidth=2;c.stroke();
    c.fillStyle='#ff4fd8';c.beginPath();c.arc(0,r*.18,r*.21,0,TAU);c.fill();
    c.shadowBlur=0;
  }

  function drawLeviathanBoss(c,r,time){
    c.shadowColor='rgba(255,92,126,.8)';c.shadowBlur=34;
    c.fillStyle='#4d1638';
    c.beginPath();c.moveTo(0,-r);c.lineTo(r*.55,-r*.45);c.lineTo(r*1.5,-r*.72);c.lineTo(r*1.15,r*.05);c.lineTo(r*1.55,r*.7);c.lineTo(r*.45,r*.48);c.lineTo(0,r);c.lineTo(-r*.45,r*.48);c.lineTo(-r*1.55,r*.7);c.lineTo(-r*1.15,r*.05);c.lineTo(-r*1.5,-r*.72);c.lineTo(-r*.55,-r*.45);c.closePath();c.fill();
    c.strokeStyle='#ff8aaa';c.lineWidth=2;c.stroke();
    c.save();c.rotate(time*.001);c.strokeStyle='#20e3ff';c.lineWidth=4;c.beginPath();polygon(c,0,0,r*.48,8,0);c.stroke();c.restore();
    c.fillStyle='#b7ff3c';c.beginPath();c.arc(0,0,r*.2,0,TAU);c.fill();
    c.shadowBlur=0;
  }

  function drawProjectiles(c,w,h,time){
    c.save();c.globalCompositeOperation='lighter';
    for(const p of state.space.projectiles){
      const x=p.x*w,y=p.y*h,r=Math.max(2,p.r*Math.min(w,h));
      const grad=c.createLinearGradient(x,y+18,x,y-18);grad.addColorStop(0,'rgba(72,239,189,0)');grad.addColorStop(.45,'#b7ff3c');grad.addColorStop(1,'#f4fbff');
      c.strokeStyle=grad;c.lineWidth=r*1.5;c.beginPath();c.moveTo(x,y+16);c.lineTo(x,y-10);c.stroke();
      c.fillStyle='#f4fbff';c.beginPath();c.arc(x,y-10,r,0,TAU);c.fill();
    }
    c.restore();
  }

  function drawEnemyProjectiles(c,w,h){
    c.save();c.globalCompositeOperation='lighter';
    for(const p of state.space.enemyProjectiles){
      const x=p.x*w,y=p.y*h,r=Math.max(2,p.r*Math.min(w,h));
      c.fillStyle=p.kind==='boss'?'#7f6bff':'#ff4fd8';c.shadowColor=c.fillStyle;c.shadowBlur=12;
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill();
    }
    c.restore();
  }

  function drawPlayer(c,w,h,time){
    const player=state.space.player;
    const x=player.x*w,y=player.y*h;
    const scale=Math.min(w,h)*.034;
    c.save();c.translate(x,y);c.rotate(player.tilt);
    const enginePulse=1+Math.sin(time*.02)*.12;
    c.globalCompositeOperation='lighter';
    for(const offset of[-.32,.32]){
      const grad=c.createLinearGradient(0,scale*.7,0,scale*2.5*enginePulse);grad.addColorStop(0,'rgba(72,239,189,.95)');grad.addColorStop(.45,'rgba(255,182,74,.55)');grad.addColorStop(1,'rgba(255,92,126,0)');
      c.fillStyle=grad;c.beginPath();c.moveTo(scale*offset-scale*.13,scale*.65);c.lineTo(scale*offset+scale*.13,scale*.65);c.lineTo(scale*offset,scale*2.35*enginePulse);c.closePath();c.fill();
    }
    c.globalCompositeOperation='source-over';
    c.shadowColor='rgba(72,239,189,.35)';c.shadowBlur=16;
    c.fillStyle='#c99a55';c.beginPath();c.moveTo(0,-scale*1.25);c.lineTo(-scale*.36,-scale*.35);c.lineTo(-scale*1.45,scale*.48);c.lineTo(-scale*.55,scale*.38);c.lineTo(-scale*.34,scale*.92);c.lineTo(0,scale*.58);c.lineTo(scale*.34,scale*.92);c.lineTo(scale*.55,scale*.38);c.lineTo(scale*1.45,scale*.48);c.lineTo(scale*.36,-scale*.35);c.closePath();c.fill();
    const body=c.createLinearGradient(-scale*.3,0,scale*.35,0);body.addColorStop(0,'#7f5a3c');body.addColorStop(.45,'#f4fbff');body.addColorStop(1,'#a4733d');
    c.fillStyle=body;c.beginPath();c.moveTo(0,-scale*1.45);c.lineTo(scale*.42,-scale*.35);c.lineTo(scale*.27,scale*.7);c.lineTo(0,scale*1.02);c.lineTo(-scale*.27,scale*.7);c.lineTo(-scale*.42,-scale*.35);c.closePath();c.fill();
    c.fillStyle='#b7ff3c';c.shadowColor='rgba(72,239,189,.8)';c.shadowBlur=12;c.beginPath();c.ellipse(0,-scale*.38,scale*.22,scale*.42,0,0,TAU);c.fill();
    c.shadowBlur=0;c.strokeStyle='rgba(34,14,39,.55)';c.lineWidth=1.4;c.stroke();
    if(performance.now()<state.space.invulnerableUntil){
      c.strokeStyle=`rgba(72,239,189,${.38+.3*Math.sin(time*.015)})`;c.lineWidth=2.5;c.beginPath();c.ellipse(0,0,scale*1.72,scale*1.45,time*.002,0,TAU);c.stroke();
    }
    c.restore();
  }

  function drawExplosions(c,w,h,time){
    for(const explosion of state.space.explosions){
      const x=explosion.x*w,y=explosion.y*h,r=explosion.r*Math.min(w,h)*(1+explosion.age*2.2);
      const alpha=clamp(explosion.life,0,1);
      c.save();c.translate(x,y);c.globalAlpha=alpha;c.globalCompositeOperation='lighter';
      const color=explosion.kind==='data'?'72,239,189':explosion.kind==='boss'?'255,92,126':explosion.kind==='danger'?'255,92,126':'255,182,74';
      c.strokeStyle=`rgba(${color},${alpha})`;c.lineWidth=2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
      for(let i=0;i<9;i++){
        const angle=explosion.seed+i*TAU/9;const inner=r*.25,outer=r*(.75+(i%3)*.12);
        c.strokeStyle=`rgba(${color},${alpha*.75})`;c.beginPath();c.moveTo(Math.cos(angle)*inner,Math.sin(angle)*inner);c.lineTo(Math.cos(angle)*outer,Math.sin(angle)*outer);c.stroke();
      }
      c.restore();
    }
  }

  function drawWarpTransition(c,w,h,time){
    const progress=1-clamp((state.space.transitionAt-time)/2100,0,1);
    c.save();c.translate(w/2,h/2);c.globalCompositeOperation='lighter';
    for(let i=0;i<90;i++){
      const angle=i*2.399+progress*1.8;const base=((i*37)%100)/100;const radius=(base+progress*1.4)*Math.max(w,h)*.55;
      const x=Math.cos(angle)*radius,y=Math.sin(angle)*radius;
      c.strokeStyle=i%3===0?'rgba(72,239,189,.35)':'rgba(255,182,74,.24)';c.lineWidth=1+(i%4)*.4;
      c.beginPath();c.moveTo(x*.72,y*.72);c.lineTo(x,y);c.stroke();
    }
    c.restore();
    c.fillStyle='rgba(15,8,23,.42)';c.fillRect(0,0,w,h);
    c.fillStyle='#f4fbff';c.font=`900 ${Math.max(22,w*.025)}px Impact, sans-serif`;c.textAlign='center';c.fillText(state.space.transitionTarget==='finalBoss'?'ABRIENDO SINGULARIDAD FINAL':'SALTO AL SIGUIENTE SECTOR',w/2,h*.48);
    c.fillStyle='#b7ff3c';c.font=`700 ${Math.max(10,w*.009)}px Arial`;c.fillText('RECALCULANDO COORDENADAS ECONÓMICAS',w/2,h*.53);
  }

  function polygon(c,x,y,r,sides,rotation=0){
    for(let i=0;i<sides;i++){
      const angle=rotation+i*TAU/sides,px=x+Math.cos(angle)*r,py=y+Math.sin(angle)*r;
      if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
    }
    c.closePath();
  }

  function roundedRectPath(c,x,y,w,h,r){
    const radius=Math.min(r,w/2,h/2);
    c.beginPath();
    c.moveTo(x+radius,y);
    c.lineTo(x+w-radius,y);c.quadraticCurveTo(x+w,y,x+w,y+radius);
    c.lineTo(x+w,y+h-radius);c.quadraticCurveTo(x+w,y+h,x+w-radius,y+h);
    c.lineTo(x+radius,y+h);c.quadraticCurveTo(x,y+h,x,y+h-radius);
    c.lineTo(x,y+radius);c.quadraticCurveTo(x,y,x+radius,y);
    c.closePath();
  }

  function hexToRgba(hex,alpha){
    const clean=hex.replace('#','');
    const full=clean.length===3?clean.split('').map(ch=>ch+ch).join(''):clean;
    const number=parseInt(full,16);
    return `rgba(${number>>16&255},${number>>8&255},${number&255},${alpha})`;
  }

  // ------------------------------------------------------------------
  // VISUALIZACIONES DE PREGUNTAS
  // ------------------------------------------------------------------
  function drawCurrentVisual(){
    const visual=state.currentChallenge?.question?.visual;
    if(!visual||els.drawer.hidden)return;
    const {w,h}=prepCanvas(els.mini,mctx);
    drawVisualBackground(mctx,w,h);
    if(visual.kind==='plot')drawPlotVisual(mctx,w,h,visual);
    else if(visual.kind==='mapping')drawMappingVisual(mctx,w,h,visual);
    else if(visual.kind==='model')drawModelVisual(mctx,w,h,visual);
    else if(visual.kind==='composition')drawCompositionVisual(mctx,w,h,visual);
    else if(visual.kind==='table')drawTableVisual(mctx,w,h,visual);
    else if(visual.kind==='catalog')drawCatalogVisual(mctx,w,h,visual);
    else if(visual.kind==='sets')drawSetsVisual(mctx,w,h,visual);
    else if(visual.kind==='transformCards')drawTransformCards(mctx,w,h,visual);
    else if(visual.kind==='piecewise')drawPiecewiseVisual(mctx,w,h,visual);
    else drawFallbackVisual(mctx,w,h);
  }

  function drawVisualBackground(c,w,h){
    c.fillStyle='#090610';c.fillRect(0,0,w,h);
    const grad=c.createRadialGradient(w*.55,h*.45,0,w*.55,h*.45,Math.max(w,h)*.75);grad.addColorStop(0,'rgba(72,239,189,.06)');grad.addColorStop(1,'rgba(9,6,16,0)');c.fillStyle=grad;c.fillRect(0,0,w,h);
    c.strokeStyle='rgba(255,213,139,.04)';c.lineWidth=1;
    for(let x=0;x<w;x+=28){c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.stroke();}
    for(let y=0;y<h;y+=28){c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
  }

  function drawPlotVisual(c,w,h,v){
    const pad={l:48,r:18,t:18,b:38};
    const xMin=Number(v.xMin??-5),xMax=Number(v.xMax??5),yMin=Number(v.yMin??-5),yMax=Number(v.yMax??5);
    const mapX=x=>pad.l+(x-xMin)/(xMax-xMin)*(w-pad.l-pad.r);
    const mapY=y=>h-pad.b-(y-yMin)/(yMax-yMin)*(h-pad.t-pad.b);
    const inside=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=xMin&&x<=xMax&&y>=yMin&&y<=yMax;

    if(v.shadeDomain){
      const x1=clamp(mapX(v.shadeDomain[0]),pad.l,w-pad.r),x2=clamp(mapX(v.shadeDomain[1]),pad.l,w-pad.r);
      c.fillStyle='rgba(72,239,189,.055)';c.fillRect(Math.min(x1,x2),pad.t,Math.abs(x2-x1),h-pad.t-pad.b);
    }
    c.strokeStyle='rgba(255,244,223,.09)';c.lineWidth=1;
    const xStep=niceStep((xMax-xMin)/7),yStep=niceStep((yMax-yMin)/6);
    c.font='10px Arial';c.fillStyle='rgba(202,187,214,.65)';
    for(let x=Math.ceil(xMin/xStep)*xStep;x<=xMax+1e-9;x+=xStep){const px=mapX(x);c.beginPath();c.moveTo(px,pad.t);c.lineTo(px,h-pad.b);c.stroke();if(Math.abs(x)>1e-9)c.fillText(formatTick(x),px-7,h-pad.b+15);}
    for(let y=Math.ceil(yMin/yStep)*yStep;y<=yMax+1e-9;y+=yStep){const py=mapY(y);c.beginPath();c.moveTo(pad.l,py);c.lineTo(w-pad.r,py);c.stroke();if(Math.abs(y)>1e-9)c.fillText(formatTick(y),5,py+3);}
    c.strokeStyle='rgba(255,244,223,.36)';c.lineWidth=1.4;
    if(xMin<=0&&xMax>=0){const px=mapX(0);c.beginPath();c.moveTo(px,pad.t);c.lineTo(px,h-pad.b);c.stroke();}
    if(yMin<=0&&yMax>=0){const py=mapY(0);c.beginPath();c.moveTo(pad.l,py);c.lineTo(w-pad.r,py);c.stroke();}

    (v.asymptotes||[]).forEach(a=>{
      c.save();c.setLineDash([5,5]);c.strokeStyle='rgba(255,92,126,.55)';c.lineWidth=1.2;c.beginPath();
      if(Number.isFinite(a.x)){const px=mapX(a.x);c.moveTo(px,pad.t);c.lineTo(px,h-pad.b);}
      if(Number.isFinite(a.y)){const py=mapY(a.y);c.moveTo(pad.l,py);c.lineTo(w-pad.r,py);}
      c.stroke();c.restore();
    });

    const palette=['#20e3ff','#b7ff3c','#ff4fd8','#7f6bff','#f4fbff'];
    (v.curves||[]).forEach((curve,index)=>{
      c.strokeStyle=palette[index%palette.length];c.lineWidth=2.4;c.beginPath();
      let drawing=false,lastY=null;
      const samples=Math.max(240,Math.round(w*1.4));
      for(let i=0;i<=samples;i++){
        const x=xMin+(xMax-xMin)*i/samples;
        const y=evaluateCurve(curve,x);
        const px=mapX(x),py=mapY(y);
        const valid=Number.isFinite(y)&&py>pad.t-30&&py<h-pad.b+30&&(!Number.isFinite(lastY)||Math.abs(py-lastY)<h*.52);
        if(!valid){drawing=false;lastY=null;continue;}
        if(!drawing){c.moveTo(px,py);drawing=true;}else c.lineTo(px,py);
        lastY=py;
      }
      c.stroke();
    });

    if(v.convexChord&&v.curves?.[0]){
      const curve=v.curves[0],xa=xMin+(xMax-xMin)*.28,xb=xMin+(xMax-xMin)*.72,ya=evaluateCurve(curve,xa),yb=evaluateCurve(curve,xb);
      if(inside(xa,ya)&&inside(xb,yb)){c.save();c.setLineDash([7,4]);c.strokeStyle='rgba(255,244,223,.55)';c.lineWidth=1.4;c.beginPath();c.moveTo(mapX(xa),mapY(ya));c.lineTo(mapX(xb),mapY(yb));c.stroke();c.restore();}
    }
    if(v.horizontalTest){
      const y=yMin+(yMax-yMin)*.44;c.save();c.setLineDash([6,5]);c.strokeStyle='rgba(255,92,126,.62)';c.beginPath();c.moveTo(pad.l,mapY(y));c.lineTo(w-pad.r,mapY(y));c.stroke();c.restore();
    }
    (v.points||[]).forEach(([x,y])=>{
      if(!inside(x,y))return;c.fillStyle='#f4fbff';c.strokeStyle='#140b1b';c.lineWidth=2;c.beginPath();c.arc(mapX(x),mapY(y),4,0,TAU);c.fill();c.stroke();
    });
    c.fillStyle='rgba(218,204,226,.75)';c.font='10px Arial';c.textAlign='right';c.fillText(v.xLabel||'x',w-pad.r,h-8);c.save();c.translate(12,pad.t);c.rotate(-Math.PI/2);c.textAlign='right';c.fillText(v.yLabel||'y',0,0);c.restore();
    if(v.legend){
      c.textAlign='left';(v.curves||[]).forEach((curve,index)=>{const x=pad.l+8+index*72;c.fillStyle=palette[index%palette.length];c.fillRect(x,pad.t+4,12,3);c.fillStyle='rgba(255,244,223,.78)';c.fillText(curve.label||`f${index+1}`,x+17,pad.t+9);});
    }
  }

  function evaluateCurve(curve,x){
    const h=Number(curve.h||0),k=Number(curve.k||0),a=Number(curve.a??1),b=Number(curve.b??1),c=Number(curve.c||0);
    if(curve.kind==='line')return Number(curve.m)*x+Number(curve.b||0);
    if(curve.kind==='quadratic')return a*Math.pow(x-h,2)+k;
    if(curve.kind==='abs')return a*Math.abs(x-h)+k;
    if(curve.kind==='rational')return a/(x-h)+k;
    if(curve.kind==='polynomial')return (curve.coeffs||[]).reduce((sum,coef,index)=>sum+Number(coef)*Math.pow(x,index),0);
    if(curve.kind==='sqrt')return x>=h?a*Math.sqrt(x-h)+k:NaN;
    if(curve.kind==='sin')return k+a*Math.sin(b*(x-c));
    if(curve.kind==='cos')return k+a*Math.cos(b*(x-c));
    if(curve.kind==='tan')return k+a*Math.tan(b*(x-c));
    if(curve.kind==='atan')return k+a*Math.atan(b*(x-c));
    if(curve.kind==='exp')return k+a*Math.pow(Number(curve.base||Math.E),x-h);
    if(curve.kind==='log')return x>h?k+a*Math.log(x-h)/Math.log(Number(curve.base||Math.E)):NaN;
    return NaN;
  }

  function niceStep(raw){
    if(!Number.isFinite(raw)||raw<=0)return 1;
    const power=Math.pow(10,Math.floor(Math.log10(raw)));const fraction=raw/power;
    return (fraction<1.5?1:fraction<3?2:fraction<7?5:10)*power;
  }
  function formatTick(value){const rounded=Math.abs(value)<1e-9?0:Number(value.toFixed(2));return String(rounded);}

  function drawMappingVisual(c,w,h,v){
    c.fillStyle='rgba(255,244,223,.82)';c.font='800 11px Arial';c.textAlign='center';c.fillText(v.title||'RELACIÓN',w/2,24);
    const leftX=w*.28,rightX=w*.72;const top=50;const usable=h-78;
    const left=v.left||[],right=v.right||[];
    const points=[];
    left.forEach((label,index)=>{const y=top+(index+.5)*usable/Math.max(1,left.length);points.push({side:'l',index,x:leftX,y});drawMappingNode(c,leftX,y,label,'#20e3ff');});
    right.forEach((label,index)=>{const y=top+(index+.5)*usable/Math.max(1,right.length);points.push({side:'r',index,x:rightX,y});drawMappingNode(c,rightX,y,label,'#b7ff3c');});
    c.strokeStyle='rgba(255,244,223,.46)';c.lineWidth=1.5;
    (v.arrows||[]).forEach(([from,to])=>{const a=points.find(p=>p.side==='l'&&p.index===from),b=points.find(p=>p.side==='r'&&p.index===to);if(!a||!b)return;drawArrowLine(c,a.x+28,a.y,b.x-28,b.y);});
    c.fillStyle='rgba(183,169,195,.7)';c.font='9px Arial';c.fillText('DOMINIO',leftX,h-14);c.fillText('RANGO',rightX,h-14);
  }

  function drawMappingNode(c,x,y,label,color){
    c.fillStyle='rgba(17,10,25,.9)';c.strokeStyle=color;c.lineWidth=1.5;c.beginPath();c.arc(x,y,23,0,TAU);c.fill();c.stroke();c.fillStyle='#f4fbff';c.font='700 11px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(String(label),x,y);
  }

  function drawArrowLine(c,x1,y1,x2,y2){
    const angle=Math.atan2(y2-y1,x2-x1);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.beginPath();c.moveTo(x2,y2);c.lineTo(x2-Math.cos(angle-.45)*8,y2-Math.sin(angle-.45)*8);c.lineTo(x2-Math.cos(angle+.45)*8,y2-Math.sin(angle+.45)*8);c.closePath();c.fillStyle=c.strokeStyle;c.fill();
  }

  function drawModelVisual(c,w,h,v){
    c.textAlign='center';c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.fillText(v.title||'CÁLCULO',w/2,28);
    const boxW=Math.min(w*.82,350),boxH=66,x=(w-boxW)/2,y=48;
    roundRect(c,x,y,boxW,boxH,14);c.fillStyle='rgba(255,182,74,.08)';c.fill();c.strokeStyle='rgba(255,182,74,.35)';c.stroke();
    c.fillStyle='#f4fbff';c.font=`900 ${Math.max(17,Math.min(27,w*.055))}px Georgia`;c.fillText(v.formula||'f(x)',w/2,y+40);
    const metrics=v.metrics||[];const cardW=Math.min(120,(w-36)/Math.max(1,metrics.length));
    metrics.forEach((item,index)=>{const cx=w/2+(index-(metrics.length-1)/2)*(cardW+8);roundRect(c,cx-cardW/2,y+86,cardW,74,10);c.fillStyle='rgba(72,239,189,.055)';c.fill();c.strokeStyle='rgba(72,239,189,.22)';c.stroke();c.fillStyle='rgba(184,169,195,.78)';c.font='8px Arial';c.fillText(String(item[0]).toUpperCase(),cx,y+109);c.fillStyle='#b9f7ff';c.font='900 18px Arial';c.fillText(String(item[1]),cx,y+139);});
  }

  function drawCompositionVisual(c,w,h,v){
    c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.textAlign='center';c.fillText(v.title||'COMPOSICIÓN',w/2,27);
    const nodes=v.nodes||[];const positions=[];
    const horizontal=w>360||nodes.length<=3;
    nodes.forEach((label,index)=>{
      let x,y;
      if(horizontal){x=34+(w-68)*(nodes.length===1?.5:index/(nodes.length-1));y=h*.52;}
      else{x=index%2?w*.7:w*.3;y=55+Math.floor(index/2)*75;}
      positions.push({x,y});
    });
    c.strokeStyle='rgba(255,244,223,.43)';c.lineWidth=1.5;
    (v.arrows||[]).forEach(([from,to])=>{const a=positions[from],b=positions[to];if(a&&b)drawArrowLine(c,a.x+Math.sign(b.x-a.x)*31,a.y,b.x-Math.sign(b.x-a.x)*31,b.y);});
    positions.forEach((p,index)=>{roundRect(c,p.x-30,p.y-24,60,48,10);c.fillStyle=index%2?'rgba(72,239,189,.1)':'rgba(255,182,74,.1)';c.fill();c.strokeStyle=index%2?'#b7ff3c':'#20e3ff';c.stroke();c.fillStyle='#f4fbff';c.font=`800 ${nodes.length>4?9:11}px Arial`;wrapCanvasText(c,String(nodes[index]),p.x,p.y-4,52,12);});
  }

  function drawTableVisual(c,w,h,v){
    c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.textAlign='center';c.fillText(v.title||'TABLA',w/2,25);
    const headers=v.headers||[],rows=v.rows||[];const cols=Math.max(1,headers.length);const x=24,y=42,tableW=w-48,rowH=Math.min(34,(h-y-18)/Math.max(1,rows.length+1));const colW=tableW/cols;
    headers.forEach((head,index)=>{c.fillStyle='rgba(255,182,74,.16)';c.fillRect(x+index*colW,y,colW,rowH);c.strokeStyle='rgba(255,213,139,.25)';c.strokeRect(x+index*colW,y,colW,rowH);c.fillStyle='#b9f7ff';c.font='800 10px Arial';c.fillText(String(head),x+(index+.5)*colW,y+rowH*.65);});
    rows.forEach((row,r)=>row.forEach((value,col)=>{const yy=y+(r+1)*rowH;c.fillStyle=r%2?'rgba(255,255,255,.025)':'rgba(72,239,189,.035)';c.fillRect(x+col*colW,yy,colW,rowH);c.strokeStyle='rgba(255,213,139,.12)';c.strokeRect(x+col*colW,yy,colW,rowH);c.fillStyle='#dcefff';c.font='10px Arial';c.fillText(String(value),x+(col+.5)*colW,yy+rowH*.65);}));
  }

  function drawCatalogVisual(c,w,h,v){
    c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.textAlign='center';c.fillText('CATÁLOGO ESENCIAL',w/2,26);
    const items=v.items||[];const cols=2,rows=Math.ceil(items.length/cols),gap=10,cardW=(w-46-gap)/cols,cardH=(h-58-(rows-1)*gap)/rows;
    items.forEach((item,index)=>{const col=index%cols,row=Math.floor(index/cols),x=18+col*(cardW+gap),y=42+row*(cardH+gap);roundRect(c,x,y,cardW,cardH,11);c.fillStyle=index%2?'rgba(72,239,189,.06)':'rgba(255,182,74,.06)';c.fill();c.strokeStyle=index%2?'rgba(72,239,189,.26)':'rgba(255,182,74,.26)';c.stroke();c.fillStyle='#91abc0';c.font='8px Arial';c.fillText(item[0],x+cardW/2,y+18);c.fillStyle=index%2?'#b7ff3c':'#20e3ff';c.font=`900 ${Math.min(28,cardH*.38)}px Georgia`;c.fillText(item[1],x+cardW/2,y+cardH*.67);});
  }

  function drawSetsVisual(c,w,h,v){
    c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.textAlign='center';c.fillText(v.title||'DOMINIOS',w/2,26);
    const r=Math.min(w,h)*.24,cx1=w*.42,cx2=w*.58,cy=h*.54;
    c.globalAlpha=.72;c.fillStyle='rgba(255,182,74,.22)';c.beginPath();c.arc(cx1,cy,r,0,TAU);c.fill();c.fillStyle='rgba(72,239,189,.22)';c.beginPath();c.arc(cx2,cy,r,0,TAU);c.fill();c.globalAlpha=1;
    c.strokeStyle='#20e3ff';c.beginPath();c.arc(cx1,cy,r,0,TAU);c.stroke();c.strokeStyle='#b7ff3c';c.beginPath();c.arc(cx2,cy,r,0,TAU);c.stroke();
    c.fillStyle='#f4fbff';c.font='800 11px Arial';c.fillText(v.left||'Dom(f)',cx1-r*.45,cy);c.fillText(v.right||'Dom(g)',cx2+r*.45,cy);c.fillStyle='#b9f7ff';c.fillText(v.middle||'∩',w/2,cy+4);
  }

  function drawTransformCards(c,w,h,v){
    c.fillStyle='#b7ff3c';c.font='900 11px Arial';c.textAlign='center';c.fillText('TRANSFORMACIONES',w/2,26);
    const items=v.items||[];const cardW=(w-50)/2,cardH=(h-64)/2;
    items.forEach((item,index)=>{const x=18+(index%2)*(cardW+14),y=42+Math.floor(index/2)*(cardH+8);roundRect(c,x,y,cardW,cardH,10);c.fillStyle=index%2?'rgba(72,239,189,.055)':'rgba(255,182,74,.055)';c.fill();c.strokeStyle=index%2?'rgba(72,239,189,.25)':'rgba(255,182,74,.25)';c.stroke();c.fillStyle='#f4fbff';c.font='900 15px Georgia';c.fillText(item[0],x+cardW/2,y+cardH*.43);c.fillStyle=index%2?'#b7ff3c':'#20e3ff';c.font='900 24px Arial';c.fillText(item[1],x+cardW/2,y+cardH*.76);});
  }

  function drawPiecewiseVisual(c,w,h,v){
    const threshold=Number(v.threshold||10),m1=Number(v.slopes?.[0]||1),m2=Number(v.slopes?.[1]||.5),fixed=Number(v.fixed||0);
    drawPlotVisual(c,w,h,{kind:'plot',xMin:0,xMax:threshold*2,yMin:Math.max(0,fixed-30),yMax:fixed+m1*threshold+m2*threshold+60,xLabel:'q',yLabel:'C(q)',points:[[threshold,fixed+m1*threshold]],curves:[{kind:'piecewise-eval'}]});
    const pad={l:48,r:18,t:18,b:38};const mapX=x=>pad.l+x/(threshold*2)*(w-pad.l-pad.r);const yMin=Math.max(0,fixed-30),yMax=fixed+m1*threshold+m2*threshold+60;const mapY=y=>h-pad.b-(y-yMin)/(yMax-yMin)*(h-pad.t-pad.b);
    c.strokeStyle='#20e3ff';c.lineWidth=2.5;c.beginPath();c.moveTo(mapX(0),mapY(fixed));c.lineTo(mapX(threshold),mapY(fixed+m1*threshold));c.lineTo(mapX(threshold*2),mapY(fixed+m1*threshold+m2*threshold));c.stroke();
  }

  function drawFallbackVisual(c,w,h){c.fillStyle='#20e3ff';c.font='900 58px Georgia';c.textAlign='center';c.fillText(currentWorldId()<=2?'∂':'∫',w/2,h/2+15);}

  function roundRect(c,x,y,w,h,r){
    const radius=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+radius,y);c.arcTo(x+w,y,x+w,y+h,radius);c.arcTo(x+w,y+h,x,y+h,radius);c.arcTo(x,y+h,x,y,radius);c.arcTo(x,y,x+w,y,radius);c.closePath();
  }

  function wrapCanvasText(c,text,x,y,maxWidth,lineHeight){
    const words=text.split(/\s+/);let line='',lines=[];
    for(const word of words){const test=line?`${line} ${word}`:word;if(c.measureText(test).width>maxWidth&&line){lines.push(line);line=word;}else line=test;}if(line)lines.push(line);
    lines.slice(0,3).forEach((value,index)=>c.fillText(value,x,y+(index-(Math.min(lines.length,3)-1)/2)*lineHeight));
  }

  // ------------------------------------------------------------------
  // MENÚS, INTEGRIDAD, INFORMES Y SCORM
  // ------------------------------------------------------------------
  function showHow(){
    showModal('Manual de vuelo',`
      <ol>
        <li><strong>Selecciona entre 2 y 4 sectores.</strong> Cada sector incluye automáticamente sus subtemas y 25 asteroides matemáticos obligatorios.</li>
        <li>Mueve la nave con <strong>flechas o WASD</strong>. Dispara con <strong>Espacio, clic o PULSO</strong>. Esquiva el campo masivo de asteroides. Al chocar, una respuesta correcta suma puntos y activa el Pulso Sigma; una respuesta incorrecta resta puntos y el asteroide escapa. La brújula guía hacia astros matemáticos que aparecen sin límite. Cada astro respondido correctamente vale tres asteroides: suma el bono triple y avanza tres desafíos del sector.</li>
        <li>En cada escuadra, al destruir el <strong>50 % de los enemigos</strong> se abre un control matemático avanzado. Si fallas, reaparecen todos los interceptores destruidos y debes volver a alcanzar la mitad.</li>
        <li>El <strong>guardián final tiene cuatro vidas</strong>. Debes destruirlo cuatro veces y validar cada destrucción con una pregunta altamente compleja. Si fallas, recupera la vida y debes destruir nuevamente esa fase.</li>
        <li>Los <strong>astros matemáticos</strong> son opcionales y aparecen indefinidamente. Cada acierto entrega un bono equivalente a tres asteroides normales y aumenta en tres el progreso obligatorio del sector; la brújula indica el astro más cercano.</li>
        <li>Después de completar los desafíos de cada sector aparecen interceptores y un guardián con escudo matemático.</li>
        <li>Las pistas conservan el <strong>75% del valor</strong>. Los errores reducen energía académica y blindaje. La calificación máxima es 5.00.</li>
        <li><strong>Integridad:</strong> se registran Escape o salida de pantalla completa, PrintScreen, clic derecho, cambios de pestaña o foco, impresión, navegación y atajos restringidos. Cada evento bloquea la partida; el quinto anula el intento con nota 0.00.</li>
      </ol>
      <p>La campaña evalúa derivadas usuales, trigonométricas e hiperbólicas (sinh y cosh), pendientes y rectas tangentes, derivación implícita, reglas de cadena anidadas, antiderivadas, integrales del tipo f′/f, sustitución, integración por partes y fracciones parciales.</p>`);
  }

  function openTopicSelector(){
    const cards=FCQuestions.catalog.map(item=>{
      const active=state.selectedWorlds.includes(item.id);
      return `<label class="topic-card ${active?'active':''}"><input type="checkbox" value="${item.id}" ${active?'checked':''}><span class="topic-number">${String(item.id).padStart(2,'0')}</span><span class="topic-copy"><strong>${escapeHtml(item.title)}</strong><small>${item.topics.map(escapeHtml).join(' · ')}</small></span><span class="topic-checkmark">✓</span></label>`;
    }).join('');
    showModal('Configurar ruta académica',`<p class="topic-limit">Selecciona mínimo 2 y máximo 4 sectores. Cada tarjeta incluye todos sus subtemas.</p><div class="topic-selector">${cards}</div>`,[
      {label:'CANCELAR',action:closeModal},
      {label:'GUARDAR RUTA',primary:true,action:saveTopicSelection}
    ]);
    $$('.topic-card input').forEach(input=>input.addEventListener('change',()=>{
      const checked=$$('.topic-card input:checked');
      if(checked.length>4){input.checked=false;toast('El máximo es de 4 sectores.');}
      $$('.topic-card').forEach(card=>card.classList.toggle('active',card.querySelector('input').checked));
    }));
  }

  function saveTopicSelection(){
    const selected=$$('.topic-card input:checked').map(input=>Number(input.value)).sort((a,b)=>a-b);
    if(selected.length<2||selected.length>4){toast('Debes seleccionar entre 2 y 4 sectores.');return;}
    state.selectedWorlds=selected;
    updateTopicSummary();
    closeModal();
  }

  function updateTopicSummary(){
    const count=state.selectedWorlds.length;
    els.selectedTopics.textContent=`${count} sector${count===1?'':'es'} activado${count===1?'':'s'}`;
  }

  function syncPauseButton(){
    if(!els.pause)return;
    const paused=state.phase==='paused';
    els.pause.classList.toggle('active',paused);
    const icon=els.pause.querySelector('span');
    const label=els.pause.querySelector('b');
    if(icon)icon.textContent=paused?'▶':'Ⅱ';
    if(label)label.textContent=paused?'CONTINUAR':'PAUSA';
    els.pause.setAttribute('aria-label',paused?'Continuar el juego':'Pausar el juego');
    els.pause.title=paused?'Continuar el juego':'Pausar el juego';
  }

  function togglePause(){
    if(!state.startedAt||state.completed)return;
    if(state.phase==='question'||state.phase==='feedback'){
      toast('La misión ya está detenida mientras se resuelve la pregunta.');
      return;
    }
    if(state.phase==='paused'){
      state.phase=state.phaseBeforePause||'flight';
      showEvent('MISIÓN REANUDADA','good',900);
      beep(620,.07,'triangle');
    }else{
      state.phaseBeforePause=state.phase;
      state.phase='paused';
      state.pausedAt=performance.now();
      showEvent('JUEGO EN PAUSA','neutral',1200);
      beep(260,.08,'sine');
    }
    syncPauseButton();
    updateHUD(performance.now());
  }

  function pauseForDialog(){
    if(state.completed)return;
    if(state.phase!=='paused'){
      state.phaseBeforePause=state.phase;
      state.phase='paused';
    }
    syncPauseButton();
  }

  function resumeAfterDialog(){
    modalLocked=false;
    closeModal();
    if(!state.completed&&state.phase==='paused')state.phase=state.phaseBeforePause||'flight';
    syncPauseButton();
  }

  function openPanel(panel){
    if(!state.startedAt||state.completed&&panel!=='log')return;
    pauseForDialog();
    if(panel==='mission'){
      const meta=worldMeta();
      showModal('Misión actual',`<p><strong>${escapeHtml(meta.title)}</strong></p><p>${meta.topics.map(escapeHtml).join(' · ')}</p><p>Desafíos completados: <strong>${state.worldProgress}/${CONFIG.questionsPerWorld}</strong>. Escenario actual: <strong>${escapeHtml(state.space?.stage||'campo')}</strong>.</p><p>Cada mundo seleccionado vale <strong>${state.grading.worldValue.toFixed(2)}</strong> puntos. Piso asegurado: <strong>${securedFloor().toFixed(2)}</strong>. Solo la fracción del mundo actual puede subir o bajar.</p>`,[{label:'VOLVER AL JUEGO',primary:true,action:resumeAfterDialog}],true);
    }else if(panel==='log'){
      const rows=state.answers.slice(-12).reverse().map(a=>`<tr><td>${escapeHtml(a.event)}</td><td>${escapeHtml(a.badge)}</td><td class="${a.correct?'status-good':'status-bad'}">${a.correct?'✓':'✗'}</td><td>${a.delta>=0?'+':''}${a.delta.toFixed(2)}</td><td>${a.timeSec}s</td></tr>`).join('');
      showModal('Bitácora de desafíos',`<table class="progress-table"><thead><tr><th>EVENTO</th><th>DESAFÍO</th><th>RESULTADO</th><th>ENERGÍA</th><th>TIEMPO</th></tr></thead><tbody>${rows||'<tr><td colspan="5">Aún no hay respuestas registradas.</td></tr>'}</tbody></table>`,[{label:'VOLVER AL JUEGO',primary:true,action:resumeAfterDialog}],true);
    }else if(panel==='progress'){
      const rows=state.selectedWorlds.map((world,index)=>`<tr><td>${index+1}</td><td>${escapeHtml(worldMeta(world).title)}</td><td>${state.completedWorlds.includes(world)?'Completado':index===state.worldIndex?`${state.worldProgress}/${CONFIG.questionsPerWorld}`:'Pendiente'}</td></tr>`).join('');
      showModal('Progreso de campaña',`<table class="progress-table"><thead><tr><th>#</th><th>SECTOR</th><th>ESTADO</th></tr></thead><tbody>${rows}</tbody></table><p>Energía académica: <strong>${state.score.toFixed(2)} / 5.00</strong> · Mejor racha: <strong>${state.maxStreak}</strong> · Astros resueltos: <strong>${state.stats.anomaliesSolved}</strong>.</p>`,[{label:'VOLVER AL JUEGO',primary:true,action:resumeAfterDialog}],true);
    }else if(panel==='help'){resumeAfterDialog();showHow();}
  }

  function showModal(title,html,actions=[{label:'CERRAR',action:closeModal,primary:true}],locked=false){
    modalLocked=locked;
    els.modalTitle.textContent=title;
    els.modalContent.innerHTML=html;
    els.modalActions.innerHTML='';
    actions.forEach(action=>{
      const button=document.createElement('button');button.type='button';button.textContent=action.label;if(action.primary)button.classList.add('primary');button.addEventListener('click',action.action);els.modalActions.appendChild(button);
    });
    els.modalClose.hidden=locked;
    els.modal.hidden=false;
    typeset();
  }

  function closeModal(){
    if(modalLocked)return;
    els.modal.hidden=true;
    els.modalContent.innerHTML='';
    els.modalActions.innerHTML='';
  }

  function toast(message){
    els.toast.textContent=message;
    els.toast.hidden=false;
    clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>{els.toast.hidden=true;},2600);
  }

  function toggleSound(){
    audioOn=!audioOn;
    const icon=els.sound.querySelector('span');
    const label=els.sound.querySelector('b');
    if(icon)icon.textContent=audioOn?'◖)))':'◖×';
    if(label)label.textContent=audioOn?'SONIDO':'SILENCIO';
    els.sound.setAttribute('aria-label',audioOn?'Silenciar sonido':'Activar sonido');
    if(audioOn)beep(520,.05,'sine');
  }

  function beep(frequency,duration=.06,type='sine',volume=.035){
    if(!audioOn)return;
    try{
      audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();
      const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
      oscillator.type=type;oscillator.frequency.value=frequency;gain.gain.setValueAtTime(volume,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+duration);
      oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+duration);
    }catch(_e){}
  }

  function isFullscreen(){return !!(document.fullscreenElement||document.webkitFullscreenElement);}
  async function requestFullscreen(){
    if(isFullscreen())return true;
    const target=document.documentElement;const request=target.requestFullscreen||target.webkitRequestFullscreen;
    if(!request)return false;
    try{const result=request.call(target,{navigationUI:'hide'});if(result?.then)await result;return true;}
    catch(_first){try{const result=request.call(target);if(result?.then)await result;return true;}catch(_second){return false;}}
  }

  function handleFullscreenChange(){
    if(!state.startedAt||state.completed)return;
    if(!isFullscreen()){
      state.phaseBeforePause=state.phase==='paused'?state.phaseBeforePause:state.phase;
      state.phase='paused';
      state.pausedAt=performance.now();
      integrityStrike('Salida de pantalla completa','Se abandonó la pantalla completa mediante Escape o un control del navegador.');
      els.fullscreenGate.hidden=true;
    }else{
      els.fullscreenGate.hidden=true;
      if(!securityPaused&&state.phase==='paused')state.phase=state.phaseBeforePause||'flight';
      resizeAll();
    }
  }

  async function reenterFullscreen(){
    const ok=await requestFullscreen();
    if(!ok){toast('El navegador no autorizó la pantalla completa. Revisa el permiso del sitio.');return;}
    els.fullscreenGate.hidden=true;
    if(!securityPaused&&state.phase==='paused')state.phase=state.phaseBeforePause||'flight';
  }

  function integrityStrike(reason,detail=''){
    if(!evaluationActive()||securityPaused)return false;
    const now=Date.now();
    if(now<securityIgnoreUntil)return false;
    if(now-securityLastAt<SECURITY_CONFIG.duplicateWindowMs)return false;
    securityLastAt=now;
    state.phaseBeforePause=state.phase==='paused'?state.phaseBeforePause:state.phase;
    state.phase='paused';
    securityPaused=true;
    state.integrity++;
    const effect=state.integrity===1?'Advertencia y bloqueo':state.integrity<SECURITY_CONFIG.disqualifyAt?'−0.05 y bloqueo':'Intento anulado';
    state.integrityLog.push({number:state.integrity,time:now,reason,detail,effect});

    if(state.integrity>=SECURITY_CONFIG.disqualifyAt){
      state.disqualified=true;state.completed=true;state.score=0;state.lockedScore=0;state.endedAt=new Date();state.phase='finished';
      updateHUD(performance.now());
      saveProgress();
      FCScorm.finish(0,'failed','integrity-disqualified');
      els.fullscreenGate.hidden=true;
      els.securityGate.hidden=true;
      document.documentElement.classList.remove('integrity-alarm-active');
      downloadReport(true);
      showModal('QUIZ ANULADO POR INTEGRIDAD',`<div class="integrity-lock-panel critical-lock"><div class="integrity-lock-banner danger"><strong>INCIDENCIA 5 DE 5</strong>El intento fue anulado automáticamente y la nota enviada a Brightspace quedó en <b>0.00 / 5.00</b>.</div><div class="integrity-lock-meta"><span><b>Evento</b><br>${escapeHtml(reason)}</span><span><b>Estado</b><br>Intento anulado</span>${detail?`<span><b>Detalle</b><br>${escapeHtml(detail)}</span>`:''}</div><div class="integrity-flashline">EVALUACIÓN FINALIZADA · NOTA 0.00</div></div>`,[{label:'DESCARGAR INFORME',primary:true,action:()=>downloadReport(false)}],true);
      return true;
    }

    if(state.integrity>SECURITY_CONFIG.graceIncidents)applyScore(-SECURITY_CONFIG.penaltyPerIncident,'INTEGRIDAD −0.05',.5,.25,'bad');
    updateHUD(performance.now());
    saveProgress();
    showSecurityGate(reason,detail);
    return true;
  }

  function showSecurityGate(reason,detail='',feedback=''){
    const first=state.integrity===1;
    const penalty=first?'Advertencia sin descuento.':`Penalización aplicada: −0.05. Quedan ${SECURITY_CONFIG.disqualifyAt-state.integrity} incidencias antes de anular el quiz.`;
    els.fullscreenGate.hidden=true;
    document.documentElement.classList.add('integrity-alarm-active');
    els.securityGateTitle.textContent=`BLOQUEO DE SEGURIDAD ${state.integrity} DE ${SECURITY_CONFIG.disqualifyAt}`;
    els.securityGateCount.textContent=`Incidencia ${state.integrity} de ${SECURITY_CONFIG.disqualifyAt} · Nota actual ${state.score.toFixed(2)}`;
    els.securityGateText.textContent=reason;
    els.securityGateDetail.innerHTML=`<strong>Registro:</strong> ${escapeHtml(detail||reason)}<br><strong>Efecto:</strong> ${escapeHtml(penalty)}<br><strong>Reanudación:</strong> contraseña docente y pantalla completa obligatoria.`;
    els.securityPasswordInput.value='';
    els.securityPasswordFeedback.textContent=feedback;
    els.securityGateBtn.textContent=isFullscreen()?'VALIDAR Y CONTINUAR':'VALIDAR Y REGRESAR A PANTALLA COMPLETA';
    els.securityGate.hidden=false;
    setTimeout(()=>els.securityPasswordInput.focus(),50);
    beep(150,.16,'sawtooth');
  }

  function validTeacherPassword(value,date=new Date()){
    const normalized=String(value||'').replace(/\D/g,'').slice(0,4);
    return [0,-60000,60000].some(offset=>normalized===deviceTeacherPassword(new Date(date.getTime()+offset)));
  }

  async function validateIntegrityUnlock(){
    if(!securityPaused||state.disqualified||state.completed)return;
    const value=els.securityPasswordInput.value||'';
    if(!validTeacherPassword(value)){
      els.securityPasswordFeedback.textContent='Contraseña docente incorrecta. La misión permanece bloqueada.';
      els.securityPasswordInput.value='';els.securityPasswordInput.focus();
      beep(140,.12,'sawtooth');
      return;
    }
    securityIgnoreUntil=Date.now()+1800;
    const fullscreenSupported=!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen);
    let ok=!fullscreenSupported||isFullscreen()||await requestFullscreen();
    if(ok&&fullscreenSupported&&!isFullscreen()){
      await new Promise(resolve=>setTimeout(resolve,150));
      ok=isFullscreen();
    }
    if(!ok){
      els.securityPasswordFeedback.textContent='Contraseña válida, pero el navegador no autorizó la pantalla completa.';
      els.securityGateBtn.textContent='VOLVER A INTENTAR PANTALLA COMPLETA';
      return;
    }
    securityPaused=false;
    els.securityGate.hidden=true;
    els.fullscreenGate.hidden=true;
    document.documentElement.classList.remove('integrity-alarm-active');
    state.phase=state.phaseBeforePause||'flight';
    resizeAll();
    showEvent('BLOQUEO LEVANTADO POR EL DOCENTE','good',1100);
    beep(820,.1,'triangle');
  }

  function deviceTeacherPassword(date=new Date()){
    return `${String(date.getHours()).padStart(2,'0')}${String(date.getMinutes()).padStart(2,'0')}`;
  }

  function requestTeacherAccess(purpose='panel'){
    if(!state.startedAt){toast('La consola docente está disponible durante la misión.');return;}
    state.phaseBeforePause=state.phase==='paused'?state.phaseBeforePause:state.phase;
    state.phase='paused';
    showModal('Acceso docente',`<div class="teacher-access"><p class="teacher-note">Introduce la contraseña docente para acceder a la consola autorizada.</p><label>CONTRASEÑA DOCENTE<input id="teacherPasswordInput" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></label><p id="teacherPasswordFeedback"></p></div>`,[
      {label:'CANCELAR',action:cancelTeacherAccess},
      {label:'VALIDAR',primary:true,action:()=>validateTeacherPassword(purpose)}
    ],true);
    setTimeout(()=>$('#teacherPasswordInput')?.focus(),40);
    $('#teacherPasswordInput')?.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();validateTeacherPassword(purpose);}});
  }

  function cancelTeacherAccess(){
    modalLocked=false;closeModal();
    if(!state.completed)state.phase=state.phaseBeforePause||'flight';
    syncPauseButton();
  }

  function validateTeacherPassword(purpose){
    const input=$('#teacherPasswordInput');
    const value=String(input?.value||'').replace(/\D/g,'').slice(0,4);
    if(!validTeacherPassword(value)){
      const feedback=$('#teacherPasswordFeedback');
      if(feedback)feedback.innerHTML='<span style="color:#ff8edb;font-weight:900">Contraseña docente incorrecta.</span>';
      if(input){input.value='';input.focus();}
      beep(140,.12,'sawtooth');
      return;
    }
    modalLocked=false;els.modal.hidden=true;
    if(purpose==='finish'){confirmFinish(true);return;}
    showTeacherPanel();
  }

  function showTeacherPanel(){
    const scormState=FCScorm.wasInitialized?'Conectado / detectado':'No detectado en esta vista';
    showModal('Consola docente',`<p class="teacher-note"><strong>Sesión autorizada.</strong> SCORM 1.2: ${escapeHtml(scormState)} · Nota actual: ${state.score.toFixed(2)} / 5.00 · Integridad: ${state.integrity}/5.</p><div class="teacher-panel-grid"><button id="teacherReportBtn" type="button">DESCARGAR INFORME</button><button id="teacherFullscreenBtn" type="button">REACTIVAR PANTALLA COMPLETA</button><button id="teacherFinishBtn" class="danger" type="button">FINALIZAR Y ENVIAR NOTA</button><button id="teacherCloseBtn" type="button">VOLVER A LA MISIÓN</button></div>`,[],true);
    $('#teacherReportBtn').addEventListener('click',()=>downloadReport(false));
    $('#teacherFullscreenBtn').addEventListener('click',async()=>{await requestFullscreen();resizeAll();});
    $('#teacherFinishBtn').addEventListener('click',()=>{modalLocked=false;confirmFinish(true);});
    $('#teacherCloseBtn').addEventListener('click',cancelTeacherAccess);
  }

  function confirmFinish(_teacherAuthorized=false){
    if(!state.startedAt||state.completed)return;
    pauseForDialog();
    showModal('¿Finalizar el juego?',`<div class="finish-confirmation"><p>La nota actual es <strong>${state.score.toFixed(2)} / 5.00</strong> y el piso asegurado es <strong>${securedFloor().toFixed(2)} / 5.00</strong>.</p><p>Has completado <strong>${state.completedWorlds.length}/${state.selectedWorlds.length}</strong> mundos y registrado <strong>${state.answers.length}</strong> respuestas.</p><div class="finish-warning">Al confirmar, la misión termina, la nota se envía a Brightspace mediante SCORM y se genera el informe HTML detallado con MathJax.</div><p><strong>¿Deseas finalizar definitivamente?</strong></p></div>`,[
      {label:'CONTINUAR JUGANDO',action:resumeAfterDialog},
      {label:'DESCARGAR INFORME PROVISIONAL',action:()=>downloadReport(false)},
      {label:'SÍ, FINALIZAR Y ENVIAR',primary:true,action:()=>finishMission(true)}
    ],true);
  }

  function finishMission(manual){
    if(state.completed&&!state.disqualified)return;
    state.completed=true;
    state.endedAt=new Date();
    state.phase='finished';
    const status=state.score>=CONFIG.passScore?'passed':'failed';
    FCScorm.finish(state.score,status,manual?'manual-finish':'completed');
    saveProgress();
    downloadReport(true);
    modalLocked=false;
    showModal('Misión finalizada',`<p>Nota final: <strong>${state.score.toFixed(2)} / 5.00</strong> · Piso asegurado: <strong>${securedFloor().toFixed(2)}</strong>.</p><p>Estado: <strong>${status==='passed'?'APROBADO':'NO APROBADO'}</strong>.</p><p>Sectores estabilizados: <strong>${state.completedWorlds.length}/${state.selectedWorlds.length}</strong> · Mejor racha: <strong>${state.maxStreak}</strong>.</p><p>El informe HTML contiene la bitácora completa de preguntas, respuestas, pistas e incidencias.</p>`,[
      {label:'DESCARGAR INFORME',primary:true,action:()=>downloadReport(false)},
      {label:'CERRAR',action:closeModal}
    ]);
    updateHUD(performance.now());
  }

  function saveProgress(){
    if(!state.startedAt)return;
    try{
      const snapshot={
        version:1,student:state.student,mode:state.mode,seed:state.seed,selectedWorlds:state.selectedWorlds,
        worldIndex:state.worldIndex,worldProgress:state.worldProgress,completedWorlds:state.completedWorlds,
        score:state.score,lockedScore:state.lockedScore,hull:state.hull,integrity:state.integrity,streak:state.streak,maxStreak:state.maxStreak,
        hints:state.hints,answers:state.answers,startedAt:state.startedAt,completed:state.completed,stats:state.stats
      };
      localStorage.setItem('pulsoInfinitoState',JSON.stringify(snapshot));
    }catch(_e){}
    FCScorm.saveProgress(state);
  }

  async function downloadReport(auto){
    if(auto&&reportDownloaded)return;
    const rawHtml=buildReportHtml();
    let html;
    try{
      html=await renderStandaloneReportMath(rawHtml);
    }catch(error){
      console.error('Informe no generado:',error);
      toast('No se descargó el informe porque MathJax no terminó de renderizar. Intenta nuevamente.');
      return;
    }
    const blob=new Blob([html],{type:'text/html;charset=utf-8'});
    const url=URL.createObjectURL(blob);
    const anchor=document.createElement('a');
    anchor.href=url;anchor.download=`Pulso_Infinito_${safeFileName(state.student||'Estudiante')}_${new Date().toISOString().slice(0,10)}.html`;
    document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    if(auto)reportDownloaded=true;
  }

  async function waitForReportMathJax(timeoutMs=12000){
    const started=Date.now();
    while(Date.now()-started<timeoutMs){
      if(window.MathJax?.startup?.promise&&(window.MathJax.tex2svgPromise||window.MathJax.tex2svg)&&window.MathJax.typesetPromise){
        try{await window.MathJax.startup.promise;return true;}catch(_e){}
      }
      await new Promise(resolve=>setTimeout(resolve,80));
    }
    return false;
  }

  async function renderStandaloneReportMath(rawHtml){
    const ready=await waitForReportMathJax();
    if(!ready)throw new Error('MathJax no estuvo disponible para construir el informe.');
    const parsed=new DOMParser().parseFromString(rawHtml,'text/html');
    const sourceReport=parsed.querySelector('.adventure-report');
    if(!sourceReport)throw new Error('No se encontró la estructura del informe.');
    const host=document.createElement('div');
    host.setAttribute('aria-hidden','true');
    host.style.cssText='position:fixed;left:-100000px;top:0;width:1080px;opacity:.001;pointer-events:none;z-index:-1;background:#fff;';
    host.innerHTML=sourceReport.outerHTML;
    document.body.appendChild(host);
    try{
      await MathJax.startup.promise;
      const explicitNodes=[...host.querySelectorAll('[data-report-tex]')];
      for(const node of explicitNodes){
        const tex=decodeURIComponent(node.getAttribute('data-report-tex')||'');
        const rendered=MathJax.tex2svgPromise
          ?await MathJax.tex2svgPromise(tex,{display:true})
          :MathJax.tex2svg(tex,{display:true});
        node.replaceChildren(rendered);
        node.removeAttribute('data-report-tex');
      }
      try{MathJax.typesetClear?.([host]);}catch(_e){}
      await MathJax.typesetPromise([host]);
      const renderedCount=host.querySelectorAll('mjx-container[jax="SVG"]').length;
      if(renderedCount<explicitNodes.length)throw new Error(`MathJax renderizó ${renderedCount} de ${explicitNodes.length} bloques obligatorios.`);
      const unresolved=[...host.querySelectorAll('.formula-latex')].filter(node=>/\\\[|\\frac|\\dfrac|\\text|\\int|\\sum/.test(node.textContent||''));
      if(unresolved.length)throw new Error(`Persisten ${unresolved.length} fórmulas sin renderizar.`);
      const rendered=host.firstElementChild;
      if(!rendered)throw new Error('No se obtuvo el informe renderizado.');
      sourceReport.replaceWith(parsed.importNode(rendered,true));
      parsed.querySelectorAll('script').forEach(script=>script.remove());
      parsed.querySelectorAll('[data-report-tex]').forEach(node=>node.removeAttribute('data-report-tex'));
      parsed.documentElement.classList.add('math-ready','math-svg-embedded');
      return '<!doctype html>'+parsed.documentElement.outerHTML;
    }finally{
      host.remove();
    }
  }

  function buildReportHtml(){
    const ended=state.endedAt||new Date();
    const duration=state.startedAt?formatDuration(ended-new Date(state.startedAt)):'0 min 00 s';
    const correct=state.answers.filter(a=>a.correct).length;
    const wrong=state.answers.length-correct;
    const precision=state.answers.length?Math.round(correct/state.answers.length*100):0;
    const status=state.disqualified?'Intento anulado por integridad':state.score>=CONFIG.passScore?'Aprobado':'No aprobado';
    const scormStatus=FCScorm.wasInitialized?'nota enviada o preparada para Brightspace':'SCORM no detectado al abrir localmente';
    const reportDate=new Date().toLocaleString('es-CO');
    const eventNames={normal:'Asteroide matemático',anomaly:'Astro matemático',waveCheckpoint:'Control de media escuadra',worldBoss:'Guardián del sector',finalBoss:'Singularidad final',finalBossLife:'Validación de vida final'};
    const reportTexMarkup=(tex,extraClass='formula-latex')=>{
      const source=String(tex??'').replace(/^\\\[/,'').replace(/\\\]$/,'');
      return `<div class="latex ${extraClass} report-tex" data-report-tex="${escapeHtml(encodeURIComponent(source))}"></div>`;
    };
    const selectedTitles=state.selectedWorlds.map(world=>worldMeta(world).title).join(', ');

    const worldStats=state.selectedWorlds.map((world,index)=>{
      const answers=state.answers.filter(a=>Number(a.world)===Number(world));
      const hits=answers.filter(a=>a.correct).length;
      const pct=answers.length?Math.round(hits/answers.length*100):0;
      const balance=answers.reduce((sum,a)=>sum+Number(a.delta||0),0);
      const meta=worldMeta(world);
      const stage=state.completedWorlds.includes(world)?'Completado':index===state.worldIndex?`${state.worldProgress}/${CONFIG.questionsPerWorld} asteroides`:'Pendiente';
      return {world,index,meta,answers,hits,pct,balance,stage};
    });
    const worldRows=worldStats.map(item=>`<tr><td>${item.index+1}</td><td><strong>${escapeHtml(item.meta.title)}</strong><br><small>${item.meta.topics.map(escapeHtml).join(' · ')}</small></td><td>${item.hits}/${item.answers.length}</td><td>${item.answers.length?`${item.pct}%`:'Sin preguntas'}</td><td>${item.balance>=0?'+':''}${item.balance.toFixed(2)}</td><td>${escapeHtml(item.stage)}</td></tr>`).join('');
    const progressBars=worldStats.map(item=>`<div><div class="report-bar-label"><strong>${escapeHtml(item.meta.title)}</strong><span>${item.answers.length?`${item.pct}%`:'0%'}</span></div><div class="report-bar"><i style="width:${item.pct}%"></i></div></div>`).join('');

    const integrityDescriptions={
      'Salida de pantalla completa':'Se abandonó el modo de pantalla completa mediante Escape o un control del navegador.',
      'Pérdida de foco de la evaluación':'La ventana del juego dejó de estar activa.',
      'Cambio de pestaña o ventana':'La evaluación dejó de estar visible.',
      'Intento de abrir el menú contextual':'Se intentó abrir el menú contextual durante la evaluación.'
    };
    const integrityRows=state.integrityLog.map(item=>`<tr><td>${item.number}</td><td>${new Date(item.time).toLocaleString('es-CO')}</td><td><strong>${escapeHtml(item.reason)}</strong><br><span class="report-muted">${escapeHtml(item.detail||integrityDescriptions[item.reason]||'Se registró una acción restringida durante la evaluación.')}</span></td><td>${escapeHtml(item.effect)}</td></tr>`).join('');

    let quickInsight='No hay suficientes respuestas para emitir una lectura académica.';
    let insightClass='warning';
    if(state.disqualified){quickInsight='El intento fue anulado automáticamente al alcanzar la quinta incidencia de integridad.';insightClass='critical';}
    else if(precision>=85){quickInsight='El estudiante mostró dominio sólido y alta precisión en los métodos seleccionados.';insightClass='positive';}
    else if(precision>=60){quickInsight='El desempeño es aceptable, pero conviene reforzar los procedimientos con menor precisión.';}
    else if(state.answers.length){quickInsight='Se requiere reforzar la identificación del método y la ejecución algebraica antes de una nueva evaluación.';insightClass='critical';}

    const weakest=worldStats.filter(w=>w.answers.length).sort((a,b)=>a.pct-b.pct)[0];
    const improvement=state.disqualified
      ?'Debe repetirse la evaluación respetando pantalla completa y evitando cambios de foco, pestaña, copia, clic derecho o atajos restringidos.'
      :weakest
        ?`Conviene reforzar <strong>${escapeHtml(weakest.meta.title)}</strong>, comenzando por identificación de regla, planteamiento y verificación mediante derivación o integración inversa.`
        :'Conviene realizar una sesión corta de entrenamiento antes de iniciar la evaluación completa.';

    const formulaLibrary={
      1:{title:'Derivadas usuales',latex:String.raw`\[\frac{d}{dx}x^n=nx^{n-1},\qquad \frac{d}{dx}e^x=e^x,\qquad \frac{d}{dx}\ln x=\frac{1}{x},\qquad \frac{d}{dx}\sin x=\cos x,\qquad \frac{d}{dx}\cos x=-\sin x.\]`,result:'Las derivadas elementales se aplican término a término.',method:'Identifica la familia funcional, aplica la regla y simplifica.',error:'Perder signos, exponentes o confundir derivada con antiderivada.'},
      2:{title:'Producto, cociente y cadena',latex:String.raw`\[(fg)'=f'g+fg',\qquad \left(\frac{f}{g}\right)'=\frac{f'g-fg'}{g^2},\qquad (f\circ g)'(x)=f'\!\left(g(x)\right)g'(x).\]`,result:'Las funciones compuestas exigen conservar la estructura externa e interna.',method:'Descompón la expresión antes de derivar y marca cada regla usada.',error:'Omitir un término del producto o la derivada de la función interna.'},
      3:{title:'Antiderivadas y sustitución',latex:String.raw`\[\int x^n\,dx=\frac{x^{n+1}}{n+1}+C\quad(n\neq-1),\qquad u=g(x),\qquad du=g'(x)\,dx,\qquad \int\frac{g'(x)}{g(x)}\,dx=\ln|g(x)|+C.\]`,result:'La sustitución transforma una composición en una integral elemental.',method:'Elige u, calcula du, reescribe toda la integral y regresa a x.',error:'No transformar el diferencial o olvidar la constante C.'},
      4:{title:'Partes y fracciones parciales',latex:String.raw`\[\int u\,dv=uv-\int v\,du,\qquad \frac{P(x)}{Q(x)}=\sum_i\sum_{j=1}^{m_i}\frac{A_{ij}}{(x-r_i)^j}.\]`,result:'La técnica depende de la estructura del integrando y de la factorización del denominador.',method:'Selecciona u y dv estratégicamente; en fracciones parciales factoriza primero.',error:'Elegir mal u, perder el signo o escribir una descomposición incompleta.'}
    };
    const formulaCards=state.selectedWorlds.map(world=>{const f=formulaLibrary[world];return `<article class="formula-block"><h3>${escapeHtml(f.title)}</h3>${reportTexMarkup(f.latex)}<ul><li><strong>Resultado central:</strong> ${f.result}</li><li><strong>Método recomendado:</strong> ${f.method}</li><li><strong>Error frecuente:</strong> ${f.error}</li></ul></article>`;}).join('');

    const answerCards=state.answers.map((a,index)=>{
      const prompt=a.promptHtml||escapeHtml(a.prompt);
      const response=a.valueHtml||escapeHtml(a.value);
      const expected=a.expectedHtml||escapeHtml(a.expected);
      const explanation=a.explanationHtml||escapeHtml(a.explanation);
      const hint=a.hint?`<div class="hint-report used"><strong>Pista utilizada:</strong> ${a.hintText||'Se utilizó una pista durante el intento.'}</div>`:`<div class="hint-report unused"><strong>Pista:</strong> no utilizada.</div>`;
      return `<article class="question-card"><div class="qtop"><span>${index+1}</span><div><h3>${escapeHtml(a.badge)}</h3><p>${escapeHtml(eventNames[a.event]||a.event)} · Sector ${a.world}</p></div><b class="${a.correct?'ok':'bad'}">${a.correct?'CORRECTA':'INCORRECTA'}</b></div><div class="question-prompt-report">${prompt}</div><div class="question-footer-grid"><span><strong>Respuesta registrada</strong><div class="latex choice-mx">${response}</div></span><span><strong>Respuesta correcta</strong><div class="latex choice-mx">${expected}</div></span></div>${hint}<div class="solution"><strong>Procedimiento y retroalimentación</strong><div>${explanation}</div></div><div class="question-footer-grid"><span><strong>Tiempo:</strong> ${a.timeSec}s</span><span><strong>Efecto en la nota:</strong> ${a.delta>=0?'+':''}${Number(a.delta).toFixed(2)}</span><span><strong>Intento:</strong> ${a.attempt}</span><span><strong>Evento:</strong> ${escapeHtml(eventNames[a.event]||a.event)}</span></div></article>`;
    }).join('');

    return String.raw`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Informe final · ${escapeHtml(state.student)} · Pulso Infinito</title><style>
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;background:#eef4fc;color:#10243d;font-family:Georgia,"Times New Roman",serif;line-height:1.58}.standalone-report-shell{width:min(1080px,calc(100% - 28px));margin:22px auto 58px}.standalone-report-note{margin:0 0 14px;padding:11px 15px;border-radius:14px;background:#0c3b73;color:#fff;text-align:center;font:800 13px/1.4 Arial,sans-serif}.standalone-report-tools{position:sticky;top:8px;z-index:20;display:flex;justify-content:flex-end;gap:10px;margin:0 0 14px;padding:10px;border:1px solid #c9d9ee;border-radius:16px;background:rgba(247,251,255,.94);backdrop-filter:blur(8px);box-shadow:0 8px 24px rgba(8,35,74,.08)}.standalone-report-tools button{border:0;border-radius:12px;padding:9px 14px;background:#082d76;color:#fff;font-family:Arial,sans-serif;font-weight:800;cursor:pointer}.standalone-report-tools button.secondary{background:#e4edf9;color:#143a72}.adventure-report{width:100%;margin:0 auto}.adventure-report *{box-sizing:border-box;max-width:100%}.adventure-hero,.adventure-section,.question-card{background:#fff;border:1px solid #dfe8f5;border-radius:22px;padding:24px;margin:20px 0;box-shadow:0 10px 28px rgba(8,35,74,.07)}.adventure-hero{background:linear-gradient(145deg,#031327,#073d72 58%,#087f95);color:#fff;text-align:center}.hero-icon{font-size:58px}.adventure-hero h1{margin:8px 0;color:#6ff4ff;font-size:clamp(2rem,5vw,4rem)}.adventure-hero p{margin:5px 0;font-weight:700}.adventure-report h2{margin:0 0 16px;color:#062f8a;border-bottom:3px solid #dfe8f5;padding-bottom:8px;font-size:clamp(1.45rem,3vw,2rem)}.adventure-report h3,.adventure-report h4{color:#0a357d}.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin:12px 0 16px}.metric{background:#082d76;color:#fff;border-radius:16px;padding:16px}.metric b{display:block;font-size:1.7rem;color:#6ff4ff}.metric span{font-family:Arial,sans-serif;font-size:.86rem;font-weight:800}.report-insight{margin-top:14px;padding:13px 15px;border-radius:14px;border-left:6px solid #50709c;background:#eef4fb}.report-insight.positive{border-color:#15945f;background:#e8f8f0}.report-insight.warning{border-color:#d49a12;background:#fff7da}.report-insight.critical{border-color:#c92c4c;background:#ffecef}.adventure-report table{width:100%;border-collapse:collapse;background:#fff;border-radius:14px;overflow:hidden}.adventure-report td,.adventure-report th{border-bottom:1px solid #e7edf5;padding:10px;text-align:left;vertical-align:top}.adventure-report th{background:#062f8a;color:#fff;font-family:Arial,sans-serif}.report-muted{color:#667b96;font-size:.9rem}.topic-progress-list{display:grid;gap:11px;margin-top:18px}.report-bar-label{display:flex;justify-content:space-between;gap:12px;font-family:Arial,sans-serif}.report-bar{height:14px;border-radius:999px;background:#dce7f4;overflow:hidden}.report-bar i{display:block;height:100%;border-radius:inherit;background:linear-gradient(90deg,#0d6fe8,#20ad71)}.formula-grid,.twocol{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.formula-block{background:#fbfdff;border:1px solid #dfe8f5;border-top:4px solid #1769d2;border-radius:16px;padding:14px}.latex,.solution,.hint-report{background:#f7fbff;border:1px solid #dfe8f5;border-radius:14px;padding:13px;margin:10px 0;overflow-x:auto}.hint-report{background:#fff8d5;border-color:#e5c760}.hint-report.used{border-left:6px solid #d5a625}.hint-report.unused{background:#f7f9fc;border-color:#ccd8e6;border-left:6px solid #879bb5}.solution{background:#f4f9ff;border-left:6px solid #1769d2}.qtop{display:flex;gap:12px;align-items:center}.qtop>span{width:42px;height:42px;min-width:42px;border-radius:50%;display:grid;place-items:center;background:#062f8a;color:#fff;font-family:Arial,sans-serif;font-weight:900}.qtop>div{min-width:0;flex:1}.qtop h3{margin:0}.qtop p{margin:2px 0 0;color:#5c6f8c}.qtop>b{margin-left:auto;padding:8px 13px;border-radius:999px;white-space:nowrap;font-family:Arial,sans-serif}.qtop .ok{background:#e4f8ee;color:#0b754f}.qtop .bad{background:#ffe7ed;color:#a80f32}.question-footer-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.question-footer-grid span{padding:10px 12px;background:#eef4ff;border-radius:12px}.question-prompt-report{font-size:1.08rem}.math-display-shell{display:block;width:100%;margin:.65rem 0;padding:.72rem 1rem;border:1px solid #bfd4ef;border-left:6px solid #1769d2;border-radius:14px;background:linear-gradient(180deg,#fbfdff,#edf5ff);overflow-x:auto;text-align:center}.choice-mx{display:flex;min-height:2rem;align-items:center;justify-content:center;text-align:center}.adventure-report mjx-container{font-size:116%!important;color:#061f43!important;max-width:100%;overflow-x:auto;overflow-y:hidden}.formula-latex mjx-container{font-size:138%!important;display:block!important;margin:.2rem auto!important}.question-prompt-report mjx-container{font-size:124%!important}mjx-container[jax="SVG"]>svg{overflow:visible;max-width:100%;height:auto;shape-rendering:geometricPrecision}.math-svg-embedded mjx-container{display:block}.math-svg-embedded .latex{white-space:normal}.adventure-footer{text-align:right;color:#667;margin:20px 4px}@media(max-width:780px){.standalone-report-shell{width:calc(100% - 16px);margin-top:8px}.standalone-report-tools{position:static;display:grid;grid-template-columns:1fr 1fr}.metrics,.twocol,.formula-grid,.question-footer-grid{grid-template-columns:1fr}.adventure-hero,.adventure-section,.question-card{padding:16px}.qtop{align-items:flex-start;flex-wrap:wrap}.qtop>b{margin-left:54px}}@media print{@page{size:auto;margin:13mm}body{background:#fff}.standalone-report-shell{width:100%;margin:0}.standalone-report-note,.standalone-report-tools{display:none!important}.adventure-hero,.adventure-section,.question-card{box-shadow:none!important}.adventure-report h2,.qtop{break-after:avoid}.formula-block{break-inside:avoid}}
</style></head><body><main class="standalone-report-shell"><div class="standalone-report-note">Informe HTML autónomo generado por Pulso Infinito · Fórmulas MathJax SVG incrustadas · Compatible con impresión y guardado como PDF.</div><nav class="standalone-report-tools"><button type="button" onclick="window.print()">Imprimir / Guardar PDF</button><button type="button" class="secondary" onclick="window.scrollTo({top:0,behavior:'smooth'})">Volver al inicio</button></nav><div class="adventure-report">
<section class="adventure-hero"><div class="hero-icon">🚀 ∂∫</div><h1>Informe Pulso Infinito</h1><p>Operación Delta–Sigma · Derivación e Integración</p><p>${escapeHtml(reportDate)}</p></section>
<section class="adventure-section"><h2>Resumen de misión</h2><div class="metrics"><div class="metric"><b>${state.score.toFixed(2)}</b><span>Nota final / 5.00</span></div><div class="metric"><b>${securedFloor().toFixed(2)}</b><span>Puntaje asegurado</span></div><div class="metric"><b>${correct}/${state.answers.length}</b><span>Aciertos académicos</span></div><div class="metric"><b>${precision}%</b><span>Precisión académica</span></div><div class="metric"><b>${state.integrity}</b><span>Incidencias de integridad</span></div><div class="metric"><b>${duration}</b><span>Duración</span></div></div><p><strong>Estudiante:</strong> ${escapeHtml(state.student)} · <strong>Estado:</strong> ${escapeHtml(status)} · <strong>SCORM:</strong> ${escapeHtml(scormStatus)}.</p><p><strong>Sectores seleccionados:</strong> ${escapeHtml(selectedTitles||'Ninguno')}.</p><p><strong>Navegación:</strong> ${state.stats.dataCaptured} colisiones con asteroides · ${state.stats.anomaliesSolved} astros matemáticos resueltos · ${state.stats.enemiesDestroyed} enemigos destruidos · ${state.stats.waveChecksCorrect} controles de media escuadra superados · ${state.stats.finalLivesValidated}/4 vidas finales validadas · ${state.stats.bossesDestroyed} guardianes superados.</p><div class="report-insight ${insightClass}"><strong>Lectura rápida:</strong> ${quickInsight}</div></section>
<section class="adventure-section"><h2>Esquema de calificación por mundos</h2><p>La nota máxima de 5.00 se divide en partes iguales entre los ${state.selectedWorlds.length} mundos seleccionados. Cada mundo vale <strong>${state.grading.worldValue.toFixed(2)}</strong> puntos. Al superar un mundo, su valor se convierte en un piso fijo que ninguna respuesta incorrecta, choque o penalización ordinaria puede disminuir.</p>${reportTexMarkup(String.raw`V_{\text{mundo}}=\frac{5.00}{${state.selectedWorlds.length}}=${state.grading.worldValue.toFixed(2)},\qquad \text{Nota}=\text{piso asegurado}+\text{saldo del mundo actual}.`)}<div class="twocol"><div class="formula-block"><h3>Progreso asegurado</h3><ul><li>Mundo superado: fija permanentemente su fracción de 5.00.</li><li>Con dos mundos, el primero asegura 2.50.</li><li>Superar el nivel final fija la nota en 5.00.</li></ul></div><div class="formula-block"><h3>Ganancias y pérdidas</h3><ul><li>Solo afectan la fracción correspondiente al mundo actual.</li><li>La nota nunca baja del piso de los mundos ya superados.</li><li>La quinta incidencia de integridad sí anula el intento y fija 0.00.</li></ul></div></div></section>
<section class="adventure-section"><h2>Integridad de la sesión</h2><p>Se controlan pantalla completa, cambio de pestaña, minimización, pérdida de foco, clic derecho, copiar/cortar/pegar, navegación, captura y atajos restringidos.</p><table><thead><tr><th>#</th><th>Fecha y hora</th><th>Incidencia</th><th>Efecto</th></tr></thead><tbody>${integrityRows||'<tr><td colspan="4">Sin incidencias.</td></tr>'}</tbody></table><div class="report-insight ${state.disqualified?'critical':state.integrity?'warning':'positive'}"><strong>Resultado:</strong> ${state.disqualified?'el intento fue anulado automáticamente y la nota final quedó en 0.00.':state.integrity?`se registraron ${state.integrity} incidencias sin alcanzar la anulación.`:'la sesión terminó sin incidencias de integridad.'}</div></section>
<section class="adventure-section"><h2>Desempeño por sector</h2><table><thead><tr><th>#</th><th>Sector evaluado</th><th>Aciertos</th><th>Precisión</th><th>Balance</th><th>Estado</th></tr></thead><tbody>${worldRows}</tbody></table><div class="topic-progress-list">${progressBars}</div></section>
<section class="adventure-section"><h2>Plan de mejora</h2><div class="report-insight ${state.disqualified?'critical':precision>=80?'positive':'warning'}"><strong>Recomendación:</strong> ${improvement}</div></section>
<section class="adventure-section"><h2>Formulario teórico en LaTeX</h2><p>Las fórmulas corresponden a los sectores seleccionados y sirven para reconstruir los procedimientos evaluados.</p><div class="formula-grid">${formulaCards}</div></section>
<section class="adventure-section"><h2>Indicadores de misión</h2><div class="twocol"><div class="formula-block"><h3>Desempeño académico</h3><ul><li><strong>Precisión:</strong> ${precision}%.</li><li><strong>Pistas utilizadas:</strong> ${state.hints}.</li><li><strong>Correctas / incorrectas:</strong> ${correct} / ${wrong}.</li><li><strong>Balance final:</strong> ${state.score.toFixed(2)} puntos.</li></ul></div><div class="formula-block"><h3>Combate espacial</h3><ul><li><strong>Disparos:</strong> ${state.stats.shotsFired}.</li><li><strong>Astros correctos:</strong> ${state.stats.anomaliesSolved}.</li><li><strong>Astros fallidos:</strong> ${state.stats.anomaliesFailed}.</li><li><strong>Daño recibido:</strong> ${Number(state.stats.totalDamage||0).toFixed(2)}.</li></ul></div></div></section>
<section class="adventure-section"><h2>Preguntas y retroalimentación</h2><p>Cada tarjeta conserva el enunciado, la respuesta registrada, la respuesta correcta, la pista, el procedimiento y el efecto en la nota.</p></section>${answerCards||'<section class="adventure-section"><p>No se registraron preguntas respondidas.</p></section>'}<footer class="adventure-footer">Pulso Infinito v3.4 · Informe generado ${escapeHtml(reportDate)}.</footer></div></main></body></html>`;
  }

  function stripHtml(html){
    const element=document.createElement('div');element.innerHTML=String(html||'').replace(/<br\s*\/?>/gi,' ');return (element.textContent||element.innerText||'').replace(/\s+/g,' ').trim();
  }
  function escapeHtml(value){return String(value??'').replace(/[&<>'"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[char]));}
  function safeFileName(value){return String(value||'Estudiante').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'').slice(0,50)||'Estudiante';}
  function formatDuration(milliseconds){const total=Math.max(0,Math.round(milliseconds/1000)),hours=Math.floor(total/3600),minutes=Math.floor((total%3600)/60),seconds=total%60;return hours?`${hours} h ${minutes} min ${seconds} s`:`${minutes} min ${seconds} s`;}

  function exposeDebugApi(){
    const api={
      version:'3.4.0',
      getState:()=>deepClone({...state,space:undefined,currentChallenge:state.currentChallenge?{kind:state.currentChallenge.kind,question:state.currentChallenge.question}:null}),
      getQuestionCounts:()=>({normal:FCQuestions.build(1).length,anomaly:FCQuestions.buildAnomalies(1).length,boss:FCQuestions.buildBosses(1).length,combatChecks:FCQuestions.buildCombatChecks(1).length,finalChallenges:FCQuestions.buildFinalChallenges(1).length}),
      openTopicSelector,
      drawCurrentVisual,
      parseMathExpression:raw=>parseMathExpression(raw,false),
      mathExpressionLatex:raw=>mathAstToLatex(parseMathExpression(raw,true).ast),
      integrityStatus:()=>({active:evaluationActive(),paused:securityPaused,count:state.integrity,gateVisible:!els.securityGate.hidden,fullscreen:isFullscreen()})
    };
    if(window.FC_DEBUG===true){
      Object.assign(api,{
        getRuntime:()=>({phase:state.phase,stage:state.space?.stage,objects:state.space?.objects?.length||0,enemies:state.space?.enemies?.length||0,boss:state.space?.boss?{name:state.space.boss.name,hp:state.space.boss.hp,shielded:state.space.boss.shielded}:null}),
        forceChallenge:(kind='normal')=>{
          if(!state.startedAt||state.completed)return false;
          if(kind==='normal')openChallenge(missionPools.normal[currentWorldId()][Math.min(state.worldProgress,CONFIG.questionsPerWorld-1)],'normal',{reward:state.grading.normalValue,cover:1});
          else if(kind==='anomaly')openChallenge(missionPools.anomaly[currentWorldId()][0],'anomaly',{reward:state.grading.normalValue*3,penalty:state.grading.normalValue,cover:3});
          else triggerBossQuestion(kind==='finalBoss'?'finalBoss':'worldBoss');
          return true;
        },
        forceWave:()=>{state.worldProgress=CONFIG.questionsPerWorld;beginEnemyWave();return true;},
        forceWorldBoss:()=>{beginWorldBoss();return true;}
      });
    }
    window.FCGame=api;
  }

  init();
})();
