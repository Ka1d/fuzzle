const cells=(p,play)=>{const num={};(p.clues||[]).forEach(k=>num[k.r+','+k.c]=k.n);
 return `<div class="scroll"><div class="grid ${p.type}" style="--n:${p.g[0].length};--s:${p.type==='soup'?'min(2.4rem,calc((100cqw - var(--n)*4px - .5rem)/var(--n)))':'clamp(1.9rem,calc((100cqw - var(--n)*4px - .5rem)/var(--n)),2.4rem)'};grid-template-columns:repeat(var(--n),var(--s))">`+
 p.g.map((row,r)=>[...row].map((ch,c)=>ch==='.'?'<i></i>':`<div class="cell" data-r="${r}" data-c="${c}">${num[r+','+c]?`<small>${num[r+','+c]}</small>`:''}${p.type==='soup'?esc(ch):play?'<input maxlength="1" autocomplete="off" aria-label="letra">':''}</div>`).join('')).join('')+'</div></div>'};
const lists=p=>p.type==='soup'?`<ul class="words">${p.words.map(w=>`<li data-w="${esc(w)}">${esc(w)}</li>`).join('')}</ul>`
 :`<div class="two">${['Horizontales','Verticales'].map((t,d)=>`<div><h3>${t}</h3>${p.clues.filter(k=>k.d===d).map(k=>`<p><b>${k.n}.</b> ${esc(k.t)}</p>`).join('')}</div>`).join('')}</div>`;

async function home(){
 if(!me)return landing();
 const l=ok(await sb.from('activities').select('id,title,puzzle,code,owner').order('created',{ascending:false}));
 app.innerHTML=`<h1>Hola, ${esc(me.name)}</h1><p class="row"><a class="btn" href="#/new/soup">${ic('search')}Nueva sopa de letras</a><a class="btn alt" href="#/new/cross">${ic('grid')}Nuevo crucigrama</a></p><div class="two">`+
 (l.map(x=>{const soup_=x.puzzle.type==='soup';return `<div class="box"><div class="thumb" data-thumb="${x.id}"></div><h3>${ic(soup_?'search':'grid')} ${esc(x.title)}</h3><p style="color:var(--mut)">${soup_?'Sopa de letras':'Crucigrama'}</p><p class="row"><button data-copy="p/${x.id}">${ic('link')}Copiar enlace</button><button class="alt" data-copy="c/${x.code}">${ic('team')}Invitar</button></p><p class="row"><a href="#/edit/${x.id}">${ic('edit')} Editar</a><a href="#/rank/${x.id}">${ic('trophy')} Resultados</a>${x.owner===me.id?`<a href="#" data-del="${x.id}">${ic('trash')} Eliminar</a>`:''}</p></div>`}).join('')||`<div class="box">${ic('plus')} Aún no tienes actividades. Crea la primera.</div>`)+'</div>';
 l.forEach(x=>{const t=x.puzzle.theme;if(pic(t?.bg))app.querySelector(`[data-thumb="${x.id}"]`).style.backgroundImage=`url("${t.bg}")`});
 app.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(location.href.split('#')[0]+'#/'+b.dataset.copy);b.innerHTML=ic('check')+'Copiado'});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async e=>{e.preventDefault();if(confirm('¿Eliminar actividad y resultados?')){ok(await sb.from('activities').delete().eq('id',b.dataset.del));home()}})}

