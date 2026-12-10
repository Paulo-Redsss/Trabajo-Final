const links = [
  ['inicio', 'Inicio', 'inicio-icono'],
  ['futbol', 'Partidos', 'partidos-icono'],
  ['comunidad', 'Comunidad', 'comunidad-icono'],
];
const stories = [
  'wilstermann-campeon-afc','salle-en-casa','olympic-campeon','aurora-capriles','muriel-en-oruro','palmeiras-campeon','boca-campeon',
];
const competitions = ['copa','liga','libo','libertadores','sudamericana','champions'];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const sessionKey = 'kancha-preview-session';
let account;
try { account = sessionStorage.getItem(sessionKey); } catch {}
let carouselCleanup = () => {};
let soundEnabled = estado('sonido',false);
let audioContext;

function soundLabel() {
  return soundEnabled ? 'Desactivar sonidos' : 'Activar sonidos';
}

async function playTone(confirmation) {
  const Engine = window.AudioContext || window.webkitAudioContext;
  if (!Engine) return;
  audioContext ||= new Engine();
  if (audioContext.state==='suspended') await audioContext.resume();
  const tone = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const now = audioContext.currentTime;
  tone.type = 'sine';
  tone.frequency.setValueAtTime(confirmation ? 660 : 430,now);
  tone.frequency.exponentialRampToValueAtTime(confirmation ? 880 : 540,now+.075);
  volume.gain.setValueAtTime(.001,now);
  volume.gain.linearRampToValueAtTime(.035,now+.012);
  volume.gain.exponentialRampToValueAtTime(.001,now+.12);
  tone.connect(volume).connect(audioContext.destination);
  tone.start(now);
  tone.stop(now+.13);
}

function siteHeader(route) {
  return '<header class="barra"><a class="marca" href="#inicio" aria-label="KANCHA, inicio">K’ANCHA</a>'
    + '<nav class="menu-escritorio" aria-label="Navegación principal">'
    + links.map(([id, label]) => '<a href="#' + id + '"' + (route === id ? ' aria-current="page"' : '') + '>' + label + '</a>').join('')
    + '</nav><div class="herramientas"><button type="button" data-search aria-label="Buscar">' + media('buscar') + '</button>'
    + '<a href="#avisos" aria-label="Bandeja de entrada">' + media('campana') + '</a>'
    + '<a href="#cuenta" aria-label="Cuenta">' + media('usuario') + '</a>'
    + '<button type="button" class="audio" data-sonido aria-pressed="' + soundEnabled + '" title="' + soundLabel()
    + '" aria-label="' + soundLabel() + '">♫</button></div></header>';
}

function mobileNav(route) {
  return '<nav class="menu-movil" aria-label="Navegación principal">'
    + links.map(([id, label, icon]) => '<a href="#' + id + '"' + (route===id ? ' aria-current="page"' : '') + '>' + media(icon) + label + '</a>').join('')
    + '</nav>';
}

function home() {
  return siteHeader('inicio')
    + '<div class="inicio-grid"><section class="portada"><div class="encabezado"><h1>TOP NEWS</h1>'
    + '<div class="controles"><button type="button" data-step="-1" aria-label="Noticia anterior">‹</button>'
    + '<button type="button" data-step="1" aria-label="Siguiente noticia">›</button>'
    + '<button type="button" data-pause aria-label="Pausar carrusel" aria-pressed="false">Ⅱ</button></div></div>'
    + menuDeportes('')
    + '<div class="carrusel" aria-label="Noticias destacadas" tabindex="0">'
    + stories.map((id,index) => {
      const item = noticias[id];
      return '<a class="tarjeta-noticia" draggable="false" href="' + hx('noticia',id) + '">'
        + imagenNoticia(id,item,index<2) + '<span>' + item.titulo + '</span></a>';
    }).join('')
    + '</div><div class="pie-carrusel"><div class="indicadores" aria-label="Posición del carrusel"></div>'
    + '<a class="boton" href="#noticias">Ver más noticias</a></div></section>'
    + agendaLocal()
    + '<section class="competiciones"><h2>COMPETICIONES</h2><div class="escudos">'
    + competitions.map(id => '<a href="' + hx('campeonato',id) + '" aria-label="' + torneos[id].nombre + '">'
      + (torneos[id].imagen?media(torneos[id].imagen):'<span class="insignia trofeo-champions" aria-hidden="true">★</span>')
      + '<span>' + torneos[id].nombre.replace('UEFA ','') + '</span></a>').join('')
    + '</div><a class="boton" href="#campeonato">Todas las competiciones</a></section>'
    + '<a class="bloque-destacados" href="#destacados"><div><h2>DESTACADOS</h2><p>Vota por tus deportistas favoritos y mira los resultados.</p></div>'
    + media('equipo') + '</a>'
    + '<footer class="contacto"><h2>Comunidad</h2><a href="#comunidad">Canales de clubes y afición</a><a href="#sobre-kancha">Conoce KANCHA</a>'
    + '<a class="boton" href="#terminos">Términos y condiciones</a></footer></div>' + mobileNav('inicio');
}

