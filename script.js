'use strict';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const previewImages = [...document.querySelectorAll('.preview img')];
const landing = document.querySelector('.landing-nav');
let selectedPreview = 'about';
let previewEmphasized = false;
// Random magnitude on each new interaction; reverse direction each time.
let direction = Math.random() < 0.5 ? -1 : 1;
function selectPreview(key, emphasized = false) {
  const newInteraction = emphasized && (!previewEmphasized || selectedPreview !== key);
  if (newInteraction) {
    direction *= -1;
    const degrees = direction * (1.5 + Math.random() * 1.5);
    previewImages.find(image => image.dataset.image === key)
      ?.style.setProperty('--preview-angle', degrees.toFixed(2) + 'deg');
  }
  selectedPreview = key;
  previewEmphasized = emphasized;
  previewImages.forEach(image => {
    const selected = image.dataset.image === key;
    image.classList.toggle('active', selected);
    image.classList.toggle('emphasized', selected && emphasized);
  });
}
function resetPreview() {
  const keyboardFocus = landing?.querySelector('[data-preview]:focus-visible');
  if (keyboardFocus) selectPreview(keyboardFocus.dataset.preview, true);
  else selectPreview('about');
}
document.querySelectorAll('[data-preview]').forEach(link => {
  const highlight = () => selectPreview(link.dataset.preview, true);
  link.addEventListener('pointerenter', highlight);
  link.addEventListener('pointerdown', highlight);
  link.addEventListener('focus', highlight);
  link.addEventListener('pointerleave', event => {
    if (!event.relatedTarget?.closest?.('[data-preview]')) resetPreview();
  });
  link.addEventListener('click', event => {
    highlight();
    if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey &&
        !event.shiftKey && !event.altKey && event.button === 0 &&
        window.matchMedia('(hover: none)').matches && !reducedMotion()) {
      event.preventDefault();
      window.setTimeout(() => { window.location.href = link.href; }, 320);
    }
  });
});
if (landing) {
  landing.addEventListener('pointerleave', resetPreview);
  landing.addEventListener('focusout', event => {
    if (!landing.contains(event.relatedTarget)) selectPreview('about');
  });
}
window.addEventListener('pageshow', resetPreview);

