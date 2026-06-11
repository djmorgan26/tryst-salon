import { HOURS, formatRange, getStatus, salonClock } from './hours.js';

/* ---------------------------------------------------------------- *
 *  Open-now status chips
 * ---------------------------------------------------------------- */
function renderStatus() {
  const status = getStatus();
  document.querySelectorAll('[data-status]').forEach((el) => {
    el.classList.toggle('is-open', status.isOpen);
    el.classList.toggle('is-closed', !status.isOpen);
    const dot = '<span class="status-dot" aria-hidden="true"></span>';
    el.innerHTML = `${dot}<strong>${status.label}</strong>${
      status.detail ? ` <span class="status-detail">· ${status.detail}</span>` : ''
    }`;
  });
}

/* ---------------------------------------------------------------- *
 *  Hours table (built from the same data the status uses)
 * ---------------------------------------------------------------- */
function renderHours() {
  const tbody = document.querySelector('[data-hours-table]');
  if (!tbody) return;
  const { weekday } = salonClock();
  // Display Monday-first
  const order = [1, 2, 3, 4, 5, 6, 0];
  tbody.innerHTML = order
    .map((idx) => {
      const entry = HOURS[idx];
      const isToday = idx === weekday;
      return `<tr class="${isToday ? 'is-today' : ''}">
        <th scope="row">${entry.day}${isToday ? '<span class="today-tag">Today</span>' : ''}</th>
        <td>${formatRange(entry)}</td>
      </tr>`;
    })
    .join('');
}

/* ---------------------------------------------------------------- *
 *  Mobile navigation
 * ---------------------------------------------------------------- */
function initNav() {
  const toggle = document.querySelector('.nav-toggle');
  const menu = document.getElementById('nav-menu');
  if (!toggle || !menu) return;

  const close = () => {
    document.body.classList.remove('nav-open');
    toggle.setAttribute('aria-expanded', 'false');
  };

  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  // Shadow under header once scrolled
  const header = document.querySelector('.site-header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ---------------------------------------------------------------- *
 *  Reveal-on-scroll animations (respects reduced motion)
 * ---------------------------------------------------------------- */
function initReveal() {
  const items = document.querySelectorAll('.reveal');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  items.forEach((el) => {
    // Anything already in (or above) the first viewport shows immediately —
    // don't gate above-the-fold content on observer timing.
    if (el.getBoundingClientRect().top < window.innerHeight) {
      el.classList.add('is-visible');
    } else {
      io.observe(el);
    }
  });
}

/* ---------------------------------------------------------------- *
 *  Gallery lightbox
 * ---------------------------------------------------------------- */
function initLightbox() {
  const links = Array.from(document.querySelectorAll('[data-lightbox]'));
  if (!links.length) return;

  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Photo viewer');
  lb.innerHTML = `
    <button class="lb-close" aria-label="Close">&times;</button>
    <button class="lb-prev" aria-label="Previous photo">&#8249;</button>
    <figure><img alt=""><figcaption></figcaption></figure>
    <button class="lb-next" aria-label="Next photo">&#8250;</button>`;
  document.body.appendChild(lb);

  const img = lb.querySelector('img');
  const caption = lb.querySelector('figcaption');
  let current = -1;

  const show = (i) => {
    current = (i + links.length) % links.length;
    const link = links[current];
    img.src = link.getAttribute('href');
    const alt = link.querySelector('img')?.alt || '';
    img.alt = alt;
    caption.textContent = alt;
    lb.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };
  const hide = () => {
    lb.classList.remove('is-open');
    document.body.style.overflow = '';
    current = -1;
  };

  links.forEach((link, i) =>
    link.addEventListener('click', (e) => {
      e.preventDefault();
      show(i);
    })
  );
  lb.querySelector('.lb-close').addEventListener('click', hide);
  lb.querySelector('.lb-prev').addEventListener('click', () => show(current - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(current + 1));
  lb.addEventListener('click', (e) => {
    if (e.target === lb) hide();
  });
  document.addEventListener('keydown', (e) => {
    if (!lb.classList.contains('is-open')) return;
    if (e.key === 'Escape') hide();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });
}

/* ---------------------------------------------------------------- *
 *  Footer year
 * ---------------------------------------------------------------- */
function renderYear() {
  const el = document.querySelector('[data-year]');
  if (el) el.textContent = String(new Date().getFullYear());
}

renderStatus();
renderHours();
initNav();
initReveal();
initLightbox();
renderYear();
// Keep the open/closed chip fresh if the tab stays open across a boundary.
setInterval(renderStatus, 60 * 1000);
