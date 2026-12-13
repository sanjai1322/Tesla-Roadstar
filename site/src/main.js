import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad = n => String(n).padStart(2, '0');

const header = $('#header');
const toggle = $('.hamburger');
function setMenu(open) {
  header.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', open);
  if (open) ($('#nav a[aria-current]') || $('#nav a')).focus({preventScroll:true});
}
toggle.onclick = () => setMenu(!header.classList.contains('open'));
document.addEventListener('click', e => {
  if (!toggle.contains(e.target)) setMenu(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && header.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
header.addEventListener('focusout', e => {
  if (!header.contains(e.relatedTarget)) setMenu(false);
});
const chapters = $$('#nav a').map(link => [link, $(link.hash)]);
function updateHeader() {
  header.classList.toggle('solid', scrollY > 45);
  header.style.setProperty('--read',scrollY / Math.max(1,document.documentElement.scrollHeight - innerHeight));
  chapters.forEach(([link, section]) => {
    const box = section.getBoundingClientRect();
    const point = innerHeight * .35;
    if (box.top <= point && box.bottom > point) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
addEventListener('scroll', updateHeader, {passive:true});
addEventListener('resize', updateHeader);
updateHeader();

function swipe(element, change) {
  let start;
  element.addEventListener('touchstart', e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  element.addEventListener('touchend', e => {
    if (!start) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > Math.max(45, 1.5 * Math.abs(dy))) change(dx < 0 ? 1 : -1);
    start = null;
  });
}
function arrows(root, change) {
  $('.prev', root).onclick = () => change(-1);
  $('.next', root).onclick = () => change(1);
  root.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      change(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
}
function count(root, index, length) {
  $('.counter b', root).textContent = pad(index + 1);
  $('.counter', root).style.setProperty('--progress', (index + 1) / length);
}
const overview = $('#overview');
const slides = $$('.landscape img');
const angles = $$('.angles button');
let angle = 0;
angles.forEach((button,i) => button.onclick = () => rotate(i - angle));
function rotate(by) {
  angle = (angle + by + slides.length) % slides.length;
  slides.forEach((slide, i) => {
    slide.classList.toggle('active', i === angle);
    slide.setAttribute('aria-hidden', i !== angle);
  });
  angles.forEach((button,i) => button.setAttribute('aria-pressed',i === angle));
  $('#angle-name').textContent = angles[angle].getAttribute('aria-label');
}
arrows(overview, rotate);
swipe(overview, rotate);

if (!reduced) {
  gsap.from('.identity > *', {y:12, duration:.85, stagger:.08, ease:'power3.out'});
  gsap.from('.landscape img', {scale:1.055, duration:1.9, ease:'power3.out'});
  gsap.to('.landscape', {yPercent:16, ease:'none', scrollTrigger:{trigger:overview, start:'top top',end:'bottom top',scrub:true}});
}

// Keep only visible, unpaused background clips running.
const viewer = $('#viewer');
const movie = $('#movie');
const preview = $('img', viewer);
const clips = $$('main video');
const visible = new Set();
const paused = new Set(reduced ? clips : []);
function syncVideos() {
  for (const video of clips) {
    if (visible.has(video) && !paused.has(video) && !viewer.open && !document.hidden) {
      video.play().catch(() => {});
    } else video.pause();
  }
}
const videoObserver = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && entry.intersectionRatio >= .18) visible.add(entry.target);
    else visible.delete(entry.target);
  }
  syncVideos();
}, {threshold:.18});
for (const video of clips) {
  videoObserver.observe(video);
  const button = $('.playback', video.closest('.aero, .feature'));
  const name = button.getAttribute('aria-label').replace('Play ', '');
  function update() {
    button.setAttribute('aria-label', (video.paused ? 'Play ' : 'Pause ') + name);
    button.innerHTML = video.paused ? '<svg><use href="#play"/></svg>' : '<svg viewBox="0 0 24 24"><path stroke-width="3" d="M8 5v14m8-14v14"/></svg>';
  }
  update();
  video.onplay = video.onpause = update;
  button.onclick = () => {
    if (video.paused) paused.delete(video);
    else paused.add(video);
    syncVideos();
  };
}
document.addEventListener('visibilitychange', syncVideos);
const loop = $('#loopVideo');
$('#sound').onclick = e => {
  loop.muted = !loop.muted;
  e.currentTarget.textContent = loop.muted ? 'Sound on' : 'Sound off';
  if (!loop.muted) {
    paused.delete(loop);
    syncVideos();
  }
};
const aero = $('#aeroVideo');
const modes = $$('.modes [data-start]');
modes.forEach(button => button.onclick = () => {
  aero.currentTime = Number(button.dataset.start) + .04;
  paused.delete(aero);
  syncVideos();
});
aero.ontimeupdate = () => {
  modes.forEach((button, i) => {
    const start = +button.dataset.start;
    const end = +(modes[i+1]?.dataset.start || aero.duration);
    button.setAttribute('aria-pressed', aero.currentTime >= start && aero.currentTime < end);
    button.style.setProperty('--played', Math.max(0, Math.min(1,(aero.currentTime-start)/(end-start))));
  });
};

function showMedia(type) {
  movie.hidden = type !== 'film';
  preview.hidden = type === 'film';
  $('.controls', viewer).hidden = type !== 'gallery';
  viewer.setAttribute('aria-label', {film:'Reveal film', gallery:'Gallery', graph:'Downforce chart'}[type]);
  viewer.showModal();
  syncMotion();
  syncVideos();
}
viewer.onclose = () => {
  movie.pause();
  syncVideos();
};
$('.dismiss').onclick = () => viewer.close();
viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
$$('[data-film]').forEach(button => button.onclick = () => {
  showMedia('film');
  movie.currentTime = 0;
  movie.play().catch(() => {});
});
$('#graphOpen').onclick = () => {
  preview.src = '/img/05-graph.webp';
  preview.alt = 'Chart comparing downforce and speed in fan and low drag modes';
  showMedia('graph');
};

function changePhoto(img, url, description) {
  img.alt = description;
  img.src = url;
  if (!reduced) gsap.fromTo(img, {opacity:.45,scale:1.03}, {opacity:1,scale:1,duration:.65,ease:'power3.out',overwrite:true});
}
const parts = $$('.parts button');
parts.forEach(button => button.onclick = () => {
  if (button.getAttribute('aria-expanded') === 'true') {
    button.setAttribute('aria-expanded', false);
    button.nextElementSibling.hidden = true;
    return;
  }
  parts.forEach(item => {
    item.setAttribute('aria-expanded', item === button);
    item.nextElementSibling.hidden = item !== button;
  });
  changePhoto($('#detailImage'), '/img/r' + button.dataset.shot + '.webp', button.textContent);
});

const sets = {
  location: [[90,'Dry lake bed'],[91,'Mountain pass'],[92,'From above'],[95,'Night run'],[96,'Dusk'],[97,'Milky Way'],[98,'Open sky'],[99,'Starlight'],[94,'Lift'],['01-hero-easter-egg','In orbit']],
  studio: [[87,'Front quarter'],[83,'Head on'],[86,'Doors raised'],[84,'Wing deployed'],[85,'Profile'],[88,'Rear quarter'],[81,'Tail lights'],[80,'Rear wing'],[89,'After dark'],[78,'Canopy']]
};
let series, current;
const gallery = $('#gallery');
const photo = $('.photo img');
const photoUrl = (id, small = false) => typeof id === 'string' ? '/img/' + id + '.webp' : '/img/r' + id + (small ? '-sm' : '') + '.webp';
function selectPhoto(index) {
  current = (index + series.length) % series.length;
  const [id, caption] = series[current];
  $('.gallery-foot h3').textContent = caption;
  count(gallery, current, series.length);
  $$('.thumbnails button').forEach((button,i) => button.setAttribute('aria-pressed', i === current));
  photo.style.objectFit = series === sets.studio || id === 92 || id === 94 ? 'contain' : 'cover';
  changePhoto(photo, photoUrl(id), caption);
  if (viewer.open) showLargePhoto();
}
function selectSet(name) {
  series = sets[name];
  $$('[data-series]').forEach(button => button.setAttribute('aria-pressed', button.dataset.series === name));
  $('.thumbnails').replaceChildren(...series.map(([id,caption],i) => {
    const button = document.createElement('button');
    button.innerHTML = '<img loading="lazy" src="' + photoUrl(id,true) + '" alt="' + caption + '">';
    button.onclick = () => selectPhoto(i);
    return button;
  }));
  selectPhoto(0);
}
function showLargePhoto() {
  preview.src = photo.src;
  preview.alt = photo.alt;
  $('.controls span',viewer).textContent = pad(current + 1) + ' / ' + pad(series.length) + '   ·   ' + photo.alt;
}
selectSet('location');
$$('[data-series]').forEach(button => button.onclick = () => selectSet(button.dataset.series));
$('.photo').onclick = () => {
  showLargePhoto();
  showMedia('gallery');
};
arrows(gallery, by => selectPhoto(current + by));
swipe($('.photo'), by => selectPhoto(current + by));
const advancePreview = by => { if (!$('.controls',viewer).hidden) selectPhoto(current + by); };
arrows($('.controls',viewer), advancePreview);
$('.dismiss').onkeydown = e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') advancePreview(e.key === 'ArrowRight' ? 1 : -1);
};
swipe(preview, advancePreview);

if (!reduced) {
  $$('.feature .copy,.gallery-head,.design-info h2,.aero-heading').forEach(el => {
    gsap.from(el, {y:36,opacity:0,duration:.85,ease:'power3.out',scrollTrigger:{trigger:el,start:'top 92%',once:true}});
  });
  gsap.fromTo('.cabin img',{scale:1.12},{scale:1,ease:'none',scrollTrigger:{trigger:'.cabin',start:'top bottom',end:'bottom top',scrub:true}});
}

// The two stages share a single renderer. Keep a photograph in each frame until ready.
const motion = $('.motion');
const studio = $('#studio');
const space = $('#studio-space');
const status = $('.studio-status');
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden','true');
let stagePromise, stage, active, mode = 'inspect';
const ready = new Set();
function getStage() {
  stagePromise ??= import('./stage.js').then(({createStage}) => {
    if (!canvas.getContext('webgl2', {antialias:innerWidth>768, powerPreference:'high-performance'})) throw new Error('WebGL 2 unavailable');
    stage = createStage(canvas);
    stage.start();
    return stage;
  });
  return stagePromise;
}
function showStage() {
  const next = active === 'studio' ? mode : active;
  const name = ready.has(next) ? next : null;
  if (!stage) return;
  if (name) {
    const parent = name === 'hero' ? $('#motion-space') : space;
    if (canvas.parentNode !== parent) parent.append(canvas);
  }
  stage.setActive(name);
}
// Drive both the live model and the photo fallback from the same chapter selection.
const chapterButtons = $$('.chapters button');
const scrubber = $('#motion-time');
const motionPlay = $('#motion-play');
const still = $('#motion-space img');
const duration = 18;
let hero, animation, selected = -1, wantsPlayback = !reduced, onScreen = false;
const formatTime = seconds => '0:' + pad(Math.floor(seconds));

function setChapter(index) {
  if (selected === index) return;
  selected = index;
  const {title, copy, still: photoID} = chapterButtons[index].dataset;
  chapterButtons.forEach((button,i) => button.setAttribute('aria-pressed', i === index));
  $('#motion-title').textContent = title;
  $('#motion-copy').textContent = copy;
  still.src = '/img/r' + photoID + '.webp';
  still.alt = title;
  if (!reduced && onScreen) {
    gsap.fromTo('#motion-title,#motion-copy',{y:8,opacity:.65},{y:0,opacity:1,duration:.32,overwrite:true});
  }
}
function drawMotion(progress, seekFrame = false) {
  hero?.setProgress(progress, seekFrame);
  setChapter(progress < .4 ? 0 : progress < .7 ? 1 : 2);
  const elapsed = formatTime(progress * duration);
  scrubber.value = Math.round(progress * 1000);
  scrubber.style.setProperty('--played', progress * 100 + '%');
  scrubber.setAttribute('aria-valuetext', elapsed + ' of 0:18, ' + chapterButtons[selected].dataset.title);
  $('.timecode').textContent = elapsed + ' / 0:18';
}
function syncMotion() {
  if (!animation) return;
  const play = wantsPlayback && onScreen && !document.hidden && !viewer.open;
  animation.paused(!play);
  hero.setPlaying(play);
  const ended = animation.progress() === 1;
  motionPlay.setAttribute('aria-label', (ended ? 'Replay' : play ? 'Pause' : 'Play') + ' animation');
  $('use',motionPlay).setAttribute('href', ended ? '#reset' : play ? '#pause' : '#play');
}
function seek(progress) {
  wantsPlayback = false;
  animation?.progress(progress, true);
  drawMotion(progress, true);
  syncMotion();
}
chapterButtons.forEach((button,i) => {
  button.onclick = () => seek(+button.dataset.pose);
  button.onkeydown = e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const next = chapterButtons[(i + (e.key === 'ArrowRight' ? 1 : -1) + chapterButtons.length) % chapterButtons.length];
    next.focus({preventScroll:true});
    next.click();
  };
});
scrubber.oninput = () => seek(scrubber.valueAsNumber / 1000);
scrubber.onkeydown = e => {
  if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
  e.preventDefault();
  const step = (e.key === 'ArrowRight' ? 1 : -1) / duration;
  seek(Math.max(0, Math.min(1, animation.progress() + step)));
};
motionPlay.onclick = () => {
  if (animation.progress() === 1) animation.progress(0);
  wantsPlayback = !wantsPlayback;
  syncMotion();
};
document.addEventListener('visibilitychange',syncMotion);
viewer.addEventListener('close', syncMotion);
new IntersectionObserver(([entry]) => {
  onScreen = entry.intersectionRatio >= .5;
  syncMotion();
}, {threshold:.5}).observe(motion);
setChapter(0);
async function initMotion() {
  try {
    hero = await (await getStage()).loadHero();
    const cursor = {progress:0};
    animation = gsap.to(cursor, {
      progress:1, duration, ease:'none', paused:true,
      onUpdate:() => drawMotion(cursor.progress),
      onComplete:() => { wantsPlayback = false; syncMotion(); },
    });
    ready.add('hero');
    $('.timeline-track').hidden = false;
    if (!wantsPlayback) seek(+chapterButtons[selected].dataset.pose);
    showStage();
    syncMotion();
  } catch (error) {
    console.warn('Using performance photography.',error);
  }
}
function setupScan() {
  const slider = $('#scan input');
  const labels = ['Front lights','Front suspension','Carbon cabin cell','Pressure vessel','Wing and thrusters'];
  slider.oninput = () => {
    const amount = slider.valueAsNumber;
    $('#scanName').textContent = labels[[20,45,68,86,101].findIndex(end => amount < end)];
    stage.scenes.xray.setProgress(.08 + amount * .0084);
  };
  slider.oninput();
}
async function switchMode(next) {
  if (next === 'xray' && !ready.has(next)) {
    const button = $('[data-mode=xray]');
    button.disabled = true;
    button.textContent = 'Loading…';
    try {
      await stage.loadXray();
      ready.add('xray');
      setupScan();
    } catch {
      button.textContent = 'Retry X-ray';
      button.disabled = false;
      return;
    }
    button.textContent = 'X-ray';
    button.disabled = false;
  }
  mode = next;
  stage.scenes.inspect.controls.enabled = next === 'inspect';
  space.tabIndex = next === 'inspect' ? 0 : -1;
  space.style.cursor = next === 'inspect' ? '' : 'default';
  space.style.touchAction = 'pan-y pinch-zoom';
  $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === next));
  $('#exterior').hidden = next !== 'inspect';
  $('#scan').hidden = next !== 'xray';
  showStage();
}
async function initStudio() {
  try {
    const model = await (await getStage()).loadInspect(space);
    ready.add('inspect');
    status.hidden = true;
    $('.studio-head .switch').hidden = false;
    $('#exterior').hidden = false;
    $$('[data-mode]').forEach(button => button.onclick = () => switchMode(button.dataset.mode));
    const paints = $$('.paints button');
    paints.forEach(button => button.onclick = () => {
      paints.forEach(b => b.setAttribute('aria-pressed', b === button));
      $('#paintName').textContent = button.getAttribute('aria-label');
      model.paint(button.style.getPropertyValue('--paint'));
    });
    function highlight(index) {
      $$('.views button').forEach((b,i) => b.setAttribute('aria-pressed',i === index));
    }
    model.views.forEach(({label},i) => {
      const button = document.createElement('button');
      button.textContent = label;
      button.onclick = () => { highlight(i); model.go(i); zoom(0); };
      $('.views').append(button);
    });
    highlight(0);
    space.tabIndex = 0;
    space.setAttribute('role','group');
    space.setAttribute('aria-label','Rotate Roadster with the arrow keys');
    space.onkeydown = e => {
      if (!['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(e.key)) return;
      e.preventDefault();
      model.orbit(e.key);
      highlight(-1);
    };
    function zoom(by) {
      const level = model.zoom(by);
      $('#zoom-in').disabled = level === 3;
      $('#zoom-out').disabled = level === -1;
    }
    $('#zoom-in').onclick = () => zoom(1);
    $('#zoom-out').onclick = () => zoom(-1);
    $('#reset-camera').onclick = () => {
      model.go(0);
      highlight(0);
      zoom(0);
    };
    zoom(0);
    model.controls.addEventListener('start', () => highlight(-1));
    showStage();
  } catch (error) {
    console.warn('Using studio photography.',error);
    status.innerHTML = '3D unavailable on this device. <a href="#gallery">View studio photos →</a>';
    $('a',status).onclick = () => selectSet('studio');
  }
}

const preload = new IntersectionObserver(entries => {
  for (const {isIntersecting,target} of entries) {
    if (!isIntersecting) continue;
    preload.unobserve(target);
    if (target === studio) initStudio();
    else initMotion();
  }
}, {rootMargin:'450px 0px'});
const visibility = new IntersectionObserver(entries => {
  for (const {isIntersecting,target} of entries) {
    const scene = target === studio ? 'studio' : 'hero';
    if (isIntersecting) active = scene;
    else if (active === scene) active = null;
  }
  showStage();
});
for (const section of [motion,studio]) {
  preload.observe(section);
  visibility.observe(section);
}