async function editor(type,id){
 let a=id?ok(await sb.from('activities').select().eq('id',id).single()):null;type=a?a.puzzle.type:type;let made=a&&{puzzle:a.puzzle,sol:a.solution};const th={...a?.puzzle.theme};
 app.innerHTML=`<h1>${type==='soup'?'Sopa de letras':'Crucigrama'}</h1><div class="two"><div class="box"><label>Título<input id="t" maxlength="80"></label>
 <label>${type==='soup'?'Una palabra por línea':'Una por línea, así: PALABRA: pista'}<textarea id="w"></textarea></label>
 ${type==='soup'?'<label>Tamaño<input id="s" type="number" min="8" max="20" value="12"></label>':''}
 <label><input type="checkbox" id="lk"> ${ic('lock')} Bloquear actividad al cambiar de ventana/pestaña</label><h3>Personaliza</h3><label>Instrucciones o mensaje<input id="sub" maxlength="140"></label><label>Imagen de fondo<input id="bg" type="file" accept="image/*"></label><button id="nobg" class="alt">Quitar fondo</button>
 <div class="two"><label>Color de fondo<input id="c1" type="color" value="#1c1c1e"></label><label>Color principal<input id="c2" type="color" value="#0071e3"></label><label>Casillas<select id="sh"><option value="8px">Redondeadas</option><option value="0px">Cuadradas</option><option value="50%">Circulares</option></select></label><label>Letra<select id="fo"><option value="">Del sistema</option><option value="ui-rounded, 'Comic Sans MS', sans-serif">Divertida</option><option value="Georgia, serif">Clásica</option><option value="ui-monospace, monospace">Máquina</option></select></label></div><p><span class="row"><button id="gen" class="alt">${ic('eye')}Vista previa</button><button id="save">${ic('save')}Guardar</button></span></p><p id="msg" role="status"></p></div><div id="pv" class="box"></div></div>`;
 const show=()=>{const v=$('#pv');v.className='box skin';v.innerHTML=`<div class="box"><h2>${esc($('#t').value||'Tu título')}</h2><p>${esc(th.sub)}</p></div>`+(made?`<div class="box">${cells(made.puzzle)}${lists(made.puzzle)}</div>`:'<div class="box">Pulsa «Vista previa» para ver las palabras.</div>');skin(v,th)};
 if(a){$('#t').value=a.title;$('#w').value=a.solution.src;$('#lk').checked=a.lock;if($('#s'))$('#s').value=a.puzzle.g.length}show();
 const gen=()=>{try{const L=parse($('#w').value);if(L.length<2||L.length>30)throw Error('Escribe de 2 a 30 palabras (2 a 20 letras)');
   if(type==='cross'&&L.some(x=>!x.h))throw Error('Cada palabra necesita su pista');
   made=type==='soup'?soup(L,Math.min(20,+$('#s').value||12)):cross(L);made.sol.src=$('#w').value;$('#msg').textContent='';show()}catch(e){made=null;$('#msg').textContent=e.message;show()}};
 [['sub','sub'],['c1','color'],['c2','accent'],['sh','shape'],['fo','font']].forEach(([i,k])=>{const el=$('#'+i);if(th[k]!==undefined)el.value=th[k];el.oninput=()=>{th[k]=el.value;show()}});
 $('#t').oninput=show;$('#bg').onchange=async e=>{if(e.target.files[0]){th.bg=await load(e.target.files[0],1600,900,450000);show()}};$('#nobg').onclick=()=>{delete th.bg;$('#bg').value='';show()};
 $('#gen').onclick=()=>{gen();if(made&&innerWidth<704)$('#pv').scrollIntoView({behavior:'smooth'})};$('#w').oninput=()=>made=null;if($('#s'))$('#s').oninput=()=>made=null;
 $('#save').onclick=async()=>{if(!made)gen();if(!made)return;const row={title:$('#t').value.trim()||'Sin título',puzzle:{...made.puzzle,theme:th},solution:made.sol,lock:$('#lk').checked};
  ok(await(id?sb.from('activities').update(row).eq('id',id):sb.from('activities').insert(row)));location.hash='#/'}}

