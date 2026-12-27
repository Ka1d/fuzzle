const slot=(g,k)=>{const o=[];let y=k.r,x=k.c;while(g[y]?.[x]&&g[y][x]!=='.'){o.push([y,x]);y+=k.d;x+=1-k.d}return o};
const cells=(p,play,ans)=>{const num={};(p.clues||[]).forEach(k=>num[k.r+','+k.c]=k.n);const n=p.g[0].length;
 return `<div class="scroll"><div class="grid ${p.type}" style="--n:${n};--s:min(3rem,max(${p.type==='soup'?'.8rem':'1.8rem'},calc((100cqw - 2rem)/var(--n) - 2px)));grid-template-columns:repeat(var(--n),var(--s))">`+
 p.g.map((row,r)=>[...row].map((ch,c)=>ch==='.'?'<i></i>':`<div class="cell" data-r="${r}" data-c="${c}">${num[r+','+c]?`<small>${num[r+','+c]}</small>`:''}${p.type==='soup'?esc(ch):play?'<input maxlength="1" autocomplete="off" aria-label="letra">':ans?esc(ans[r][c]):''}</div>`).join('')).join('')+'</div></div>'};
const lists=p=>p.type==='soup'?`<h3>Palabras</h3><ul class="words">${p.words.map(w=>`<li data-w="${esc(w)}">${esc(w)}</li>`).join('')}</ul>`
 :`<div class="cols">${['Horizontales','Verticales'].map((t,d)=>`<div><h3>${t}</h3>${p.clues.map((k,i)=>k.d===d?`<button class="cl" data-k="${i}"><b>${k.n}.</b><span>${esc(k.t)||'—'}</span></button>`:'').join('')}</div>`).join('')}</div>`;
const toast=m=>{const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=ic('check')+esc(m);document.body.append(t);setTimeout(()=>t.remove(),4500)};

async function home(){
 if(!me)return landing();
 const l=ok(await sb.from('activities').select('id,title,puzzle,code,owner').order('created',{ascending:false}));
 app.innerHTML=`<h1>Hola, ${esc(me.name)}</h1><p class="row"><a class="btn" href="#/new/soup">${ic('search')}Nueva sopa de letras</a><a class="btn alt" href="#/new/cross">${ic('grid')}Nuevo crucigrama</a></p><div class="two">`+
 (l.map(x=>{const soup_=x.puzzle.type==='soup';return `<div class="box"><div class="thumb" data-thumb="${x.id}"></div><h3>${ic(soup_?'search':'grid')} ${esc(x.title)}</h3><p style="color:var(--mut)">${soup_?'Sopa de letras':'Crucigrama'}</p><p class="row"><button data-copy="p/${x.id}">${ic('link')}Copiar enlace</button><button class="alt" data-copy="c/${x.code}">${ic('team')}Invitar</button></p><p class="row"><a href="#/edit/${x.id}">${ic('edit')} Editar</a><a href="#/rank/${x.id}">${ic('trophy')} Resultados</a>${x.owner===me.id?`<a href="#" data-del="${x.id}">${ic('trash')} Eliminar</a>`:''}</p></div>`}).join('')||`<div class="box">${ic('plus')} Aún no tienes actividades. Crea la primera.</div>`)+'</div>';
 l.forEach(x=>{const t=x.puzzle.theme;if(pic(t?.bg))app.querySelector(`[data-thumb="${x.id}"]`).style.backgroundImage=`url("${t.bg}")`});
 app.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{await navigator.clipboard.writeText(location.href.split('#')[0]+'#/'+b.dataset.copy);b.innerHTML=ic('check')+'Copiado'});
 app.querySelectorAll('[data-del]').forEach(b=>b.onclick=async e=>{e.preventDefault();if(confirm('¿Eliminar actividad y resultados?')){ok(await sb.from('activities').delete().eq('id',b.dataset.del));home()}})}

