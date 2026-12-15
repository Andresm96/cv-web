/* =========================================================
   Interacciones: animación de entrada + acordeón de proyectos
   ========================================================= */

const root = document.documentElement;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const EASE_OUT = 'cubic-bezier(0.16, 1, 0.3, 1)';
const EASE_IN_OUT = 'cubic-bezier(0.65, 0, 0.35, 1)';

/* ---------- Acordeón: solo un proyecto abierto a la vez ---------- */
function setupAccordion() {
  const items = [...document.querySelectorAll('.work-item')];

  const open = (target) => {
    items.forEach((item) => {
      const isOpen = item === target;
      item.classList.toggle('is-open', isOpen);
      item.querySelector('.work-toggle').setAttribute('aria-expanded', String(isOpen));
      // Los enlaces de un proyecto cerrado no deben recibir foco
      item.querySelectorAll('.work-arrow, .thumb').forEach((link) => {
        link.tabIndex = isOpen ? 0 : -1;
      });
    });
  };

  items.forEach((item) => {
    item.querySelector('.work-toggle').addEventListener('click', () => open(item));
  });

  open(items.find((item) => item.classList.contains('is-open')) || items[0]);

  // Quita el desvanecido inferior cuando ya se ve el último proyecto
  const list = document.querySelector('.work-list');
  const checkEnd = () => {
    list.classList.toggle('is-end', list.scrollTop + list.clientHeight >= list.scrollHeight - 4);
  };
  list.addEventListener('scroll', checkEnd, { passive: true });
  window.addEventListener('resize', checkEnd);
  items.forEach((item) => item.querySelector('.work-panel').addEventListener('transitionend', checkEnd));
  checkEnd();
}

/* ---------- Divide un título en palabras para animarlas ---------- */
function splitWords(el) {
  const wrap = (node) => {
    const outer = document.createElement('span');
    const inner = document.createElement('span');
    outer.className = 'word';
    inner.className = 'word-inner';
    inner.appendChild(node);
    outer.appendChild(inner);
    return outer;
  };

  const frag = document.createDocumentFragment();
  [...el.childNodes].forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      node.textContent.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        frag.appendChild(/^\s+$/.test(part) ? document.createTextNode(' ') : wrap(document.createTextNode(part)));
      });
    } else {
      frag.appendChild(wrap(node.cloneNode(true)));
    }
  });

  el.setAttribute('aria-label', el.textContent.trim());
  el.textContent = '';
  el.appendChild(frag);
  return [...el.querySelectorAll('.word-inner')];
}

/* ---------- Espera a imágenes y fuentes (máximo 4 s) ---------- */
function assetsReady() {
  // Las imágenes con loading="lazy" (proyectos cerrados) no se esperan
  const images = [...document.images]
    .filter((img) => img.loading !== 'lazy')
    .map((img) =>
      img.complete ? null : new Promise((resolve) => { img.onload = img.onerror = resolve; })
    );
  const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
  return Promise.race([Promise.all([...images, document.fonts.ready]), timeout]);
}

/* ---------- Animación de entrada ---------- */
async function playIntro() {
  const bar = document.querySelector('.progress');
  const pre = document.querySelector('.preloader');
  const photo = document.querySelector('.photo-box');
  const boxes = [...document.querySelectorAll('[data-from]')];

  if (reduceMotion || !pre.animate) {
    pre.remove();
    root.classList.remove('is-loading');
    return;
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.scrollTo(0, 0);

  // 1. Barra de carga
  const barAnim = bar.animate(
    [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
    { duration: 1400, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' }
  );
  await Promise.all([barAnim.finished, assetsReady()]);
  bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' });

  // 2. La foto viaja del centro a su tarjeta
  const from = pre.getBoundingClientRect();
  const to = photo.getBoundingClientRect();
  Object.assign(pre.style, {
    transform: 'none',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
  });
  const flight = pre.animate(
    [
      { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
      { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px` },
    ],
    { duration: 1000, easing: EASE_IN_OUT, fill: 'forwards' }
  );

  // 3. Las tarjetas entran escalando desde fuera
  const offsets = {
    up: 'translateY(100%)',
    down: 'translateY(-100%)',
    right: 'translateX(100%)',
    left: 'translateX(-100%)',
  };
  const boxAnims = boxes.map((box, i) =>
    box.animate(
      [
        { opacity: 0, transform: `${offsets[box.dataset.from]} scale(0)` },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 1100, delay: 250 + i * 80, easing: EASE_OUT, fill: 'both' }
    )
  );

  // 4. Textos e iconos
  const words = [...document.querySelectorAll('[data-split]')].flatMap(splitWords);
  const textAnims = words.map((word, i) =>
    word.animate(
      [{ transform: 'translateY(110%)' }, { transform: 'none' }],
      { duration: 900, delay: 900 + i * 35, easing: EASE_OUT, fill: 'both' }
    )
  );

  const extras = [
    document.querySelector('.intro-icon').animate(
      [{ transform: 'rotate(-120deg) scale(0)' }, { transform: 'none' }],
      { duration: 1400, delay: 900, easing: EASE_OUT, fill: 'both' }
    ),
    document.querySelector('.about-icon').animate(
      [{ transform: 'scale(0)' }, { transform: 'none' }],
      { duration: 1000, delay: 1100, easing: EASE_OUT, fill: 'both' }
    ),
    ...[...document.querySelectorAll('.work-border')].map((line, i) =>
      line.animate(
        [{ transform: 'scaleX(0)' }, { transform: 'none' }],
        { duration: 1000, delay: 1000 + i * 90, easing: EASE_OUT, fill: 'both' }
      )
    ),
  ];

  await flight.finished;
  photo.style.opacity = '1';
  pre.remove();

  await Promise.all([...boxAnims, ...textAnims, ...extras].map((a) => a.finished));

  // Limpieza: el CSS ya muestra el estado final
  root.classList.remove('is-loading');
  photo.style.opacity = '';
  [...boxAnims, ...textAnims, ...extras].forEach((a) => a.cancel());
  bar.remove();
}

setupAccordion();
playIntro();
