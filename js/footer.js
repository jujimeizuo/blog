(() => {
  const stats = document.querySelector('.site-stats');
  if (!stats || location.origin !== 'https://blog.jujimeizuo.cn') return;
  const views = stats.querySelector('#site-pv');
  const visitors = stats.querySelector('#site-uv');
  const cacheKey = 'blog:totals';

  function show({ pv, uv }) {
    if (!Number.isSafeInteger(pv) || !Number.isSafeInteger(uv) || uv > pv ||
        pv < Number(views.textContent) || uv < Number(visitors.textContent)) return false;
    views.textContent = pv;
    visitors.textContent = uv;
    return true;
  }

  try {
    const cached = localStorage.getItem(cacheKey);
    if (cached && show(JSON.parse(cached))) stats.title = '上次更新的统计';
  } catch { /* Storage may be disabled. */ }

  async function update() {
    try {
      const response = await fetch('/api/visits', { method: 'POST', keepalive: true });
      if (!response.ok) return;
      const totals = await response.json();
      if (show(totals)) {
        stats.removeAttribute('title');
        localStorage.setItem(cacheKey, JSON.stringify(totals));
      }
    } catch { /* Keep the last known totals. Retrying could double count. */ }
  }

  if (document.prerendering) {
    document.addEventListener('prerenderingchange', update, { once: true });
  } else {
    update();
  }
})();