function mountCarousel() {
  const track = root.querySelector('.carrusel');
  const indicators = root.querySelector('.indicadores');
  const pauseButton = root.querySelector('[data-pause]');
  const cards = [...track.children];
  let paused = motion.matches;
  let drag;
  let suppressClick = false;
  const maxScroll = () => track.scrollWidth - track.clientWidth;
  const stops = () => {
    const left = cards[0].offsetLeft;
    return [...new Set(cards.map(card => Math.min(card.offsetLeft - left, maxScroll())))];
  };
  const nearest = positions => positions.reduce((best, position, index) =>
    Math.abs(position - track.scrollLeft) < Math.abs(positions[best] - track.scrollLeft) ? index : best, 0);

  function sync() {
    const positions = stops();
    if (indicators.children.length !== positions.length) {
      indicators.replaceChildren(...positions.map((_, index) => {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Mostrar grupo ' + (index + 1) + ' de noticias');
        dot.addEventListener('click', () => go(stops()[index]));
        return dot;
      }));
    }
    [...indicators.children].forEach((dot, index) =>
      dot.setAttribute('aria-current', index === nearest(positions) ? 'true' : 'false'));
  }

  function go(left) {
    track.scrollTo({left, behavior: motion.matches ? 'auto' : 'smooth'});
  }

  function step(direction) {
    const positions = stops();
    const index = (nearest(positions) + direction + positions.length) % positions.length;
    go(positions[index]);
  }

  function updatePause() {
    pauseButton.textContent = paused ? '▶' : 'Ⅱ';
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.setAttribute('aria-label', paused ? 'Reproducir carrusel' : 'Pausar carrusel');
  }

  root.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => step(Number(button.dataset.step))));
  pauseButton.addEventListener('click', () => { paused = !paused; updatePause(); });
  const onMotion = event => { paused = event.matches; updatePause(); };
  motion.addEventListener('change', onMotion);
  track.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key === 'ArrowLeft' ? -1 : 1);
  });
  track.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    suppressClick = false;
    drag = { id: event.pointerId, x: event.clientX, scroll: track.scrollLeft };
  });
  track.addEventListener('dragstart', event => event.preventDefault());
  track.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const delta = event.clientX - drag.x;
    if (!suppressClick && Math.abs(delta) < 6) return;
    if (!suppressClick) {
      track.setPointerCapture(event.pointerId);
      track.classList.add('arrastrando');
      suppressClick = true;
    }
    track.scrollLeft = drag.scroll - delta;
  });
  function stopDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    drag = undefined;
    track.classList.remove('arrastrando');
    if (suppressClick) {
      const positions = stops();
      go(positions[nearest(positions)]);
    }
  }
  track.addEventListener('pointerup', stopDrag);
  track.addEventListener('pointercancel', stopDrag);
  track.addEventListener('pointerleave', event => { if (!suppressClick) stopDrag(event); });
  track.addEventListener('click', event => {
    if (!suppressClick) return;
    event.preventDefault();
    suppressClick = false;
  }, true);
  track.addEventListener('scroll', sync, {passive:true});
  const resize = new ResizeObserver(sync);
  resize.observe(track);
  sync();
  updatePause();
  const timer = setInterval(() => {
    const portada = track.closest('.portada');
    if (!paused && !document.hidden && !drag && !portada.matches(':hover, :focus-within')) step(1);
  }, 4200);
  return () => { clearInterval(timer); resize.disconnect(); motion.removeEventListener('change', onMotion); };
}