async function editor(type,id){
 const x=id?ok(await sb.from('activities').select().eq('id',id).single()):null;type=x?x.puzzle.type:type;
 let moving=false,drag;let made=x&&{puzzle:x.puzzle,sol:x.solution},show_=true,sel=-1,timer;const th={...x?.puzzle.theme},cr=type==='cross';
 const L=x?x.solution.src.split('\n').filter(l=>l.trim()).map(l=>{const[w,...h]=l.split(':');return{w:w.trim(),h:h.join(':').trim()}}):[{w:'',h:''},{w:'',h:''},{w:'',h:''}];
 const src=()=>L.filter(l=>l.w.trim()).map(l=>l.w+': '+l.h.replace(/\n/g,' ')).join('\n');
 app.innerHTML=`<div class="bar"><input id="t" maxlength="80" placeholder="Título de la actividad" aria-label="Título"><label class="lk"><input type="checkbox" id="lk"> ${ic('lock')} Bloquear al cambiar de ventana</label><button id="save">${ic('save')}Guardar</button></div>
 <div class="edit"><div><div class="box"><h3>${cr?'Palabras y definiciones':'Palabras'}</h3><div id="rows"></div><div class="row"><button id="add">${ic('plus')}Añadir palabra</button><button id="imp" class="alt">Importar una lista</button><span id="count"></span></div></div>
 <details class="box"><summary>Personalizar</summary><label>Instrucciones<input id="sub" maxlength="140"></label><label>Imagen de fondo<input id="bg" type="file" accept="image/*"></label><div id="adj"><div class="row"><button id="move" class="alt">Acomodar imagen</button><button id="nobg" class="ghost">Quitar fondo</button></div><label>Acercar<input id="zoom" type="range" min="1" max="3" step="0.05" value="1"></label></div><div class="two"><label>Color de fondo<input id="c1" type="color" value="#faf8f4"></label><label>Color principal<input id="c2" type="color" value="#3e7a50"></label><label>Casillas<select id="sh"><option value="0px">Cuadradas</option><option value="8px">Redondeadas</option><option value="50%">Circulares</option></select></label><label>Letra<select id="fo"><option value="">Del sistema</option><option value="ui-rounded, 'Comic Sans MS', sans-serif">Divertida</option><option value="Georgia, serif">Clásica</option><option value="ui-monospace, monospace">Máquina</option></select></label></div><button id="reset" class="ghost">${ic('sync')}Restablecer diseño</button></details></div>
 <div class="side"><div class="row"><span class="live">Vista previa en tiempo real</span>${cr?'<button id="eye" class="ghost">Ocultar respuestas</button>':''}<button id="regen" class="ghost">${ic('sync')}Regenerar cuadrícula</button></div><p id="msg" role="status"></p><div id="pv" class="box"></div></div></div>`;
 const show=()=>{const v=$('#pv');v.className='box skin'+(moving?' moving':'');$('#adj').hidden=!th.bg;v.innerHTML=(th.sub?`<p>${esc(th.sub)}</p>`:'')+(made?cells(made.puzzle,false,show_&&cr&&made.sol.g)+lists(made.puzzle):'<p>Escribe al menos dos palabras.</p>');skin(v,th);
  const w=sel>=0&&L[sel]&&clean(L[sel].w);if(made&&cr&&w){const k=made.puzzle.clues.find(k=>slot(made.sol.g,k).map(([r,c])=>made.sol.g[r][c]).join('')===w);if(k)slot(made.sol.g,k).forEach(([r,c])=>v.querySelector(`[data-r="${r}"][data-c="${c}"]`).classList.add('mark'))}};
 const gen=()=>{let err;made=null;const P=parse(src());
  if(P.length>30)err=Error('Máximo 30 palabras');else if(P.length>1)for(let i=0;i<30&&!made;i++)try{const l=i||sel<-1?[...P].sort(()=>Math.random()-.5):P;made=cr?cross(l):soup(l,12);made.sol.src=src()}catch(e){err=e}
  $('#msg').textContent=made?'':err?.message||'';show()};
 const later=()=>{clearTimeout(timer);timer=setTimeout(gen,500)};
 const rows=()=>{$('#count').textContent=L.length+' palabras';$('#rows').innerHTML=L.map((l,i)=>`<div class="wr ${cr?'':'one'}" data-i="${i}"><b>${i+1}</b><input data-k="w" maxlength="30" placeholder="Palabra" value="${esc(l.w)}">${cr?`<input data-k="h" maxlength="200" placeholder="Definición" value="${esc(l.h)}">`:''}<button class="ghost" aria-label="Quitar">×</button></div>`).join('')};
 $('#rows').oninput=e=>{const i=+e.target.closest('.wr').dataset.i;L[i][e.target.dataset.k]=e.target.value;sel=i;later()};
 $('#rows').onfocusin=e=>{const r=e.target.closest('.wr');if(r&&e.target.tagName==='INPUT'){sel=+r.dataset.i;show()}};
 $('#rows').onclick=e=>{if(e.target.tagName==='BUTTON'){L.splice(+e.target.closest('.wr').dataset.i,1);sel=-1;rows();gen()}};
 $('#add').onclick=()=>{L.push({w:'',h:''});rows();$('#rows').lastChild.querySelector('input').focus()};
 $('#imp').onclick=()=>{const d=$('#dlg');d.onclick=null;d.innerHTML=`<div class="sheet"><h3>Importar lista</h3><p>Una por línea: PALABRA: definición</p><textarea id="ta"></textarea><button id="yes">Importar</button> <button id="no" class="alt">Cancelar</button></div>`;d.showModal();$('#no').onclick=()=>d.close();
  $('#yes').onclick=()=>{const n=$('#ta').value.split('\n').filter(l=>l.trim()).map(l=>{const[w,...h]=l.split(':');return{w:w.trim(),h:h.join(':').trim()}});L.splice(0,L.length,...L.filter(l=>l.w),...n);d.close();rows();gen()}};
 $('#regen').onclick=()=>{sel=-2;gen();sel=-1};if(cr)$('#eye').onclick=e=>{show_=!show_;e.target.textContent=show_?'Ocultar respuestas':'Ver respuestas';show()};
 $('#t').value=x?.title||'';$('#lk').checked=!!x?.lock;
 [['sub','sub'],['c1','color'],['c2','accent'],['sh','shape'],['fo','font']].forEach(([i,k])=>{const el=$('#'+i);if(th[k]!==undefined)el.value=th[k];el.oninput=()=>{th[k]=el.value;show()}});
 $('#bg').onchange=async e=>{if(e.target.files[0]){const f=e.target.files[0],b=await createImageBitmap(f),k=Math.min(1,1600/Math.max(b.width,b.height));th.bg=await load(f,Math.round(b.width*k),Math.round(b.height*k),450000);th.x=th.y=50;th.zoom=$('#zoom').value=1;show()}};$('#zoom').value=th.zoom||1;$('#zoom').oninput=e=>{th.zoom=+e.target.value;bgl($('#pv'),th)};
 $('#move').onclick=e=>{moving=!moving;e.target.textContent=moving?'Listo':'Acomodar imagen';show();if(moving)$('#pv').scrollIntoView({behavior:'smooth',block:'nearest'})};
 const pv=$('#pv'),cl=v=>Math.max(0,Math.min(100,v));
 pv.onpointerdown=e=>{if(!moving)return;pv.setPointerCapture(e.pointerId);drag={px:e.clientX,py:e.clientY,x:th.x??50,y:th.y??50}};
 pv.onpointermove=e=>{if(!drag)return;th.x=cl(drag.x-(e.clientX-drag.px)/pv.clientWidth*100);th.y=cl(drag.y-(e.clientY-drag.py)/pv.clientHeight*100);bgl(pv,th)};
 pv.onpointerup=pv.onpointercancel=()=>drag=null;
 $('#reset').onclick=()=>{['bg','x','y','zoom','color','accent','shape','font'].forEach(k=>delete th[k]);moving=false;$('#move').textContent='Acomodar imagen';$('#bg').value='';$('#zoom').value=1;
  [['c1','#faf8f4'],['c2','#3e7a50'],['sh','0px'],['fo','']].forEach(([i,v])=>{$('#'+i).value=v;$('#'+i).dispatchEvent(new Event('change'))});show();toast('Diseño restablecido')};
 $('#nobg').onclick=()=>{moving=false;$('#move').textContent='Acomodar imagen';delete th.bg;$('#bg').value='';show()};
 $('#save').onclick=async()=>{clearTimeout(timer);if(!made||made.sol.src!==src())gen();if(!made)return toast($('#msg').textContent||'Faltan palabras');
  if(cr&&parse(src()).some(l=>!l.h))return toast('Cada palabra necesita su definición');
  const row={title:$('#t').value.trim()||'Sin título',puzzle:{...made.puzzle,theme:th},solution:made.sol,lock:$('#lk').checked};
  try{ok(await(id?sb.from('activities').update(row).eq('id',id):sb.from('activities').insert(row)));location.hash='#/'}catch(e){toast(e.message)}};
 rows();show()}