const dialog = document.querySelector('.lightbox');
if (dialog) {
  const enlarged = dialog.querySelector('.lightbox-image');
  const stage = dialog.querySelector('.lightbox-stage');
  const closeButton = dialog.querySelector('.lightbox-close');
  const originalLink = dialog.querySelector('.lightbox-original');
  const zoomButton = dialog.querySelector('.lightbox-zoom');
  const previous = dialog.querySelector('.lightbox-prev');
  const next = dialog.querySelector('.lightbox-next');
  const counter = dialog.querySelector('.lightbox-counter');
  const russian = document.documentElement.lang === 'ru';
  let currentGallery = null, zoomed = false, lightboxSwipe = null;
  function setZoom(value) {
    zoomed = value;
    stage.classList.toggle('zoomed', value);
    zoomButton.textContent = value ? (russian ? 'Вписать' : 'Fit') : (russian ? 'Увеличить' : 'Zoom');
    zoomButton.setAttribute('aria-pressed', String(value));
    if (value) {
      // Enlarge relative to the actual fitted image, not the viewport width.
      const ratio = enlarged.naturalHeight ? enlarged.naturalWidth / enlarged.naturalHeight : 1;
      const fittedWidth = Math.min(stage.clientWidth, stage.clientHeight * ratio) || stage.clientWidth;
      enlarged.style.width = Math.max(enlarged.naturalWidth, fittedWidth * 1.8) + 'px';
    } else {
      enlarged.style.removeProperty('width');
      stage.scrollLeft = 0;
      stage.scrollTop = 0;
    }
  }
  function showCurrent() {
    const item = currentGallery.current();
    setZoom(false);
    enlarged.alt = item.alt;
    enlarged.src = item.original;
    originalLink.href = item.original;
    counter.textContent = currentGallery.length > 1
      ? (russian ? `${item.index + 1} из ${currentGallery.length}` : `${item.index + 1} of ${currentGallery.length}`)
      : '';
    previous.hidden = next.hidden = currentGallery.length < 2;
    stage.parentElement.classList.toggle('single-image', currentGallery.length < 2);
  }
  function openGallery(controller) {
    currentGallery = controller;
    showCurrent();
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      window.open(controller.current().original, '_blank', 'noopener');
    }
  }
  function moveLightbox(delta) {
    if (!currentGallery || currentGallery.length < 2) return;
    currentGallery.move(delta, true);
    showCurrent();
  }

  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const media = gallery.querySelector('.gallery-media');
    const image = media.querySelector('img');
    const items = JSON.parse(gallery.dataset.gallery);
    const originals = JSON.parse(gallery.dataset.originals);
    const alt = image.alt;
    let index = 0, drag = null, busy = false, timer = 0, suppressUntil = 0;
    const track = document.createElement('span');
    track.className = 'gallery-track';
    const before = document.createElement('img');
    const after = document.createElement('img');
    before.alt = after.alt = '';
    before.setAttribute('aria-hidden', 'true'); after.setAttribute('aria-hidden', 'true');
    [before, image, after].forEach(slide => {
      slide.draggable = false;
      slide.decoding = 'async';
      track.append(slide);
    });
    media.append(track);
    const status = document.createElement('span');
    status.className = 'gallery-status';
    status.setAttribute('role', 'status');
    gallery.append(status);

    const wrap = i => (i + items.length) % items.length;
    function update() {
      before.src = items[wrap(index - 1)];
      image.src = items[index];
      after.src = items[wrap(index + 1)];
      status.textContent = russian
        ? `Фото ${index + 1} из ${items.length}`
        : `Image ${index + 1} of ${items.length}`;
    }
    function position(percent, pixels = 0, animate = false) {
      track.classList.toggle('sliding', animate && !reducedMotion());
      track.style.transform = `translate3d(calc(${percent}% + ${pixels}px),0,0)`;
    }
    function finish(delta) {
      clearTimeout(timer);
      index = wrap(index + delta);
      position(-100);
      update();
      busy = false;
    }
    function move(delta, instant = false) {
      if (busy && !instant) return;
      if (instant || reducedMotion()) { finish(delta); return; }
      busy = true;
      // Flush drag position before starting a transition.
      void track.offsetWidth;
      position(delta > 0 ? -200 : delta < 0 ? 0 : -100, 0, true);
      timer = window.setTimeout(() => finish(delta), 480);
    }
    const controller = {
      length: items.length,
      current: () => ({original: originals[index], alt, index}),
      move
    };

    update();
    gallery.querySelector('.prev')?.addEventListener('click', () => move(-1));
    gallery.querySelector('.next')?.addEventListener('click', () => move(1));
    gallery.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    media.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || busy) return;
      suppressUntil = 0;
      drag = {id: event.pointerId, x: event.clientX, y: event.clientY, horizontal: false};
    });
    media.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x, dy = event.clientY - drag.y;
      if (!drag.horizontal) {
        if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        drag.horizontal = true;
        media.setPointerCapture(event.pointerId);
      }
      position(-100, Math.max(-media.clientWidth, Math.min(media.clientWidth, dx)));
    });
    function endDrag(event, cancelled = false) {
      if (!drag || drag.id !== event.pointerId) return;
      const dx = event.clientX - drag.x;
      if (drag.horizontal) {
        suppressUntil = Date.now() + 500;
        const threshold = Math.min(75, media.clientWidth * 0.17);
        move(!cancelled && Math.abs(dx) >= threshold ? (dx < 0 ? 1 : -1) : 0);
      }
      drag = null;
    }
    media.addEventListener('pointerup', endDrag);
    media.addEventListener('pointercancel', event => endDrag(event, true));
    media.addEventListener('lostpointercapture', event => endDrag(event, true));
    media.addEventListener('pointerleave', () => { if (drag && !drag.horizontal) drag = null; });
    media.addEventListener('click', event => {
      if (Date.now() < suppressUntil || busy) { event.preventDefault(); return; }
      openGallery(controller);
    });
  });

  const artworkTriggers = [...document.querySelectorAll('[data-original-image]')];
  artworkTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      // The overview and six individual mirrors form a single inspectable sequence.
      // Other single artwork buttons remain individually viewable.
      const group = trigger.dataset.originalGroup;
      const sequence = group
        ? artworkTriggers.filter(item => item.dataset.originalGroup === group)
        : [trigger];
      let index = sequence.indexOf(trigger);
      openGallery({
        length: sequence.length,
        current: () => {
          const item = sequence[index];
          return { original: item.dataset.originalImage, alt: item.querySelector('img').alt, index };
        },
        move: delta => { index = (index + delta + sequence.length) % sequence.length; }
      });
    });
  });
  closeButton.addEventListener('click', () => dialog.close());
  zoomButton.addEventListener('click', () => setZoom(!zoomed));
  enlarged.addEventListener('load', () => { if (zoomed) setZoom(true); });
  enlarged.addEventListener('dblclick', () => setZoom(!zoomed));
  previous.addEventListener('click', () => moveLightbox(-1));
  next.addEventListener('click', () => moveLightbox(1));
  dialog.addEventListener('click', event => {
    if (event.target === dialog || event.target === stage) dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (zoomed || !currentGallery || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    moveLightbox(event.key === 'ArrowLeft' ? -1 : 1);
  });
  stage.addEventListener('touchstart', event => {
    lightboxSwipe = !zoomed && event.touches.length === 1
      ? {x: event.touches[0].clientX, y: event.touches[0].clientY} : null;
  }, {passive:true});
  stage.addEventListener('touchend', event => {
    if (!lightboxSwipe || zoomed) return;
    const {clientX, clientY} = event.changedTouches[0];
    const dx = clientX - lightboxSwipe.x, dy = clientY - lightboxSwipe.y;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) moveLightbox(dx < 0 ? 1 : -1);
    lightboxSwipe = null;
  }, {passive:true});
  stage.addEventListener('touchcancel', () => { lightboxSwipe = null; });
  dialog.addEventListener('close', () => {
    currentGallery = null; setZoom(false); enlarged.removeAttribute('src');
  });
}
