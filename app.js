const cells=(p,play)=>{const num={};(p.clues||[]).forEach(k=>num[k.r+','+k.c]=k.n);
 return `<div class="scroll"><div class="grid" style="--s:${p.g[0].length>15?1.6:2.1}rem;grid-template-columns:repeat(${p.g[0].length},var(--s))">`+
 p.g.map((row,r)=>[...row].map((ch,c)=>ch==='.'?'<i></i>':`<div class="cell" data-r="${r}" data-c="${c}">${num[r+','+c]?`<small>${num[r+','+c]}</small>`:''}${p.type==='soup'?esc(ch):play?'<input maxlength="1" autocomplete="off" aria-label="letra">':''}</div>`).join('')).join('')+'</div></div>'};
const lists=p=>p.type==='soup'?`<ul class="words">${p.words.map(w=>`<li data-w="${esc(w)}">${esc(w)}</li>`).join('')}</ul>`
 :`<div class="two">${['Horizontales','Verticales'].map((t,d)=>`<div><h3>${t}</h3>${p.clues.filter(k=>k.d===d).map(k=>`<p><b>${k.n}.</b> ${esc(k.t)}</p>`).join('')}</div>`).join('')}</div>`;

async function home(){
 if(!me){app.innerHTML=`<div class="two" style="align-items:center"><div><h1>Crucigramas y sopas de letras para jugar en grupo</h1><p>Crea, comparte el enlace y mira quién termina primero.</p></div>
  <div class="box"><input id="nm" placeholder="Nombre (solo al registrarte)" maxlength="32"><input id="em" type="email" placeholder="Correo"><input id="pw" type="password" placeholder="Contraseña (mínimo 6)">
  <div class="row"><button id="in">${ic('user')}Iniciar sesión</button><button id="up" class="alt">${ic('plus')}Crear cuenta</button></div></div></div>`;
  const auth=fn=>async()=>{const email=$('#em').value,password=$('#pw').value;const{error}=await fn({email,password,options:{data:{name:$('#nm').value||'Jugador'}}});if(error)alert(error.message)};
  $('#in').onclick=auth(a=>sb.auth.signInWithPassword(a));$('#up').onclick=auth(a=>sb.auth.signUp(a));return}
 const l=ok(await sb.from('activities').select('id,title,puzzle,code,owner').order('created',{ascending:false}));
 app.innerHTML=`<h1>Mis actividades</h1><p class="row"><a class="btn" href="#/new/soup">${ic('search')}Nueva sopa de letras</a><a class="btn alt" href="#/new/cross">${ic('grid')}Nuevo crucigrama</a></p><div class="two">`+
 (l.map(x=>{const soup_=x.puzzle.type==='soup';return `<div class="box"><h3>${ic(soup_?'search':'grid')} ${esc(x.title)}</h3><p style="color:var(--mut)">${soup_?'Sopa de letras':'Crucigrama'}</p><p class="row"><button data-copy="p/${x.id}">${ic('link')}Copiar enlace</button><button class="alt" data-copy="c/${x.code}">${ic('team')}Invitar</button></p><p class="row"><a href="#/edit/${x.id}">${ic('edit')} Editar</a><a href="#/rank/${x.id}">${ic('trophy')} Resultados</a>${x.owner===me.id?`<a href="#" data-del="${x.id}">${ic('trash')} Eliminar</a>`:''}</p></div>`}).join('')||`<div class="box">${ic('plus')} Aún no tienes actividades. Crea la primera.</div>`)+'</div>';
 app.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(location.href.split('#')[0]+'#/'+b.dataset.copy);b.innerHTML=ic('check')+'Copiado'});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async e=>{e.preventDefault();if(confirm('¿Eliminar actividad y resultados?')){ok(await sb.from('activities').delete().eq('id',b.dataset.del));home()}})}

async function editor(type,id){
 let a=id?ok(await sb.from('activities').select().eq('id',id).single()):null;type=a?a.puzzle.type:type;let made=a&&{puzzle:a.puzzle,sol:a.solution};
 app.innerHTML=`<h1>${type==='soup'?'Sopa de letras':'Crucigrama'}</h1><div class="two"><div class="box"><label>Título<input id="t" maxlength="80"></label>
 <label>${type==='soup'?'Una palabra por línea':'Una por línea, así: PALABRA: pista'}<textarea id="w"></textarea></label>
 ${type==='soup'?'<label>Tamaño<input id="s" type="number" min="8" max="20" value="12"></label>':''}
 <label><input type="checkbox" id="lk"> ${ic('lock')} Bloquear actividad al cambiar de ventana/pestaña</label><p><span class="row"><button id="gen" class="alt">${ic('eye')}Vista previa</button><button id="save">${ic('save')}Guardar</button></span></p><p id="msg" role="status"></p></div><div id="pv" class="box"></div></div>`;
 const show=()=>$('#pv').innerHTML=made?cells(made.puzzle)+lists(made.puzzle):'La vista previa aparece aquí.';
 if(a){$('#t').value=a.title;$('#w').value=a.solution.src;$('#lk').checked=a.lock;if($('#s'))$('#s').value=a.puzzle.g.length}show();
 const gen=()=>{try{const L=parse($('#w').value);if(L.length<2||L.length>30)throw Error('Escribe de 2 a 30 palabras (2 a 20 letras)');
   if(type==='cross'&&L.some(x=>!x.h))throw Error('Cada palabra necesita su pista');
   made=type==='soup'?soup(L,Math.min(20,+$('#s').value||12)):cross(L);made.sol.src=$('#w').value;$('#msg').textContent='';show()}catch(e){made=null;$('#msg').textContent=e.message;show()}};
 $('#gen').onclick=gen;$('#w').oninput=()=>made=null;if($('#s'))$('#s').oninput=()=>made=null;
 $('#save').onclick=async()=>{if(!made)gen();if(!made)return;const row={title:$('#t').value.trim()||'Sin título',puzzle:made.puzzle,solution:made.sol,lock:$('#lk').checked};
  ok(await(id?sb.from('activities').update(row).eq('id',id):sb.from('activities').insert(row)));location.hash='#/'}}