async function play(id,name){
 const key='fz-'+id+'-'+(me?.id||'');
 const d=await rpc('play',{p_activity:id,p_name:name||'',p_attempt:localStorage.getItem(key)});
 if(!d.attempt){app.innerHTML=`<div class="box center">${ic('play')}<h1>${esc(d.title)}</h1>${d.lock?'<p>Si cambias de ventana o pestaña, la actividad se bloquea.</p>':''}<input id="n" maxlength="32" placeholder="Tu nombre"><button id="go">${ic('play')}Empezar</button></div>`;
  $('#go').onclick=()=>$('#n').value.trim()&&play(id,$('#n').value);return}
 localStorage.setItem(key,d.attempt);
 const end=t=>{cleanup();app.innerHTML=`<div class="box center">${ic(t.includes('bloqueada')?'lock':'check')}<h1>${t}</h1>${me?img(me):''}<h3>${esc(d.name)}</h3></div>`};
 if(d.blocked){end('Actividad bloqueada');app.firstChild.insertAdjacentHTML('beforeend','<button id="retry">Ya me desbloquearon</button>');$('#retry').onclick=()=>play(id);return}if(d.done)return end('Actividad enviada');
 const p=d.puzzle;app.innerHTML=`<div class="play"><h1>${esc(d.title)}</h1><p>${me?img(me)+' ':''}${esc(d.name)} ${esc(p.theme?.sub)}</p><div class="game"><div class="tools"><button id="copy" class="ghost">${ic('link')}Enlace</button><button id="zero" class="ghost">Empezar de cero</button><button id="send">${ic('send')}Enviar actividad</button></div>
 <div class="body"><div>${p.type==='cross'?'<div class="clue" id="clue">Toca una casilla</div>':''}${cells(p,true)}</div><div class="panel">${lists(p)}</div></div></div><p id="msg" role="status"></p></div>`;
 const found=[],area=$('.play');$('.game').classList.add('skin');skin($('.game'),p.theme||{});
 $('#copy').onclick=()=>{navigator.clipboard.writeText(location.href);toast('Enlace copiado')};$('#zero').onclick=()=>play(id);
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
    path.forEach(x=>x.classList.add('hit'));app.querySelector(`[data-w="${w}"]`).classList.add('ok');if(found.length===p.words.length){toast('Encontraste todas. ¡Envíala!');$('#send').classList.add('ready')}}from=null}}
 else{let dir=0,cur;const at=(r,c)=>app.querySelector(`.cell[data-r="${r}"][data-c="${c}"]`),inp=(r,c)=>at(r,c)?.querySelector('input');
  const slots=p.clues.map(k=>slot(p.g,k)),done=new Set(),tip=document.createElement('span');tip.className='tip';$('.grid').append(tip);
  const has=(i,r,c)=>slots[i].some(([y,x])=>y===r&&x===c);
  const paint=()=>{const[r,c]=cur;let i=p.clues.findIndex((k,i)=>k.d===dir&&has(i,r,c));if(i<0){dir=1-dir;i=p.clues.findIndex((k,i)=>k.d===dir&&has(i,r,c))}
   app.querySelectorAll('.on,.cur').forEach(e=>e.classList.remove('on','cur'));slots[i].forEach(([y,x])=>at(y,x).classList.add('on'));at(r,c).classList.add('cur');
   const li=app.querySelector(`[data-k="${i}"]`);li.classList.add('on');const k=p.clues[i];$('#clue').textContent=`${k.n}. ${k.t}`;tip.textContent=k.t;const first=at(k.r,k.c);tip.style.left=first.offsetLeft+'px';tip.style.top=first.offsetTop+'px'};
  const check=async(r,c)=>{for(const[i,k]of p.clues.entries()){if(done.has(i)||!has(i,r,c))continue;const w=slots[i].map(([y,x])=>inp(y,x).value).join('');if(w.length<slots[i].length)continue;
    if(await rpc('check_word',{p_attempt:d.attempt,p_r:k.r,p_c:k.c,p_d:k.d,p_word:w}).catch(()=>false)){done.add(i);slots[i].forEach(([y,x])=>{at(y,x).classList.add('ok');inp(y,x).readOnly=true});app.querySelector(`[data-k="${i}"]`).classList.add('ok');
     if(done.size===slots.length){toast('Todas las respuestas están puestas. ¡Envíala!');$('#send').classList.add('ready')}}}};
  app.querySelectorAll('.cell input').forEach(i=>{const r=+i.parentNode.dataset.r,c=+i.parentNode.dataset.c;
   i.onfocus=()=>{cur=[r,c];i.select();paint()};i.onpointerdown=()=>{if(document.activeElement===i){dir=1-dir;paint()}};i.onclick=()=>i.select();
   i.oninput=()=>{i.value=clean(i.value).slice(-1);if(i.value){check(r,c);inp(r+dir,c+1-dir)?.focus()}};
   i.onkeydown=e=>{const m={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key]||(e.key==='Backspace'&&!i.value&&[-dir,dir-1]);if(m){e.preventDefault();inp(r+m[0],c+m[1])?.focus()}}});
  app.querySelectorAll('.cl').forEach(b=>b.onclick=()=>{const i=+b.dataset.k;dir=p.clues[i].d;const[y,x]=slots[i].find(([y,x])=>!inp(y,x).value)||slots[i][0];inp(y,x).focus();cur=[y,x];paint()})}
 $('#send').onclick=async()=>{const answer=p.type==='soup'?found:p.g.map((row,r)=>[...row].map((ch,c)=>ch==='.'?'.':(app.querySelector(`.cell[data-r="${r}"][data-c="${c}"] input`).value||' ')).join(''));
  if(await rpc('submit',{p_attempt:d.attempt,p_answer:answer}))end('Actividad enviada');else $('#msg').textContent='Todavía no está correcta. Revisa y vuelve a enviar.'}}