async function play(id,name){
 const key='fz-'+id+'-'+(me?.id||'');
 const d=await rpc('play',{p_activity:id,p_name:name||'',p_attempt:localStorage.getItem(key)});
 if(!d.attempt){app.innerHTML=`<div class="box center">${ic('play')}<h1>${esc(d.title)}</h1>${d.lock?'<p>Si cambias de ventana o pestaña, la actividad se bloquea.</p>':''}<input id="n" maxlength="32" placeholder="Tu nombre"><button id="go">${ic('play')}Empezar</button></div>`;
  $('#go').onclick=()=>$('#n').value.trim()&&play(id,$('#n').value);return}
 localStorage.setItem(key,d.attempt);
 const end=t=>{cleanup();app.innerHTML=`<div class="box center">${ic(t.includes('bloqueada')?'lock':'check')}<h1>${t}</h1>${me?img(me):''}<h3>${esc(d.name)}</h3></div>`};
 if(d.blocked)return end('Actividad bloqueada');if(d.done)return end('Actividad enviada');
 const p=d.puzzle;app.innerHTML=`<div class="play"><div class="box"><h1>${esc(d.title)}</h1><p>${esc(p.theme?.sub)}</p>${me?img(me)+' ':''}${esc(d.name)}</div><div class="two"><div class="box">${p.type==='cross'?'<div class="clue" id="clue">Toca una casilla para ver su pista</div>':''}${cells(p,true)}</div><div class="box">${lists(p)}</div></div><button id="send">${ic('send')}Enviar actividad</button> <span id="msg" role="status"></span></div>`;
 const found=[],area=$('.play');area.classList.add('skin');skin(area,p.theme||{});
 const stop=e=>e.preventDefault();['copy','cut','contextmenu','selectstart','dragstart'].forEach(ev=>area.addEventListener(ev,e=>{if(e.target.tagName!=='INPUT'||ev!=='selectstart')stop(e)}));
 if(d.lock){const lock=()=>{rpc('block',{p_attempt:d.attempt});end('Actividad bloqueada')},vis=()=>document.hidden&&lock();
  addEventListener('blur',lock);document.addEventListener('visibilitychange',vis);cleanup=()=>{removeEventListener('blur',lock);document.removeEventListener('visibilitychange',vis);cleanup=()=>{}}}
 if(p.type==='soup'){const g=$('.grid');let from,line=[];
  const cell=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell');
  const clear=()=>line.forEach(x=>x.classList.remove('sel'));
  g.onpointerdown=e=>{from=cell(e);if(from){g.setPointerCapture(e.pointerId);line=[from];from.classList.add('sel')}};
  g.onpointermove=e=>{const to=from&&cell(e);if(!to)return;const r=+from.dataset.r,c=+from.dataset.c,y=to.dataset.r-r,x=to.dataset.c-c;
   if(y&&x&&Math.abs(y)!==Math.abs(x))return;clear();const n=Math.max(Math.abs(y),Math.abs(x));
   line=[...Array(n+1)].map((_,i)=>g.querySelector(`[data-r="${r+i*Math.sign(y)}"][data-c="${c+i*Math.sign(x)}"]`))};
  g.onpointermove=(m=>e=>{m(e);if(from)line.forEach(x=>x.classList.add('sel'))})(g.onpointermove);
  g.onpointerup=g.onpointercancel=()=>{if(!from)return;clear();let path=line,w=path.map(x=>x.textContent).join('');
   if(!p.words.includes(w)){path=[...line].reverse();w=path.map(x=>x.textContent).join('')}
   if(p.words.includes(w)&&!found.some(f=>f.w===w)){const[a,b]=path.map(x=>[+x.dataset.r,+x.dataset.c]);found.push({w,r:a[0],c:a[1],dr:b[0]-a[0],dc:b[1]-a[1],n:path.length});
    path.forEach(x=>x.classList.add('hit'));app.querySelector(`[data-w="${w}"]`).classList.add('ok')}from=null}}
 else{let dir=0;const inp=(r,c)=>app.querySelector(`.cell[data-r="${r}"][data-c="${c}"] input`);
  app.querySelectorAll('.cell input').forEach(i=>{const{r,c}=i.parentNode.dataset;
   i.onfocus=()=>{i.select();if(!inp(+r+dir,+c+1-dir)&&!inp(+r-dir,+c-1+dir))dir=1-dir};i.onclick=()=>{i.select();hint()};i.ondblclick=()=>{dir=1-dir;hint()};
   const hint=()=>{const k=p.clues.find(k=>{let y=k.r,x=k.c;if(k.d!==dir)return false;while(p.g[y]?.[x]==='#'){if(y===+r&&x===+c)return true;y+=k.d;x+=1-k.d}return false});if(k)$('#clue').textContent=`${k.n} ${k.d?'vertical':'horizontal'}: ${k.t}`};
   i.addEventListener('focus',hint);
   i.oninput=()=>{i.value=clean(i.value).slice(-1);if(i.value)inp(+r+dir,+c+1-dir)?.focus()};
   i.onkeydown=e=>{const m={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key]||(e.key==='Backspace'&&!i.value&&[-dir,dir-1]);if(m){e.preventDefault();inp(+r+m[0],+c+m[1])?.focus()}}})}
 $('#send').onclick=async()=>{const answer=p.type==='soup'?found:p.g.map((row,r)=>[...row].map((ch,c)=>ch==='.'?'.':(app.querySelector(`.cell[data-r="${r}"][data-c="${c}"] input`).value||' ')).join(''));
  if(await rpc('submit',{p_attempt:d.attempt,p_answer:answer}))end('Actividad enviada');else $('#msg').textContent='Todavía no está correcta. Revisa y vuelve a enviar.'}}

