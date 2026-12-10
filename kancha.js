const root = document.querySelector('#pantalla');
const dialog = document.querySelector('#busqueda');
const consulta = document.querySelector('#consulta');
const resultados = document.querySelector('#resultados');
const estadoBusqueda = document.querySelector('#estado-busqueda');
const media = (name, alt = '') => '<img src="imagenes/' + name + '.png" alt="' + alt + '">';

function abrirResultado(anchor) {
  dialog.close();
  location.hash = anchor.hash;
}

function updateSearch() {
  const normalize = value => value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  const query = normalize(consulta.value.trim());
  const pages = [
    ['sobre-kancha', {titulo:'Conoce KANCHA'}],
    ['inicio', {titulo:'Inicio'}], ['comunidad', {titulo:'Comunidad'}], ['noticias', {titulo:'Noticias'}],
    ...Object.entries(deportes).map(([id,item])=>[id,{titulo:item.nombre}]),
    ...Object.entries(torneos).map(([id,item])=>['campeonato/'+id,{titulo:item.nombre}]),
    ...Object.entries(clubes).map(([id,item])=>['equipo/'+id,{titulo:item[0]}]),
    ...Object.entries(noticias).map(([id,item])=>['noticia/'+id,{titulo:item.titulo}]),
  ];
  const queries = query.split(/\s+/).filter(Boolean);
  const includesTerms = title => queries.every(word => normalize(title).includes(word));
  const matches = pages.filter(([,item])=>includesTerms(item.titulo)).slice(0,10);
  if (query) {
    const games = matchEntries(item=>includesTerms(item.equipos.join(' vs. ')));
    matches.push(...games.slice(0,14-matches.length).map(([id,item])=>['partido/'+id,{
      titulo:item.equipos.join(' vs. ') + (item.fecha?' · '+fecha(item.fecha):''),
    }]));
  }
  resultados.replaceChildren();
  estadoBusqueda.textContent = matches.length ? matches.length + ' resultados mostrados.' : 'Sin resultados.';
  for (const [id, {titulo}] of matches) {
    const item = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = '#' + id;
    anchor.textContent = titulo;
    anchor.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      abrirResultado(anchor);
    });
    item.append(anchor);
    resultados.append(item);
  }
  if (!matches.length) {
    const item = document.createElement('li');
    item.textContent = 'No encontramos resultados.';
    resultados.append(item);
  }
}

root.addEventListener('click', event => {
  if (!event.target.closest('[data-search]')) return;
  consulta.value = '';
  updateSearch();
  dialog.showModal();
  consulta.focus();
});
consulta.addEventListener('input', updateSearch);
consulta.addEventListener('keydown', event => {
  if (event.key !== 'Enter') return;
  event.preventDefault();
  const first = resultados.querySelector('a');
  if (first) abrirResultado(first);
});