async function rank(id){
 const l=await rpc('ranking',{p_activity:id}),ids=l.map(x=>x.usr).filter(Boolean);
 const P=Object.fromEntries((ids.length?ok(await sb.from('profiles').select().in('id',ids)):[]).map(p=>[p.id,p]));let pos=0;
 app.innerHTML=`<h1>Resultados</h1><p><span class="row"><button id="re" class="alt">${ic('sync')}Actualizar</button><button id="wipe" class="ghost">${ic('trash')}Limpiar lista</button></span></p><div class="box"><table>${l.map(x=>`<tr><td>${x.seconds!=null?['🥇','🥈','🥉'][pos]||pos+1+'.':''}${x.seconds!=null&&++pos?'':''}</td><td data-u="${x.usr||''}">${img(P[x.usr]||x)} ${esc(x.name)}</td><td>${x.seconds!=null?x.seconds+' s, enviado '+new Date(x.finished).toLocaleTimeString():x.blocked?'Bloqueado':'Jugando'}</td><td>${x.blocked?`<button data-a="unblock" data-p="${x.pid}">Desbloquear</button> `:''}<button class="ghost" data-a="delete" data-p="${x.pid}" aria-label="Quitar">${ic('trash')}</button></td></tr>`).join('')||'<tr><td>Nadie ha entrado todavía.</td></tr>'}</table></div>`;
 $('#re').onclick=()=>rank(id);
 const act=async(pid,action)=>{try{await rpc('manage',{p_activity:id,p_pid:pid,p_action:action});rank(id)}catch(e){toast(e.message)}};
 app.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.p,b.dataset.a));$('#wipe').onclick=()=>confirm('¿Borrar toda la lista de resultados?')&&act(null,'delete');
 app.querySelectorAll('[data-u]').forEach(t=>t.onclick=()=>{const p=P[t.dataset.u];if(p){const g=$('#dlg');g.innerHTML=`<div class="profile">${card(p)}</div>`;g.showModal();g.onclick=()=>g.close()}})}