async function rank(id){
 const l=await rpc('ranking',{p_activity:id}),ids=l.map(x=>x.usr).filter(Boolean);
 const P=Object.fromEntries((ids.length?ok(await sb.from('profiles').select().in('id',ids)):[]).map(p=>[p.id,p]));let pos=0;
 app.innerHTML=`<h1>Resultados</h1><p><button id="re" class="alt">${ic('sync')}Actualizar</button></p><div class="box"><table>${l.map(x=>`<tr><td>${x.seconds!=null?['🥇','🥈','🥉'][pos]||pos+1+'.':''}${x.seconds!=null&&++pos?'':''}</td><td data-u="${x.usr||''}">${img(P[x.usr]||x)} ${esc(x.name)}</td><td>${x.seconds!=null?x.seconds+' s, enviado '+new Date(x.finished).toLocaleTimeString():x.blocked?'Bloqueado':'Jugando'}</td></tr>`).join('')||'<tr><td>Nadie ha entrado todavía.</td></tr>'}</table></div>`;
 $('#re').onclick=()=>rank(id);
 app.querySelectorAll('[data-u]').forEach(t=>t.onclick=()=>{const p=P[t.dataset.u];if(p){const g=$('#dlg');g.innerHTML=`<div class="profile">${card(p)}</div>`;g.showModal();g.onclick=()=>g.close()}})}

const load=async(file,w,h,max)=>{const b=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.max(w/b.width,h/b.height);c.width=w;c.height=h;
 c.getContext('2d').drawImage(b,(w-b.width*k)/2,(h-b.height*k)/2,b.width*k,b.height*k);let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>max&&q>.2)u=c.toDataURL('image/jpeg',q-=.1);return u};
function skin(el,t){const s=el.style;s.cssText='';if(t.accent)s.setProperty('--ac',color(t.accent));if(t.shape)s.setProperty('--r',t.shape);if(t.font)s.fontFamily=t.font;if(t.color)s.backgroundColor=color(t.color);if(pic(t.bg))s.backgroundImage=`url("${t.bg}")`}
function profile(){
 if(!me)return home();const v={name:me.name,avatar:me.avatar,banner:me.banner,color:color(me.color)};
 const draw=()=>{app.innerHTML=`<div style="max-width:46rem;margin:auto"><div class="box profile"><label class="bw">${banner(v)}<span class="chip">${ic('edit')} Imagen</span><input id="fb" class="sr" type="file" accept="image/*"></label>
 <label class="ph">${img(v)}${ic('edit')}<input id="fa" class="sr" type="file" accept="image/*" aria-label="Cambiar foto"></label><input id="name" class="name" maxlength="32" aria-label="Nombre">
 <div style="padding:1rem 2rem"><label>O usa un color de banner<input id="col" type="color" value="${v.color}"></label><button id="save">${ic('save')}Guardar perfil</button> <p id="msg" role="status"></p></div></div></div>`;
  $('#name').value=v.name;$('#name').oninput=e=>v.name=e.target.value;
  $('#fa').onchange=async e=>{if(e.target.files[0]){v.avatar=await load(e.target.files[0],384,384,59000);draw()}};
  $('#fb').onchange=async e=>{if(e.target.files[0]){v.banner=await load(e.target.files[0],1200,400,500000);draw()}};
  $('#col').onchange=e=>{v.color=e.target.value;v.banner='';draw()};
  $('#save').onclick=async()=>{v.name=v.name.trim()||'Jugador';try{ok(await sb.from('profiles').update(v).eq('id',me.id));Object.assign(me,v);await route()}catch(e){$('#msg').textContent='No se guardó: '+e.message}}};
 draw()}
function landing(){
 const mini=(t,on)=>`<div class="mini">${[...t].map((c,i)=>`<b class="${on.includes(i)?'on':''}" style="--i:${i}">${c}</b>`).join('')}</div>`;
 app.innerHTML=`<section class="hero"><h1>Fuzzle</h1><p>Crea. Comparte. Gana el más rápido.</p><div class="row"><button id="in">Iniciar sesión</button><button id="up" class="out">Registrarse</button></div></section>
 <div class="two"><div class="box tile"><h2>Sopas de letras</h2><p>Encuentra cada palabra.</p>${mini('FUZZLEQRAMTBJUEGOK',[0,1,2,3,4,5,12,13,14,15,16])}</div><div class="box tile"><h2>Crucigramas</h2><p>Cada pista cuenta.</p>${mini('RETO  A  M  MENTE ',[0,1,2,3,12,13,14,15,16])}</div></div>`;
 $('#in').onclick=()=>auth(false);$('#up').onclick=()=>auth(true)}
