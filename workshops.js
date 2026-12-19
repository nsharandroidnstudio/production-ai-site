// Audience links stay usable as ordinary anchors without JavaScript.
const tracks = document.querySelector('.tracks');
const tabs = [...tracks.querySelectorAll('a')];
const courses = tabs.map(tab => document.getElementById(tab.hash.slice(1)));
tracks.setAttribute('role', 'tablist');

function showTrack(active) {
  tabs.forEach((tab, index) => {
    const selected = active === tab;
    tab.setAttribute('aria-selected', selected);
    tab.tabIndex = selected ? 0 : -1;
    courses[index].hidden = !selected;
  });
}

tabs.forEach((tab, index) => {
  const panel = courses[index];
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  tab.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showTrack(tab);
    history.replaceState(null, '', tab.hash);
  });
  tab.addEventListener('keydown', event => {
    const other = tabs[1 - index];
    const keys = { ArrowLeft: other, ArrowRight: other, Home: tabs[0], End: tabs[1], ' ': tab };
    if (!Object.hasOwn(keys, event.key)) return;
    const target = keys[event.key];
    event.preventDefault();
    target.focus();
    target.click();
  });
});

function followTrack() {
  const tab = tabs.find(item => item.hash === location.hash);
  if (tab) {
    showTrack(tab);
    document.getElementById('topics').scrollIntoView({ behavior: 'instant' });
  }
}
const entry = document.getElementById(location.hash.slice(1));
showTrack(tabs[courses.indexOf(entry)] || tabs[0]);
window.addEventListener('hashchange', followTrack);
// Restore direct links after the Hebrew web font has settled the layout.
if (entry) {
  // Prevent the browser's initial smooth scroll from racing the font adjustment.
  document.documentElement.style.scrollBehavior = 'auto';
  document.fonts.ready.then(() => {
    document.documentElement.style.removeProperty('scroll-behavior');
    if (location.hash !== '#' + entry.id) return;
    if (courses.includes(entry)) followTrack();
    else entry.scrollIntoView({ behavior: 'instant' });
  });
}

const topic = document.getElementById('p-topic');
const chosen = new Option();
document.querySelectorAll('[data-course]').forEach(link => {
  const title = link.closest('article').querySelector('h3').textContent;
  link.setAttribute('aria-label', 'לתיאום מפגש בנושא ' + title);
  link.addEventListener('click', () => {
    chosen.text = title;
    topic.prepend(chosen);
    chosen.selected = true;
  });
});

// Native dialogs provide keyboard focus handling and Escape. Keep the file links as fallbacks.
const reader = document.getElementById('reader');
const player = document.getElementById('player');
const video = player.querySelector('video');
const pages = reader.querySelector('.pages');
const zoom = reader.querySelector('.zoom');
if (reader.showModal) {
  [reader, player].forEach(dialog => {
    dialog.querySelector('.dismiss').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
  });
  document.querySelectorAll('[data-brochure]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      reader.showModal();
      pages.classList.remove('zoomed');
      zoom.setAttribute('aria-pressed', 'false');
      pages.scrollTop = 0;
      pages.focus();
    });
  });
  reader.querySelector('.last-page a').addEventListener('click', () => reader.close());
  zoom.addEventListener('click', () => {
    const position = pages.scrollTop / pages.scrollHeight;
    zoom.setAttribute('aria-pressed', pages.classList.toggle('zoomed'));
    pages.scrollTop = position * pages.scrollHeight;
  });
  document.querySelectorAll('[data-film]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      player.querySelector('strong').textContent = link.dataset.film;
      video.src = link.href;
      player.showModal();
      video.play().catch(() => {}); // Native controls remain available when autoplay is blocked.
    });
  });
  player.addEventListener('close', () => video.pause());
}