const load=async(file,w,h,max)=>{const b=await createImageBitmap(file),c=document.createElement('canvas'),k=Math.max(w/b.width,h/b.height);c.width=w;c.height=h;
 c.getContext('2d').drawImage(b,(w-b.width*k)/2,(h-b.height*k)/2,b.width*k,b.height*k);let q=.85,u=c.toDataURL('image/jpeg',q);while(u.length>max&&q>.2)u=c.toDataURL('image/jpeg',q-=.1);return u};
function skin(el,t){const s=el.style;s.cssText='';if(t.accent)s.setProperty('--ac',color(t.accent));if(t.shape)s.setProperty('--r',t.shape);if(t.font)s.fontFamily=t.font;if(t.color)s.backgroundColor=color(t.color);bgl(el,t)}
function bgl(el,t){el.querySelector(':scope>.bgl')?.remove();if(!pic(t.bg))return;const w=document.createElement('div'),i=document.createElement('i'),pos=`${+(t.x??50)}% ${+(t.y??50)}%`;w.className='bgl';i.style.backgroundImage=`url("${t.bg}")`;i.style.backgroundPosition=i.style.transformOrigin=pos;i.style.transform=`scale(${+t.zoom||1})`;w.append(i);el.prepend(w)}
function profile(){
 if(!me)return home();const v={name:me.name,avatar:me.avatar,banner:me.banner,color:color(me.color)};
 const draw=()=>{app.innerHTML=`<div style="max-width:46rem;margin:auto"><div class="box profile"><label class="bw">${banner(v)}<span class="chip">${ic('edit')} Imagen</span><input id="fb" class="sr" type="file" accept="image/*"></label>
 <label class="ph">${img(v)}${ic('edit')}<input id="fa" class="sr" type="file" accept="image/*" aria-label="Cambiar foto"></label><input id="name" class="name" maxlength="32" aria-label="Nombre">
 <div style="padding:1rem 2rem">${pic(v.banner)?'<button id="nb" class="alt">Quitar imagen del banner</button> ':`<label>Color del banner<input id="col" type="color" value="${v.color}"></label>`}<button id="save">${ic('save')}Guardar perfil</button> <p id="msg" role="status"></p></div></div></div>`;
  $('#name').value=v.name;$('#name').oninput=e=>v.name=e.target.value;
  $('#fa').onchange=async e=>{if(e.target.files[0]){v.avatar=await load(e.target.files[0],384,384,59000);draw()}};
  $('#fb').onchange=async e=>{if(e.target.files[0]){v.banner=await load(e.target.files[0],1200,400,500000);draw()}};
  if($('#col'))$('#col').onchange=e=>{v.color=e.target.value;draw()};if($('#nb'))$('#nb').onclick=()=>{v.banner='';draw()};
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
 app.innerHTML=`<div style="max-width:34rem;margin:auto"><h1>Configuración</h1><div class="box"><label>Apariencia<select id="th"><option value="">Clara</option><option value="dark">Oscura</option><option value="auto">Automática</option></select></label><label><input type="checkbox" id="an"> Reducir animaciones</label></div><div class="box"><label>Nueva contraseña<input id="np" type="password" minlength="6" autocomplete="new-password"></label><button id="cp">${ic('lock')}Cambiar contraseña</button><p id="msg" role="status"></p></div></div>`;
 $('#th').value=store('fz-theme');$('#an').checked=store('fz-anim')==='off';
 $('#th').onchange=e=>{store('fz-theme',e.target.value);prefs()};$('#an').onchange=e=>{store('fz-anim',e.target.checked?'off':'');prefs()};
 $('#cp').onclick=async()=>{const{error}=await sb.auth.updateUser({password:$('#np').value});$('#msg').textContent=error?error.message:'Contraseña actualizada'}}
function dropdown(s){s.dataset.dd=1;s.hidden=true;const b=document.createElement('button'),m=document.createElement('div');b.type='button';b.className='dd';m.className='ddm';m.popover='auto';s.after(b,m);
 const label=()=>b.textContent=s.options[s.selectedIndex]?.text||'';label();s.addEventListener('change',label);
 b.onclick=e=>{e.preventDefault();m.innerHTML='';[...s.options].forEach(o=>{const i=document.createElement('button');i.type='button';i.textContent=o.text;i.className=o.selected?'sel_':'';i.onclick=e=>{e.preventDefault();s.value=o.value;label();m.hidePopover();s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'))};m.append(i)});
  m.showPopover();const r=b.getBoundingClientRect();m.style.width=r.width+'px';m.style.left=r.left+'px';m.style.top=(r.bottom+m.offsetHeight+8>innerHeight?r.top-m.offsetHeight-6:r.bottom+6)+'px';m.querySelector('.sel_')?.focus()};
 m.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();const f=document.activeElement;(e.key==='ArrowDown'?f.nextSibling:f.previousSibling)?.focus()}}}
const SW=['#faf8f4','#ffffff','#1f1d1a','#3e7a50','#7f5789','#c99a30','#0071e3','#5865f2','#af52de','#ff375f','#ff9f0a','#fadd4f','#30d158','#64d2ff','#ffd1dc','#cdeac0','#cfe0ff','#3b2f4a'];
const hsl=(h,l)=>'#'+[0,8,4].map(n=>{const k=(n+h/30)%12,c=l/100-.7*Math.min(l/100,1-l/100)*Math.max(-1,Math.min(k-3,9-k,1));return Math.round(c*255).toString(16).padStart(2,'0')}).join('');
function picker(s){s.dataset.cp=1;s.hidden=true;const b=document.createElement('button'),m=document.createElement('div');b.type='button';b.className='dd';m.className='ddm cp';m.popover='auto';s.after(b,m);let dirty;
 const label=()=>{b.innerHTML=`<span><i class="dot" style="background:${color(s.value)}"></i>${color(s.value).toUpperCase()}</span>`};label();s.addEventListener('change',label);
 m.innerHTML=`<div class="sw">${SW.map(c=>`<button type="button" style="background:${c}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div><label>Tono<input type="range" class="hue" max="360" value="140"></label><label>Luz<input type="range" class="lum" min="5" max="97" value="45"></label><input class="hex" maxlength="7" aria-label="Código de color">`;
 const set=c=>{s.value=c;dirty=true;label();m.querySelector('.hex').value=c;s.dispatchEvent(new Event('input'))},done=()=>{if(dirty){dirty=false;s.dispatchEvent(new Event('change'))}};
 m.querySelector('.sw').onclick=e=>{const c=e.target.dataset.c;if(c){e.preventDefault();set(c);m.hidePopover()}};
 m.querySelectorAll('[type=range]').forEach(r=>r.oninput=e=>{e.stopPropagation();set(hsl(+m.querySelector('.hue').value,+m.querySelector('.lum').value))});
 m.querySelector('.hex').oninput=e=>{e.stopPropagation();if(/^#[0-9a-f]{6}$/i.test(e.target.value))set(e.target.value.toLowerCase())};
 m.addEventListener('toggle',e=>{if(e.newState==='closed')done()});
 b.onclick=e=>{e.preventDefault();m.querySelector('.hex').value=s.value;m.showPopover();const r=b.getBoundingClientRect();m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';m.style.top=Math.max(8,Math.min(r.bottom+6,innerHeight-m.offsetHeight-8))+'px'}}
new MutationObserver(()=>{app.querySelectorAll('select:not([data-dd])').forEach(dropdown);app.querySelectorAll('input[type=color]:not([data-cp])').forEach(picker)}).observe(app,{childList:true,subtree:true});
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