function auth(up){
 const d=$('#dlg');d.innerHTML=`<form class="sheet"><button type="button" class="alt x">Cerrar</button><h2>${up?'Crea tu cuenta':'Inicia sesión'}</h2>${up?'<label>Nombre<input id="nm" maxlength="32" required></label>':''}<label>Correo<input id="em" type="email" autocomplete="email" required></label><label>Contraseña<input id="pw" type="password" minlength="6" autocomplete="${up?'new':'current'}-password" required></label><button>${up?'Crear cuenta':'Entrar'}</button><p id="err" role="alert"></p></form>`;
 d.onclick=null;d.showModal();d.querySelector('.x').onclick=()=>d.close();
 d.querySelector('form').onsubmit=async e=>{e.preventDefault();const c={email:$('#em').value,password:$('#pw').value};
  const{error}=up?await sb.auth.signUp({...c,options:{data:{name:$('#nm').value}}}):await sb.auth.signInWithPassword(c);if(error)$('#err').textContent=error.message}}
const store=(k,v)=>{try{if(v!==undefined)localStorage.setItem(k,v);return localStorage.getItem(k)||''}catch{return ''}};
const prefs=()=>{const r=document.documentElement.dataset;r.theme=store('fz-theme');r.anim=store('fz-anim')};
function settings(){
 app.innerHTML=`<div style="max-width:34rem;margin:auto"><h1>Configuración</h1><div class="box"><label>Apariencia<select id="th"><option value="">Automática</option><option value="light">Clara</option><option value="dark">Oscura</option></select></label><label><input type="checkbox" id="an"> Reducir animaciones</label></div><div class="box"><label>Nueva contraseña<input id="np" type="password" minlength="6" autocomplete="new-password"></label><button id="cp">${ic('lock')}Cambiar contraseña</button><p id="msg" role="status"></p></div></div>`;
 $('#th').value=store('fz-theme');$('#an').checked=store('fz-anim')==='off';
 $('#th').onchange=e=>{store('fz-theme',e.target.value);prefs()};$('#an').onchange=e=>{store('fz-anim',e.target.checked?'off':'');prefs()};
 $('#cp').onclick=async()=>{const{error}=await sb.auth.updateUser({password:$('#np').value});$('#msg').textContent=error?error.message:'Contraseña actualizada'}}
prefs();
new MutationObserver(()=>app.querySelectorAll('h1:not([data-split])').forEach(t=>{t.dataset.split=1;t.innerHTML=t.textContent.split(' ').map((w,i)=>`<span class="wd" style="--i:${i}">${esc(w)}</span>`).join(' ')})).observe(app,{childList:true,subtree:true});

async function route(){
 cleanup();const[,v,x]=location.hash.split('/');
 try{
  const{data:{session}}=await sb.auth.getSession();
  me=session?ok(await sb.from('profiles').select().eq('id',session.user.id).single()):null;
  $('#dlg').close();
  $('#nav').innerHTML=me?`<button class="me" popovertarget="menu" aria-label="Mi cuenta">${img(me)}</button><div id="menu" popover><a href="#/me">${ic('user')}Perfil</a><a href="#/config">${ic('gear')}Configuración</a><button id="out">${ic('out')}Cerrar sesión</button></div>`:v==='p'?`<a href="#/">${ic('user')} Entrar</a>`:'';
  if(me)$('#out').onclick=async()=>{await sb.auth.signOut();location.hash='#/'};
  if(v==='p')await play(x);
  else if(v==='c'&&me){await rpc('join_collab',{p_code:x});location.hash='#/'}
  else if(!me)await home();
  else if(v==='new')await editor(x);else if(v==='edit')await editor(null,x);else if(v==='rank')await rank(x);else if(v==='me')profile();else if(v==='config')settings();else await home();
 }catch(e){app.innerHTML=`<div class="box">No se pudo completar: ${esc(e.message)}</div>`}}
addEventListener('hashchange',route);
let uid;sb.auth.onAuthStateChange((_,s)=>{const n=s?.user.id??'';if(n!==uid){uid=n;setTimeout(route)}});
