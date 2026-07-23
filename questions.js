(function(global){
  'use strict';

  const T=String.raw;
  const WORLD_CATALOG=[
    {id:1,key:'basic-derivatives',title:'Órbita Fundamental',short:'DERIVADAS USUALES',topics:['Potencias y polinomios','Exponenciales y logaritmos','Funciones trigonométricas','Funciones hiperbólicas sinh y cosh','Evaluación de tasas de cambio'],subtopics:['power-polynomial','elementary-functions']},
    {id:2,key:'derivative-rules',title:'Núcleo de Reglas',short:'PRODUCTO · COCIENTE · CADENA',topics:['Regla del producto','Regla del cociente','Regla de la cadena','Tangentes y derivación implícita','Combinación de reglas'],subtopics:['product-quotient','chain-combined']},
    {id:3,key:'antiderivatives-substitution',title:'Portal Antiderivada',short:'ANTIDERIVADAS · SUSTITUCIÓN',topics:['Antiderivadas elementales','Constante de integración','Cambio de variable','Integrales logarítmicas de f′/f','Integrales definidas sencillas'],subtopics:['basic-antiderivatives','substitution']},
    {id:4,key:'advanced-integration',title:'Frontera de Integración',short:'PARTES · FRACCIONES PARCIALES',topics:['Integración por partes','Selección de u y dv','Fracciones parciales','Factores lineales simples y repetidos'],subtopics:['integration-parts','partial-fractions']}
  ];

  function normalizeTex(input){
    let tex=String(input??'');
    // Reparaciones defensivas para bancos antiguos y fracciones abreviadas.
    tex=tex.split(String.raw`\d\frac`).join(String.raw`\dfrac`);
    tex=tex.replace(/\\dfrac\s*1\s*x\b/g,'\\dfrac{1}{x}');
    tex=tex.replace(/\\frac\s*1\s*x\b/g,'\\frac{1}{x}');
    tex=tex.replace(/\\dfrac\s*(\d+)\s*x\b/g,(_m,a)=>`\\dfrac{${a}}{x}`);
    tex=tex.replace(/\\frac\s*(\d+)\s*x\b/g,(_m,a)=>`\\frac{${a}}{x}`);
    tex=tex.replace(/(^|[^\\])dfrac\s*1\s*x\b/g,(_m,p)=>`${p}\\dfrac{1}{x}`);
    tex=tex.replace(/(^|[^\\])frac\s*1\s*x\b/g,(_m,p)=>`${p}\\frac{1}{x}`);
    tex=tex.replace(/(^|[^\\])dfrac\s*(\d+)\s*x\b/g,(_m,p,a)=>`${p}\\dfrac{${a}}{x}`);
    tex=tex.replace(/(^|[^\\])frac\s*(\d+)\s*x\b/g,(_m,p,a)=>`${p}\\frac{${a}}{x}`);
    tex=tex.replace(/(^|[^\\A-Za-z])dfrac(?=\{|\d)/g,(_m,p)=>`${p}\\dfrac`);
    tex=tex.replace(/(^|[^\\A-Za-z])frac(?=\{|\d)/g,(_m,p)=>`${p}\\frac`);
    tex=tex.replace(/(^|[^\\])(sin|cos|tan|sec|sinh|cosh|ln|sqrt|int|exp)(?=\b|\{|\()/g,(_m,p,c)=>`${p}\\${c}`);
    return tex;
  }
  const m=tex=>`\\(${normalizeTex(tex)}\\)`;
  const d=tex=>`\\[${normalizeTex(tex)}\\]`;
  const ctx=html=>`<div class="context-card"><b>MISIÓN MATEMÁTICA</b><span>${html}</span></div>`;
  const letters='ABCDEFGHIJ'.split('');

  function mulberry32(seed){let a=seed>>>0;return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  function shuffle(array,rng){const out=array.slice();for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]];}return out;}
  function pick(array,rng){return array[Math.floor(rng()*array.length)];}
  function canonicalOptionKey(value){
    return normalizeTex(String(value??''))
      .replace(/<[^>]*>/g,'')
      .replace(/\\[()\[\]]/g,'')
      .replace(/\\(?:left|right|displaystyle|,|!)/g,'')
      .replace(/\\dfrac/g,'\\frac')
      .replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g,'($1)/($2)')
      .replace(/\\frac\s*([A-Za-z0-9])\s*([A-Za-z0-9])/g,'$1/$2')
      .replace(/\s+/g,'')
      .replace(/\{(-?\d+)\}/g,'$1')
      .replace(/\+C$/,'+C')
      .toLowerCase();
  }
  function gcdInt(a,b){a=Math.abs(Math.trunc(a));b=Math.abs(Math.trunc(b));while(b){[a,b]=[b,a%b];}return a||1;}
  function rationalLatex(num,den=1){
    const sign=num*den<0?'-':'';num=Math.abs(Math.trunc(num));den=Math.abs(Math.trunc(den));
    const g=gcdInt(num,den);num/=g;den/=g;
    return den===1?`${sign}${num}`:`${sign}\\dfrac{${num}}{${den}}`;
  }
  function optionSet(correct,distractors,rng){
    const unique=[],seen=new Set();
    [correct,...distractors].forEach(v=>{
      const key=canonicalOptionKey(v);
      if(!seen.has(key)){seen.add(key);unique.push(v);}
    });
    if(unique.length<4)throw new Error(`Banco inválido: solo ${unique.length} opciones distintas para ${canonicalOptionKey(correct)}`);
    const mixed=shuffle(unique.slice(0,6),rng);
    return{options:mixed.map((html,i)=>({letter:letters[i],html,value:i})),answer:mixed.findIndex(v=>canonicalOptionKey(v)===canonicalOptionKey(correct))};
  }
  function comboLabel(indices){const s=['I','II','III','IV'];const v=indices.map(i=>s[i]);if(v.length===4)return'Todas';if(v.length===0)return'Ninguna';if(v.length===1)return v[0];return`${v.slice(0,-1).join(', ')} y ${v.at(-1)}`;}
  function romanOptions(correct,rng){
    const universe=['I','II','III','IV','I y II','I y III','I y IV','II y III','II y IV','III y IV','I, II y III','I, II y IV','I, III y IV','II, III y IV','Todas','Ninguna'];
    return optionSet(correct,shuffle(universe.filter(x=>x!==correct),rng).slice(0,5),rng);
  }
  function neutralVisual(kind='derivative'){
    const derivative=[['FUNCIÓN','ORIGINAL'],['REGLA','POR ELEGIR'],['CÁLCULO','PASO A PASO'],['CONTROL','DERIVAR Y VERIFICAR']];
    const integral=[['INTEGRANDO','ORIGINAL'],['MÉTODO','POR ELEGIR'],['CÁLCULO','PASO A PASO'],['CONTROL','DERIVAR RESULTADO']];
    const roman=[['I','VERIFICAR'],['II','VERIFICAR'],['III','VERIFICAR'],['IV','VERIFICAR']];
    return{kind:'catalog',items:kind==='integral'?integral:kind==='roman'?roman:derivative};
  }
  function plot(curves,xMin,xMax,yMin,yMax,extras={}){return{kind:'plot',curves,xMin,xMax,yMin,yMax,...extras};}
  function polynomial(coeffs,label='f'){return{kind:'polynomial',coeffs,label};}
  function trig(kind,a,b,c,k,label='f'){return{kind,a,b,c,k,label};}
  function expCurve(a,base,h,k,label='f'){return{kind:'exp',a,base,h,k,label};}
  function logCurve(a,base,h,k,label='f'){return{kind:'log',a,base,h,k,label};}

  function addQuestion(bank,q){bank.push({id:`PI-${String(bank.length+1).padStart(3,'0')}`,instruction:'Analiza la estructura antes de responder.',verified:true,...q});}
  function dedupeQuestionBank(bank){
    const seen=new Set();
    return bank.filter(q=>{
      const key=`${q.world}|${canonicalOptionKey(q.prompt)}`;
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  }
  function addRoman(bank,base,statements,rng){
    const entries=shuffle(statements.map(s=>({...s})),rng);
    const truths=entries.map(e=>!!e.truth);
    const correct=comboLabel(truths.map((v,i)=>v?i:-1).filter(i=>i>=0));
    addQuestion(bank,{...base,type:'roman',prompt:`Son correctas:<ol class="roman-list" type="I">${entries.map(e=>`<li>${e.html}</li>`).join('')}</ol>`,romanTruths:truths,...romanOptions(correct,rng),hint:'Comprueba cada identidad por separado antes de elegir la combinación.',explanation:`Las afirmaciones correctas son ${correct}.`,visual:neutralVisual('roman')});
  }

  function build(seed=2026){
    const rng=mulberry32(seed^0xD31A51A);const bank=[];

    // SECTOR 1 · 25 preguntas parametrizadas y verificadas.
    for(let i=0;i<25;i++){
      const mode=i%10;
      if(mode===0){
        const a=pick([2,3,4,5,6],rng),n=pick([2,3,4,5,6],rng);
        addQuestion(bank,{world:1,topic:'power-polynomial',difficulty:1,type:'mcq',badge:'SECTOR 1 · POTENCIA',prompt:`Deriva ${m(T`f(x)=${a}x^{${n}}`)}.`,...optionSet(m(T`${a*n}x^{${n-1}}`),[m(T`${a}x^{${n-1}}`),m(T`${n}x^{${n-1}}`),m(T`${a*n}x^{${n}}`),m(T`${a+n}x^{${n-1}}`),m(T`${a*n-1}x^{${n-1}}`)],rng),hint:'Multiplica por el exponente y disminúyelo en uno.',explanation:d(T`f'(x)=${a}\cdot${n}x^{${n-1}}=${a*n}x^{${n-1}}.`),visual:plot([polynomial(Array(n).fill(0).concat([a]),'f')],-2,2,-40,40,{xLabel:'x',yLabel:'f(x)'})});
      }else if(mode===1){
        const a=pick([1,2,3],rng),b=pick([2,4,5],rng),c=pick([1,3,6],rng),k=pick([2,5,7],rng);
        addQuestion(bank,{world:1,topic:'power-polynomial',difficulty:2,type:'mcq',badge:'SECTOR 1 · POLINOMIO',prompt:`Deriva ${m(T`p(x)=${a}x^3+${b}x^2-${c}x+${k}`)}.`,...optionSet(m(T`${3*a}x^2+${2*b}x-${c}`),[m(T`${a}x^2+${b}x-${c}`),m(T`${3*a}x^3+${2*b}x^2-${c}`),m(T`${3*a}x^2+${b}x-${c}`),m(T`${3*a}x^2+${2*b}x`),m(T`${3*a}x^2-${2*b}x-${c}`)],rng),hint:'Deriva término a término; la constante desaparece.',explanation:d(T`p'(x)=${3*a}x^2+${2*b}x-${c}.`),visual:plot([polynomial([k,-c,b,a],'p')],-2,3,-35,55,{xLabel:'x',yLabel:'p(x)'})});
      }else if(mode===2){
        const a=pick([1,2,3,4],rng),b=pick([2,3,5],rng),x0=pick([1,2],rng),value=3*a*x0*x0-b;
        addQuestion(bank,{world:1,topic:'power-polynomial',difficulty:2,type:'numeric',badge:'SECTOR 1 · TASA INSTANTÁNEA',prompt:`Si ${m(T`f(x)=${a}x^3-${b}x+1`)}, calcula ${m(T`f'(${x0})`)}.`,answerValue:value,tolerance:1e-9,hint:m(T`f'(x)=${3*a}x^2-${b}`),explanation:d(T`f'(${x0})=${3*a}(${x0})^2-${b}=${value}.`),visual:plot([polynomial([1,-b,0,a],'f')],-2,3,-30,35,{xLabel:'x',yLabel:'f(x)'})});
      }else if(mode===3){
        const a=pick([2,3,4],rng),k=pick([2,3,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:2,type:'mcq',badge:'SECTOR 1 · EXPONENCIAL',prompt:`Deriva ${m(T`f(x)=${a}e^{${k}x}`)}.`,...optionSet(m(T`${a*k}e^{${k}x}`),[m(T`${a}e^{${k}x}`),m(T`${k}e^{${a}x}`),m(T`${a*k}xe^{${k}x}`),m(T`${a}e^x`),m(T`${a*k}e^{${k-1}x}`)],rng),hint:'Deriva el exponente lineal y multiplícalo.',explanation:d(T`f'(x)=${a}\cdot${k}e^{${k}x}=${a*k}e^{${k}x}.`),visual:plot([expCurve(a,Math.E,0,0,'f')],-2,2,0,35,{xLabel:'x',yLabel:'f(x)'})});
      }else if(mode===4){
        const a=pick([2,3,4,5],rng),b=pick([1,2,4],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:2,type:'mcq',badge:'SECTOR 1 · LOGARITMO',prompt:`Deriva ${m(T`g(x)=\ln(${a}x+${b})`)}.`,...optionSet(m(T`\dfrac{${a}}{${a}x+${b}}`),[m(T`\dfrac{1}{${a}x+${b}}`),m(T`\ln(${a})`),m(T`\dfrac{${a}}{x}`),m(T`${a}\ln(${a}x+${b})`),m(T`\dfrac{1}{x}`)],rng),hint:'Para ln(u), usa u′/u.',explanation:d(T`g'(x)=\dfrac{${a}}{${a}x+${b}}.`),visual:plot([logCurve(1,Math.E,0,0,'ln')],.1,6,-3,3,{xLabel:'x',yLabel:'g(x)'})});
      }else if(mode===5){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:2,type:'mcq',badge:'SECTOR 1 · SENO',prompt:`Deriva ${m(T`f(x)=\sin(${k}x)`)}.`,...optionSet(m(T`${k}\cos(${k}x)`),[m(T`\cos(${k}x)`),m(T`-${k}\sin(${k}x)`),m(T`${k}\sin(${k}x)`),m(T`-\cos(${k}x)`),m(T`${k}x\cos(${k}x)`)],rng),hint:'Deriva seno y multiplica por la derivada del argumento.',explanation:d(T`f'(x)=${k}\cos(${k}x).`),visual:plot([trig('sin',1,k,0,0,'f')],-6.3,6.3,-1.4,1.4,{xLabel:'x',yLabel:'f(x)'})});
      }else if(mode===6){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:2,type:'mcq',badge:'SECTOR 1 · COSENO',prompt:`Deriva ${m(T`f(x)=\cos(${k}x)`)}.`,...optionSet(m(T`-${k}\sin(${k}x)`),[m(T`${k}\sin(${k}x)`),m(T`-\sin(${k}x)`),m(T`${k}\cos(${k}x)`),m(T`\sin(${k}x)`),m(T`-${k}\cos(${k}x)`)],rng),hint:'La derivada del coseno tiene signo negativo.',explanation:d(T`f'(x)=-${k}\sin(${k}x).`),visual:plot([trig('cos',1,k,0,0,'f')],-6.3,6.3,-1.4,1.4,{xLabel:'x',yLabel:'f(x)'})});
      }else if(mode===7){
        const a=pick([2,4,6],rng),b=pick([1,3,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:3,type:'mcq',badge:'SECTOR 1 · RAÍZ',prompt:`Deriva ${m(T`f(x)=\sqrt{${a}x+${b}}`)}.`,...optionSet(m(T`\dfrac{${a}}{2\sqrt{${a}x+${b}}}`),[m(T`\dfrac{1}{2\sqrt{${a}x+${b}}}`),m(T`\dfrac{${a}}{\sqrt{${a}x+${b}}}`),m(T`2\sqrt{${a}x+${b}}`),m(T`\dfrac{${a}}{2}(${a}x+${b})`),m(T`\sqrt{${a}}`)],rng),hint:'Escribe la raíz como potencia 1/2 y aplica cadena.',explanation:d(T`f'(x)=\dfrac{${a}}{2\sqrt{${a}x+${b}}}.`),visual:neutralVisual('derivative')});
      }else if(mode===8){
        const a=pick([2,3,5],rng),n=pick([1,2,3],rng);
        addQuestion(bank,{world:1,topic:'power-polynomial',difficulty:3,type:'mcq',badge:'SECTOR 1 · POTENCIA NEGATIVA',prompt:`Deriva ${m(T`f(x)=\dfrac{${a}}{x^{${n}}}`)}.`,...optionSet(m(T`-\dfrac{${a*n}}{x^{${n+1}}}`),[m(T`\dfrac{${a*n}}{x^{${n+1}}}`),m(T`-\dfrac{${a}}{x^{${n+1}}}`),m(T`-\dfrac{${a*n}}{x^{${n}}}`),m(T`\dfrac{${a}}{x^{${n-1}}}`),m(T`-${a*n}x^{${n-1}}`)],rng),hint:'Reescribe como ax^{-n}.',explanation:d(T`f'(x)=-${a*n}x^{-${n+1}}=-\dfrac{${a*n}}{x^{${n+1}}}.`),visual:neutralVisual('derivative')});
      }else{
        const sets=[
          [{html:m(T`(x^n)'=nx^{n-1}`),truth:true},{html:m(T`(\cos x)'=\sin x`),truth:false},{html:m(T`(e^{kx})'=ke^{kx}`),truth:true},{html:m(T`(\ln x)'=1/x`),truth:true}],
          [{html:m(T`(\sin x)'=\cos x`),truth:true},{html:m(T`(a^x)'=a^x\ln a`),truth:true},{html:m(T`(7)'=7`),truth:false},{html:m(T`(x^{-1})'=x^{-2}`),truth:false}],
          [{html:m(T`(\tan x)'=\sec^2x`),truth:true},{html:m(T`(\sqrt{x})'=1/(2\sqrt{x})`),truth:true},{html:m(T`(e^x)'=xe^{x-1}`),truth:false},{html:m(T`(\ln x)'=x`),truth:false}]
        ];
        addRoman(bank,{world:1,topic:'elementary-functions',difficulty:3,badge:'SECTOR 1 · CÓDIGO DE DERIVADAS'},pick(sets,rng),rng);
      }
    }

    // SECTOR 2 · 25 preguntas parametrizadas y verificadas.
    for(let i=0;i<25;i++){
      const mode=i%10;
      if(mode===0){
        const mdeg=pick([1,2,3],rng),k=pick([1,2,3],rng);
        addQuestion(bank,{world:2,topic:'product-quotient',difficulty:2,type:'mcq',badge:'SECTOR 2 · PRODUCTO EXPONENCIAL',prompt:`Deriva ${m(T`f(x)=x^{${mdeg}}e^{${k}x}`)}.`,...optionSet(m(T`e^{${k}x}\left(${mdeg}x^{${mdeg-1}}+${k}x^{${mdeg}}\right)`),[m(T`${mdeg}x^{${mdeg-1}}e^{${k}x}`),m(T`${k}x^{${mdeg}}e^{${k}x}`),m(T`e^{${k}x}(${mdeg}+${k})x^{${mdeg-1}}`),m(T`${mdeg*k}x^{${mdeg}}e^{${k}x}`),m(T`x^{${mdeg-1}}e^{${k-1}x}`)],rng),hint:'Usa producto; ambos factores cambian.',explanation:d(T`f'(x)=e^{${k}x}\left(${mdeg}x^{${mdeg-1}}+${k}x^{${mdeg}}\right).`),visual:neutralVisual('derivative')});
      }else if(mode===1){
        const n=pick([1,2,3],rng),k=pick([2,3,4],rng);
        addQuestion(bank,{world:2,topic:'product-quotient',difficulty:3,type:'mcq',badge:'SECTOR 2 · PRODUCTO TRIGONOMÉTRICO',prompt:`Deriva ${m(T`g(x)=x^{${n}}\sin(${k}x)`)}.`,...optionSet(m(T`${n}x^{${n-1}}\sin(${k}x)+${k}x^{${n}}\cos(${k}x)`),[m(T`${n}x^{${n-1}}\sin(${k}x)`),m(T`${k}x^{${n}}\cos(${k}x)`),m(T`${n}x^{${n-1}}\cos(${k}x)+${k}x^{${n}}\sin(${k}x)`),m(T`x^{${n}}\cos(${k}x)`),m(T`${n*k}x^{${n-1}}\cos(${k}x)`)],rng),hint:'Producto más cadena en el seno.',explanation:d(T`g'(x)=${n}x^{${n-1}}\sin(${k}x)+${k}x^{${n}}\cos(${k}x).`),visual:neutralVisual('derivative')});
      }else if(mode===2){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng),c=pick([1,2,3],rng),dd=pick([2,4,5],rng),num=a*dd-b*c;
        addQuestion(bank,{world:2,topic:'product-quotient',difficulty:2,type:'mcq',badge:'SECTOR 2 · COCIENTE LINEAL',prompt:`Deriva ${m(T`h(x)=\dfrac{${a}x+${b}}{${c}x+${dd}}`)}.`,...optionSet(m(T`\dfrac{${num}}{(${c}x+${dd})^2}`),[m(T`\dfrac{${a}}{${c}}`),m(T`\dfrac{${a*c}x+${b*dd}}{(${c}x+${dd})^2}`),m(T`\dfrac{${num}}{${c}x+${dd}}`),m(T`\dfrac{${a*dd+b*c}}{(${c}x+${dd})^2}`),m(T`\dfrac{${a}x+${b}}{(${c}x+${dd})^2}`)],rng),hint:'En un cociente lineal, el numerador derivado se simplifica a ad−bc.',explanation:d(T`h'(x)=\dfrac{${a}(${c}x+${dd})-${c}(${a}x+${b})}{(${c}x+${dd})^2}=\dfrac{${num}}{(${c}x+${dd})^2}.`),visual:neutralVisual('derivative')});
      }else if(mode===3){
        const n=pick([2,3,4],rng),b=pick([1,2,3],rng);
        addQuestion(bank,{world:2,topic:'product-quotient',difficulty:3,type:'mcq',badge:'SECTOR 2 · COCIENTE POTENCIAL',prompt:`Deriva ${m(T`q(x)=\dfrac{x^{${n}}}{x+${b}}`)}.`,...optionSet(m(T`\dfrac{x^{${n-1}}\left(${n-1}x+${n*b}\right)}{(x+${b})^2}`),[m(T`\dfrac{${n}x^{${n-1}}}{x+${b}}`),m(T`\dfrac{x^{${n-1}}}{(x+${b})^2}`),m(T`\dfrac{x^{${n}}}{(x+${b})^2}`),m(T`\dfrac{x^{${n-1}}\left(${n+1}x+${n*b}\right)}{(x+${b})^2}`),m(T`\dfrac{${n}x^{${n}}}{(x+${b})^2}`)],rng),hint:'Aplica cociente y factoriza x^{n−1}.',explanation:d(T`q'(x)=\dfrac{x^{${n-1}}\left(${n-1}x+${n*b}\right)}{(x+${b})^2}.`),visual:neutralVisual('derivative')});
      }else if(mode===4){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng),n=pick([2,3,4],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:2,type:'mcq',badge:'SECTOR 2 · CADENA POTENCIAL',prompt:`Deriva ${m(T`f(x)=(${a}x+${b})^{${n}}`)}.`,...optionSet(m(T`${a*n}(${a}x+${b})^{${n-1}}`),[m(T`${n}(${a}x+${b})^{${n-1}}`),m(T`${a}(${a}x+${b})^{${n}}`),m(T`${a*n}(${a}x+${b})^{${n}}`),m(T`${n}(${a}x+${b})^{${n}}`),m(T`${a*n}x^{${n-1}}`)],rng),hint:'Deriva la función exterior y multiplica por a.',explanation:d(T`f'(x)=${a*n}(${a}x+${b})^{${n-1}}.`),visual:neutralVisual('derivative')});
      }else if(mode===5){
        const a=pick([2,4,6],rng),b=pick([1,3,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:2,type:'mcq',badge:'SECTOR 2 · CADENA RADICAL',prompt:`Deriva ${m(T`f(x)=\sqrt{${a}x+${b}}`)}.`,...optionSet(m(T`\dfrac{${a}}{2\sqrt{${a}x+${b}}}`),[m(T`\dfrac{1}{2\sqrt{${a}x+${b}}}`),m(T`\dfrac{${a}}{\sqrt{${a}x+${b}}}`),m(T`2\sqrt{${a}x+${b}}`),m(T`${a}\sqrt{${a}x+${b}}`),m(T`\dfrac{${a}}{2(${a}x+${b})}`)],rng),hint:'La raíz es una potencia 1/2.',explanation:d(T`f'(x)=\dfrac{${a}}{2\sqrt{${a}x+${b}}}.`),visual:neutralVisual('derivative')});
      }else if(mode===6){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:2,type:'mcq',badge:'SECTOR 2 · CADENA EXPONENCIAL',prompt:`Deriva ${m(T`y=e^{${a}x+${b}}`)}.`,...optionSet(m(T`${a}e^{${a}x+${b}}`),[m(T`e^{${a}x+${b}}`),m(T`${a}xe^{${a}x+${b}}`),m(T`e^{${a}}`),m(T`${a}e^{x+${b}}`),m(T`(${a}x+${b})e^{${a}x+${b}}`)],rng),hint:'La exponencial se conserva y se multiplica por la derivada del exponente.',explanation:d(T`y'=${a}e^{${a}x+${b}}.`),visual:neutralVisual('derivative')});
      }else if(mode===7){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:2,type:'mcq',badge:'SECTOR 2 · CADENA LOGARÍTMICA',prompt:`Deriva ${m(T`y=\ln(${a}x+${b})`)}.`,...optionSet(m(T`\dfrac{${a}}{${a}x+${b}}`),[m(T`\dfrac{1}{${a}x+${b}}`),m(T`\dfrac{${a}}{x}`),m(T`\ln(${a})`),m(T`${a}\ln(${a}x+${b})`),m(T`\dfrac{1}{x}`)],rng),hint:'Para ln(u), usa u′/u.',explanation:d(T`y'=\dfrac{${a}}{${a}x+${b}}.`),visual:neutralVisual('derivative')});
      }else if(mode===8){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:3,type:'mcq',badge:'SECTOR 2 · CADENA TRIGONOMÉTRICA',prompt:`Deriva ${m(T`y=\cos(${a}x^2+${b})`)}.`,...optionSet(m(T`-${2*a}x\sin(${a}x^2+${b})`),[m(T`-${a}x\sin(${a}x^2+${b})`),m(T`${2*a}x\cos(${a}x^2+${b})`),m(T`\sin(${a}x^2+${b})`),m(T`-${2*a}x\cos(${a}x^2+${b})`),m(T`-${2*a}\sin(${a}x^2+${b})`)],rng),hint:'Deriva coseno y luego el argumento cuadrático.',explanation:d(T`y'=-${2*a}x\sin(${a}x^2+${b}).`),visual:neutralVisual('derivative')});
      }else{
        const sets=[
          [{html:m(T`(uv)'=u'v+uv'`),truth:true},{html:m(T`(u/v)'=(u'v-uv')/v^2`),truth:true},{html:m(T`(f\circ g)'=f'\circ g`),truth:false},{html:m(T`(e^{g(x)})'=e^{g(x)}g'(x)`),truth:true}],
          [{html:m(T`(\ln g)'=g'/g`),truth:true},{html:m(T`(\sin g)'=\cos(g)g'`),truth:true},{html:m(T`(\sqrt{g})'=g'/(2\sqrt{g})`),truth:true},{html:m(T`(u/v)'=u'/v'`),truth:false}],
          [{html:m(T`(uv)'=u'v'`),truth:false},{html:m(T`(g^n)'=ng^{n-1}g'`),truth:true},{html:m(T`(\cos g)'=-\sin(g)g'`),truth:true},{html:m(T`(\ln g)'=1/g`),truth:false}]
        ];
        addRoman(bank,{world:2,topic:'chain-combined',difficulty:3,badge:'SECTOR 2 · PROTOCOLO DE REGLAS'},pick(sets,rng),rng);
      }
    }

    // SECTOR 3 · 25 preguntas parametrizadas y verificadas.
    for(let i=0;i<25;i++){
      const mode=i%10;
      if(mode===0){
        const a=pick([2,3,4,6],rng),n=pick([1,2,3,4],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:1,type:'mcq',badge:'SECTOR 3 · REGLA DE POTENCIA',prompt:`Calcula ${m(T`\int ${a}x^{${n}}\,dx`)}.`,...optionSet(m(T`\dfrac{${a}}{${n+1}}x^{${n+1}}+C`),[m(T`${a*n}x^{${n-1}}+C`),m(T`\dfrac{${a}}{${n}}x^{${n}}+C`),m(T`${a}x^{${n+1}}+C`),m(T`\dfrac{1}{${a*(n+1)}}x^{${n+1}}+C`),m(T`\dfrac{${a}}{${n+1}}x^{${n}}+C`)],rng),hint:'Aumenta el exponente en uno y divide por el nuevo exponente.',explanation:d(T`\int ${a}x^{${n}}dx=\dfrac{${a}}{${n+1}}x^{${n+1}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const a=pick([3,6,9],rng),b=pick([2,4,8],rng),c=pick([1,3,5],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:2,type:'mcq',badge:'SECTOR 3 · POLINOMIO',prompt:`Calcula ${m(T`\int (${a}x^2+${b}x+${c})\,dx`)}.`,...optionSet(m(T`${a/3}x^3+${b/2}x^2+${c}x+C`),[m(T`${2*a}x+${b}+C`),m(T`${a}x^3+${b}x^2+${c}x+C`),m(T`${a/2}x^3+${b}x^2+${c}+C`),m(T`${a/3}x^3+${b}x+${c}x+C`),m(T`${a/3}x^3+${b/2}x^2+C`)],rng),hint:'Integra término a término.',explanation:d(T`\int (${a}x^2+${b}x+${c})dx=${a/3}x^3+${b/2}x^2+${c}x+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const a=pick([2,3,4],rng),k=pick([2,3,5],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:2,type:'mcq',badge:'SECTOR 3 · EXPONENCIAL',prompt:`Calcula ${m(T`\int ${a}e^{${k}x}\,dx`)}.`,...optionSet(m(T`\dfrac{${a}}{${k}}e^{${k}x}+C`),[m(T`${a*k}e^{${k}x}+C`),m(T`${a}e^{${k}x}+C`),m(T`\dfrac{${k}}{${a}}e^{${k}x}+C`),m(T`${a}xe^{${k}x}+C`),m(T`\dfrac{${a}}{${k}}e^x+C`)],rng),hint:'Compensa la derivada k del exponente.',explanation:d(T`\int ${a}e^{${k}x}dx=\dfrac{${a}}{${k}}e^{${k}x}+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:2,type:'mcq',badge:'SECTOR 3 · SENO',prompt:`Calcula ${m(T`\int \sin(${k}x)\,dx`)}.`,...optionSet(m(T`-\dfrac{1}{${k}}\cos(${k}x)+C`),[m(T`\dfrac{1}{${k}}\cos(${k}x)+C`),m(T`-\cos(${k}x)+C`),m(T`${k}\cos(${k}x)+C`),m(T`\dfrac{1}{${k}}\sin(${k}x)+C`),m(T`-\dfrac{1}{${k}}\sin(${k}x)+C`)],rng),hint:'La derivada del coseno es −seno.',explanation:d(T`\int\sin(${k}x)dx=-\dfrac1{${k}}\cos(${k}x)+C.`),visual:neutralVisual('integral')});
      }else if(mode===4){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:2,type:'mcq',badge:'SECTOR 3 · COSENO',prompt:`Calcula ${m(T`\int \cos(${k}x)\,dx`)}.`,...optionSet(m(T`\dfrac{1}{${k}}\sin(${k}x)+C`),[m(T`-\dfrac{1}{${k}}\sin(${k}x)+C`),m(T`\sin(${k}x)+C`),m(T`${k}\sin(${k}x)+C`),m(T`\dfrac{1}{${k}}\cos(${k}x)+C`),m(T`-\cos(${k}x)+C`)],rng),hint:'La derivada del seno es coseno.',explanation:d(T`\int\cos(${k}x)dx=\dfrac1{${k}}\sin(${k}x)+C.`),visual:neutralVisual('integral')});
      }else if(mode===5){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:2,type:'mcq',badge:'SECTOR 3 · LOGARITMO POR SUSTITUCIÓN',prompt:`Calcula ${m(T`\int \dfrac{1}{${a}x+${b}}\,dx`)}.`,...optionSet(m(T`\dfrac{1}{${a}}\ln|${a}x+${b}|+C`),[m(T`\ln|${a}x+${b}|+C`),m(T`${a}\ln|${a}x+${b}|+C`),m(T`\dfrac{1}{${a}x+${b}}+C`),m(T`\dfrac{1}{${a}}\ln|x|+C`),m(T`\ln|x|+C`)],rng),hint:'Usa u=ax+b y du=a dx.',explanation:d(T`\int\dfrac{dx}{${a}x+${b}}=\dfrac1{${a}}\ln|${a}x+${b}|+C.`),visual:neutralVisual('integral')});
      }else if(mode===6){
        const c=pick([1,2,4],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:2,type:'mcq',badge:'SECTOR 3 · SUSTITUCIÓN TRIGONOMÉTRICA',prompt:`Calcula ${m(T`\int 2x\cos(x^2+${c})\,dx`)}.`,...optionSet(m(T`\sin(x^2+${c})+C`),[m(T`2\sin(x^2+${c})+C`),m(T`x\sin(x^2+${c})+C`),m(T`\cos(x^2+${c})+C`),m(T`-\sin(x^2+${c})+C`),m(T`\sin x+C`)],rng),hint:'Usa u=x²+c.',explanation:d(T`u=x^2+${c},\ du=2x\,dx\Rightarrow\int\cos u\,du=\sin u+C.`),visual:neutralVisual('integral')});
      }else if(mode===7){
        const c=pick([1,2,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:3,type:'mcq',badge:'SECTOR 3 · SUSTITUCIÓN LOGARÍTMICA',prompt:`Calcula ${m(T`\int \dfrac{x}{x^2+${c}}\,dx`)}.`,...optionSet(m(T`\dfrac12\ln(x^2+${c})+C`),[m(T`\ln(x^2+${c})+C`),m(T`\dfrac{1}{x^2+${c}}+C`),m(T`x\ln(x^2+${c})+C`),m(T`\arctan x+C`),m(T`\dfrac12(x^2+${c})+C`)],rng),hint:'Usa u=x²+c; falta un factor 2.',explanation:d(T`\int\dfrac{x}{x^2+${c}}dx=\dfrac12\ln(x^2+${c})+C.`),visual:neutralVisual('integral')});
      }else if(mode===8){
        const c=pick([1,2,4],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:3,type:'mcq',badge:'SECTOR 3 · SUSTITUCIÓN EXPONENCIAL',prompt:`Calcula ${m(T`\int x e^{x^2+${c}}\,dx`)}.`,...optionSet(m(T`\dfrac12e^{x^2+${c}}+C`),[m(T`e^{x^2+${c}}+C`),m(T`xe^{x^2+${c}}+C`),m(T`2e^{x^2+${c}}+C`),m(T`\dfrac12e^x+C`),m(T`x^2e^{x^2+${c}}+C`)],rng),hint:'Usa u=x²+c y du=2x dx.',explanation:d(T`\int xe^{x^2+${c}}dx=\dfrac12e^{x^2+${c}}+C.`),visual:neutralVisual('integral')});
      }else{
        const sets=[
          [{html:m(T`\int x^n dx=x^{n+1}/(n+1)+C`),truth:true},{html:m(T`\int e^x dx=e^x+C`),truth:true},{html:m(T`\int\cos x dx=\sin x+C`),truth:true},{html:m(T`\int 1/x\,dx=1/x^2+C`),truth:false}],
          [{html:m(T`\int\sin x dx=-\cos x+C`),truth:true},{html:m(T`\int kf(x)dx=k\int f(x)dx`),truth:true},{html:m(T`\int x^{-1}dx=\ln|x|+C`),truth:true},{html:m(T`\int 0\,dx=0`),truth:false}],
          [{html:m(T`\int e^{kx}dx=e^{kx}/k+C`),truth:true},{html:m(T`\int\sec^2x dx=\tan x+C`),truth:true},{html:m(T`\int\cos(kx)dx=k\sin(kx)+C`),truth:false},{html:m(T`\int f'(x)dx=f(x)+C`),truth:true}]
        ];
        addRoman(bank,{world:3,topic:'basic-antiderivatives',difficulty:3,badge:'SECTOR 3 · CÓDIGO DE ANTIDERIVADAS'},pick(sets,rng),rng);
      }
    }

    // SECTOR 4 · 25 preguntas parametrizadas y verificadas.
    for(let i=0;i<25;i++){
      const mode=i%10;
      if(mode===0){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · PARTES EXPONENCIAL',prompt:`Calcula ${m(T`\int xe^{${k}x}\,dx`)}.`,...optionSet(m(T`e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac{1}{${k*k}}\right)+C`),[m(T`xe^{${k}x}+C`),m(T`e^{${k}x}(x-${k})+C`),m(T`e^{${k}x}\left(\dfrac{x}{${k}}+\dfrac{1}{${k*k}}\right)+C`),m(T`\dfrac{x^2}{2}e^{${k}x}+C`),m(T`\dfrac1{${k}}xe^{${k}x}+C`)],rng),hint:'Toma u=x y dv=e^{kx}dx.',explanation:d(T`\int xe^{${k}x}dx=e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac1{${k*k}}\right)+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · PARTES CON SENO',prompt:`Calcula ${m(T`\int x\sin(${k}x)\,dx`)}.`,...optionSet(m(T`-\dfrac{x}{${k}}\cos(${k}x)+\dfrac1{${k*k}}\sin(${k}x)+C`),[m(T`\dfrac{x}{${k}}\cos(${k}x)-\dfrac1{${k*k}}\sin(${k}x)+C`),m(T`-x\cos(${k}x)+\sin(${k}x)+C`),m(T`\dfrac{x}{${k}}\sin(${k}x)+C`),m(T`-\dfrac{x}{${k}}\cos(${k}x)-\dfrac1{${k*k}}\sin(${k}x)+C`),m(T`\dfrac1{${k}}\sin(${k}x)+C`)],rng),hint:'u=x y dv=sin(kx)dx.',explanation:d(T`\int x\sin(${k}x)dx=-\dfrac{x}{${k}}\cos(${k}x)+\dfrac1{${k*k}}\sin(${k}x)+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · PARTES CON COSENO',prompt:`Calcula ${m(T`\int x\cos(${k}x)\,dx`)}.`,...optionSet(m(T`\dfrac{x}{${k}}\sin(${k}x)+\dfrac1{${k*k}}\cos(${k}x)+C`),[m(T`\dfrac{x}{${k}}\sin(${k}x)-\dfrac1{${k*k}}\cos(${k}x)+C`),m(T`x\sin(${k}x)+\cos(${k}x)+C`),m(T`\dfrac{x}{${k}}\cos(${k}x)+C`),m(T`-\dfrac{x}{${k}}\sin(${k}x)+\dfrac1{${k*k}}\cos(${k}x)+C`),m(T`\dfrac1{${k}}\sin(${k}x)+C`)],rng),hint:'u=x y dv=cos(kx)dx.',explanation:d(T`\int x\cos(${k}x)dx=\dfrac{x}{${k}}\sin(${k}x)+\dfrac1{${k*k}}\cos(${k}x)+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const n=pick([1,2,3,4],rng),q=n+1;
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · PARTES LOGARÍTMICA PARAMÉTRICA',prompt:`Calcula ${m(T`\int x^{${n}}\ln x\,dx`)}, para ${m(T`x>0`)}.`,...optionSet(m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C`),[m(T`\dfrac{x^{${q}}}{${q}}\ln x+\dfrac{x^{${q}}}{${q*q}}+C`),m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`x^{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`\dfrac{x^{${n}}}{${n}}\ln x-\dfrac{x^{${n}}}{${n*n}}+C`),m(T`\ln(x^{${q}})+C`)],rng),hint:`Toma u=ln x y dv=x^${n} dx.`,explanation:d(T`\int x^{${n}}\ln x\,dx=\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{1}{${q}}\int x^{${n}}dx=\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===4){
        const a=pick([2,3,4,5],rng),b=pick([1,2,4,7],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · LOGARITMO LINEAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int \ln(${a}x+${b})\,dx`)}.`,...optionSet(m(T`\dfrac{(${a}x+${b})\ln|${a}x+${b}|-(${a}x+${b})}{${a}}+C`),[m(T`(${a}x+${b})\ln|${a}x+${b}|-(${a}x+${b})+C`),m(T`\dfrac{\ln|${a}x+${b}|}{${a}}+C`),m(T`\dfrac{(${a}x+${b})\ln|${a}x+${b}|+(${a}x+${b})}{${a}}+C`),m(T`x\ln|${a}x+${b}|-x+C`),m(T`\dfrac{1}{${a}x+${b}}+C`)],rng),hint:'Usa u=ax+b y luego integra ln(u) por partes.',explanation:d(T`u=${a}x+${b},\ dx=\dfrac{du}{${a}}\Rightarrow \int\ln(${a}x+${b})dx=\dfrac{u\ln|u|-u}{${a}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===5){
        const a=pick([1,2,3],rng),b=pick([4,5,6],rng),den=b-a;
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:3,type:'mcq',badge:'SECTOR 4 · FRACCIONES SIMPLES',prompt:`Descompón ${m(T`\dfrac{1}{(x+${a})(x+${b})}`)}.`,...optionSet(m(T`\dfrac1{${den}}\left(\dfrac1{x+${a}}-\dfrac1{x+${b}}\right)`),[m(T`\dfrac1{${den}}\left(\dfrac1{x+${a}}+\dfrac1{x+${b}}\right)`),m(T`\dfrac1{x+${a}}-\dfrac1{x+${b}}`),m(T`\dfrac1{x+${a}}+\dfrac1{x+${b}}`),m(T`\dfrac1{(x+${a})^2}+\dfrac1{(x+${b})^2}`),m(T`\dfrac{x}{(x+${a})(x+${b})}`)],rng),hint:'Iguala 1=A(x+b)+B(x+a).',explanation:d(T`\dfrac1{(x+${a})(x+${b})}=\dfrac1{${den}}\left(\dfrac1{x+${a}}-\dfrac1{x+${b}}\right).`),visual:neutralVisual('integral')});
      }else if(mode===6){
        const r=pick([1,2],rng),s=pick([3,4,5],rng),A=pick([2,3,4],rng),B=pick([1,2,5],rng),coef=A+B,constant=-(A*s+B*r);
        const sign=constant>=0?`+${constant}`:`${constant}`;
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:4,type:'mcq',badge:'SECTOR 4 · COEFICIENTES PARCIALES',prompt:`Descompón ${m(T`\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}`)}.`,...optionSet(m(T`\dfrac{${A}}{x-${r}}+\dfrac{${B}}{x-${s}}`),[m(T`\dfrac{${B}}{x-${r}}+\dfrac{${A}}{x-${s}}`),m(T`\dfrac{${coef}}{x-${r}}+\dfrac{${Math.abs(constant)}}{x-${s}}`),m(T`\dfrac{${A}x}{x-${r}}+\dfrac{${B}}{x-${s}}`),m(T`\dfrac{${A}}{(x-${r})^2}+\dfrac{${B}}{x-${s}}`),m(T`\dfrac{${A+B}}{(x-${r})(x-${s})}`)],rng),hint:'La construcción usa A/(x−r)+B/(x−s).',explanation:d(T`\dfrac{${A}}{x-${r}}+\dfrac{${B}}{x-${s}}=\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}.`),visual:neutralVisual('integral')});
      }else if(mode===7){
        const r=pick([1,2],rng),s=pick([3,4,5],rng);
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:2,type:'mcq',badge:'SECTOR 4 · FACTOR REPETIDO',prompt:`La forma correcta para descomponer ${m(T`\dfrac{P(x)}{(x-${r})^2(x-${s})}`)} es:`,...optionSet(m(T`\dfrac{A}{x-${r}}+\dfrac{B}{(x-${r})^2}+\dfrac{C}{x-${s}}`),[m(T`\dfrac{A}{(x-${r})^2}+\dfrac{B}{x-${s}}`),m(T`\dfrac{Ax+B}{(x-${r})^2}+\dfrac{C}{x-${s}}`),m(T`\dfrac{A}{x-${r}}+\dfrac{B}{x-${s}}`),m(T`\dfrac{A}{(x-${r})^3}+\dfrac{B}{x-${s}}`),m(T`\dfrac{A}{x-${r}}+\dfrac{Bx+C}{x-${s}}`)],rng),hint:'Cada potencia del factor lineal repetido necesita un término.',explanation:'Se requieren términos para las potencias primera y segunda del factor repetido, además del factor lineal simple.',visual:neutralVisual('integral')});
      }else if(mode===8){
        const prompts=[[T`\int x^2e^x\,dx`,'Integración por partes repetida'],[T`\int x\ln x\,dx`,'Integración por partes'],[T`\int \dfrac{3x+1}{(x-1)(x+2)}\,dx`,'Fracciones parciales'],[T`\int \dfrac{x^2}{x+1}\,dx`,'División polinómica y luego integración']];
        const [expr,correct]=pick(prompts,rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:3,type:'mcq',badge:'SECTOR 4 · ELECCIÓN DE MÉTODO',prompt:`El método principal para ${m(T`${expr}`)} es:`,...optionSet(correct,['Sustitución simple','Completar cuadrados','Sustitución trigonométrica','Regla de potencia directa','Fracciones parciales'],rng),hint:'Observa la estructura antes de calcular.',explanation:`El método adecuado es ${correct}.`,visual:neutralVisual('integral')});
      }else{
        const sets=[
          [{html:m(T`\int u\,dv=uv-\int v\,du`),truth:true},{html:m(T`\int xe^x dx=xe^x-e^x+C`),truth:true},{html:m(T`\int\ln xdx=x\ln x-x+C`),truth:true},{html:m(T`\int x\sin xdx=x\cos x-\sin x+C`),truth:false}],
          [{html:m(T`1/((x-a)(x-b))=A/(x-a)+B/(x-b)`),truth:true},{html:m(T`1/(x-a)^2=A/(x-a)+B/(x-a)^2`),truth:true},{html:m(T`(Ax+B)/(x^2+1)`),truth:true},{html:m(T`A/(x^2+1)`),truth:false}],
          [{html:m(T`u=\ln x`),truth:true},{html:m(T`dv=x\,dx`),truth:true},{html:m(T`du=x\,dx`),truth:false},{html:m(T`v=x^2/2`),truth:true}]
        ];
        addRoman(bank,{world:4,topic:'integration-parts',difficulty:3,badge:'SECTOR 4 · PROTOCOLO AVANZADO'},pick(sets,rng),rng);
      }
    }

    // PREGUNTAS SUPLEMENTARIAS v2.4 · mayor diversidad y dificultad.
    // SECTOR 1 · trigonométricas e hiperbólicas (solo sinh y cosh).
    for(let i=0;i<12;i++){
      const mode=i%4,a=pick([2,3,4,5],rng),b=pick([1,2,3],rng),k=pick([2,3,4],rng);
      if(mode===0){
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:3,type:'mcq',badge:'SECTOR 1 · TANGENTE TRIGONOMÉTRICA',prompt:`Deriva ${m(T`f(x)=\tan(${k}x)`)}.`,...optionSet(m(T`${k}\sec^2(${k}x)`),[m(T`\sec^2(${k}x)`),m(T`${k}\tan(${k}x)`),m(T`-${k}\csc^2(${k}x)`),m(T`${k}\sec(${k}x)\tan(${k}x)`),m(T`\cos(${k}x)`)],rng),hint:'La derivada de la tangente es secante al cuadrado y se aplica cadena.',explanation:d(T`f'(x)=${k}\sec^2(${k}x).`),visual:neutralVisual('derivative')});
      }else if(mode===1){
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:3,type:'mcq',badge:'SECTOR 1 · SECANTE TRIGONOMÉTRICA',prompt:`Deriva ${m(T`f(x)=\sec(${k}x)`)}.`,...optionSet(m(T`${k}\sec(${k}x)\tan(${k}x)`),[m(T`\sec(${k}x)\tan(${k}x)`),m(T`${k}\sec^2(${k}x)`),m(T`-${k}\csc(${k}x)\cot(${k}x)`),m(T`${k}\tan(${k}x)`),m(T`\sec^2(${k}x)`)],rng),hint:'La derivada de sec(u) es sec(u)tan(u)u′.',explanation:d(T`f'(x)=${k}\sec(${k}x)\tan(${k}x).`),visual:neutralVisual('derivative')});
      }else if(mode===2){
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:3,type:'mcq',badge:'SECTOR 1 · SENO HIPERBÓLICO',prompt:`Deriva ${m(T`f(x)=\sinh(${a}x+${b})`)}.`,...optionSet(m(T`${a}\cosh(${a}x+${b})`),[m(T`\cosh(${a}x+${b})`),m(T`${a}\sinh(${a}x+${b})`),m(T`-${a}\cosh(${a}x+${b})`),m(T`${a}\cos(${a}x+${b})`),m(T`\sinh(${a}x+${b})`)],rng),hint:'La derivada de sinh(u) es cosh(u)u′.',explanation:d(T`f'(x)=${a}\cosh(${a}x+${b}).`),visual:neutralVisual('derivative')});
      }else{
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:3,type:'mcq',badge:'SECTOR 1 · COSENO HIPERBÓLICO',prompt:`Deriva ${m(T`f(x)=\cosh(${a}x-${b})`)}.`,...optionSet(m(T`${a}\sinh(${a}x-${b})`),[m(T`\sinh(${a}x-${b})`),m(T`${a}\cosh(${a}x-${b})`),m(T`-${a}\sinh(${a}x-${b})`),m(T`${a}\sin(${a}x-${b})`),m(T`\cosh(${a}x-${b})`)],rng),hint:'La derivada de cosh(u) es sinh(u)u′.',explanation:d(T`f'(x)=${a}\sinh(${a}x-${b}).`),visual:neutralVisual('derivative')});
      }
    }

    // SECTOR 2 · pendientes, rectas tangentes, curvas implícitas y cadena anidada.
    for(let i=0;i<20;i++){
      const mode=i%10;
      if(mode===0){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng),c=pick([1,3,5],rng),d0=pick([-2,1,3],rng),x0=pick([-1,1,2],rng);
        const y0=a*x0**3-b*x0**2+c*x0+d0,m0=3*a*x0**2-2*b*x0+c;
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:4,type:'numeric',badge:'SECTOR 2 · PENDIENTE TANGENTE',prompt:`Sea ${m(T`f(x)=${a}x^3-${b}x^2+${c}x${d0>=0?`+${d0}`:d0}`)}. Calcula la pendiente de la recta tangente en ${m(T`x=${x0}`)}.`,answerValue:m0,tolerance:1e-9,hint:m(T`m=f'(${x0})`),explanation:d(T`f'(x)=${3*a}x^2-${2*b}x+${c},\qquad f'(${x0})=${m0}.`),visual:plot([polynomial([d0,c,-b,a],'f')],-3,3,Math.min(-12,y0-10),Math.max(12,y0+10),{xLabel:'x',yLabel:'f(x)',points:[[x0,y0]],legend:true})});
      }else if(mode===1){
        const a=pick([1,2,3],rng),b=pick([1,2,3],rng),c=pick([1,2,4],rng),x0=pick([1,2],rng);
        const y0=a*x0*x0+b*x0+c,m0=2*a*x0+b;
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:4,type:'mcq',badge:'SECTOR 2 · ECUACIÓN TANGENTE',prompt:`Para ${m(T`f(x)=${a}x^2${b>=0?`+${b}`:b}x${c>=0?`+${c}`:c}`)}, selecciona la recta tangente en ${m(T`x_0=${x0}`)}.`,...optionSet(m(T`y-${y0}=${m0}(x-${x0})`),[m(T`y-${y0}=${y0}(x-${x0})`),m(T`y-${m0}=${y0}(x-${x0})`),m(T`y=${m0}x+${y0}`),m(T`y-${y0}=${2*a}(x-${x0})`),m(T`y-${y0}=-${m0}(x-${x0})`)],rng),hint:'Calcula primero f(x₀) y f′(x₀), luego usa la forma punto-pendiente.',explanation:d(T`f(${x0})=${y0},\quad f'(${x0})=${m0},\quad y-${y0}=${m0}(x-${x0}).`),visual:plot([polynomial([c,b,a],'f')],-4,4,Math.min(-10,y0-8),Math.max(10,y0+8),{xLabel:'x',yLabel:'f(x)',points:[[x0,y0]],legend:true})});
      }else if(mode===2){
        const triple=pick([[3,4,5],[5,12,13],[8,15,17]],rng),swap=rng()>.5;
        const x0=swap?triple[1]:triple[0],y0=swap?triple[0]:triple[1],R=triple[2];
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:5,type:'mcq',badge:'SECTOR 2 · CURVA IMPLÍCITA',prompt:`La curva ${m(T`x^2+y^2=${R*R}`)} pasa por ${m(T`P=(${x0},${y0})`)}. Calcula ${m(T`\left.\dfrac{dy}{dx}\right|_P`)}.`,...optionSet(m(T`-\dfrac{${x0}}{${y0}}`),[m(T`\dfrac{${x0}}{${y0}}`),m(T`-\dfrac{${y0}}{${x0}}`),m(T`\dfrac{${y0}}{${x0}}`),m(T`-${x0*y0}`),m(T`0`)],rng),hint:'Deriva implícitamente: 2x+2yy′=0.',explanation:d(T`2x+2y\,y'=0\Rightarrow y'=-\dfrac{x}{y};\qquad y'(P)=-\dfrac{${x0}}{${y0}}.`),visual:neutralVisual('derivative')});
      }else if(mode===3){
        const x0=pick([1,2],rng),y0=pick([1,2,3],rng),C=x0*x0+x0*y0+y0*y0;
        const num=2*x0+y0,den=x0+2*y0;
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:5,type:'mcq',badge:'SECTOR 2 · IMPLÍCITA CUADRÁTICA',prompt:`Para ${m(T`x^2+xy+y^2=${C}`)}, calcula la pendiente en ${m(T`P=(${x0},${y0})`)}.`,...optionSet(m(T`-\dfrac{${num}}{${den}}`),[m(T`\dfrac{${num}}{${den}}`),m(T`-\dfrac{${den}}{${num}}`),m(T`-\dfrac{${2*x0}}{${2*y0}}`),m(T`\dfrac{${den}}{${num}}`),m(T`${num+den}`)],rng),hint:'Al derivar xy aparece x y′+y.',explanation:d(T`2x+x\,y'+y+2y\,y'=0\Rightarrow y'=-\dfrac{2x+y}{x+2y};\quad y'(P)=-\dfrac{${num}}{${den}}.`),visual:neutralVisual('derivative')});
      }else if(mode===4){
        const a=pick([1,2,3],rng),b=pick([1,2],rng),n=pick([3,4,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'SECTOR 2 · CADENA TRIGONOMÉTRICA PROFUNDA',prompt:`Deriva ${m(T`f(x)=\left[\sin(${a}x^2+${b})\right]^{${n}}`)}.`,...optionSet(m(T`${2*a*n}x\left[\sin(${a}x^2+${b})\right]^{${n-1}}\cos(${a}x^2+${b})`),[m(T`${n}\left[\sin(${a}x^2+${b})\right]^{${n-1}}`),m(T`${2*a}x\cos(${a}x^2+${b})`),m(T`${2*a*n}x\left[\cos(${a}x^2+${b})\right]^{${n-1}}`),m(T`${a*n}x\left[\sin(${a}x^2+${b})\right]^{${n}}`),m(T`-${2*a*n}x\left[\sin(${a}x^2+${b})\right]^{${n-1}}\cos(${a}x^2+${b})`)],rng),hint:'Hay una potencia exterior, una función seno y un argumento cuadrático.',explanation:d(T`f'(x)=${n}\sin^{${n-1}}(${a}x^2+${b})\cos(${a}x^2+${b})\cdot${2*a}x.`),visual:neutralVisual('derivative')});
      }else if(mode===5){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'SECTOR 2 · EXPONENCIAL ANIDADA',prompt:`Deriva ${m(T`f(x)=\exp\!\left(\cos(${a}x^2+${b})\right)`)}.`,...optionSet(m(T`-${2*a}x\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),[m(T`${2*a}x\cos(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),m(T`-\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),m(T`-${2*a}xe^{\sin(${a}x^2+${b})}`),m(T`${2*a}x\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),m(T`e^{\cos(${a}x^2+${b})}`)],rng),hint:'Deriva exponencial, luego coseno y finalmente el argumento cuadrático.',explanation:d(T`f'(x)=e^{\cos(${a}x^2+${b})}\left[-\sin(${a}x^2+${b})\right](${2*a}x).`),visual:neutralVisual('derivative')});
      }else if(mode===6){
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'SECTOR 2 · LOGARITMO DE COMPOSICIÓN',prompt:`Deriva ${m(T`f(x)=\ln\!\left(1+(${a}x+${b})^2\right)`)}.`,...optionSet(m(T`\dfrac{${2*a}(${a}x+${b})}{1+(${a}x+${b})^2}`),[m(T`\dfrac{2(${a}x+${b})}{1+(${a}x+${b})^2}`),m(T`\dfrac{${a}}{1+(${a}x+${b})^2}`),m(T`${2*a}(${a}x+${b})`),m(T`\dfrac{${2*a}x}{1+(${a}x+${b})^2}`),m(T`\ln\!\left(${2*a}(${a}x+${b})\right)`)],rng),hint:'Para ln(u), usa u′/u; dentro hay una potencia cuadrada.',explanation:d(T`f'(x)=\dfrac{${2*a}(${a}x+${b})}{1+(${a}x+${b})^2}.`),visual:neutralVisual('derivative')});
      }else if(mode===7){
        const k=pick([2,3,4],rng),c=pick([1,2,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'SECTOR 2 · RADICAL EXPONENCIAL',prompt:`Deriva ${m(T`f(x)=\sqrt{${c}+e^{${k}x}}`)}.`,...optionSet(m(T`\dfrac{${k}e^{${k}x}}{2\sqrt{${c}+e^{${k}x}}}`),[m(T`\dfrac{e^{${k}x}}{2\sqrt{${c}+e^{${k}x}}}`),m(T`${k}e^{${k}x}`),m(T`2\sqrt{${c}+e^{${k}x}}`),m(T`\dfrac{${k}}{2\sqrt{${c}+e^{${k}x}}}`),m(T`\dfrac{${k}e^x}{2\sqrt{${c}+e^{${k}x}}}`)],rng),hint:'Aplica cadena a la raíz y luego a la exponencial.',explanation:d(T`f'(x)=\dfrac{1}{2\sqrt{${c}+e^{${k}x}}}\cdot${k}e^{${k}x}.`),visual:neutralVisual('derivative')});
      }else if(mode===8){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:6,type:'mcq',badge:'SECTOR 2 · COSENO LOGARÍTMICO',prompt:`Deriva ${m(T`f(x)=\cos\!\left(\ln(${a}x^2+${b})\right)`)}.`,...optionSet(m(T`-\dfrac{${2*a}x}{${a}x^2+${b}}\sin\!\left(\ln(${a}x^2+${b})\right)`),[m(T`\dfrac{${2*a}x}{${a}x^2+${b}}\cos\!\left(\ln(${a}x^2+${b})\right)`),m(T`-\dfrac{1}{${a}x^2+${b}}\sin\!\left(\ln(${a}x^2+${b})\right)`),m(T`-\sin\!\left(\ln(${a}x^2+${b})\right)`),m(T`-\dfrac{${2*a}x}{${a}x^2+${b}}\cos\!\left(\ln(${a}x^2+${b})\right)`),m(T`\ln\!\left(-\sin(${a}x^2+${b})\right)`)],rng),hint:'Hay tres capas: coseno, logaritmo y polinomio cuadrático.',explanation:d(T`f'(x)=-\sin(\ln(${a}x^2+${b}))\dfrac{${2*a}x}{${a}x^2+${b}}.`),visual:neutralVisual('derivative')});
      }else{
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:6,type:'mcq',badge:'SECTOR 2 · IMPLÍCITA NO LINEAL',prompt:`Si ${m(T`x^2y+y^3=2`)}, encuentra una expresión para ${m(T`\dfrac{dy}{dx}`)}.`,...optionSet(m(T`-\dfrac{2xy}{x^2+3y^2}`),[m(T`\dfrac{2xy}{x^2+3y^2}`),m(T`-\dfrac{2x+y}{x+3y}`),m(T`-\dfrac{x^2+3y^2}{2xy}`),m(T`-\dfrac{2x}{3y^2}`),m(T`\dfrac{x^2}{y^2}`)],rng),hint:'En x²y usa producto: 2xy+x²y′.',explanation:d(T`2xy+x^2y'+3y^2y'=0\Rightarrow y'=-\dfrac{2xy}{x^2+3y^2}.`),visual:neutralVisual('derivative')});
      }
    }

    // SECTOR 3 · integrales logarítmicas del tipo f′/f.
    for(let i=0;i<12;i++){
      const mode=i%6;
      if(mode===0){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng),c=pick([2,5,7],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · PATRÓN f′/f',prompt:`Calcula ${m(T`\int \dfrac{${2*a}x+${b}}{${a}x^2+${b}x+${c}}\,dx`)}.`,...optionSet(m(T`\ln\left|${a}x^2+${b}x+${c}\right|+C`),[m(T`\dfrac12\ln\left|${a}x^2+${b}x+${c}\right|+C`),m(T`(${2*a}x+${b})\ln|${a}x^2+${b}x+${c}|+C`),m(T`\dfrac{1}{${a}x^2+${b}x+${c}}+C`),m(T`${a}x^2+${b}x+${c}+C`),m(T`\ln|${2*a}x+${b}|+C`)],rng),hint:'El numerador es exactamente la derivada del denominador.',explanation:d(T`u=${a}x^2+${b}x+${c},\ du=(${2*a}x+${b})dx\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const k=pick([2,3,4],rng),c=pick([2,3,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · LOGARITMO TRIGONOMÉTRICO',prompt:`Calcula ${m(T`\int \dfrac{${k}\cos(${k}x)}{${c}+\sin(${k}x)}\,dx`)}.`,...optionSet(m(T`\ln\left|${c}+\sin(${k}x)\right|+C`),[m(T`${k}\ln|${c}+\sin(${k}x)|+C`),m(T`\ln|${c}+\cos(${k}x)|+C`),m(T`\dfrac{1}{${c}+\sin(${k}x)}+C`),m(T`\sin(${k}x)+C`),m(T`-\ln|${c}+\sin(${k}x)|+C`)],rng),hint:'Usa u=c+sin(kx).',explanation:d(T`u=${c}+\sin(${k}x),\ du=${k}\cos(${k}x)dx\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const k=pick([2,3,5],rng),c=pick([2,4,6],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · LOGARITMO EXPONENCIAL',prompt:`Calcula ${m(T`\int \dfrac{${k}e^{${k}x}}{${c}+e^{${k}x}}\,dx`)}.`,...optionSet(m(T`\ln\left(${c}+e^{${k}x}\right)+C`),[m(T`${k}\ln(${c}+e^{${k}x})+C`),m(T`\dfrac{e^{${k}x}}{${c}+e^{${k}x}}+C`),m(T`\ln(${c}+e^x)+C`),m(T`e^{${k}x}+C`),m(T`\dfrac1{${c}+e^{${k}x}}+C`)],rng),hint:'El numerador es la derivada de c+e^{kx}.',explanation:d(T`u=${c}+e^{${k}x},\ du=${k}e^{${k}x}dx\Rightarrow\int\dfrac{du}{u}=\ln u+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const c=pick([1,2,3],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · LOGARITMO ANIDADO',prompt:`Calcula ${m(T`\int \dfrac{1}{x(\ln x+${c})}\,dx`)}, para ${m(T`x>0`)}.`,...optionSet(m(T`\ln|\ln x+${c}|+C`),[m(T`\dfrac{1}{\ln x+${c}}+C`),m(T`\ln|x(\ln x+${c})|+C`),m(T`\dfrac12(\ln x+${c})^2+C`),m(T`\ln|\ln x|+C`),m(T`x\ln(\ln x+${c})+C`)],rng),hint:'Usa u=ln x+c y du=dx/x.',explanation:d(T`u=\ln x+${c},\ du=\dfrac{dx}{x}\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else if(mode===4){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng),c=pick([2,5,7],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · CÚBICA f′/f',prompt:`Calcula ${m(T`\int \dfrac{${3*a}x^2+${b}}{${a}x^3+${b}x+${c}}\,dx`)}.`,...optionSet(m(T`\ln\left|${a}x^3+${b}x+${c}\right|+C`),[m(T`\dfrac13\ln|${a}x^3+${b}x+${c}|+C`),m(T`\ln|${3*a}x^2+${b}|+C`),m(T`\dfrac{1}{${a}x^3+${b}x+${c}}+C`),m(T`${a}x^3+${b}x+${c}+C`),m(T`(${3*a}x^2+${b})\ln|${a}x^3+${b}x+${c}|+C`)],rng),hint:'Reconoce directamente la derivada del denominador.',explanation:d(T`u=${a}x^3+${b}x+${c},\ du=(${3*a}x^2+${b})dx\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else{
        const a=pick([1,2,3,4],rng),c=pick([2,3,5,7],rng),L=pick([1,2,3],rng),top=a*L*L+c;
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · INTEGRAL DEFINIDA LOGARÍTMICA PARAMÉTRICA',prompt:`Calcula exactamente ${m(T`\displaystyle\int_0^{${L}}\dfrac{${2*a}x}{${a}x^2+${c}}\,dx`)}.`,...optionSet(m(T`\ln\left(\dfrac{${top}}{${c}}\right)`),[m(T`-\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`2\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`\dfrac12\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`\ln\left(\dfrac{${top+c}}{${c}}\right)`),m(T`\dfrac{${top}}{${c}}`)],rng),hint:`Usa u=${a}x²+${c}; los nuevos límites son ${c} y ${top}.`,explanation:d(T`\int_0^{${L}}\dfrac{${2*a}x}{${a}x^2+${c}}dx=\int_{${c}}^{${top}}\dfrac{du}{u}=\ln\left(\dfrac{${top}}{${c}}\right).`),visual:neutralVisual('integral')});
      }
    }
    // RESERVA PARAMÉTRICA v2.5 · evita repeticiones dentro de una misma misión.
    const reserveShift=Math.floor(rng()*17);
    for(let j=0;j<8;j++){
      const n=1+((j+reserveShift)%8),q=n+1;
      addQuestion(bank,{world:4,topic:'integration-parts',difficulty:4,type:'mcq',badge:'SECTOR 4 · RESERVA LOGARÍTMICA',prompt:`Calcula ${m(T`\int x^{${n}}\ln x\,dx`)}, para ${m(T`x>0`)}.`,...optionSet(m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C`),[m(T`\dfrac{x^{${q}}}{${q}}\ln x+\dfrac{x^{${q}}}{${q*q}}+C`),m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`x^{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`\dfrac{x^{${n}}}{${n}}\ln x-\dfrac{x^{${n}}}{${n*n}}+C`),m(T`\ln(x^{${q}})+C`)],rng),hint:`Toma u=ln x y dv=x^${n}dx.`,explanation:d(T`\int x^{${n}}\ln xdx=\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C.`),visual:neutralVisual('integral')});
    }
    for(let j=0;j<8;j++){
      const a=2+((j+reserveShift)%7),b=1+((2*j+reserveShift)%9);
      addQuestion(bank,{world:4,topic:'integration-parts',difficulty:4,type:'mcq',badge:'SECTOR 4 · RESERVA LOGARITMO LINEAL',prompt:`Calcula ${m(T`\int\ln(${a}x+${b})\,dx`)}.`,...optionSet(m(T`\dfrac{(${a}x+${b})\ln|${a}x+${b}|-(${a}x+${b})}{${a}}+C`),[m(T`(${a}x+${b})\ln|${a}x+${b}|-(${a}x+${b})+C`),m(T`\dfrac{\ln|${a}x+${b}|}{${a}}+C`),m(T`\dfrac{(${a}x+${b})\ln|${a}x+${b}|+(${a}x+${b})}{${a}}+C`),m(T`x\ln|${a}x+${b}|-x+C`),m(T`\dfrac1{${a}x+${b}}+C`)],rng),hint:'Usa u=ax+b y luego integración por partes.',explanation:d(T`\int\ln(${a}x+${b})dx=\dfrac{(${a}x+${b})\ln|${a}x+${b}|-(${a}x+${b})}{${a}}+C.`),visual:neutralVisual('integral')});
    }
    for(let j=0;j<7;j++){
      const k=2+((j+reserveShift)%7);
      addQuestion(bank,{world:4,topic:'integration-parts',difficulty:4,type:'mcq',badge:'SECTOR 4 · RESERVA EXPONENCIAL',prompt:`Calcula ${m(T`\int xe^{${k}x}\,dx`)}.`,...optionSet(m(T`e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac1{${k*k}}\right)+C`),[m(T`e^{${k}x}\left(\dfrac{x}{${k}}+\dfrac1{${k*k}}\right)+C`),m(T`xe^{${k}x}+C`),m(T`\dfrac{x}{${k}}e^{${k}x}+C`),m(T`e^{${k}x}(x-${k})+C`),m(T`\dfrac{x^2}{2}e^{${k}x}+C`)],rng),hint:'Toma u=x y dv=e^{kx}dx.',explanation:d(T`\int xe^{${k}x}dx=e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac1{${k*k}}\right)+C.`),visual:neutralVisual('integral')});
    }
    for(let j=0;j<8;j++){
      const r=1+(j%3),s=5+(j%4),A=2+(j%3),B=5+(j%4),coef=A+B,constant=-(A*s+B*r),sign=constant>=0?`+${constant}`:`${constant}`;
      addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:5,type:'mcq',badge:'SECTOR 4 · RESERVA FRACCIONES PARCIALES',prompt:`Calcula ${m(T`\int\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}\,dx`)}.`,...optionSet(m(T`${A}\ln|x-${r}|+${B}\ln|x-${s}|+C`),[m(T`${B}\ln|x-${r}|+${A}\ln|x-${s}|+C`),m(T`${coef}\ln|(x-${r})(x-${s})|+C`),m(T`${A}\ln|x+${r}|+${B}\ln|x+${s}|+C`),m(T`\dfrac{${coef}}2\ln|x^2-${r+s}x+${r*s}|+C`),m(T`\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}+C`)],rng),hint:'Descompón el integrando en dos fracciones simples.',explanation:d(T`\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}=\dfrac{${A}}{x-${r}}+\dfrac{${B}}{x-${s}}.`),visual:neutralVisual('integral')});
    }

    // AMPLIACIÓN v2.8 · familias parametrizadas adicionales para integrales.
    const signed=(value)=>value>=0?`+${value}`:`${value}`;
    const polyQuadratic=(a,b,c)=>`${a}x^2${signed(b)}x${signed(c)}`;

    for(let j=0;j<15;j++){
      const mode=j%5;
      if(mode===0){
        const a=pick([1,2,3,4],rng),n=pick([2,3,4,5],rng),c=pick([1,2,5],rng),p=pick([1,2,3],rng),coef=a*n;
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · POTENCIA COMPUESTA PARAMÉTRICA',prompt:`Calcula ${m(T`\int ${coef}x^{${n-1}}(${a}x^{${n}}+${c})^{${p}}\,dx`)}.`,...optionSet(m(T`\dfrac{(${a}x^{${n}}+${c})^{${p+1}}}{${p+1}}+C`),[m(T`(${a}x^{${n}}+${c})^{${p+1}}+C`),m(T`\dfrac{(${a}x^{${n}}+${c})^{${p}}}{${p}}+C`),m(T`\dfrac{x^{${n}}(${a}x^{${n}}+${c})^{${p+1}}}{${p+1}}+C`),m(T`\dfrac{(${a}x^{${n}}+${c})^{${p+1}}}{${coef}}+C`),m(T`(${a}x^{${n}}+${c})^{${p}}+C`)],rng),hint:m(T`u=${a}x^{${n}}+${c}`),explanation:d(T`u=${a}x^{${n}}+${c},\ du=${coef}x^{${n-1}}dx\Rightarrow\int u^{${p}}du=\dfrac{u^{${p+1}}}{${p+1}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const a=pick([1,2,3,5],rng),c=pick([1,2,4,7],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · RADICAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int \dfrac{${a}x}{\sqrt{${a}x^2+${c}}}\,dx`)}.`,...optionSet(m(T`\sqrt{${a}x^2+${c}}+C`),[m(T`\dfrac12\sqrt{${a}x^2+${c}}+C`),m(T`${a}\sqrt{${a}x^2+${c}}+C`),m(T`\ln|${a}x^2+${c}|+C`),m(T`\dfrac{x}{\sqrt{${a}x^2+${c}}}+C`),m(T`(${a}x^2+${c})^{3/2}+C`)],rng),hint:m(T`u=${a}x^2+${c}`),explanation:d(T`du=2${a}x\,dx\Rightarrow\int\dfrac{${a}x}{\sqrt{${a}x^2+${c}}}dx=\dfrac12\int u^{-1/2}du=\sqrt{u}+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const k=pick([1,2,3,4],rng),c=pick([2,3,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · LOGARITMO CON TANGENTE',prompt:`Calcula ${m(T`\int \dfrac{${k}\sec^2(${k}x)}{${c}+\tan(${k}x)}\,dx`)}.`,...optionSet(m(T`\ln|${c}+\tan(${k}x)|+C`),[m(T`${k}\ln|${c}+\tan(${k}x)|+C`),m(T`\ln|${c}+\sec(${k}x)|+C`),m(T`\dfrac{1}{${c}+\tan(${k}x)}+C`),m(T`\tan(${k}x)+C`),m(T`-\ln|${c}+\tan(${k}x)|+C`)],rng),hint:m(T`u=${c}+\tan(${k}x)`),explanation:d(T`du=${k}\sec^2(${k}x)dx\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const a=pick([1,2,3,4],rng),c=pick([0,1,2,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'SECTOR 3 · EXPONENCIAL CUADRÁTICA',prompt:`Calcula ${m(T`\int ${2*a}x\,e^{${a}x^2${c?`+${c}`:''}}\,dx`)}.`,...optionSet(m(T`e^{${a}x^2${c?`+${c}`:''}}+C`),[m(T`${2*a}e^{${a}x^2${c?`+${c}`:''}}+C`),m(T`xe^{${a}x^2${c?`+${c}`:''}}+C`),m(T`\dfrac12e^{${a}x^2${c?`+${c}`:''}}+C`),m(T`e^{${2*a}x${c?`+${c}`:''}}+C`),m(T`${a}x^2e^{${a}x^2${c?`+${c}`:''}}+C`)],rng),hint:m(T`u=${a}x^2${c?`+${c}`:''}`),explanation:d(T`du=${2*a}x\,dx\Rightarrow\int e^u du=e^u+C.`),visual:neutralVisual('integral')});
      }else{
        const n=pick([2,3,4,5],rng),c=pick([1,2,4],rng),L=pick([1,2,3],rng),top=c+Math.pow(L,n);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · DEFINIDA LOGARÍTMICA',prompt:`Calcula exactamente ${m(T`\int_0^{${L}}\dfrac{${n}x^{${n-1}}}{${c}+x^{${n}}}\,dx`)}.`,...optionSet(m(T`\ln\left(\dfrac{${top}}{${c}}\right)`),[m(T`\ln(${top})`),m(T`\dfrac1${n}\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`${n}\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`\dfrac{${top}}{${c}}`),m(T`-\ln\left(\dfrac{${top}}{${c}}\right)`)],rng),hint:m(T`u=${c}+x^{${n}}`),explanation:d(T`\int_{${c}}^{${top}}\dfrac{du}{u}=\ln(${top})-\ln(${c})=\ln\left(\dfrac{${top}}{${c}}\right).`),visual:neutralVisual('integral')});
      }
    }

    for(let j=0;j<20;j++){
      const mode=j%5;
      if(mode===0){
        const k=pick([1,2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'SECTOR 4 · PARTES SENO PARAMÉTRICO',prompt:`Calcula ${m(T`\int x\sin(${k}x)\,dx`)}.`,...optionSet(m(T`-\dfrac{x\cos(${k}x)}{${k}}+\dfrac{\sin(${k}x)}{${k*k}}+C`),[m(T`\dfrac{x\cos(${k}x)}{${k}}-\dfrac{\sin(${k}x)}{${k*k}}+C`),m(T`-\dfrac{x\cos(${k}x)}{${k}}-\dfrac{\sin(${k}x)}{${k*k}}+C`),m(T`-x\cos(${k}x)+\sin(${k}x)+C`),m(T`\dfrac{x\sin(${k}x)}{${k}}+\dfrac{\cos(${k}x)}{${k*k}}+C`),m(T`-\dfrac{\cos(${k}x)}{${k}}+C`)],rng),hint:'Toma u=x y dv=sin(kx)dx.',explanation:d(T`\int x\sin(${k}x)dx=-\dfrac{x\cos(${k}x)}{${k}}+\dfrac{\sin(${k}x)}{${k*k}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const k=pick([1,2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'SECTOR 4 · PARTES COSENO PARAMÉTRICO',prompt:`Calcula ${m(T`\int x\cos(${k}x)\,dx`)}.`,...optionSet(m(T`\dfrac{x\sin(${k}x)}{${k}}+\dfrac{\cos(${k}x)}{${k*k}}+C`),[m(T`\dfrac{x\sin(${k}x)}{${k}}-\dfrac{\cos(${k}x)}{${k*k}}+C`),m(T`-\dfrac{x\sin(${k}x)}{${k}}+\dfrac{\cos(${k}x)}{${k*k}}+C`),m(T`x\sin(${k}x)+\cos(${k}x)+C`),m(T`\dfrac{x\cos(${k}x)}{${k}}-\dfrac{\sin(${k}x)}{${k*k}}+C`),m(T`\dfrac{\sin(${k}x)}{${k}}+C`)],rng),hint:'Toma u=x y dv=cos(kx)dx.',explanation:d(T`\int x\cos(${k}x)dx=\dfrac{x\sin(${k}x)}{${k}}+\dfrac{\cos(${k}x)}{${k*k}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const n=pick([2,3,4,5,6],rng),q=n+1;
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'SECTOR 4 · LOGARITMO POTENCIAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int x^{${n}}\ln x\,dx`)}, para ${m(T`x>0`)}.`,...optionSet(m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C`),[m(T`\dfrac{x^{${q}}}{${q}}\ln x+\dfrac{x^{${q}}}{${q*q}}+C`),m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`x^{${q}}\ln x-\dfrac{x^{${q}}}{${q}}+C`),m(T`\dfrac{x^{${n}}}{${n}}\ln x-\dfrac{x^{${n}}}{${n*n}}+C`),m(T`\ln(x^{${q}})+C`)],rng),hint:'Usa u=ln x y dv=x^n dx.',explanation:d(T`\int x^{${n}}\ln xdx=\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const k=pick([2,3,4,5,6],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'SECTOR 4 · EXPONENCIAL LINEAL PARAMÉTRICA',prompt:`Calcula ${m(T`\int xe^{${k}x}\,dx`)}.`,...optionSet(m(T`e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac{1}{${k*k}}\right)+C`),[m(T`e^{${k}x}\left(\dfrac{x}{${k}}+\dfrac{1}{${k*k}}\right)+C`),m(T`xe^{${k}x}+C`),m(T`\dfrac{x}{${k}}e^{${k}x}+C`),m(T`e^{${k}x}(x-${k})+C`),m(T`\dfrac{x^2}{2}e^{${k}x}+C`)],rng),hint:'Toma u=x y dv=e^{kx}dx.',explanation:d(T`\int xe^{${k}x}dx=e^{${k}x}\left(\dfrac{x}{${k}}-\dfrac{1}{${k*k}}\right)+C.`),visual:neutralVisual('integral')});
      }else{
        const r=pick([1,2,3],rng),s=pick([4,5,6,7],rng),A=pick([1,2,3,4],rng),B=pick([1,2,5],rng),C0=pick([1,3,4],rng);
        const c2=A+C0,c1=-A*(r+s)+B-2*C0*r,c0=A*r*s-B*s+C0*r*r;
        const numerator=polyQuadratic(c2,c1,c0);
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:6,type:'mcq',badge:'SECTOR 4 · FACTOR REPETIDO PARAMÉTRICO',prompt:`Calcula ${m(T`\int\dfrac{${numerator}}{(x-${r})^2(x-${s})}\,dx`)}.`,...optionSet(m(T`${A}\ln|x-${r}|-\dfrac{${B}}{x-${r}}+${C0}\ln|x-${s}|+C`),[m(T`${A}\ln|x-${r}|+\dfrac{${B}}{x-${r}}+${C0}\ln|x-${s}|+C`),m(T`${C0}\ln|x-${r}|-\dfrac{${B}}{x-${r}}+${A}\ln|x-${s}|+C`),m(T`${A}\ln|x-${r}|-\dfrac{${B}}{(x-${r})^2}+${C0}\ln|x-${s}|+C`),m(T`${A+B+C0}\ln|(x-${r})(x-${s})|+C`),m(T`\dfrac{${numerator}}{(x-${r})^2(x-${s})}+C`)],rng),hint:`Descompón como A/(x-${r})+B/(x-${r})²+C/(x-${s}).`,explanation:d(T`\dfrac{${numerator}}{(x-${r})^2(x-${s})}=\dfrac{${A}}{x-${r}}+\dfrac{${B}}{(x-${r})^2}+\dfrac{${C0}}{x-${s}},`)+d(T`\int\dfrac{${B}}{(x-${r})^2}dx=-\dfrac{${B}}{x-${r}}.`),visual:neutralVisual('integral')});
      }
    }
    // AMPLIACIÓN v2.9 · familias parametrizadas en los cuatro mundos.
    for(let i=0;i<8;i++){
      const mode=i%4;
      if(mode===0){
        const a=pick([2,3,4,5],rng),b=pick([1,2,3,4],rng),k=pick([2,3,5],rng),j=pick([1,4,6],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:4,type:'mcq',badge:'SECTOR 1 · TRIGONOMETRÍA MIXTA PARAMÉTRICA',prompt:`Deriva ${m(T`f(x)=${a}\sin(${k}x)+${b}\cos(${j}x)`)}.`,...optionSet(m(T`${a*k}\cos(${k}x)-${b*j}\sin(${j}x)`),[m(T`${a}\cos(${k}x)-${b}\sin(${j}x)`),m(T`${a*k}\sin(${k}x)+${b*j}\cos(${j}x)`),m(T`${a*k}\cos(${k}x)+${b*j}\sin(${j}x)`),m(T`-${a*k}\sin(${k}x)-${b*j}\cos(${j}x)`),m(T`${a+b}\cos(${k+j}x)`)],rng),hint:'Deriva cada término y aplica la cadena a sus argumentos.',explanation:d(T`f'(x)=${a*k}\cos(${k}x)-${b*j}\sin(${j}x).`),visual:neutralVisual('derivative')});
      }else if(mode===1){
        const a=pick([1,2,3],rng),b=pick([2,4,5],rng),k=pick([2,3,4],rng),j=pick([1,3,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:4,type:'mcq',badge:'SECTOR 1 · HIPERBÓLICAS MIXTAS PARAMÉTRICAS',prompt:`Deriva ${m(T`f(x)=${a}\sinh(${k}x)+${b}\cosh(${j}x)`)}.`,...optionSet(m(T`${a*k}\cosh(${k}x)+${b*j}\sinh(${j}x)`),[m(T`${a}\cosh(${k}x)+${b}\sinh(${j}x)`),m(T`${a*k}\sinh(${k}x)+${b*j}\cosh(${j}x)`),m(T`${a*k}\cosh(${k}x)-${b*j}\sinh(${j}x)`),m(T`${a+b}\cosh(${k+j}x)`),m(T`-${a*k}\cosh(${k}x)+${b*j}\sinh(${j}x)`)],rng),hint:'La derivada de sinh es cosh y la de cosh es sinh.',explanation:d(T`f'(x)=${a*k}\cosh(${k}x)+${b*j}\sinh(${j}x).`),visual:neutralVisual('derivative')});
      }else if(mode===2){
        const a=pick([1,2,3,4],rng),b=pick([2,3,5],rng),k=pick([2,4,6],rng),j=pick([1,3,5],rng),value=b*j;
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:4,type:'numeric',badge:'SECTOR 1 · EVALUACIÓN TRIGONOMÉTRICA–HIPERBÓLICA',prompt:`Si ${m(T`f(x)=${a}\cos(${k}x)+${b}\sinh(${j}x)`)}, calcula ${m(T`f'(0)`)}.`,answerValue:value,tolerance:1e-9,hint:m(T`f'(x)=-${a*k}\sin(${k}x)+${b*j}\cosh(${j}x)`),explanation:d(T`f'(0)=0+${b*j}=${value}.`),visual:neutralVisual('derivative')});
      }else{
        const a=pick([2,3,4],rng),b=pick([1,2,5],rng),k=pick([2,3,5],rng),c=pick([2,4,6],rng),d0=pick([1,3,5],rng);
        addQuestion(bank,{world:1,topic:'elementary-functions',difficulty:4,type:'mcq',badge:'SECTOR 1 · EXPONENCIAL Y LOGARITMO PARAMÉTRICOS',prompt:`Deriva ${m(T`f(x)=${a}e^{${k}x}+${b}\ln(${c}x+${d0})`)}.`,...optionSet(m(T`${a*k}e^{${k}x}+\dfrac{${b*c}}{${c}x+${d0}}`),[m(T`${a}e^{${k}x}+\dfrac{${b}}{${c}x+${d0}}`),m(T`${a*k}e^{${k}x}+\dfrac{${b}}{${c}x+${d0}}`),m(T`${a*k}e^{${k}x}+${b*c}\ln(${c}x+${d0})`),m(T`${a*k}xe^{${k}x}+\dfrac{${b*c}}{${c}x+${d0}}`),m(T`${a}e^x+\dfrac{${b*c}}{x+${d0}}`)],rng),hint:'Deriva la exponencial por cadena y usa u′/u en el logaritmo.',explanation:d(T`f'(x)=${a*k}e^{${k}x}+\dfrac{${b*c}}{${c}x+${d0}}.`),visual:neutralVisual('derivative')});
      }
    }

    for(let i=0;i<8;i++){
      const mode=i%4;
      if(mode===0){
        const k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:6,type:'mcq',badge:'SECTOR 2 · CADENA CON RAÍZ PARAMÉTRICA',prompt:`Deriva ${m(T`f(x)=\sqrt{1+\sin^2(${k}x)}`)}.`,...optionSet(m(T`\dfrac{${k}\sin(${k}x)\cos(${k}x)}{\sqrt{1+\sin^2(${k}x)}}`),[m(T`\dfrac{${2*k}\sin(${k}x)\cos(${k}x)}{\sqrt{1+\sin^2(${k}x)}}`),m(T`\dfrac{${k}\cos(${k}x)}{\sqrt{1+\sin^2(${k}x)}}`),m(T`${k}\sin(${k}x)\cos(${k}x)`),m(T`\dfrac{${k}\sin^2(${k}x)}{\sqrt{1+\sin^2(${k}x)}}`),m(T`\sqrt{1+\cos^2(${k}x)}`)],rng),hint:'Hay una raíz, un cuadrado y una función seno anidados.',explanation:d(T`f'(x)=\dfrac{${k}\sin(${k}x)\cos(${k}x)}{\sqrt{1+\sin^2(${k}x)}}.`),visual:neutralVisual('derivative')});
      }else if(mode===1){
        const a=pick([1,2,3],rng),b=pick([1,2,4],rng);
        addQuestion(bank,{world:2,topic:'chain-combined',difficulty:6,type:'mcq',badge:'SECTOR 2 · EXPONENCIAL ANIDADA PARAMÉTRICA',prompt:`Deriva ${m(T`f(x)=e^{\cos(${a}x^2+${b})}`)}.`,...optionSet(m(T`-${2*a}x\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),[m(T`${2*a}x\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),m(T`-${2*a}x\cos(${a}x^2+${b})e^{\sin(${a}x^2+${b})}`),m(T`-\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}`),m(T`${2*a}xe^{\cos(${a}x^2+${b})}`),m(T`e^{-\sin(${a}x^2+${b})}`)],rng),hint:'Deriva de afuera hacia adentro: exponencial, coseno y cuadrática.',explanation:d(T`f'(x)=-${2*a}x\sin(${a}x^2+${b})e^{\cos(${a}x^2+${b})}.`),visual:neutralVisual('derivative')});
      }else if(mode===2){
        const a=pick([2,3,4,5],rng),c=pick([2,3,5],rng),b=pick([1,4,7,8],rng),x0=pick([0,1,2],rng),num=a*c-b,value=num/Math.pow(x0+c,2);
        if(num===0){i--;continue;}
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:5,type:'numeric',badge:'SECTOR 2 · PENDIENTE RACIONAL PARAMÉTRICA',prompt:`Sea ${m(T`f(x)=\dfrac{${a}x+${b}}{x+${c}}`)}. Calcula la pendiente de la tangente en ${m(T`x=${x0}`)}.`,answerValue:value,tolerance:1e-9,hint:m(T`f'(x)=\dfrac{${a*c-b}}{(x+${c})^2}`),explanation:d(T`f'(${x0})=${rationalLatex(num,Math.pow(x0+c,2))}.`),visual:neutralVisual('derivative')});
      }else{
        const a=pick([1,3,4],rng),x0=1,y0=2,C=x0*x0+a*x0*y0+y0*y0,num=2*x0+a*y0,den=a*x0+2*y0;
        addQuestion(bank,{world:2,topic:'tangent-implicit',difficulty:6,type:'mcq',badge:'SECTOR 2 · IMPLÍCITA PARAMÉTRICA',prompt:`Para ${m(T`x^2+${a}xy+y^2=${C}`)}, calcula ${m(T`\left.\dfrac{dy}{dx}\right|_{(${x0},${y0})}`)}.`,...optionSet(m(T`-${rationalLatex(num,den)}`),[m(T`${rationalLatex(num,den)}`),m(T`-${rationalLatex(den,num)}`),m(T`${rationalLatex(den,num)}`),m(T`-${rationalLatex(2*x0,2*y0)}`),m(T`${num+den}`)],rng),hint:'Deriva xy como x y′+y y agrupa los términos con y′.',explanation:d(T`y'=-\dfrac{2x+${a}y}{${a}x+2y}=-${rationalLatex(num,den)}.`),visual:neutralVisual('derivative')});
      }
    }

    for(let i=0;i<10;i++){
      const mode=i%5;
      if(mode===0){
        const a=pick([1,2,3,4],rng),b=pick([1,3,5],rng),c=pick([2,4,7],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · LOGARITMO CUADRÁTICO PARAMÉTRICO',prompt:`Calcula ${m(T`\int \dfrac{${2*a}x+${b}}{${a}x^2+${b}x+${c}}\,dx`)}.`,...optionSet(m(T`\ln|${a}x^2+${b}x+${c}|+C`),[m(T`\dfrac12\ln|${a}x^2+${b}x+${c}|+C`),m(T`${2*a}\ln|${a}x^2+${b}x+${c}|+C`),m(T`\dfrac{1}{${a}x^2+${b}x+${c}}+C`),m(T`\ln|${2*a}x+${b}|+C`),m(T`${a}x^2+${b}x+${c}+C`)],rng),hint:'El numerador es exactamente la derivada del denominador.',explanation:d(T`\int\dfrac{f'(x)}{f(x)}dx=\ln|f(x)|+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const k=pick([2,3,4,5],rng),c=pick([2,4,6],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · LOGARITMO TRIGONOMÉTRICO PARAMÉTRICO',prompt:`Calcula ${m(T`\int\dfrac{${k}\cos(${k}x)}{${c}+\sin(${k}x)}\,dx`)}.`,...optionSet(m(T`\ln|${c}+\sin(${k}x)|+C`),[m(T`${k}\ln|${c}+\sin(${k}x)|+C`),m(T`\ln|${c}+\cos(${k}x)|+C`),m(T`-\ln|${c}+\sin(${k}x)|+C`),m(T`\dfrac{1}{${c}+\sin(${k}x)}+C`),m(T`\sin(${k}x)+C`)],rng),hint:'El numerador es la derivada de c+sin(kx).',explanation:d(T`u=${c}+\sin(${k}x)\Rightarrow\int\dfrac{du}{u}=\ln|u|+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const k=pick([2,3,4,5],rng),c=pick([1,2,5],rng);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'SECTOR 3 · LOGARITMO EXPONENCIAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int\dfrac{${k}e^{${k}x}}{${c}+e^{${k}x}}\,dx`)}.`,...optionSet(m(T`\ln(${c}+e^{${k}x})+C`),[m(T`${k}\ln(${c}+e^{${k}x})+C`),m(T`\ln(${c}+e^x)+C`),m(T`e^{${k}x}+C`),m(T`\dfrac{1}{${c}+e^{${k}x}}+C`),m(T`-\ln(${c}+e^{${k}x})+C`)],rng),hint:'Toma u=c+e^{kx}.',explanation:d(T`u=${c}+e^{${k}x}\Rightarrow\int\dfrac{du}{u}=\ln u+C.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const a=pick([2,3,4],rng),k=pick([2,3,5],rng);
        addQuestion(bank,{world:3,topic:'basic-antiderivatives',difficulty:4,type:'mcq',badge:'SECTOR 3 · HIPERBÓLICAS PARAMÉTRICAS',prompt:`Calcula ${m(T`\int ${a}\cosh(${k}x)\,dx`)}.`,...optionSet(m(T`\dfrac{${a}}{${k}}\sinh(${k}x)+C`),[m(T`${a*k}\sinh(${k}x)+C`),m(T`\dfrac{${a}}{${k}}\cosh(${k}x)+C`),m(T`${a}\sinh(${k}x)+C`),m(T`\dfrac{${k}}{${a}}\sinh(${k}x)+C`),m(T`\dfrac{${a}}{${k}}\sinh x+C`)],rng),hint:'La derivada de sinh(kx) es k cosh(kx).',explanation:d(T`\int ${a}\cosh(${k}x)dx=\dfrac{${a}}{${k}}\sinh(${k}x)+C.`),visual:neutralVisual('integral')});
      }else{
        const n=pick([2,3,4,5],rng),c=pick([1,2,4],rng),L=pick([1,2],rng),top=c+Math.pow(L,n);
        addQuestion(bank,{world:3,topic:'substitution',difficulty:6,type:'mcq',badge:'SECTOR 3 · DEFINIDA LOGARÍTMICA PARAMÉTRICA',prompt:`Calcula exactamente ${m(T`\int_0^{${L}}\dfrac{${n}x^{${n-1}}}{${c}+x^{${n}}}\,dx`)}.`,...optionSet(m(T`\ln\left(\dfrac{${top}}{${c}}\right)`),[m(T`\ln(${top})`),m(T`\dfrac1{${n}}\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`${n}\ln\left(\dfrac{${top}}{${c}}\right)`),m(T`\dfrac{${top}}{${c}}`),m(T`-\ln\left(\dfrac{${top}}{${c}}\right)`)],rng),hint:'Usa u=c+x^n y transforma los límites.',explanation:d(T`\int_{${c}}^{${top}}\dfrac{du}{u}=\ln\left(\dfrac{${top}}{${c}}\right).`),visual:neutralVisual('integral')});
      }
    }

    for(let i=0;i<10;i++){
      const mode=i%5;
      if(mode===0){
        const a=pick([1,2,3],rng),k=pick([2,3,4,5],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:6,type:'mcq',badge:'SECTOR 4 · PARTES REPETIDAS PARAMÉTRICAS',prompt:`Calcula ${m(T`\int ${a}x^2e^{${k}x}\,dx`)}.`,...optionSet(m(T`${a}e^{${k}x}\left(\dfrac{x^2}{${k}}-\dfrac{2x}{${k*k}}+\dfrac{2}{${k*k*k}}\right)+C`),[m(T`${a}e^{${k}x}\left(\dfrac{x^2}{${k}}+\dfrac{2x}{${k*k}}+\dfrac{2}{${k*k*k}}\right)+C`),m(T`${a}e^{${k}x}\left(\dfrac{x^2}{${k}}-\dfrac{x}{${k*k}}+\dfrac{1}{${k*k*k}}\right)+C`),m(T`${a}x^2e^{${k}x}+C`),m(T`${a}e^{${k}x}(x^2-2x+2)+C`),m(T`e^{${k}x}\left(\dfrac{x^2}{${k}}-\dfrac{2x}{${k*k}}+\dfrac{2}{${k*k*k}}\right)+C`)],rng),hint:'Aplica integración por partes dos veces.',explanation:d(T`\int ${a}x^2e^{${k}x}dx=${a}e^{${k}x}\left(\dfrac{x^2}{${k}}-\dfrac{2x}{${k*k}}+\dfrac{2}{${k*k*k}}\right)+C.`),visual:neutralVisual('integral')});
      }else if(mode===1){
        const a=pick([2,3,4],rng),n=pick([1,2,3,4],rng),q=n+1;
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'SECTOR 4 · LOGARITMO POTENCIAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int ${a}x^{${n}}\ln x\,dx`)}, para ${m(T`x>0`)}.`,...optionSet(m(T`\dfrac{${a}x^{${q}}}{${q}}\ln x-\dfrac{${a}x^{${q}}}{${q*q}}+C`),[m(T`\dfrac{${a}x^{${q}}}{${q}}\ln x+\dfrac{${a}x^{${q}}}{${q*q}}+C`),m(T`${a}x^{${q}}\ln x-\dfrac{${a}x^{${q}}}{${q}}+C`),m(T`\dfrac{x^{${q}}}{${q}}\ln x-\dfrac{x^{${q}}}{${q*q}}+C`),m(T`\dfrac{${a}x^{${n}}}{${n}}\ln x-\dfrac{${a}x^{${n}}}{${n*n}}+C`),m(T`${a}\ln(x^{${q}})+C`)],rng),hint:'Usa u=ln x y dv=a x^n dx.',explanation:d(T`\int ${a}x^{${n}}\ln xdx=\dfrac{${a}x^{${q}}}{${q}}\ln x-\dfrac{${a}x^{${q}}}{${q*q}}+C.`),visual:neutralVisual('integral')});
      }else if(mode===2){
        const r=pick([1,2,3],rng),s=pick([4,5,6],rng),A=pick([1,2,3,4],rng),B=pick([2,5,7],rng),coef=A+B,constant=-(A*s+B*r),sign=constant>=0?`+${constant}`:`${constant}`;
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:6,type:'mcq',badge:'SECTOR 4 · FRACCIONES PARCIALES PARAMÉTRICAS',prompt:`Calcula ${m(T`\int\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}\,dx`)}.`,...optionSet(m(T`${A}\ln|x-${r}|+${B}\ln|x-${s}|+C`),[m(T`${B}\ln|x-${r}|+${A}\ln|x-${s}|+C`),m(T`${coef}\ln|(x-${r})(x-${s})|+C`),m(T`${A}\ln|x+${r}|+${B}\ln|x+${s}|+C`),m(T`\dfrac{${coef}}2\ln|x^2-${r+s}x+${r*s}|+C`),m(T`\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}+C`)],rng),hint:'Descompón primero en A/(x-r)+B/(x-s).',explanation:d(T`\dfrac{${coef}x${sign}}{(x-${r})(x-${s})}=\dfrac{${A}}{x-${r}}+\dfrac{${B}}{x-${s}}.`),visual:neutralVisual('integral')});
      }else if(mode===3){
        const r=pick([1,2],rng),s=pick([4,5,6],rng),A=pick([1,2,3],rng),B=pick([2,4,5],rng),C0=pick([1,3,6],rng),c2=A+C0,c1=-A*(r+s)+B-2*C0*r,c0=A*r*s-B*s+C0*r*r;
        const poly=(c2?`${c2}x^2`:'')+(c1>=0?`+${c1}x`:`${c1}x`)+(c0>=0?`+${c0}`:`${c0}`);
        addQuestion(bank,{world:4,topic:'partial-fractions',difficulty:7,type:'mcq',badge:'SECTOR 4 · FACTOR REPETIDO PARAMÉTRICO',prompt:`Calcula ${m(T`\int\dfrac{${poly}}{(x-${r})^2(x-${s})}\,dx`)}.`,...optionSet(m(T`${A}\ln|x-${r}|-\dfrac{${B}}{x-${r}}+${C0}\ln|x-${s}|+C`),[m(T`${A}\ln|x-${r}|+\dfrac{${B}}{x-${r}}+${C0}\ln|x-${s}|+C`),m(T`${C0}\ln|x-${r}|-\dfrac{${B}}{x-${r}}+${A}\ln|x-${s}|+C`),m(T`${A}\ln|x-${r}|-\dfrac{${B}}{(x-${r})^2}+${C0}\ln|x-${s}|+C`),m(T`${A+B+C0}\ln|(x-${r})(x-${s})|+C`),m(T`\dfrac{${poly}}{(x-${r})^2(x-${s})}+C`)],rng),hint:'Usa A/(x-r)+B/(x-r)^2+C/(x-s).',explanation:d(T`\dfrac{${poly}}{(x-${r})^2(x-${s})}=\dfrac{${A}}{x-${r}}+\dfrac{${B}}{(x-${r})^2}+\dfrac{${C0}}{x-${s}}.`),visual:neutralVisual('integral')});
      }else{
        const k=pick([1,2,3],rng),L=pick([1,2],rng);
        addQuestion(bank,{world:4,topic:'integration-parts',difficulty:7,type:'mcq',badge:'SECTOR 4 · INTEGRAL DEFINIDA POR PARTES',prompt:`Calcula exactamente ${m(T`\int_0^{${L}}x e^{${k}x}\,dx`)}.`,...optionSet(m(T`e^{${k*L}}\left(\dfrac{${L}}{${k}}-\dfrac{1}{${k*k}}\right)+\dfrac{1}{${k*k}}`),[m(T`e^{${k*L}}\left(\dfrac{${L}}{${k}}+\dfrac{1}{${k*k}}\right)-\dfrac{1}{${k*k}}`),m(T`\dfrac{${L}}{${k}}e^{${k*L}}`),m(T`e^{${k*L}}-1`),m(T`\dfrac{e^{${k*L}}-1}{${k}}`),m(T`e^{${k*L}}\left(${L}-${k}\right)+1`)],rng),hint:'Usa partes y evalúa la primitiva en 0 y L.',explanation:d(T`\int_0^{${L}}x e^{${k}x}dx=e^{${k*L}}\left(\dfrac{${L}}{${k}}-\dfrac{1}{${k*k}}\right)+\dfrac{1}{${k*k}}.`),visual:neutralVisual('integral')});
      }
    }

    return dedupeQuestionBank(bank);
  }

  function buildAnomalies(seed=2026){
    const rng=mulberry32(seed^0xA570BEEF),bank=[];const add=q=>addQuestion(bank,{event:'anomaly',anomaly:true,...q});
    const genericD=()=>neutralVisual('derivative'),genericI=()=>neutralVisual('integral');

    const k=pick([2,3,4],rng);
    add({world:1,topic:'elementary-functions',difficulty:4,type:'mcq',badge:'ASTRO EULER · DERIVADA MIXTA',prompt:`Deriva ${m(T`f(x)=e^{${k}x}+\ln x-\cos x`)}.`,...optionSet(m(T`${k}e^{${k}x}+\dfrac1x+\sin x`),[m(T`e^{${k}x}+\dfrac1x-\sin x`),m(T`${k}e^{${k}x}+\ln x+\sin x`),m(T`${k}e^{${k}x}-\dfrac1x-\sin x`),m(T`xe^{${k}x}+\dfrac1x+\cos x`),m(T`${k}e^{${k}x}+1-\sin x`)],rng),hint:'Deriva cada sumando de manera independiente.',explanation:d(T`f'(x)=${k}e^{${k}x}+\dfrac1x+\sin x.`),visual:genericD()});
    add({world:1,topic:'power-polynomial',difficulty:4,type:'mcq',badge:'ASTRO NEWTON · POTENCIAS MIXTAS',prompt:`Deriva ${m(T`f(x)=\sqrt{x}+\dfrac{2}{x^2}`)}.`,...optionSet(m(T`\dfrac1{2\sqrt{x}}-\dfrac4{x^3}`),[m(T`\dfrac1{\sqrt{x}}+\dfrac4{x^3}`),m(T`\dfrac1{2\sqrt{x}}+\dfrac4{x^3}`),m(T`\sqrt{x}-\dfrac2{x}`),m(T`\dfrac1{2x}-\dfrac4{x^3}`),m(T`\dfrac1{2\sqrt{x}}-\dfrac2{x^2}`)],rng),hint:'Convierte a potencias x^{1/2} y 2x^{-2}.',explanation:d(T`f'(x)=\dfrac1{2\sqrt{x}}-\dfrac4{x^3}.`),visual:genericD()});
    add({world:1,topic:'elementary-functions',difficulty:4,type:'numeric',badge:'ASTRO GAUSS · EVALUACIÓN',prompt:`Si ${m(T`f(x)=e^{2x}+\sin(3x)`)}, calcula ${m(T`f'(0)`)}.`,answerValue:5,tolerance:1e-9,hint:m(T`f'(x)=2e^{2x}+3\cos(3x)`),explanation:d(T`f'(0)=2+3=5.`),visual:genericD()});
    addRoman(bank,{world:1,topic:'elementary-functions',difficulty:4,badge:'ASTRO CAUCHY · IDENTIDADES'},[{html:m(T`(\sec x)'=\sec x\tan x`),truth:true},{html:m(T`(\tan x)'=\sec^2x`),truth:true},{html:m(T`(\ln x)'=x^{-1}`),truth:true},{html:m(T`(a^x)'=xa^{x-1}`),truth:false}],rng);

    add({world:2,topic:'chain-combined',difficulty:4,type:'mcq',badge:'ASTRO LEIBNIZ · REGLAS COMBINADAS',prompt:`¿Qué reglas intervienen en ${m(T`y=\dfrac{e^{x^2}}{x+1}`)}?`,...optionSet('Cociente y cadena',['Solo producto','Solo cociente','Producto y cadena','Potencia y suma','Solo cadena'],rng),hint:'La fracción exige cociente y e^{x²} exige cadena.',explanation:'Se aplican cociente y cadena.',visual:genericD()});
    add({world:2,topic:'chain-combined',difficulty:4,type:'mcq',badge:'ASTRO LAGRANGE · LOGARITMO COMPUESTO',prompt:`Deriva ${m(T`y=\ln(3x^2+2)`)}.`,...optionSet(m(T`\dfrac{6x}{3x^2+2}`),[m(T`\dfrac1{3x^2+2}`),m(T`6x\ln(3x^2+2)`),m(T`\dfrac{3x}{3x^2+2}`),m(T`\ln(6x)`),m(T`\dfrac{6x}{(3x^2+2)^2}`)],rng),hint:'Para ln(u), usa u′/u.',explanation:d(T`y'=\dfrac{6x}{3x^2+2}.`),visual:genericD()});
    add({world:2,topic:'product-quotient',difficulty:4,type:'mcq',badge:'ASTRO D’ALEMBERT · PRODUCTO COMPUESTO',prompt:`Deriva ${m(T`f(x)=(x^2+2)e^{3x}`)}.`,...optionSet(m(T`e^{3x}(3x^2+2x+6)`),[m(T`2xe^{3x}`),m(T`3(x^2+2)e^{3x}`),m(T`e^{3x}(3x^2+2x+2)`),m(T`e^{3x}(x^2+2x+6)`),m(T`6xe^{3x}`)],rng),hint:'Producto: deriva ambos factores.',explanation:d(T`f'(x)=2xe^{3x}+3(x^2+2)e^{3x}=e^{3x}(3x^2+2x+6).`),visual:genericD()});
    add({world:2,topic:'chain-combined',difficulty:4,type:'numeric',badge:'ASTRO NOETHER · CADENA EVALUADA',prompt:`Si ${m(T`f(x)=\sin(x^2+1)`)}, calcula ${m(T`f'(0)`)}.`,answerValue:0,tolerance:1e-9,hint:m(T`f'(x)=2x\cos(x^2+1)`),explanation:d(T`f'(0)=0.`),visual:genericD()});

    const cavN=pick([2,3,4],rng),cavA=pick([2,3,5],rng),cavL=pick([1,2,3],rng),cavNum=cavA*Math.pow(cavL,cavN+1),cavDen=cavN+1,cavValue=cavNum/cavDen,cavDisplay=rationalLatex(cavNum,cavDen);
    add({world:3,topic:'basic-antiderivatives',difficulty:4,type:'numeric',badge:'ASTRO CAVALIERI · INTEGRAL DEFINIDA PARAMÉTRICA',prompt:`Calcula ${m(T`\int_0^{${cavL}} ${cavA}x^{${cavN}}\,dx`)}.`,answerValue:cavValue,tolerance:1e-9,hint:`Una antiderivada es ${cavA}x^${cavN+1}/${cavN+1}.`,explanation:d(T`\int_0^{${cavL}}${cavA}x^{${cavN}}dx=\left[\dfrac{${cavA}}{${cavN+1}}x^{${cavN+1}}\right]_0^{${cavL}}=${cavDisplay}.`),visual:genericI()});
    const radC=pick([1,2,3,5,7],rng),radA=pick([2,4,6],rng);
    add({world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'ASTRO BERNOULLI · SUSTITUCIÓN RADICAL PARAMÉTRICA',prompt:`Calcula ${m(T`\int \dfrac{${radA}x}{\sqrt{${radA/2}x^2+${radC}}}\,dx`)}.`,...optionSet(m(T`2\sqrt{${radA/2}x^2+${radC}}+C`),[m(T`\sqrt{${radA/2}x^2+${radC}}+C`),m(T`\dfrac12\sqrt{${radA/2}x^2+${radC}}+C`),m(T`\ln(${radA/2}x^2+${radC})+C`),m(T`\dfrac{${radA}x^2}{\sqrt{${radA/2}x^2+${radC}}}+C`),m(T`2(${radA/2}x^2+${radC})+C`)],rng),hint:`Usa u=${radA/2}x²+${radC}.`,explanation:d(T`u=${radA/2}x^2+${radC},\ du=${radA}x\,dx\Rightarrow\int u^{-1/2}du=2\sqrt{u}+C.`),visual:genericI()});
    const riC=pick([1,2,3],rng),riL=pick([1,2],rng),riP=pick([2,3,4],rng),riTop=riL*riL+riC,riNum=Math.pow(riTop,riP+1)-Math.pow(riC,riP+1),riDen=riP+1,riValue=riNum/riDen,riDisplay=rationalLatex(riNum,riDen);
    add({world:3,topic:'substitution',difficulty:5,type:'numeric',badge:'ASTRO RIEMANN · CAMBIO DE LÍMITES PARAMÉTRICO',prompt:`Calcula ${m(T`\int_0^{${riL}} 2x(x^2+${riC})^{${riP}}\,dx`)}.`,answerValue:riValue,tolerance:1e-9,hint:`u=x²+${riC}; cambia los límites de ${riC} a ${riTop}.`,explanation:d(T`\int_{${riC}}^{${riTop}}u^{${riP}}du=\left[\dfrac{u^{${riP+1}}}{${riP+1}}\right]_{${riC}}^{${riTop}}=${riDisplay}.`),visual:genericI()});
    const weA=pick([2,3,4],rng),weB=pick([1,2,5],rng),weP=pick([3,4,5],rng);
    add({world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'ASTRO WEIERSTRASS · RECONOCIMIENTO PARAMÉTRICO',prompt:`El método principal para ${m(T`\int ${2*weA}x(${weA}x^2+${weB})^{${weP}}\,dx`)} es:`,...optionSet(`Sustitución u=${weA}x²+${weB}`,['Integración por partes','Fracciones parciales','Regla de potencia directa sin cambio','Sustitución trigonométrica','División polinómica'],rng),hint:'La derivada de la función interna aparece como factor.',explanation:`La sustitución u=${weA}x²+${weB} transforma la integral en una potencia de u.`,visual:genericI()});

    add({world:4,topic:'integration-parts',difficulty:4,type:'mcq',badge:'ASTRO TABULAR · PARTES REPETIDAS',prompt:`Calcula ${m(T`\int x^2e^x\,dx`)}.`,...optionSet(m(T`e^x(x^2-2x+2)+C`),[m(T`e^x(x^2+2x+2)+C`),m(T`x^2e^x+C`),m(T`e^x(x^2-2x)+C`),m(T`2xe^x+C`),m(T`e^x(x-1)+C`)],rng),hint:'Aplica partes dos veces o usa el método tabular.',explanation:d(T`\int x^2e^xdx=e^x(x^2-2x+2)+C.`),visual:genericI()});
    add({world:4,topic:'partial-fractions',difficulty:4,type:'mcq',badge:'ASTRO HEAVISIDE · COBERTURA',prompt:`Descompón ${m(T`\dfrac{5x+1}{(x-1)(x+1)}`)}.`,...optionSet(m(T`\dfrac3{x-1}+\dfrac2{x+1}`),[m(T`\dfrac2{x-1}+\dfrac3{x+1}`),m(T`\dfrac5{x-1}+\dfrac1{x+1}`),m(T`\dfrac{3x}{x-1}+\dfrac2{x+1}`),m(T`\dfrac1{x-1}+\dfrac5{x+1}`),m(T`\dfrac{5x+1}{x^2-1}`)],rng),hint:'Evalúa en x=1 y x=−1.',explanation:d(T`5x+1=3(x+1)+2(x-1).`),visual:genericI()});
    add({world:4,topic:'integration-parts',difficulty:5,type:'numeric',badge:'ASTRO FOURIER · INTEGRAL DEFINIDA',prompt:`Calcula ${m(T`\int_0^{\pi}x\sin x\,dx`)}.`,answerValue:Math.PI,tolerance:1e-8,hint:'Aplica partes con u=x y dv=sen x dx.',explanation:d(T`\int_0^{\pi}x\sin xdx=[-x\cos x+\sin x]_0^{\pi}=\pi.`),visual:genericI()});
    addRoman(bank,{world:4,topic:'partial-fractions',difficulty:4,badge:'ASTRO LAPLACE · ESTRUCTURA'},[{html:m(T`1/((x-a)(x-b))=A/(x-a)+B/(x-b)`),truth:true},{html:m(T`1/(x-a)^2=A/(x-a)+B/(x-a)^2`),truth:true},{html:m(T`(Ax+B)/(x^2+1)`),truth:true},{html:m(T`A/(x^2+1)`),truth:false}],rng);
    return bank;
  }

  function buildBosses(seed=2026){
    const rng=mulberry32(seed^0xB055F17E),bank=[];const add=q=>addQuestion(bank,{event:'boss',boss:true,...q});
    const vd=()=>neutralVisual('derivative'),vi=()=>neutralVisual('integral');
    add({world:1,topic:'power-polynomial',difficulty:4,type:'mcq',badge:'JEFE 1 · TITÁN POTENCIAL',prompt:`Deriva ${m(T`f(x)=\sqrt{x}+\dfrac1x`)}.`,...optionSet(m(T`\dfrac1{2\sqrt{x}}-\dfrac1{x^2}`),[m(T`\dfrac1{\sqrt{x}}+\dfrac1{x^2}`),m(T`\dfrac1{2\sqrt{x}}+\dfrac1{x^2}`),m(T`\sqrt{x}-\dfrac1x`),m(T`\dfrac1{2x}-\dfrac1{x^2}`),m(T`\dfrac1{2\sqrt{x}}-\dfrac1x`)],rng),hint:'Escribe las dos funciones como potencias.',explanation:d(T`f'(x)=\dfrac1{2\sqrt{x}}-\dfrac1{x^2}.`),visual:vd()});
    add({world:1,topic:'elementary-functions',difficulty:4,type:'numeric',badge:'JEFE 1 · PULSO ELEMENTAL',prompt:`Si ${m(T`f(x)=e^x+\sin x`)}, calcula ${m(T`f'(0)`)}.`,answerValue:2,tolerance:1e-9,hint:m(T`f'(x)=e^x+\cos x`),explanation:d(T`f'(0)=1+1=2.`),visual:vd()});
    addRoman(bank,{world:1,topic:'elementary-functions',difficulty:5,badge:'JEFE 1 · MATRIZ DE DERIVADAS'},[{html:m(T`(\sin x)'=-\cos x`),truth:false},{html:m(T`(\tan x)'=\sec^2x`),truth:true},{html:m(T`(\ln x)'=1/x`),truth:true},{html:m(T`(a^x)'=a^x\ln a`),truth:true}],rng);

    add({world:2,topic:'product-quotient',difficulty:4,type:'mcq',badge:'JEFE 2 · HIDRA DEL PRODUCTO',prompt:`Deriva ${m(T`f(x)=(x^2+1)e^x`)}.`,...optionSet(m(T`e^x(x^2+2x+1)`),[m(T`2xe^x`),m(T`e^x(x^2+1)`),m(T`(2x+1)e^x`),m(T`e^x(x^2+2)`),m(T`2xe^{2x}`)],rng),hint:'Usa producto.',explanation:d(T`f'(x)=e^x(x^2+2x+1).`),visual:vd()});
    add({world:2,topic:'chain-combined',difficulty:4,type:'mcq',badge:'JEFE 2 · NÚCLEO COMPUESTO',prompt:`Deriva ${m(T`y=\ln(3x^2+1)`)}.`,...optionSet(m(T`\dfrac{6x}{3x^2+1}`),[m(T`\dfrac1{3x^2+1}`),m(T`6x\ln(3x^2+1)`),m(T`\dfrac{3x}{3x^2+1}`),m(T`\ln(6x)`),m(T`\dfrac{6x}{(3x^2+1)^2}`)],rng),hint:'Para ln(u), usa u′/u.',explanation:d(T`y'=\dfrac{6x}{3x^2+1}.`),visual:vd()});
    add({world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'JEFE 2 · ESCUDO TRIPLE',prompt:`¿Qué reglas se necesitan para derivar ${m(T`\dfrac{(x^2+1)e^x}{\sqrt{3x+1}}`)}?`,...optionSet('Producto, cociente y cadena',['Solo producto y cociente','Solo cociente y cadena','Potencia y suma','Solo producto','Solo cadena'],rng),hint:'Analiza numerador, fracción y raíz compuesta.',explanation:'Se requieren producto, cociente y cadena.',visual:vd()});

    const bA=pick([1,2,3],rng),bK=pick([2,3,4],rng),bQ=pick([1,2,4],rng),bM=pick([1,2,3],rng),bR=pick([1,2,4],rng);
    add({world:3,topic:'basic-antiderivatives',difficulty:4,type:'mcq',badge:'JEFE 3 · GUARDIÁN ANTIDERIVADA PARAMÉTRICO',prompt:`Calcula ${m(T`\int(${3*bA}x^2+${bK*bQ}e^{${bK}x}-${bM*bR}\sin(${bM}x))\,dx`)}.`,...optionSet(m(T`${bA}x^3+${bQ}e^{${bK}x}+${bR}\cos(${bM}x)+C`),[m(T`${3*bA}x+${bQ}e^{${bK}x}-${bR}\cos(${bM}x)+C`),m(T`${bA}x^3+${bK*bQ}e^{${bK}x}+${bR}\cos(${bM}x)+C`),m(T`${bA}x^3+${bQ}e^{${bK}x}-${bR}\cos(${bM}x)+C`),m(T`${bA}x^3+${bQ}e^x+${bR}\cos(${bM}x)+C`),m(T`${3*bA}x^3+${bQ}e^{${bK}x}+${bR}\cos(${bM}x)+C`)],rng),hint:'Integra término a término y compensa las derivadas internas.',explanation:d(T`\int(${3*bA}x^2+${bK*bQ}e^{${bK}x}-${bM*bR}\sin(${bM}x))dx=${bA}x^3+${bQ}e^{${bK}x}+${bR}\cos(${bM}x)+C.`),visual:vi()});
    const peA=pick([1,2,3,4],rng),peC=pick([1,2,5],rng);
    add({world:3,topic:'substitution',difficulty:4,type:'mcq',badge:'JEFE 3 · PORTAL EXPONENCIAL PARAMÉTRICO',prompt:`Calcula ${m(T`\int ${2*peA}x e^{${peA}x^2+${peC}}\,dx`)}.`,...optionSet(m(T`e^{${peA}x^2+${peC}}+C`),[m(T`${2*peA}e^{${peA}x^2+${peC}}+C`),m(T`xe^{${peA}x^2+${peC}}+C`),m(T`\dfrac{1}{${2*peA}}e^{${peA}x^2+${peC}}+C`),m(T`e^{${2*peA}x+${peC}}+C`),m(T`${peA}x^2e^{${peA}x^2+${peC}}+C`)],rng),hint:`u=${peA}x²+${peC}.`,explanation:d(T`u=${peA}x^2+${peC},\ du=${2*peA}x\,dx\Rightarrow\int e^u du=e^u+C.`),visual:vi()});
    const bdC=pick([1,2,3],rng),bdL=pick([1,2],rng),bdP=pick([2,3],rng),bdTop=bdL*bdL+bdC,bdNum=Math.pow(bdTop,bdP+1)-Math.pow(bdC,bdP+1),bdDen=bdP+1,bdVal=bdNum/bdDen,bdDisplay=rationalLatex(bdNum,bdDen);
    add({world:3,topic:'substitution',difficulty:5,type:'numeric',badge:'JEFE 3 · ACUMULACIÓN DEFINIDA PARAMÉTRICA',prompt:`Calcula ${m(T`\int_0^{${bdL}}2x(x^2+${bdC})^{${bdP}}\,dx`)}.`,answerValue:bdVal,tolerance:1e-9,hint:`u=x²+${bdC}.`,explanation:d(T`\int_{${bdC}}^{${bdTop}}u^{${bdP}}du=${bdDisplay}.`),visual:vi()});

    const bpK=pick([2,3,4,5],rng);
    add({world:4,topic:'integration-parts',difficulty:4,type:'mcq',badge:'JEFE 4 · ARQUITECTO POR PARTES PARAMÉTRICO',prompt:`Calcula ${m(T`\int x\cos(${bpK}x)\,dx`)}.`,...optionSet(m(T`\dfrac{x}{${bpK}}\sin(${bpK}x)+\dfrac{1}{${bpK*bpK}}\cos(${bpK}x)+C`),[m(T`\dfrac{x}{${bpK}}\sin(${bpK}x)-\dfrac{1}{${bpK*bpK}}\cos(${bpK}x)+C`),m(T`x\sin(${bpK}x)+\cos(${bpK}x)+C`),m(T`\dfrac{x}{${bpK}}\cos(${bpK}x)+C`),m(T`-\dfrac{x}{${bpK}}\sin(${bpK}x)+\dfrac{1}{${bpK*bpK}}\cos(${bpK}x)+C`),m(T`\dfrac1{${bpK}}\sin(${bpK}x)+C`)],rng),hint:`u=x y dv=cos(${bpK}x)dx.`,explanation:d(T`\int x\cos(${bpK}x)dx=\dfrac{x}{${bpK}}\sin(${bpK}x)+\dfrac1{${bpK*bpK}}\cos(${bpK}x)+C.`),visual:vi()});
    const pfR=pick([1,2,3],rng),pfS=pick([4,5,6],rng),pfA=pick([2,3,4],rng),pfB=pick([1,5,6],rng),pfCoef=pfA+pfB,pfConst=-(pfA*pfS+pfB*pfR),pfSign=pfConst>=0?`+${pfConst}`:`${pfConst}`;
    add({world:4,topic:'partial-fractions',difficulty:4,type:'mcq',badge:'JEFE 4 · SINGULARIDAD PARCIAL PARAMÉTRICA',prompt:`Calcula ${m(T`\int\dfrac{${pfCoef}x${pfSign}}{(x-${pfR})(x-${pfS})}\,dx`)}.`,...optionSet(m(T`${pfA}\ln|x-${pfR}|+${pfB}\ln|x-${pfS}|+C`),[m(T`${pfB}\ln|x-${pfR}|+${pfA}\ln|x-${pfS}|+C`),m(T`${pfCoef}\ln|(x-${pfR})(x-${pfS})|+C`),m(T`${pfA}\ln|x+${pfR}|+${pfB}\ln|x+${pfS}|+C`),m(T`\dfrac{${pfCoef}}{2}\ln|x^2-${pfR+pfS}x+${pfR*pfS}|+C`),m(T`\dfrac{${pfCoef}x${pfSign}}{(x-${pfR})(x-${pfS})}+C`)],rng),hint:'Primero encuentra los coeficientes de las fracciones parciales.',explanation:d(T`\dfrac{${pfCoef}x${pfSign}}{(x-${pfR})(x-${pfS})}=\dfrac{${pfA}}{x-${pfR}}+\dfrac{${pfB}}{x-${pfS}}.`),visual:vi()});
    const bossMethods=[[T`\int x^{${pick([2,3,4],rng)}}e^x\,dx`,'Integración por partes repetida'],[T`\int x^{${pick([1,2,3],rng)}}\ln x\,dx`,'Integración por partes'],[T`\int \dfrac{${pick([3,5,7],rng)}x+${pick([1,2,4],rng)}}{(x-1)(x+2)}\,dx`,'Fracciones parciales']];
    const [bossExpr,bossCorrect]=pick(bossMethods,rng);
    add({world:4,topic:'integration-parts',difficulty:5,type:'mcq',badge:'JEFE 4 · MÉTODO PARAMÉTRICO',prompt:`¿Qué método principal usarías para ${m(T`${bossExpr}`)}?`,...optionSet(bossCorrect,['Sustitución simple','Fracciones parciales','Regla de potencia directa','Sustitución trigonométrica','Completar cuadrados'],rng),hint:'Identifica la estructura dominante de la integral.',explanation:`El método principal es ${bossCorrect}.`,visual:vi()});
    return bank;
  }


  function buildCombatChecks(seed=2026){
    const rng=mulberry32(seed^0xC0AB47),bank=[];const add=q=>addQuestion(bank,{event:'waveCheckpoint',combatCheck:true,...q});
    const vd=()=>neutralVisual('derivative'),vi=()=>neutralVisual('integral');

    add({world:1,topic:'elementary-functions',difficulty:5,type:'mcq',badge:'CONTROL DE ESCUADRA · DERIVACIÓN AVANZADA',
      prompt:`Calcula la derivada completa de ${m(T`f(x)=3x^5-\dfrac{4}{x^2}+2e^{3x}-5\cos(2x)`)}.`,
      ...optionSet(m(T`15x^4+\dfrac{8}{x^3}+6e^{3x}+10\sin(2x)`),[
        m(T`15x^4-\dfrac{8}{x^3}+6e^{3x}-10\sin(2x)`),m(T`15x^4+\dfrac{4}{x^3}+2e^{3x}+5\sin(2x)`),
        m(T`15x^4+\dfrac{8}{x^3}+6e^{3x}-10\sin(2x)`),m(T`3x^4+\dfrac{8}{x^3}+6e^{3x}+10\sin(2x)`),m(T`15x^4+\dfrac{8}{x^2}+6e^{3x}+10\sin(2x)`)
      ],rng),hint:'Deriva término a término y controla los signos de las potencias negativas y del coseno.',
      explanation:d(T`f'(x)=15x^4+8x^{-3}+6e^{3x}+10\sin(2x)=15x^4+\dfrac{8}{x^3}+6e^{3x}+10\sin(2x).`),visual:vd()});

    add({world:1,topic:'power-polynomial',difficulty:5,type:'numeric',badge:'CONTROL DE ESCUADRA · TASA PARAMETRIZADA',
      prompt:`Sea ${m(T`p(x)=2x^5-3x^4+4x^2-7x+1`)}. Calcula ${m(T`p'(1)`)}.`,answerValue:-1,tolerance:1e-9,
      hint:m(T`p'(x)=10x^4-12x^3+8x-7`),explanation:d(T`p'(1)=10-12+8-7=-1.`),visual:vd()});

    add({world:2,topic:'chain-combined',difficulty:6,type:'mcq',badge:'CONTROL DE ESCUADRA · PRODUCTO, COCIENTE Y CADENA',
      prompt:`Deriva ${m(T`y=\dfrac{(x^2+1)e^{x^2}}{\sqrt{3x+2}}`)} y conserva una forma factorizada.`,
      ...optionSet(m(T`\dfrac{e^{x^2}}{(3x+2)^{3/2}}\left[(2x+2x(x^2+1))(3x+2)-\dfrac{3}{2}(x^2+1)\right]`),[
        m(T`\dfrac{e^{x^2}}{\sqrt{3x+2}}\left[2x+2x(x^2+1)-\dfrac{3}{2}(x^2+1)\right]`),
        m(T`\dfrac{e^{x^2}}{(3x+2)^{3/2}}\left[(2x+x^2+1)(3x+2)-3(x^2+1)\right]`),
        m(T`\dfrac{e^{x^2}}{(3x+2)^{3/2}}\left[(2x+2x(x^2+1))(3x+2)+\dfrac{3}{2}(x^2+1)\right]`),
        m(T`\dfrac{2xe^{x^2}(x^2+1)}{\sqrt{3x+2}}`),m(T`\dfrac{e^{x^2}(2x+1)}{3x+2}`)
      ],rng),hint:'Deriva primero el numerador con producto y cadena; después aplica cociente o potencia negativa al denominador.',
      explanation:d(T`y'=\dfrac{e^{x^2}}{(3x+2)^{3/2}}\left[(2x+2x(x^2+1))(3x+2)-\dfrac{3}{2}(x^2+1)\right].`),visual:vd()});

    add({world:2,topic:'chain-combined',difficulty:5,type:'mcq',badge:'CONTROL DE ESCUADRA · COMPOSICIÓN TRIPLE',
      prompt:`Deriva ${m(T`f(x)=\sin\!\left((x^2+1)e^x\right)`)}.`,
      ...optionSet(m(T`e^x(x^2+2x+1)\cos\!\left((x^2+1)e^x\right)`),[
        m(T`(2x+1)e^x\cos\!\left((x^2+1)e^x\right)`),m(T`e^x(x^2+2x+1)\sin\!\left((x^2+1)e^x\right)`),
        m(T`(x^2+1)e^x\cos\!\left((x^2+1)e^x\right)`),m(T`e^x(2x+1)\cos(x^2+1)`),m(T`2xe^x\cos\!\left((x^2+1)e^x\right)`)
      ],rng),hint:'Usa cadena sobre el seno y producto sobre la función interior.',
      explanation:d(T`f'(x)=\cos\!\left((x^2+1)e^x\right)\dfrac{d}{dx}\left((x^2+1)e^x\right)=e^x(x^2+2x+1)\cos\!\left((x^2+1)e^x\right).`),visual:vd()});

    add({world:3,topic:'substitution',difficulty:5,type:'numeric',badge:'CONTROL DE ESCUADRA · INTEGRAL DEFINIDA',
      prompt:`Calcula exactamente ${m(T`\displaystyle \int_0^1 6x(x^2+1)^2\,dx`)}.`,answerValue:7,tolerance:1e-9,
      hint:m(T`u=x^2+1,\quad du=2x\,dx`),explanation:d(T`\int_0^1 6x(x^2+1)^2dx=3\int_1^2u^2du=\left[u^3\right]_1^2=7.`),visual:vi()});

    add({world:3,topic:'substitution',difficulty:5,type:'mcq',badge:'CONTROL DE ESCUADRA · SUSTITUCIÓN LOGARÍTMICA',
      prompt:`Calcula ${m(T`\displaystyle \int \dfrac{4x^3}{x^4+5}\,dx`)}.`,
      ...optionSet(m(T`\ln(x^4+5)+C`),[m(T`4\ln(x^4+5)+C`),m(T`\dfrac{1}{x^4+5}+C`),m(T`\dfrac14\ln(x^4+5)+C`),m(T`x^4\ln(x^4+5)+C`),m(T`\arctan(x^2)+C`)],rng),
      hint:m(T`u=x^4+5,\quad du=4x^3dx`),explanation:d(T`\int\dfrac{4x^3}{x^4+5}dx=\int\dfrac{du}{u}=\ln|u|+C=\ln(x^4+5)+C.`),visual:vi()});

    add({world:4,topic:'integration-parts',difficulty:6,type:'mcq',badge:'CONTROL DE ESCUADRA · PARTES CON LOGARITMO',
      prompt:`Calcula ${m(T`\displaystyle \int x^2\ln x\,dx`)} para ${m(T`x>0`)}.`,
      ...optionSet(m(T`\dfrac{x^3}{3}\ln x-\dfrac{x^3}{9}+C`),[
        m(T`\dfrac{x^3}{3}\ln x-\dfrac{x^3}{3}+C`),m(T`x^3\ln x-\dfrac{x^3}{3}+C`),m(T`\dfrac{x^2}{2}\ln x-\dfrac{x^2}{4}+C`),
        m(T`\dfrac{x^3}{3}\ln x+\dfrac{x^3}{9}+C`),m(T`\ln(x^3)+C`)
      ],rng),hint:m(T`u=\ln x,\quad dv=x^2dx`),
      explanation:d(T`\int x^2\ln xdx=\dfrac{x^3}{3}\ln x-\dfrac13\int x^2dx=\dfrac{x^3}{3}\ln x-\dfrac{x^3}{9}+C.`),visual:vi()});

    add({world:4,topic:'partial-fractions',difficulty:6,type:'mcq',badge:'CONTROL DE ESCUADRA · FRACCIONES PARCIALES',
      prompt:`Calcula ${m(T`\displaystyle \int \dfrac{5x+1}{x^2-1}\,dx`)}.`,
      ...optionSet(m(T`3\ln|x-1|+2\ln|x+1|+C`),[
        m(T`2\ln|x-1|+3\ln|x+1|+C`),m(T`5\ln|x^2-1|+C`),m(T`3\ln|x+1|+2\ln|x-1|+C`),
        m(T`\dfrac{5}{2}\ln|x^2-1|+C`),m(T`\dfrac{5x+1}{x^2-1}+C`)
      ],rng),hint:m(T`\dfrac{5x+1}{(x-1)(x+1)}=\dfrac{A}{x-1}+\dfrac{B}{x+1}`),
      explanation:d(T`A+B=5,\ A-B=1\Rightarrow A=3,\ B=2;\quad \int\dfrac{5x+1}{x^2-1}dx=3\ln|x-1|+2\ln|x+1|+C.`),visual:vi()});
    return bank;
  }

  function buildFinalChallenges(seed=2026){
    const rng=mulberry32(seed^0xF1A14B05),bank=[];const add=q=>addQuestion(bank,{event:'finalBossLife',finalChallenge:true,...q});
    const vd=()=>neutralVisual('derivative'),vi=()=>neutralVisual('integral');

    add({world:1,topic:'elementary-functions',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · VIDA DE DERIVACIÓN',
      prompt:`Deriva y simplifica ${m(T`f(x)=x^3e^{2x}+\ln(x^2+1)-\cos(3x)`)}.`,
      ...optionSet(m(T`e^{2x}(3x^2+2x^3)+\dfrac{2x}{x^2+1}+3\sin(3x)`),[
        m(T`e^{2x}(3x^2+2x^3)+\dfrac{1}{x^2+1}-3\sin(3x)`),m(T`e^{2x}(3x^2+x^3)+\dfrac{2x}{x^2+1}+3\sin(3x)`),
        m(T`2x^3e^{2x}+\dfrac{2x}{x^2+1}+3\sin(3x)`),m(T`e^{2x}(3x^2+2x^3)+\dfrac{2x}{x^2+1}-3\sin(3x)`),m(T`e^{2x}(3x^2+2x^3)+2x+3\sin(3x)`)
      ],rng),hint:'Aplica producto al primer término, cadena al logaritmo y controla el signo del coseno.',
      explanation:d(T`f'(x)=3x^2e^{2x}+2x^3e^{2x}+\dfrac{2x}{x^2+1}+3\sin(3x)=e^{2x}(3x^2+2x^3)+\dfrac{2x}{x^2+1}+3\sin(3x).`),visual:vd()});

    add({world:1,topic:'power-polynomial',difficulty:7,type:'numeric',badge:'GUARDIÁN FINAL · CÁLCULO DE TASA',
      prompt:`Sea ${m(T`p(x)=3x^5-5x^3+2x^2-7x+4`)}. Calcula exactamente ${m(T`p'(2)`)}.`,answerValue:181,tolerance:1e-9,
      hint:m(T`p'(x)=15x^4-15x^2+4x-7`),explanation:d(T`p'(2)=15(16)-15(4)+8-7=240-60+1=181.`),visual:vd()});

    add({world:2,topic:'chain-combined',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · LOGARITMIZACIÓN',
      prompt:`Para ${m(T`y=\dfrac{(x^2+1)^3e^x}{(x-1)^2}`)}, selecciona la forma correcta de ${m(T`y'`)}.`,
      ...optionSet(m(T`\dfrac{(x^2+1)^3e^x}{(x-1)^2}\left(\dfrac{6x}{x^2+1}+1-\dfrac{2}{x-1}\right)`),[
        m(T`\dfrac{(x^2+1)^3e^x}{(x-1)^2}\left(\dfrac{3x}{x^2+1}+1-\dfrac{1}{x-1}\right)`),
        m(T`\dfrac{(x^2+1)^3e^x}{(x-1)^2}\left(6x+1-2x\right)`),
        m(T`\dfrac{(x^2+1)^2e^x}{x-1}\left(6x+1\right)`),
        m(T`\dfrac{(x^2+1)^3e^x}{(x-1)^3}\left(\dfrac{6x}{x^2+1}+1+\dfrac{2}{x-1}\right)`),
        m(T`\dfrac{3(x^2+1)^2e^x}{(x-1)^2}`)
      ],rng),hint:'Usa derivación logarítmica: ln y=3ln(x²+1)+x−2ln(x−1).',
      explanation:d(T`\dfrac{y'}{y}=\dfrac{6x}{x^2+1}+1-\dfrac{2}{x-1}\Rightarrow y'=\dfrac{(x^2+1)^3e^x}{(x-1)^2}\left(\dfrac{6x}{x^2+1}+1-\dfrac{2}{x-1}\right).`),visual:vd()});

    add({world:2,topic:'chain-combined',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · CADENA ANIDADA',
      prompt:`Deriva ${m(T`f(x)=\exp\!\left(\sin(x^2+1)\right)`)}.`,
      ...optionSet(m(T`2x\cos(x^2+1)e^{\sin(x^2+1)}`),[
        m(T`\cos(x^2+1)e^{\sin(x^2+1)}`),m(T`2x\sin(x^2+1)e^{\sin(x^2+1)}`),m(T`2xe^{\cos(x^2+1)}`),
        m(T`2x\cos(x^2+1)e^{\cos(x^2+1)}`),m(T`e^{\sin(x^2+1)}`)
      ],rng),hint:'Hay tres capas: exponencial, seno y cuadrática.',
      explanation:d(T`f'(x)=e^{\sin(x^2+1)}\cos(x^2+1)\cdot2x.`),visual:vd()});

    const fA=pick([1,2,3],rng),fN=pick([2,3,4],rng),fC=pick([1,2,4],rng),fP=pick([2,3],rng),fL=pick([1,2],rng),fLow=fC,fHigh=fA*Math.pow(fL,fN)+fC,fNum=Math.pow(fHigh,fP+1)-Math.pow(fLow,fP+1),fDen=fP+1,fVal=fNum/fDen,fDisplay=rationalLatex(fNum,fDen);
    add({world:3,topic:'substitution',difficulty:7,type:'numeric',badge:'GUARDIÁN FINAL · ACUMULACIÓN PARAMETRIZADA',
      prompt:`Calcula exactamente ${m(T`\displaystyle \int_0^{${fL}} ${fA*fN}x^{${fN-1}}(${fA}x^{${fN}}+${fC})^{${fP}}\,dx`)}.`,answerValue:fVal,tolerance:1e-9,
      hint:m(T`u=${fA}x^{${fN}}+${fC},\quad du=${fA*fN}x^{${fN-1}}dx`),explanation:d(T`\int_{${fLow}}^{${fHigh}}u^{${fP}}du=${fDisplay}.`),visual:vi()});

    const frA=pick([1,2,3,4],rng),frB=pick([1,2,5],rng);
    add({world:3,topic:'substitution',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · SUSTITUCIÓN RACIONAL PARAMÉTRICA',
      prompt:`Calcula ${m(T`\displaystyle \int \dfrac{${2*frA}x}{${frA}x^2+${frB}}\,dx`)}.`,
      ...optionSet(m(T`\ln(${frA}x^2+${frB})+C`),[m(T`${2*frA}\ln(${frA}x^2+${frB})+C`),m(T`\dfrac12\ln(${frA}x^2+${frB})+C`),m(T`\dfrac{1}{${frA}x^2+${frB}}+C`),m(T`\arctan(\sqrt{${frA}/${frB}}\,x)+C`),m(T`x\ln(${frA}x^2+${frB})+C`)],rng),
      hint:m(T`u=${frA}x^2+${frB},\quad du=${2*frA}x\,dx`),explanation:d(T`\int\dfrac{${2*frA}x}{${frA}x^2+${frB}}dx=\ln(${frA}x^2+${frB})+C.`),visual:vi()});

    const fpK=pick([2,3,4,5],rng);
    add({world:4,topic:'integration-parts',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · PARTES REPETIDAS PARAMÉTRICAS',
      prompt:`Calcula ${m(T`\displaystyle \int x^2e^{${fpK}x}\,dx`)}.`,
      ...optionSet(m(T`e^{${fpK}x}\left(\dfrac{x^2}{${fpK}}-\dfrac{2x}{${fpK*fpK}}+\dfrac{2}{${fpK*fpK*fpK}}\right)+C`),[
        m(T`e^{${fpK}x}\left(\dfrac{x^2}{${fpK}}+\dfrac{2x}{${fpK*fpK}}+\dfrac{2}{${fpK*fpK*fpK}}\right)+C`),m(T`e^{${fpK}x}\left(\dfrac{x^2}{${fpK}}-\dfrac{x}{${fpK*fpK}}+\dfrac{1}{${fpK*fpK*fpK}}\right)+C`),
        m(T`e^{${fpK}x}\left(x^2-2x+2\right)+C`),m(T`x^2e^{${fpK}x}+C`),m(T`e^{${fpK}x}\left(\dfrac{x^2}{${fpK}}-\dfrac{2x}{${fpK}}+\dfrac{2}{${fpK}}\right)+C`)
      ],rng),hint:'Aplica integración por partes dos veces o usa una tabla.',
      explanation:d(T`\int x^2e^{${fpK}x}dx=e^{${fpK}x}\left(\dfrac{x^2}{${fpK}}-\dfrac{2x}{${fpK*fpK}}+\dfrac{2}{${fpK*fpK*fpK}}\right)+C.`),visual:vi()});

    const ffR=pick([1,2,3],rng),ffS=pick([4,5,6],rng),ffA=pick([2,3,4],rng),ffB=pick([1,5,6],rng),ffCoef=ffA+ffB,ffConst=-(ffA*ffS+ffB*ffR),ffSign=ffConst>=0?`+${ffConst}`:`${ffConst}`;
    add({world:4,topic:'partial-fractions',difficulty:7,type:'mcq',badge:'GUARDIÁN FINAL · DESCOMPOSICIÓN COMPLETA PARAMÉTRICA',
      prompt:`Calcula ${m(T`\displaystyle \int \dfrac{${ffCoef}x${ffSign}}{(x-${ffR})(x-${ffS})}\,dx`)}.`,
      ...optionSet(m(T`${ffA}\ln|x-${ffR}|+${ffB}\ln|x-${ffS}|+C`),[
        m(T`${ffB}\ln|x-${ffR}|+${ffA}\ln|x-${ffS}|+C`),m(T`${ffCoef}\ln|(x-${ffR})(x-${ffS})|+C`),m(T`${ffA}\ln|x+${ffR}|+${ffB}\ln|x+${ffS}|+C`),
        m(T`\dfrac{${ffCoef}}{2}\ln|x^2-${ffR+ffS}x+${ffR*ffS}|+C`),m(T`\dfrac{${ffCoef}x${ffSign}}{(x-${ffR})(x-${ffS})}+C`)
      ],rng),hint:'Descompón primero en dos fracciones simples.',
      explanation:d(T`\dfrac{${ffCoef}x${ffSign}}{(x-${ffR})(x-${ffS})}=\dfrac{${ffA}}{x-${ffR}}+\dfrac{${ffB}}{x-${ffS}}.`),visual:vi()});
    return bank;
  }

  global.FCQuestions={version:'2.9.0',catalog:WORLD_CATALOG,build,buildAnomalies,buildBosses,buildCombatChecks,buildFinalChallenges,helpers:{mulberry32,shuffle,canonicalOptionKey,rationalLatex,dedupeQuestionBank}};
})(window);
