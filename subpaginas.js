const rutasDeportes = Object.fromEntries(Object.entries(deportes).map(([id, sport]) => [id,sport.nombre]));
const filtros = ['Resultados','Próximos'];
const formatDate = new Intl.DateTimeFormat('es-BO',{dateStyle:'long',timeZone:'UTC'});
const dateKey = new Intl.DateTimeFormat('sv-SE',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/La_Paz'});
const fecha = value => value ? formatDate.format(new Date(value+'T12:00:00Z')) : '';
const hx = (id, key) => '#' + id + (key ? '/' + key : '');
const cta = (url,label) => '<a class="boton" href="' + url + '">' + label + '</a>';
const title = (heading,subtitle='') => '<header class="titulo-vista"><h1>'+heading+'</h1>' + (subtitle ? '<p>'+subtitle+'</p>' : '') + '</header>';
const panel = (heading,content,classes='') => '<section class="panel '+classes+'"><h2>'+heading+'</h2>'+content+'</section>';
const ficha = (heading,content) => '<article class="ficha"><h3>'+heading+'</h3><p>'+content+'</p></article>';
const external = (url,label) => '<a class="fuente" href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+'</a>';

function escapeText(value) {
  const chars = {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'};
  return String(value).replace(/[&<>"']/g, character => chars[character]);
}
function clubKey(value) {
  return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
}
function crest(name) {
  const key=clubKey(name);
  if (Object.hasOwn(escudos,key)) {
    return '<img class="escudo-equipo" src="imagenes/escudos/'+key+'.webp" width="36" height="36" alt="" loading="lazy" decoding="async">';
  }
  const initials=name.split(/\s+/).slice(0,3).map(word=>word[0]).join('').toUpperCase();
  return '<span class="escudo-equipo iniciales" aria-hidden="true">'+escapeText(initials)+'</span>';
}
const relatedClubIds = new Map(Object.entries(clubes).map(([id,item])=>[clubKey(item[0]),id]));
relatedClubIds.set('olympic','olympic');
const identity = (item,date=item.fecha) => [item.torneo,date,...item.equipos.map(clubKey)].join('|');
const curatedMatches = new Set(Object.values(partidos).map(item=>identity(item)));
const archiveDateOverrides = new Set([identity(partidos['fantasmas-muriel'],'2026-09-19')]);
for (const [id,item] of Object.entries(temporadas)) {
  if (curatedMatches.has(identity(item)) || archiveDateOverrides.has(identity(item))) continue;
  const keys=item.equipos.map(name=>relatedClubIds.get(clubKey(name))).filter(Boolean);
  partidos[id]={...item,clubes:keys};
}
function estado(key,fallback) {
  try { return JSON.parse(localStorage.getItem('kancha-'+key)) ?? fallback; } catch { return fallback; }
}
function guardar(key,value) {
  try { localStorage.setItem('kancha-'+key,JSON.stringify(value)); } catch {}
}
function fuente(id) {
  const [nombre,url] = fuentes[id];
  return '<p class="nota-vista">Fuente · '+external(url,nombre)+'</p>';
}
function foto(nombre, alt='', priority=false) {
  const attributes = ' alt="'+escapeText(alt)+'" decoding="async"' + (priority ? ' fetchpriority="high"' : ' loading="lazy"');
  if (['basquet-cancha','futbol-cancha','multideporte'].includes(nombre)) {
    return '<img src="imagenes/'+nombre+'-480.webp" srcset="imagenes/'+nombre+'-480.webp 480w, imagenes/'
      +nombre+'-960.webp 960w" sizes="(min-width: 950px) 42vw, (min-width: 680px) 65vw, 100vw"'+attributes+'>';
  }
  return '<img src="imagenes/'+nombre+'.png"'+attributes+'>';
}
function menuDeportes(active) {
  return '<nav class="categorias selector-deportes" aria-label="Disciplinas">'
    + Object.entries(deportes).map(([key,item]) => '<a href="#'+key+'"'
      +(key===active ? ' aria-current="page"' : '')+'>'+item.nombre+'</a>').join('')+'</nav>';
}
function storiesFor(key, omit='') {
  return Object.entries(noticias).filter(([id,item]) => id!==omit && (!key || item.dep===key))
    .sort(([,a],[,b]) => (b.fecha||'').localeCompare(a.fecha||''));
}
function storyCards(entries) {
  return entries.map(([id,item]) => '<article class="articulo-card"><a href="'+hx('noticia',id)+'">'
    +imagenNoticia(id,item)+'<div><p>'+deportes[item.dep].nombre+(item.fecha?' · '+fecha(item.fecha):'')
    +'</p><h3>'+item.titulo+'</h3><span>Leer noticia</span></div></a></article>').join('');
}
function imagenNoticia(id,item,priority=false) {
  const photo=fotosNoticias[id];
  if (photo) {
    return '<img class="foto-editorial" src="imagenes/noticias/'+id+'.webp" alt="'+escapeText(photo.alt)
      +'" decoding="async" '+(priority?'fetchpriority="high"':'loading="lazy"')+'>';
  }
  const match=partidos[item.partido];
  const teams=match?.equipos || item.clubes.map(club=>clubes[club][0]);
  return '<div class="grafica-noticia"><div class="grafica-equipos">'+teams.map(name=>crest(name)).join('')
    +'</div><strong>'+escapeText(match?.marcador || deportes[item.dep].nombre)+'</strong></div>';
}
function matchStatus(item) {
  if (item.estado) return item.estado;
  if (item.marcador) return 'Finalizado';
  if (!item.fecha) return 'Fecha por confirmar';
  return item.fecha>=dateKey.format(new Date()) ? 'Programado' : 'Resultado pendiente de verificar';
}
function matchList(entries, empty='Todavía no hay partidos verificados para mostrar.') {
  return entries.length ? '<div class="lista-encuentros">'+entries.map(([id,item]) =>
    '<a class="encuentro con-escudos" href="'+hx('partido',id)+'"><span class="encuentro-equipo">'+crest(item.equipos[0])+'<span>'+escapeText(item.equipos[0])+'</span></span>'
      +'<strong>'+escapeText(item.marcador || (matchStatus(item)==='Programado' ? item.hora||'Por confirmar' : item.estado||'Pendiente'))
      +(item.penales?'<small>Pen. '+escapeText(item.penales)+'</small>':'')
      +'</strong><span class="encuentro-equipo">'+crest(item.equipos[1])+'<span>'+escapeText(item.equipos[1])+'</span></span>'
      +'<small>'+[fecha(item.fecha),item.fase,item.edicion].filter(Boolean).map(escapeText).join(' · ')+'</small></a>'
    ).join('')+'</div>' : '<p class="estado-vacio">'+empty+'</p>';
}
function matchEntries(filter) {
  return Object.entries(partidos).filter(([,item]) => filter(item))
    .sort(([,a],[,b]) => b.fecha.localeCompare(a.fecha));
}
function agenda(key, tab) {
  const when = dateKey.format(new Date());
  const results = tab==='Resultados';
  return matchList(matchEntries(item=>item.dep===key && (results ? item.marcador : matchStatus(item)==='Programado' && item.fecha>=when)).slice(0,8),
    results ? 'Todavía no hay resultados verificados.' : 'No hay próximos partidos verificados. Puedes consultar los resultados del archivo.');
}
const fechaAgenda = new Intl.DateTimeFormat('es-BO',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'});
function agendaLocal() {
  const today=dateKey.format(new Date());
  const end=new Date(today+'T00:00:00Z');
  end.setUTCDate(end.getUTCDate()+7);
  return '<section class="agenda-local"><h2>Esta semana en Cochabamba</h2>'
    +'<p class="agenda-fechas">Hoy y los próximos 7 días · Hora de Bolivia</p>'
    +'<div class="categorias" role="group" aria-label="Filtrar agenda de Cochabamba">'
    +[['','Todos'],...Object.entries(rutasDeportes)].map(([key,name])=>'<button type="button" data-local="'+key
      +'" aria-pressed="'+(!key)+'" aria-controls="agenda-local-partidos">'+name+'</button>').join('')
    +'</div><div id="agenda-local-partidos" data-desde="'+today+'" data-hasta="'+end.toISOString().slice(0,10)
    +'" aria-live="polite">'+agendaLocalPartidos(today,end.toISOString().slice(0,10),'')+'</div></section>';
}
function agendaLocalPartidos(start,end,key) {
  const entries=matchEntries(item=>item.fecha>=start && item.fecha<=end && matchStatus(item)==='Programado'
    && /cochabamba|f[eé]lix capriles|grover su[aá]rez|jos[eé] villaz[oó]n/i.test(item.sede||'') && (!key||item.dep===key))
    .sort(([,a],[,b])=>(a.fecha+(a.hora||'99')).localeCompare(b.fecha+(b.hora||'99')));
  if (!entries.length) {
    return '<p class="agenda-vacia">No hay encuentros locales confirmados para '+(key?deportes[key].nombre.toLowerCase():'estas fechas')+'.</p>'
      +cta(key?'#'+key:'#futbol','Consultar partidos');
  }
  return '<ul class="agenda-tarjetas">'+entries.map(([id,item])=>'<li><a href="'+hx('partido',id)+'">'
    +'<div class="agenda-dia"><time datetime="'+item.fecha+'">'+fechaAgenda.format(new Date(item.fecha+'T12:00:00Z'))
    +'</time><strong>'+escapeText(item.hora||'Hora por confirmar')+'</strong></div>'
    +'<div class="agenda-duelo"><span>'+crest(item.equipos[0])+crest(item.equipos[1])+'</span><strong>'
    +item.equipos.map(escapeText).join(' vs. ')+'</strong></div><span class="agenda-sede">'+escapeText(item.sede)+'</span>'
    +'<span class="agenda-detalle">Ver partido</span></a></li>').join('')+'</ul>';
}
function listClubs(keys) {
  return '<ul class="clubes-lista">'+keys.map(id=>'<li><a class="club-fila" href="'+hx('equipo',id)+'">'+crest(clubes[id][0])+'<span><strong>'+clubes[id][0]
    +'</strong><small>'+clubes[id][2]+'</small></span></a></li>').join('')+'</ul>';
}
function listaCompeticiones(keys=Object.keys(torneos)) {
  return keys.map(id=>{
    const item=torneos[id];
    return '<a class="competicion-fila" href="'+hx('campeonato',id)+'">'
      +(item.imagen ? foto(item.imagen) : '<span class="insignia" aria-hidden="true">'+deportes[item.dep].nombre.slice(0,1)+'</span>')
      +'<span>'+item.nombre+' <small>'+item.temporada+'</small></span></a>';
  }).join('');
}
function columnas(main,aside) {
  return '<div class="columnas-vista"><div class="columna-vista">'+main+'</div><aside class="columna-vista">'+aside+'</aside></div>';
}

function paginaDeporte(key) {
  const sport=deportes[key];
  return title(sport.nombre.toUpperCase(),sport.liga)+menuDeportes(key)+columnas(
    panel('Partidos', '<div class="categorias" role="group" aria-label="Filtrar partidos">'
      +filtros.map((name,i)=>'<button type="button" data-agenda="'+name+'" data-sport="'+key+'" aria-pressed="'+(!i)+'">'+name+'</button>').join('')
      +'</div><div id="agenda" aria-live="polite">'+agenda(key,'Resultados')+'</div>')
    +panel('Noticias', '<div class="articulos-grid">'+storyCards(storiesFor(key).slice(0,3))+'</div>'+cta(hx('noticias',key),'Ver más noticias')),
    panel('Equipos',listClubs(sport.clubes))+panel('Competiciones',listaCompeticiones(Object.keys(torneos).filter(id=>torneos[id].dep===key))));
}
function paginaNoticias(key) {
  const selected=Object.hasOwn(deportes,key)?key:'';
  return title('NOTICIAS DEL DEPORTE')+'<nav class="categorias" aria-label="Filtrar noticias"><a href="#noticias"'
    +(!selected?' aria-current="page"':'')+'>Todas</a>'+Object.entries(deportes).map(([id,item])=>
      '<a href="'+hx('noticias',id)+'"'+(id===selected?' aria-current="page"':'')+'>'+item.nombre+'</a>').join('')
    +'</nav><div class="articulos-grid noticias-grid">'+storyCards(storiesFor(selected))+'</div>';
}
function paginaNoticia(item,id) {
  const photo=fotosNoticias[id];
  return title(item.titulo,deportes[item.dep].nombre+(item.fecha?' · '+fecha(item.fecha):''))+columnas(
    '<article class="panel lectura"><figure class="imagen-editorial"><div class="foto-noticia">'+imagenNoticia(id,item,true)
    +'</div><figcaption>'+(photo?external(photo.url,'Imagen publicada por '+photo.credito):'Gráfica editorial con los escudos de los equipos.')
    +'</figcaption></figure><p>'+item.texto+'</p>'+fuente(item.fuente)+(item.partido?cta(hx('partido',item.partido),'Ver ficha del partido'):'')+'</article>',
    (item.clubes?.length ? panel('Equipos relacionados',listClubs(item.clubes)) : '')
      +panel('Más de '+deportes[item.dep].nombre,'<div class="articulos-grid">'+storyCards(storiesFor(item.dep,id).slice(0,3))+'</div>'));
}
function paginaEquipo(id) {
  const [name,dep,city,summary,source]=clubes[id];
  const related=storiesFor(dep).filter(([,item])=>item.clubes?.includes(id));
  const saved=estado('clubes',[]);
  return title(name,city+' · '+deportes[dep].nombre)+columnas(
    panel('El club','<p>'+summary+'</p>'+fuente(source)
      +'<button type="button" class="boton" data-club="'+id+'" aria-pressed="'+saved.includes(id)+'">'+(saved.includes(id)?'Dejar de seguir':'Seguir equipo')+'</button>')
    +panel('Partidos registrados',archivo('equipo',id,matchEntries(item=>item.clubes?.includes(id)))),
    panel('Noticias del equipo',related.length?'<div class="articulos-grid">'+storyCards(related)+'</div>':'<p class="estado-vacio">Aún no hay notas en KANCHA sobre este equipo.</p>')
    +panel('Más de '+deportes[dep].nombre,cta('#'+dep,'Ver disciplina')));
}
function paginaPartido(id) {
  const item=partidos[id];
  const related=storiesFor(item.dep).filter(([,entry])=>entry.partido===id);
  const subtitle=[torneos[item.torneo].nombre,item.edicion,fecha(item.fecha)].filter(Boolean).join(' · ');
  const labelHour=item.enlace?'Hora en Bolivia':'Hora local';
  return title(escapeText(item.fase),escapeText(subtitle))+columnas(
    '<section class="partido-hero con-escudos"><span>'+crest(item.equipos[0])+'<span>'+escapeText(item.equipos[0])+'</span></span>'
      +'<div><small>'+matchStatus(item)+'</small><strong>'+escapeText(item.marcador||item.hora||'Por confirmar')+'</strong>'
      +(item.penales?'<small>Penales '+escapeText(item.penales)+'</small>':'')
      +'</div><span>'+crest(item.equipos[1])+'<span>'+escapeText(item.equipos[1])+'</span></span></section>'
    +panel('Ficha del partido','<div class="lista-simple">'
      +(item.fecha?'<p>Fecha <strong>'+fecha(item.fecha)+'</strong></p>':'')
      +(item.sede?'<p>Sede <strong>'+escapeText(item.sede)+'</strong></p>':'')
      +(item.hora?'<p>'+labelHour+' <strong>'+escapeText(item.hora)+'</strong></p>':'')+'</div>'
      +(item.resumen?'<p>'+item.resumen+'</p>':'')+(item.fuente?fuente(item.fuente):external(escapeText(item.enlace),'Consultar fuente del partido'))
      +cta(hx('campeonato',item.torneo),'Ver competición')),
    (item.clubes?.length ? panel('Equipos',listClubs(item.clubes)) : '')
      +(related.length ? panel('Noticias del partido','<div class="articulos-grid">'+storyCards(related)+'</div>') : '')
      +panel('Otros partidos',matchList(matchEntries(other=>other!==item && other.torneo===item.torneo).slice(0,3),'Consulta la competición para conocer su edición.')));
}
function paginaCampeonato(id) {
  const item=torneos[id];
  const fixtures=matchEntries(entry=>entry.torneo===id);
  return title(item.nombre,'Temporada '+item.temporada)+columnas(
    panel('La competición','<div class="cabecera-torneo">'+(item.imagen?foto(item.imagen):'')+'<p>'+item.desc+'</p></div>'+fuente(item.fuente)
      +(item.noticia?cta(hx('noticia',item.noticia),'Leer la crónica de la final'):''))
    +(item.final?panel('Resultado de la final',matchList([[item.final,partidos[item.final]]])):'')
    +panel('Partidos y resultados',(item.parcial?'<p class="nota-vista">Selección de partidos con resultados publicados.</p>':'')+archivo('torneo',id,fixtures)),
    (item.extra?panel('Datos de la edición','<p>'+item.extra+'</p>'+fuente(item.fuente)):'')
      +panel('Otras competiciones',listaCompeticiones(Object.keys(torneos).filter(key=>key!==id))));
}

const pageSize=12;
const vistasArchivo=new Map();
const filterText = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
function archivo(kind,id,entries) {
  if (!entries.length) return matchList(entries);
  const phases=[...new Set(entries.map(([,item])=>item.fase))];
  const editions=[...new Set(entries.map(([,item])=>item.edicion).filter(Boolean))];
  const select = (name,label,all,options) => '<label>'+label+'<select name="'+name+'"><option value="">'+all+'</option>'
    +options.map(option=>'<option>'+escapeText(option)+'</option>').join('')+'</select></label>';
  return '<section class="archivo" data-archivo="'+kind+'" data-id="'+id+'">'
    +'<div class="archivo-filtros">'+(editions.length>1?select('edicion','Edición','Todas las ediciones',editions):'')
    +select('fase','Fase o jornada','Todas las fases',phases)
    +select('estado','Estado','Todos los partidos',['Resultados','Próximos'])
    +'<label>Equipo<input name="club" type="search" placeholder="Buscar equipo" autocomplete="off"></label></div>'
    +'<p class="nota-vista" data-archivo-recuento aria-live="polite"></p>'
    +'<div data-archivo-resultados>'+matchList(entries.slice(0,pageSize))+'</div>'
    +'<div class="archivo-paginacion"><button type="button" data-pagina="-1">Anterior</button>'
    +'<span data-archivo-pagina></span><button type="button" data-pagina="1">Siguiente</button></div></section>';
}
function refrescarArchivo(section,page=1) {
  const read=name=>section.querySelector('[name="'+name+'"]')?.value || '';
  const phase=read('fase');
  const status=read('estado');
  const edition=read('edicion');
  const query=filterText(read('club').trim());
  const {archivo: kind,id}=section.dataset;
  const entries=matchEntries(item=>
    (kind==='torneo'?item.torneo===id:item.clubes?.includes(id))
     && (!phase||item.fase===phase)
     && (!edition||item.edicion===edition)
     && (!status||(status==='Próximos'?matchStatus(item)==='Programado':Boolean(item.marcador)))
     && (!query||item.equipos.some(name=>filterText(name).includes(query))));
  if (status==='Próximos') entries.sort(([,a],[,b])=>a.fecha.localeCompare(b.fecha));
  else entries.sort(([,a],[,b])=>Number(Boolean(b.marcador))-Number(Boolean(a.marcador)));
  const total=Math.max(1,Math.ceil(entries.length/pageSize));
  const current=Math.max(1,Math.min(page,total));
  section.dataset.page=String(current);
  vistasArchivo.set(kind+'/'+id,{phase,status,edition,club:read('club'),page:current});
  section.querySelector('[data-archivo-resultados]').innerHTML=matchList(
    entries.slice((current-1)*pageSize,current*pageSize),'No hay partidos con esos filtros.');
  section.querySelector('[data-archivo-recuento]').textContent=entries.length+' '+(entries.length===1?'partido':'partidos');
  section.querySelector('[data-archivo-pagina]').textContent='Página '+current+' de '+total;
  section.querySelector('[data-pagina="-1"]').disabled=current===1;
  section.querySelector('[data-pagina="1"]').disabled=current===total;
}
function restaurarArchivo(section) {
  const saved=vistasArchivo.get(section.dataset.archivo+'/'+section.dataset.id);
  if (saved) {
    for (const [name,value] of Object.entries({fase:saved.phase,estado:saved.status,edicion:saved.edition,club:saved.club})) {
      const field=section.querySelector('[name="'+name+'"]');
      if (field) field.value=value;
    }
  }
  refrescarArchivo(section,saved?.page);
}
function animarResultados(region) {
  if (!motion.matches && region.animate) {
    region.getAnimations().forEach(animation=>animation.cancel());
    region.animate([{opacity:.55,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
  }
}
root.addEventListener('change',event=>{
  if (!event.target.matches('.archivo select')) return;
  const section=event.target.closest('.archivo');
  refrescarArchivo(section);
  animarResultados(section.querySelector('[data-archivo-resultados]'));
});
root.addEventListener('input',event=>{
  if (event.target.matches('.archivo input')) refrescarArchivo(event.target.closest('.archivo'));
});
root.addEventListener('click',event=>{
  const button=event.target.closest('[data-pagina]');
  if (!button) return;
  const section=button.closest('.archivo');
  refrescarArchivo(section,Number(section.dataset.page)+Number(button.dataset.pagina));
  animarResultados(section.querySelector('[data-archivo-resultados]'));
  section.querySelector('[data-archivo-recuento]').scrollIntoView({block:'nearest',behavior:motion.matches?'instant':'smooth'});
});

function paginaDestacados() {
  const ids=['aurora-capriles','salle-en-casa','muriel-libertadores','olympic-campeon','palmeiras-campeon','boca-campeon'];
  return title('DESTACADOS')+'<div class="articulos-grid noticias-grid">'+storyCards(ids.map(id=>[id,noticias[id]]))+'</div>'
    +cta('#comunidad','Participar en la comunidad');
}
function encuesta(id,question,options) {
  const pick=estado('votos',{})[id];
  return '<div class="encuesta"><h3>'+question+'</h3><div class="categorias">'
    +options.map(option=>'<button type="button" data-voto="'+id+'" data-option="'+option+'" aria-pressed="'+(pick===option)+'">'+option+'</button>').join('')+'</div></div>';
}
function comentarios() {
  return estado('comentarios',[]).map(value=>'<li>'+escapeText(value)+'</li>').join('');
}
function paginaComunidad() {
  return title('COMUNIDAD','Deporte y afición en Cochabamba')+columnas(
    panel('Encuestas',encuesta('cochabamba','¿A qué club del valle sigues?', ['Aurora','Wilstermann','Universitario de Vinto','San Antonio Bulo Bulo'])
      +encuesta('disciplina','¿Qué disciplina sigues más?',Object.values(rutasDeportes)))
    +panel('Conversa sobre deporte local','<form data-comentario><label for="comentario">Escribe tu comentario</label>'
      +'<textarea id="comentario" name="comentario" rows="3" maxlength="280" required></textarea><button class="boton" type="submit">Guardar comentario</button></form>'
      +'<ul id="comentarios" class="comentarios" aria-live="polite">'+comentarios()+'</ul>'
      +'<p class="nota-vista">Tus votos y comentarios quedan en este navegador.</p>'),
    panel('Canales y comunidades de Cochabamba','<ul class="clubes-lista">'+comunidades.map(([name,info,url])=>
      '<li>'+external(url,'<strong>'+name+'</strong><small>'+info+'</small>')+'</li>').join('')+'</ul>'));
}
function paginaCuenta() {
  const saved=estado('clubes',[]).filter(id=>Object.hasOwn(clubes,id));
  return title('Cuenta')+columnas(panel('Información general',ficha('Correo electrónico',escapeText(account))
    +'<button type="button" class="boton" data-logout>Cerrar sesión</button>'),
    panel('Equipos que sigues',(saved.length?listClubs(saved):'<p class="estado-vacio">Abre la ficha de un club para seguirlo.</p>')+cta('#futbol','Explorar equipos')));
}
function paginaAvisos() {
  const saved=estado('clubes',[]);
  const relevant=storiesFor('').filter(([,item])=>item.clubes?.some(id=>saved.includes(id)));
  return title('Bandeja de entrada')+columnas(
    panel('Noticias de tus equipos',relevant.length?'<div class="articulos-grid">'+storyCards(relevant)+'</div>':'<p class="estado-vacio">Sigue equipos para ver aquí sus noticias del catálogo.</p>'),
    panel('Sesión activa',cta('#cuenta','Ver mi cuenta')));
}
function paginaTerminos() {
  return title('Términos y condiciones')+'<article class="panel lectura">'+document.getElementById('texto-terminos').innerHTML+'</article>';
}
function mensajeRuta() {
  return title('Página no disponible')+cta('#inicio','Volver a Inicio');
}
function subpagina(route,subroute) {
  if(Object.hasOwn(deportes,route)) return paginaDeporte(route);
  switch(route){
    case 'equipo': return Object.hasOwn(clubes,subroute)?paginaEquipo(subroute):mensajeRuta();
    case 'partido': return Object.hasOwn(partidos,subroute)?paginaPartido(subroute):mensajeRuta();
    case 'campeonato': {
      const key=Object.hasOwn(torneos,subroute)?subroute:deportes[subroute]?.torneo;
      return key?paginaCampeonato(key):title('COMPETICIONES')+'<div class="articulos-grid noticias-grid">'+listaCompeticiones()+'</div>';
    }
    case 'noticias': return paginaNoticias(subroute);
    case 'noticia': return Object.hasOwn(noticias,subroute)?paginaNoticia(noticias[subroute],subroute):paginaNoticias();
    case 'destacados': return paginaDestacados();
    case 'comunidad': return paginaComunidad();
    case 'cuenta': return paginaCuenta();
    case 'avisos': return paginaAvisos();
    case 'terminos': return paginaTerminos();
    case 'sobre-kancha': return title('Conoce KANCHA','Deporte cochabambino en un solo lugar')
      + '<div class="sobre-kancha">'+document.getElementById('sobre-kancha').innerHTML+'</div>';
    default: return mensajeRuta();
  }
}
function selectWithin(button,selector) {
  button.parentElement.querySelectorAll(selector).forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
}
root.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button) return;
  if (button.hasAttribute('data-local')) {
    selectWithin(button,'[data-local]');
    const region=document.getElementById('agenda-local-partidos');
    region.innerHTML=agendaLocalPartidos(region.dataset.desde,region.dataset.hasta,button.dataset.local);
    animarResultados(region);
  }
  const {agenda:tab,sport,voto,option,club}=button.dataset;
  if(tab) {
    selectWithin(button,'[data-agenda]');
    const region=document.getElementById('agenda');
    region.innerHTML=agenda(sport,tab);
    animarResultados(region);
  }
  if(voto) {
    guardar('votos',{...estado('votos',{}),[voto]:option});
    selectWithin(button,'[data-voto]');
  }
  if(club) {
    const current=estado('clubes',[]);
    const wasSaved=current.includes(club);
    guardar('clubes',wasSaved?current.filter(id=>id!==club):[...current,club]);
    button.setAttribute('aria-pressed',String(!wasSaved));
    button.textContent=wasSaved?'Seguir equipo':'Dejar de seguir';
  }
});
root.addEventListener('submit',event=>{
  if(!event.target.matches('[data-comentario]')) return;
  event.preventDefault();
  const field=event.target.elements.comentario;
  const value=field.value.trim();
  if(!value) return;
  guardar('comentarios',[value,...estado('comentarios',[])].slice(0,20));
  document.getElementById('comentarios').innerHTML=comentarios();
  field.value='';
});

