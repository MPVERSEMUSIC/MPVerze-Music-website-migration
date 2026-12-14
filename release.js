'use strict';
(() => {
  const toast = document.getElementById('release');
  const link = document.getElementById('release-link');
  const key = 'mpverze-dismissed';
  let active = '';
  async function refresh() {
    if (document.hidden) return;
    try {
      const result = await fetch('latest.json', {cache:'no-store'});
      if (!result.ok) return;
      const item = await result.json();
      if (!/^[A-Za-z0-9_-]{11}$/.test(item.id) || typeof item.title !== 'string' || item.id === active) return;
      active = item.id;
      let dismissed = '';
      try { dismissed = localStorage.getItem(key); } catch {}
      if (dismissed === active) return;
      link.href = 'https://www.youtube.com/watch?v=' + active;
      link.textContent = item.title.split(/\s*\|\s*(?:lyrical video|inspired mix|original soundtrack)/i)[0];
      toast.hidden = false;
    } catch {}
  }
  toast.querySelector('button').addEventListener('click', () => {
    toast.hidden = true;
    try { localStorage.setItem(key, active); } catch {}
  });
  document.addEventListener('visibilitychange', refresh);
  window.setInterval(refresh, 60000);
  refresh();
})();