async function play(id,name){
 const key='fz-'+id+'-'+(me?.id||'');
 const d=await rpc('play',{p_activity:id,p_name:name||'',p_attempt:localStorage.getItem(key)});
 if(!d.attempt){app.innerHTML=`<div class="box center">${ic('play')}<h1>${esc(d.title)}</h1>${d.lock?'<p>Si cambias de ventana o pestaña, la actividad se bloquea.</p>':''}<input id="n" maxlength="32" placeholder="Tu nombre"><button id="go">${ic('play')}Empezar</button></div>`;
  $('#go').onclick=()=>$('#n').value.trim()&&play(id,$('#n').value);return}
 localStorage.setItem(key,d.attempt);
 const end=t=>{cleanup();app.innerHTML=`<div class="box center">${ic(t.includes('bloqueada')?'lock':'check')}<h1>${t}</h1>${me?img(me):''}<h3>${esc(d.name)}</h3></div>`};
 if(d.blocked)return end('Actividad bloqueada');if(d.done)return end('Actividad enviada');
 const p=d.puzzle;app.innerHTML=`<div class="play"><h1>${esc(d.title)}</h1><p>${me?img(me)+' ':''}${esc(d.name)}</p><div class="two"><div class="box">${cells(p,true)}</div><div class="box">${lists(p)}</div></div><button id="send">${ic('send')}Enviar actividad</button> <span id="msg" role="status"></span></div>`;
 const found=[],area=$('.play');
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
   i.onfocus=()=>{i.select();if(!inp(+r+dir,+c+1-dir)&&!inp(+r-dir,+c-1+dir))dir=1-dir};i.onclick=()=>i.select();i.ondblclick=()=>dir=1-dir;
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

function profile(){
 if(!me)return home();let{avatar,banner}=me;
 app.innerHTML=`<div style="max-width:46rem;margin:auto"><div id="pv" class="box profile"></div><div class="box"><label>Nombre<input id="name" maxlength="32"></label><div class="two"><label>${ic('user')} Foto de perfil<input id="fa" type="file" accept="image/*"></label><label>${ic('eye')} Foto de banner<input id="fb" type="file" accept="image/*"></label></div><button id="save">${ic('save')}Guardar perfil</button> <span id="msg" role="status"></span></div></div>`;
 const show=()=>$('#pv').innerHTML=card({name:$('#name').value,avatar,banner});
 $('#name').value=me.name;$('#name').oninput=show;show();
 const load=async(file,w,h)=>{const b=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.max(w/b.width,h/b.height);c.width=w;c.height=h;
  c.getContext('2d').drawImage(b,(w-b.width*k)/2,(h-b.height*k)/2,b.width*k,b.height*k);return c.toDataURL('image/jpeg',.8)};
 $('#fa').onchange=async e=>{if(e.target.files[0]){avatar=await load(e.target.files[0],192,192);show()}};
 $('#fb').onchange=async e=>{if(e.target.files[0]){banner=await load(e.target.files[0],1200,400);show()}};
 $('#save').onclick=async()=>{const v={name:$('#name').value.trim()||'Jugador',avatar,banner};
  try{ok(await sb.from('profiles').update(v).eq('id',me.id));Object.assign(me,v);$('#msg').textContent='Perfil guardado'}catch(e){$('#msg').textContent='No se guardó: '+e.message}}}

async function route(){
 cleanup();const[,v,x]=location.hash.split('/');
 try{
  const{data:{session}}=await sb.auth.getSession();
  me=session?ok(await sb.from('profiles').select().eq('id',session.user.id).single()):null;
  $('#nav').innerHTML=me?`<a href="#/me">${img(me)} ${esc(me.name)}</a> <button id="out" class="alt">${ic('out')}Salir</button>`:`<a href="#/">${ic('user')} Entrar</a>`;
  if(me)$('#out').onclick=()=>sb.auth.signOut();
  if(v==='p')await play(x);
  else if(v==='c'&&me){await rpc('join_collab',{p_code:x});location.hash='#/'}
  else if(!me)await home();
  else if(v==='new')await editor(x);else if(v==='edit')await editor(null,x);else if(v==='rank')await rank(x);else if(v==='me')profile();else await home();
 }catch(e){app.innerHTML=`<div class="box">No se pudo completar: ${esc(e.message)}</div>`}}
addEventListener('hashchange',route);
let uid;sb.auth.onAuthStateChange((_,s)=>{const n=s?.user.id??'';if(n!==uid){uid=n;setTimeout(route)}});