function breadcrumb(route, subroute) {
  const part = route==='partido' && Object.hasOwn(partidos,subroute) ? partidos[subroute] : null;
  const article = route==='noticia' && Object.hasOwn(noticias,subroute) ? noticias[subroute] : null;
  const club = route==='equipo' && Object.hasOwn(clubes,subroute) ? clubes[subroute] : null;
  const parent = part ? [hx('campeonato',part.torneo),torneos[part.torneo].nombre]
    : article ? [hx('noticias',article.dep),'Noticias de '+deportes[article.dep].nombre.toLowerCase()]
    : club ? ['#'+club[1],deportes[club[1]].nombre]
    : route==='campeonato' && subroute ? ['#campeonato','Competiciones'] : null;
  return '<nav class="migas" aria-label="Ubicación"><a href="#inicio">Inicio</a>'
    +(parent?'<a href="'+parent[0]+'">'+escapeText(parent[1])+'</a>':'')+'</nav>';
}

function renderExperience({focus=false}={}) {
  carouselCleanup();
  carouselCleanup = () => {};
  if (dialog.open) dialog.close();
  const [route, subroute] = location.hash.slice(1).split('/');
  const labels = {equipo:'Equipo',campeonato:'Competiciones',partido:'Partido',noticia:'Noticia','sobre-kancha':'Conoce KANCHA'};
  const screen = Object.hasOwn(deportes, route) ? {titulo:deportes[route].nombre}
    : Object.hasOwn(labels, route) ? {titulo:labels[route]}
    : Object.hasOwn(pantallas, route) ? pantallas[route] : null;
  root.removeAttribute('style');
  if (!account) {
    root.className = 'acceso';
    root.replaceChildren(document.querySelector('#acceso').content.cloneNode(true));
    document.title = 'Inicia sesión · KANCHA';
  } else if (!screen) {
    root.className = 'experiencia';
    root.innerHTML = home();
    document.title = 'KANCHA';
    carouselCleanup = mountCarousel();
  } else {
    const active = Object.hasOwn(deportes,route) || route==='partido' || route==='campeonato' ? 'futbol' : route;
    root.className = 'secundaria';
    root.innerHTML = siteHeader(active) + '<div class="vista-contenido">' + breadcrumb(route,subroute)
      + subpagina(route,subroute) + '</div>' + mobileNav(active);
    root.querySelectorAll('[data-archivo]').forEach(restaurarArchivo);
    document.title = root.querySelector('h1').textContent + ' · KANCHA';
  }
  window.scrollTo(0, 0);
  if (focus) {
    const heading = root.querySelector('h1');
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
  }
}

function login(email) {
  account = email;
  try { sessionStorage.setItem(sessionKey, email); } catch {}
  renderExperience({focus:true});
}

root.addEventListener('submit', event => {
  if (event.target.id !== 'login-form') return;
  event.preventDefault();
  login(event.target.querySelector('input').value.trim());
});
root.addEventListener('click', event => {
  if (event.target.closest('[data-demo]')) login('demo@kancha.test');
  if (event.target.closest('[data-logout]')) {
    account = null;
    try { sessionStorage.removeItem(sessionKey); } catch {}
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    renderExperience();
  }
});
document.addEventListener('click', event => {
  const target = event.target.closest('button, a[href^="#"]');
  if (!target || event.defaultPrevented) return;
  if (target.matches('[data-sonido]')) {
    soundEnabled = !soundEnabled;
    guardar('sonido',soundEnabled);
    target.setAttribute('aria-pressed',String(soundEnabled));
    target.setAttribute('aria-label',soundLabel());
    target.title = soundLabel();
    if (soundEnabled) void playTone(true).catch(() => {});
  } else if (soundEnabled) {
    void playTone(target.matches('[data-club],[data-voto],[data-demo]')).catch(() => {});
  }
});
window.addEventListener('hashchange', () => renderExperience({focus:true}));
renderExperience();

