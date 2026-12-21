(()=>{const el=id=>document.getElementById(id),status=t=>el('status').textContent=t,hide=(id,v)=>el(id).hidden=v; if(!window.supabase||!window.ASTRO_CONFIG){status('Conexión no disponible');return}const c=supabase.createClient(ASTRO_CONFIG.url,ASTRO_CONFIG.key,{auth:{storageKey:'astro-studio-auth'}});const licenses=AstroLicenses.bind(c,load);const designs=['mistica','floral','ejecutiva','natural','universo','vital'];let user=null,row=null,busy=false,dirty=false;const zones=[...new Set(['America/Costa_Rica','America/Panama','America/Guatemala','America/El_Salvador','America/Tegucigalpa','America/Managua','America/Mexico_City','America/Bogota','America/Lima','America/New_York','Europe/Madrid',...(Intl.supportedValuesOf?Intl.supportedValuesOf('timeZone'):[])])];for(const zone of zones){const o=document.createElement('option');o.value=zone;o.textContent=zone==='America/Costa_Rica'?'Costa Rica · San José':zone.replaceAll('_',' ').replaceAll('/',' · ');el('birthZone').append(o)}const focus={astral:'Observa tus emociones y decisiones de hoy.',prosperidad:'Identifica una oportunidad concreta para mejorar tus recursos.',crecimiento:'¿Qué aprendizaje puedes aplicar hoy?',profesional:'Define tu prioridad y una acción de liderazgo.',amor:'Cultiva una conversación significativa.',bienestar:'Reserva tiempo para tu bienestar.',integral:'Equilibra tus metas, relaciones y descanso.',sin_astrologia:'Elige una prioridad realista para hoy.'};function birthToggle(){const enabled=el('purpose').value!=='sin_astrologia'&&el('wantAstro').checked;el('wantAstro').disabled=el('purpose').value==='sin_astrologia';hide('birthFields',!enabled);for(const x of el('birthFields').querySelectorAll('input,select')){if(!x.id.endsWith('Matches')&&!x.id.startsWith('return2026'))x.required=enabled;x.disabled=!enabled}}el('purpose').onchange=birthToggle;el('wantAstro').onchange=birthToggle;birthToggle();const originalRender=render;render=function(){originalRender();hide('monthEvents',!row?.birth_data);if(row?.birth_data&&view==='month'){const root=el('eventList');root.replaceChildren();try{
const personal=document.createElement('div'), requestedMonth=month;
personal.textContent='Cargando la guía personal…';
root.append(personal);
guideForProfile().then(guide=>{
  personal.replaceChildren();
  const heading=document.createElement('h3');
  heading.textContent='Mi guía personal del mes';
  personal.append(heading);
  for(const area of guide.months[requestedMonth]){
    const entry=area.entries.find(entry=>entry.peak);
    if(!entry)continue;
    const item=document.createElement('p');
    item.textContent=entry.period+' · '+area.title+' · '+entry.body;
    personal.append(item);
  }
}).catch(()=>{personal.textContent='Guía personal no disponible. Verifica la conexión y vuelve a abrir el mes.';});
const general=document.createElement('h3');
general.textContent='Calendario general en UTC';
root.append(general);
for(const x of AstroEvents.annual().filter(x=>Number(x.date.slice(5,7))===month+1)){const p=document.createElement('p');p.textContent=x.date.slice(8,10)+' · '+x.label+' · '+x.date.slice(11,16)+' UTC';root.append(p)}}catch(e){root.textContent='Calendario pendiente: '+e.message}}hide('yearPage',true);hide('yearBtn',!row?.birth_data);hide('studyPage',true);hide('studyBtn',!row?.birth_data);hide('astroDaily',!row?.birth_data);if(row?.birth_data&&view==='day'){try{const a=AstroEngine.daily(row.birth_data,iso());el('astroText').replaceChildren();if(!a.transits.length)el('astroText').textContent='Hoy puedes concentrarte en tus prioridades sin una orientación de tránsito destacada (orbe de 1° al mediodía UTC).';for(const h of a.transits.slice(0,3)){const x=AstroReading.reading(h),p=document.createElement('p'),small=document.createElement('small');p.textContent=x.area+' · '+x.body;small.textContent=x.technical;small.style.letterSpacing='0';p.append(document.createElement('br'),small);el('astroText').append(p)}}catch(e){el('astroText').textContent='Cálculo pendiente: '+e.message}}el('focus').textContent=focus[row?.purpose]||focus.sin_astrologia;if(row && view==='day') showEntry();
  renderTasks();
};function fillDesign(){el('name').value=row.display_name;el('purpose').value=row.purpose||'sin_astrologia';el('wantAstro').checked=!!row.birth_data;for(const [id,key] of [['birthDate','date'],['birthTime','time'],['birthZone','zone'],['birthLat','latitude'],['birthLon','longitude'],['returnLat','return_latitude'],['returnLon','return_longitude'],['return2026Lat','return_2026_latitude'],['return2026Lon','return_2026_longitude'],['birthPlace','place'],['returnPlace','return_place']])el(id).value=row.birth_data?.[key]??'';birthToggle();el('design').selectedIndex=Math.max(0,designs.indexOf(row.design));}
el('back').onclick=()=>{
  if(!row||busy)return;
  fillDesign();
  hide('returnAgenda',false);
  el('saveDesign').textContent='Guardar cambios';
  hide('book',true);
  hide('setup',false);
  el('returnAgenda').focus();
};
el('returnAgenda').onclick=()=>{
  if(!row||busy)return;
  fillDesign();
  hide('setup',true);
  hide('book',false);
  render();
  el('home').focus();
};
async function load(){const a=await c.auth.getUser();user=a.data?.user||null;row=null;yearCache=null;yearKey='';dirty=false;el('pendingPanel').open=false;el('taskText').value='';el('taskStatus').textContent='';renderTasks();licenses.reset();hide('authForm',!!user);hide('logout',!user);hide('setup',true);hide('book',true);hide('returnAgenda',true);el('saveDesign').textContent='Crear mi agenda';for(const id of ['note','activities','gratitude'])el(id).value='';el('name').value='';el('purpose').value='sin_astrologia';el('wantAstro').checked=false;for(const id of ['birthDate','birthTime','birthZone','birthLat','birthLon','returnLat','returnLon','return2026Lat','return2026Lon','birthPlace','returnPlace'])el(id).value='';birthToggle();if(!user)return;try{if(!await licenses.check()){status('');return}}catch(e){status('No se pudo verificar tu licencia. Vuelve a ingresar cuando tengas conexión.');return}const r=await c.from('astro_studio_agendas').select('*').eq('user_id',user.id).maybeSingle();if(r.error){status(r.error.message);return}row=r.data;if(!row){hide('setup',false);return}fillDesign();el('owner').textContent=row.display_name;el('cover').style.background=el('design').value;hide('book',false);render();status('Agenda sincronizada');flushDrafts()}async function auth(signup){if(busy||!el('authForm').reportValidity())return;busy=true;try{const args={email:el('email').value,password:el('password').value};const r=signup?await c.auth.signUp({...args,options:{emailRedirectTo:new URL('./',location.href).href}}):await c.auth.signInWithPassword(args);if(r.error)throw r.error;el('password').value='';await load();if(!r.data.session)status('Confirma tu cuenta desde tu correo y vuelve a ingresar.')}catch(e){status(e.message)}finally{busy=false}}el('authForm').onsubmit=e=>{e.preventDefault();auth(false)};el('signup').onclick=()=>auth(true);el('logout').onclick=async()=>{if(busy||syncing||dirty&&!confirm('¿Salir sin guardar?'))return;const r=await c.auth.signOut();if(r.error){status(r.error.message);return}await load();status('Sesión cerrada')};el('form').onsubmit=async e=>{e.preventDefault();if(!user||busy||syncing)return;busy=true;try{if(el('return2026Lat').disabled===false&&Boolean(el('return2026Lat').value)!==Boolean(el('return2026Lon').value))throw Error('Para el retorno de 2026 ingresa latitud y longitud.');const data={user_id:user.id,display_name:el('name').value.trim(),design:designs[el('design').selectedIndex],purpose:el('purpose').value,birth_data:el('purpose').value!=='sin_astrologia'&&el('wantAstro').checked?{date:el('birthDate').value,time:el('birthTime').value,zone:el('birthZone').value,latitude:Number(el('birthLat').value),longitude:Number(el('birthLon').value),return_latitude:Number(el('returnLat').value),return_longitude:Number(el('returnLon').value),return_2026_latitude:el('return2026Lat').value===''?null:Number(el('return2026Lat').value),return_2026_longitude:el('return2026Lon').value===''?null:Number(el('return2026Lon').value),place:el('birthPlace').value.trim(),return_place:el('returnPlace').value.trim()}:null};const r=row?await c.from('astro_studio_agendas').update(data).eq('user_id',user.id):await c.from('astro_studio_agendas').insert(data);if(r.error)throw r.error;await load()}catch(e){status(e.message)}finally{busy=false}};let autoTimer, syncing=false;
const fields={notes:'note',activities:'activities',gratitude:'gratitude'};
const memoryDrafts=new Map();
const draftKey=date=>'astro-studio-draft:'+user.id+':'+date;
const normalize=entry=>({
  notes:typeof entry==='string'?entry:entry?.notes||'',
  activities:entry?.activities||'',
  gratitude:entry?.gratitude||''
});
function readDraft(date){
  const key=draftKey(date);
  if(memoryDrafts.has(key))return memoryDrafts.get(key);
  try{return JSON.parse(localStorage.getItem(key));}catch{return null;}
}
function writeDraft(date,draft){
  const key=draftKey(date);
  memoryDrafts.set(key,draft);
  try{
    if(draft)localStorage.setItem(key,JSON.stringify(draft));
    else localStorage.removeItem(key);
    return true;
  }catch{return false;}
}
// Keep tasks outside individual day entries so older readers preserve them.
const taskKey='_tasks';
const taskDate=new Intl.DateTimeFormat('es-CR',{day:'numeric',month:'long',timeZone:'UTC'});
function applyTaskChanges(notes, changes){
  const tasks={...notes?.[taskKey]};
  for(const [id,change] of Object.entries(changes)){
    if(change.task) tasks[id]=change.task;
    else if(tasks[id]) tasks[id]={...tasks[id],done:change.done};
  }
  return tasks;
}
function renderTasks(){
  const tasks=row&&user?Object.values(applyTaskChanges(row.notes,readDraft(taskKey)||{})):[];
  const open=tasks.filter(task=>!task.done);
  el('pendingSummary').textContent='Pendientes ('+open.length+')';
  const draw=(id,items)=>{
    const list=el(id);
    list.replaceChildren();
    for(const task of items.sort((a,b)=>a.date.localeCompare(b.date))){
      const li=document.createElement('li');
      const label=document.createElement('label');
      const check=document.createElement('input');
      check.type='checkbox';
      check.checked=task.done;
      check.onchange=()=>queueTask(task.id,{done:check.checked});
      const description=document.createElement('span');
      description.textContent=task.text;
      label.append(check,description);
      li.append(label);
      if(id==='pendingTasks'){
        const date=document.createElement('small');
        date.textContent=taskDate.format(new Date(task.date+'T00:00:00Z'));
        li.append(date);
      }
      list.append(li);
    }
  };
  draw('pendingTasks',open);
  draw('dailyTasks',tasks.filter(task=>task.date===iso()));
  hide('pendingEmpty',open.length>0);
}
function queueTask(id,change){
  if(!row||!user)return;
  const changes=readDraft(taskKey)||{};
  const previous=changes[id]?.task;
  const next={...changes,[id]:previous&&!change.task?{task:{...previous,done:change.done}}:change};
  const saved=writeDraft(taskKey,next);
  dirty=dirty||!saved;
  el('taskStatus').textContent=saved?'Cambio guardado en este dispositivo.':'Cambio en memoria. Mantén abierta la agenda.';
  renderTasks();
  scheduleSave();
}
el('taskForm').onsubmit=event=>{
  event.preventDefault();
  const input=el('taskText'), text=input.value.trim();
  if(!text||!row||!user)return;
  const id=crypto.randomUUID();
  queueTask(id,{task:{id,text,date:iso(),done:false}});
  input.value='';
};
async function saveTasks(){
  const snapshot=readDraft(taskKey);
  if(!snapshot||!Object.keys(snapshot).length)return;
  const account=user.id;
  for(let attempt=0;attempt<3;attempt++){
    const fresh=await c.from('astro_studio_agendas').select('notes,updated_at').eq('user_id',account).single();
    if(fresh.error)throw fresh.error;
    if(user?.id!==account||!row)return;
    const result=await updateNotes(account,fresh.data,{
      ...fresh.data.notes,[taskKey]:applyTaskChanges(fresh.data.notes,snapshot)
    });
    if(!result)continue;
    if(user?.id!==account||!row)return;
    row.notes=result.notes;
    const remaining={...readDraft(taskKey)};
    for(const [id,change] of Object.entries(snapshot)){
      if(JSON.stringify(remaining[id])===JSON.stringify(change))delete remaining[id];
    }
    const unsynced=Object.keys(remaining).length>0;
    writeDraft(taskKey,unsynced?remaining:null);
    el('taskStatus').textContent=unsynced?'Sincronizando pendientes…':'Pendientes sincronizados.';
    renderTasks();
    if(unsynced)scheduleSave();
    return;
  }
  throw Error('Cambios concurrentes');
}
const noteStatus=t=>{el('noteStatus').textContent=t;};
const draftDates=()=>{
  const prefix=draftKey(''), keys=new Set(memoryDrafts.keys());
  try{for(let i=0;i<localStorage.length;i++)keys.add(localStorage.key(i));}catch{}
  return [...keys].filter(key=>key?.startsWith(prefix))
    .map(key=>key.slice(prefix.length)).filter(date=>/^2027-\d{2}-\d{2}$/.test(date)&&readDraft(date));
};
function showEntry(){
  const draft=readDraft(iso()), entry=draft?.value||normalize(row.notes?.[iso()]);
  for(const [field,id] of Object.entries(fields))el(id).value=entry[field];
  noteStatus(draft?'Borrador recuperado. Pendiente de sincronizar.':'Guardado automático activado');
}
function scheduleSave(){
  clearTimeout(autoTimer);
  autoTimer=setTimeout(()=>{if(busy||syncing)scheduleSave();else flushDrafts();},800);
}
for(const [field,id] of Object.entries(fields)){
  el(id).oninput=()=>{
    const date=iso(), original=normalize(row.notes?.[date]);
    const draft=readDraft(date)||{base:original,value:original};
    const saved=writeDraft(date,{base:draft.base,value:{...draft.value,[field]:el(id).value}});
    dirty=!saved;
    noteStatus(saved?'Borrador guardado en este dispositivo.':'Borrador en memoria. Mantén abierta la aplicación.');
    scheduleSave();
  };
}
async function updateNotes(account,fresh,notes){
  let update=c.from('astro_studio_agendas').update({
    notes,updated_at:new Date(Math.max(Date.now(),Date.parse(fresh.updated_at||0)+1)).toISOString()
  }).eq('user_id',account);
  update=fresh.updated_at?update.eq('updated_at',fresh.updated_at):update.is('updated_at',null);
  const result=await update.select('notes').maybeSingle();
  if(result.error)throw result.error;
  return result.data;
}
async function saveEntry(date,resolveConflict=false){
  const snapshot=readDraft(date);
  if(!snapshot)return;
  const account=user.id;
  for(let attempt=0;attempt<3;attempt++){
    const fresh=await c.from('astro_studio_agendas').select('notes,updated_at').eq('user_id',account).single();
    if(fresh.error)throw fresh.error;
    const current=normalize(fresh.data.notes?.[date]), merged={...current};
    for(const field of Object.keys(fields)){
      if(snapshot.value[field]===snapshot.base[field])continue;
      if(current[field]!==snapshot.base[field]&&current[field]!==snapshot.value[field]&&!resolveConflict){
        if(iso()===date)noteStatus('Este campo cambió en otro dispositivo. Pulsa Reintentar para elegir si deseas guardar tu versión.');
        return;
      }
      merged[field]=snapshot.value[field];
    }
    const result=await updateNotes(account,fresh.data,{...fresh.data.notes,[date]:merged});
    if(!result)continue;
    if(user?.id!==account||!row)return;
    row.notes=result.notes;
    const latest=readDraft(date);
    if(JSON.stringify(latest)===JSON.stringify(snapshot)){
      writeDraft(date,null);
      if(iso()===date&&view==='day')showEntry();
      if(iso()===date)noteStatus('✓ Anotaciones sincronizadas');
    }else if(latest){
      const value={...merged};
      for(const field of Object.keys(fields)){
        if(latest.value[field]!==snapshot.value[field])value[field]=latest.value[field];
      }
      writeDraft(date,{base:merged,value});
      scheduleSave();
    }
    return;
  }
  throw Error('Cambios concurrentes');
}
async function flushDrafts(resolveDate){
  if(!row||!user||syncing)return;
  syncing=true;
  try{
    await saveTasks();
    for(const date of draftDates())await saveEntry(date,date===resolveDate);
    if(user&&!readDraft(taskKey)&&!draftDates().length)dirty=false;
  }catch{
    if(user&&readDraft(taskKey))el('taskStatus').textContent='Pendientes guardados en este dispositivo. Se sincronizarán al recuperar la conexión.';
    noteStatus('Sin sincronizar. Tu borrador sigue en este dispositivo; puedes reintentar al recuperar la conexión.');
  }finally{syncing=false;}
}
el('saveNote').onclick=()=>{
  const resolve=el('noteStatus').textContent.startsWith('Este campo cambió')
    && confirm('¿Guardar tu versión de los campos en conflicto? Reemplazará la versión sincronizada de esos campos.');
  flushDrafts(resolve?iso():null);
};
async function refreshLicense(){
  if(!user||busy||!row)return;
  const account=user.id;
  try{
    if(!await licenses.check()&&user?.id===account){
      hide('book',true);
      hide('setup',true);
      row=null;
      yearCache=null;
      status('Activa una licencia vigente para continuar.');
    }
  }catch{/* Keep the in-progress draft when the connection is unavailable. */}
}
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)refreshLicense();
});
setInterval(refreshLicense,300000);
window.addEventListener('online',()=>{refreshLicense().then(()=>flushDrafts());});
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
el('studyBtn').onclick=()=>{if(!row?.birth_data)return;const root=el('studyContent');root.replaceChildren();let target=root;const add=(tag,value)=>{const n=document.createElement(tag);n.textContent=value;if(tag==='h3'){const d=document.createElement('details'),summary=document.createElement('summary');summary.textContent=value;d.append(summary);root.append(d);target=d;d.open=value==='Carta natal';}else target.append(n)};const fmt=x=>x.sign+' '+x.degree.toFixed(2)+'°';const styles=['tomar iniciativa','construir estabilidad','explorar ideas','cuidar vínculos','expresar creatividad','organizar detalles','buscar acuerdos','profundizar y transformar','ampliar horizontes','planificar compromisos','experimentar con independencia','cultivar sensibilidad'];const signs=['Aries','Tauro','Géminis','Cáncer','Leo','Virgo','Libra','Escorpio','Sagitario','Capricornio','Acuario','Piscis'];const style=x=>styles[signs.indexOf(x.sign)];const topics={'Sol':'identidad y propósito','Luna':'necesidades emocionales','Mercurio':'aprendizaje y comunicación','Venus':'afecto y valores','Marte':'iniciativa y conflictos','Júpiter':'crecimiento y oportunidades','Saturno':'responsabilidad y límites','Urano':'cambio e independencia','Neptuno':'imaginación e ideales','Plutón':'transformación personal'};const areas=['identidad','recursos','comunicación','hogar','creatividad','hábitos y trabajo','pareja y acuerdos','recursos compartidos','estudios y horizontes','vocación','amistades','descanso y vida interior'];const actions=['define una prioridad propia','revisa un gasto','reserva tiempo para aprender','cuida tu hogar','retoma una actividad creativa','ajusta un hábito','conversa sobre un acuerdo','revisa una responsabilidad compartida','explora una perspectiva nueva','elige una meta profesional','fortalece una colaboración','reserva un momento de silencio'];function interpret(x,annual=false,chart){const house=ChartWheel.houseOf(x.lon,chart.houses);add('p',x.name+': '+fmt(x)+(house?' · Casa '+house:''));add('p',(annual?'Este ciclo invita a explorar ':'Esta posición se asocia con ')+topics[x.name]+'. Reflexiona sobre cómo '+style(x)+' puede ayudarte en esta área.')}function showAspects(aspects){
  add('h4','Aspectos principales');
  for(const aspect of aspects.slice(0,12)){
    const body=AstroReading.reading({transit:aspect.a.name,natal:aspect.b.name,aspect:aspect.name,orb:aspect.orb});
    add('p',body.technical+' · '+body.body);
  }
}
function houseReading(x){add('p','Casa '+x.house+': '+fmt(x));add('p','Área de '+areas[x.house-1]+'. El enfoque de '+x.sign+' invita a '+style(x)+'. En la práctica, '+actions[x.house-1]+'.')}try{const p=row.birth_data,n=AstroEngine.natal(p),c=AstroEngine.chart(p);add('h3','Carta natal');const natalAspects=ChartWheel.aspects(n);target.append(ChartWheel.create('Rueda natal',c,n,natalAspects));add('p','Ascendente: '+fmt(c.asc)+' · Medio Cielo: '+fmt(c.mc));add('p','Ascendente: enfoque de '+style(c.asc)+'. Medio Cielo: reflexión vocacional desde la capacidad de '+style(c.mc)+'.');for(const x of n)interpret(x,false,c);showAspects(natalAspects);
const natalSun=n.find(x=>x.name==='Sol'), natalMoon=n.find(x=>x.name==='Luna');
add('h4','Síntesis de tu carta');
add('p','Tu Sol en '+natalSun.sign+' sugiere '+style(natalSun)+' al elegir tus prioridades. Tu Luna en '+natalMoon.sign+' ofrece otro punto de partida: '+style(natalMoon)+' para reconocer tus necesidades antes de comprometerte.');
add('p','Elige una situación reciente y escribe qué parte de esa combinación te ayudó y dónde te habría servido actuar de otra manera.');
add('h3',c.houses.length?'Doce casas · '+c.system:c.system);for(const x of c.houses)houseReading(x);const showReturn=(year,latitude,longitude)=>{
  const s=AstroEngine.solarReturn({...p,return_latitude:latitude,return_longitude:longitude},year);
  const aspects=ChartWheel.aspects(s.planets);
  add('h3','Revolución solar '+year);
  target.append(ChartWheel.create('Rueda del retorno solar '+year,s,s.planets,aspects));
  add('p','Retorno del Sol: '+new Intl.DateTimeFormat('es-CR',{dateStyle:'long',timeStyle:'short',timeZone:'UTC'}).format(new Date(s.instant))+' UTC.');
  add('p','Ascendente: '+fmt(s.asc)+' · Medio Cielo: '+fmt(s.mc));
  add('p','El Ascendente del ciclo invita a '+style(s.asc)+'; el Medio Cielo orienta tus proyectos hacia '+style(s.mc)+'.');
  for(const x of s.planets)interpret(x,true,s);
  const solarHouse=ChartWheel.houseOf(s.planets[0].lon,s.houses);
  const natalSolarHouse=ChartWheel.houseOf(n[0].lon,c.houses);
  if(solarHouse&&natalSolarHouse)add('p','En la carta natal, el Sol se relaciona con '+areas[natalSolarHouse-1]+'. En este ciclo, el foco solar se desplaza hacia '+areas[solarHouse-1]+'.');
  showAspects(aspects);
  add('h4',s.houses.length?'Casas del retorno · '+s.system:s.system);
  for(const x of s.houses)houseReading(x);
};
if(Number.isFinite(p.return_2026_latitude)&&Number.isFinite(p.return_2026_longitude))showReturn(2026,p.return_2026_latitude,p.return_2026_longitude);
else {add('h3','Revolución solar 2026');add('p','Si quieres consultar el ciclo que puede continuar después de enero, añade en Diseño las coordenadas del lugar donde estuviste para el retorno de 2026.');}
showReturn(2027,p.return_latitude,p.return_longitude);
add('small','Cálculos contrastados con una efeméride independiente en perfiles de prueba. Las interpretaciones son orientaciones para reflexionar.')}catch(e){add('p','Estudio no disponible: '+e.message)}for(const id of ['cover','monthPage','daily'])hide(id,true);hide('yearPage',true);hide('studyPage',false)};el('closeStudy').onclick=()=>render();let yearCache=null,yearKey='';
function guideForProfile(){
  const key=JSON.stringify([user.id,row.birth_data]);
  if(!yearCache||key!==yearKey){
    yearKey=key;
    yearCache=c.functions.invoke('astro-studio-year',{body:{}}).then(result=>{
      if(result.error)throw result.error;
      return result.data;
    }).catch(error=>{
      if(yearKey===key)yearCache=null;
      throw error;
    });
  }
  return yearCache;
}
function periodStart(period){
  const parts=/(\d{1,2}) de ([a-z]+)(?: de(?:l)? (\d{4}))?/i.exec(period||'');
  if(!parts)return Infinity;
  const names=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  const month=names.indexOf(parts[2].toLowerCase().replace('setiembre','septiembre'));
  return month<0?Infinity:Date.UTC(Number(parts[3]||2027),month,Number(parts[1]));
}
function chronological(entries){
  return [...entries].sort((a,b)=>periodStart(a.period)-periodStart(b.period));
}
el('yearBtn').onclick=async()=>{if(!row?.birth_data)return;for(const id of ['cover','monthPage','daily','studyPage'])hide(id,true);hide('yearPage',false);const root=el('yearContent');root.textContent='Calculando tu panorama 2027…';const account=user.id,profile=row.birth_data;try{const guide=await guideForProfile();if(user?.id!==account||row?.birth_data!==profile)return;root.replaceChildren();function chapter(title,sections){
  const chapter=document.createElement('details'), summary=document.createElement('summary');
  summary.textContent=title;
  chapter.append(summary);
  const entries=sections.flatMap(group=>group.entries.map(entry=>({...entry,topic:group.title})));
  for(const entry of chronological(entries)){
    const block=document.createElement('section');
    block.className='year-period';
    for(const [tag,value] of [['strong',entry.period],['h4',entry.topic],['p',entry.peak],['em',entry.tone],['p',entry.body],['small',entry.detail]]){
      if(!value)continue;
      const node=document.createElement(tag);
      node.textContent=value;
      block.append(node);
    }
    chapter.append(block);
  }
  root.append(chapter);
  return chapter;
}
if(guide.themes?.length){
const summary=document.createElement('div');
const heading=document.createElement('h3');
heading.textContent='Temas predominantes de 2027';
summary.append(heading);
for(const theme of chronological(guide.themes)){
  const p=document.createElement('p');
  const title=document.createElement('strong');
  title.textContent=theme.period+' · '+theme.title;
  p.append(title,document.createElement('br'),theme.tone+'. '+theme.body);
  summary.append(p);
}
root.append(summary);
}
chapter('Panorama anual · enero a diciembre',guide.annual).open=true;const dates=document.createElement('details');const label=document.createElement('summary');label.textContent='Calendario de fechas destacadas';dates.append(label);for(const item of guide.dates){const p=document.createElement('p');p.textContent=item.date+' · '+item.text;dates.append(p)}root.append(dates);for(let m=0;m<12;m++)chapter(new Intl.DateTimeFormat('es',{month:'long',timeZone:'UTC'}).format(new Date(Date.UTC(2027,m,1))),guide.months[m]);const note=document.createElement('small');note.textContent='Fechas estimadas en UTC con muestreo cada seis horas e interpolación. El panorama sigue el año calendario. La revolución solar corresponde al ciclo entre retornos.';root.append(note)}catch(e){if(user?.id===account&&row?.birth_data===profile)root.textContent='No se pudo generar el panorama. Verifica tu conexión y vuelve a abrirlo.'}};el('closeYear').onclick=()=>render();load()})();
