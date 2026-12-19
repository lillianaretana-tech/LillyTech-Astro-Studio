globalThis.YearGuide = (() => {
  const areas = [
    ['Amor y relaciones', ['Venus','Luna'], 'Escoge una conversación y pregunta qué necesita la otra persona antes de proponer un acuerdo.'],
    ['Prosperidad y dinero', ['Venus','Júpiter','Saturno'], 'Revisa un gasto recurrente o compara opciones con cifras antes de comprometer recursos.'],
    ['Trabajo y profesión', ['Sol','Marte','Saturno','Mercurio'], 'Escoge una prioridad de trabajo y deja por escrito el siguiente paso y quién puede apoyarte.'],
    ['Salud y bienestar', ['Luna','Marte'], 'Observa cómo distribuyes tu energía y reserva espacio para una pausa o un hábito que puedas sostener.'],
    ['Familia y hogar', ['Luna','Venus'], 'Propón un momento para conversar sobre una responsabilidad compartida en casa.'],
    ['Crecimiento personal', ['Júpiter','Urano','Neptuno','Plutón'], 'Anota qué estás aprendiendo y elige una forma concreta de ponerlo a prueba.']
  ];
  const aspects = [[0,'conjunción'],[60,'sextil'],[90,'cuadratura'],[120,'trígono'],[180,'oposición']];
  const day = 86400000;
  const step = day / 4;
  const limit = 1;
  const start = Date.UTC(2027,0,1);
  const end = Date.UTC(2028,0,1);
  const fmt = new Intl.DateTimeFormat('es-CR',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
  const monthlyFmt = new Intl.DateTimeFormat('es-CR',{day:'numeric',month:'long',timeZone:'UTC'});
  const format = t => (t >= start && t < end ? monthlyFmt : fmt).format(t);
  const slow = new Set(['Júpiter','Saturno','Urano','Neptuno','Plutón']);
  const transiting = ['Mercurio','Venus','Marte','Júpiter','Saturno','Urano','Neptuno','Plutón'];
  const personal = new Set(['Sol','Luna','Mercurio','Venus','Marte']);
  const signedAngle = (a,b) => ((a-b+540)%360)-180;
  const crossing = (a,b,t) => t-step+step*(limit-a)/(b-a);

  function generate(profile) {
    const natal = AstroEngine.natal(profile);
    const runs = new Map();
    const annual = [];
    // Samples outside 2027 preserve periods already active on January 1.
    const scanStart = start-90*day;
    const scanEnd = end+90*day;
    function close(key, run, last, clipped=false) {
      runs.delete(key);
      if(last<start || run.start>=end) return;
      annual.push({...run,end:last,startClipped:run.start===scanStart,endClipped:clipped});
    }
    for(let t=scanStart;t<=scanEnd;t+=step){
      for(const planet of AstroEngine.positions(new Date(t),transiting)){
        for(const n of natal){
          const separation=signedAngle(planet.lon,n.lon);
          for(const [angle,aspect] of aspects){
            const key=[planet.name,n.name,aspect].join('|');
            const signed=signedAngle(separation,separation<0?-angle:angle);
            const orb=Math.abs(signed);
            const state=runs.get(key);
            // Keep one previous sample for contacts entering the allowed orb.
            const run=state?.run;
            if(orb<=limit){
              if(run){
                if(orb<run.orb){run.orb=orb;run.date=t;}
                if(signed*state.signed<0&&Math.abs(signed-state.signed)<limit*2){
                  run.orb=0;
                  run.date=t-step+step*Math.abs(state.signed)/(Math.abs(state.signed)+orb);
                }
              }else{
                const entry=state?crossing(Math.abs(state.signed),orb,t):t;
                runs.set(key,{signed,run:{transit:planet.name,natal:n.name,aspect,start:entry,date:t,orb}});
                continue;
              }
            }else if(run) close(key,run,crossing(Math.abs(state.signed),orb,t));
            runs.set(key,{signed,run:orb<=limit?run:null});
          }
        }
      }
    }
    for(const [key,state] of runs) if(state.run)close(key,state.run,scanEnd,true);
    return {annual,months:Array.from({length:12},(_,m)=>annual.filter(h=>
      h.start<Date.UTC(2027,m+1,1)&&h.end>=Date.UTC(2027,m,1)))};
  }

  function tone(aspect){
    if(aspect==='trígono'||aspect==='sextil')return 'Oportunidad de desarrollo';
    if(aspect==='cuadratura'||aspect==='oposición')return 'Período de reflexión';
    return 'Momento de enfoque';
  }
  function rank(h){
    const duration=Math.min(45,(h.end-h.start)/day);
    return (slow.has(h.transit)?2.4:1)+(personal.has(h.natal)?1.4:0)
      +(h.aspect==='sextil'?0:.45)+Math.log1p(duration)*.5+(1-h.orb);
  }
  function period(h){
    const first=format(h.start),last=format(h.end);
    if(first===last)return first;
    if(h.startClipped)return 'Activo desde antes del '+first+' hasta el '+last;
    if(h.endClipped)return 'Desde el '+first+' y continúa después del '+last;
    return 'Del '+first+' al '+last;
  }
  function sections(hits, annual=false){
    return areas.map(([title,planets,action])=>{
      const candidates=hits.filter(h=>planets.includes(h.natal)).sort((a,b)=>rank(b)-rank(a));
      const chosen=[];
      for(const h of candidates){
        if(chosen.some(x=>Math.abs(x.date-h.date)<(annual?21:4)*day))continue;
        chosen.push(h);
        if(chosen.length===(annual?5:3))break;
      }
      const entries=chosen.sort((a,b)=>a.start-b.start).map(h=>({
        tone:tone(h.aspect),period:period(h),
        peak:'Mayor aproximación estimada: '+format(h.date),
        body:AstroReading.reading(h).body+' '+action,
        detail:h.transit+' en '+h.aspect+' con '+h.natal+' natal'
      }));
      return {title,entries:entries.length?entries:[{period:'Sin un tránsito destacado en esta área',body:action}]};
    });
  }
  function highlights(hits){
    const top=[];
    for(const hit of [...hits].filter(h=>h.date>=start&&h.date<end).sort((a,b)=>rank(b)-rank(a))){
      if(top.some(h=>Math.abs(h.date-hit.date)<14*day))continue;
      top.push(hit);
      if(top.length>=12)break;
    }
    return top.sort((a,b)=>a.date-b.date).map(h=>({
      date:format(h.date),text:h.transit+' en '+h.aspect+' con '+h.natal+' natal'
    }));
  }
  function themes(hits){
    const relevant=hits.filter(h=>h.date>=start&&h.date<end).sort((a,b)=>rank(b)-rank(a));
    const selected=[];
    for(const [title,planets] of areas){
      const contact=relevant.find(h=>planets.includes(h.natal));
      if(contact)selected.push({title,contact});
    }
    const used=new Set();
    return selected.sort((a,b)=>rank(b.contact)-rank(a.contact)).filter(({contact})=>{
      if(used.has(contact))return false;
      used.add(contact);
      return true;
    }).slice(0,3).map(({title,contact})=>({
      title,period:period(contact),tone:tone(contact.aspect),body:AstroReading.reading(contact).body
    }));
  }
  return {generate,sections,highlights,themes};
})();
