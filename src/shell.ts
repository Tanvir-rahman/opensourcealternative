// Tree drawer (mobile) + bottom command bar search over Pagefind.
type Hit = { url: string; title: string; excerpt: string };

export function initShell() {
  const body = document.body;
  const toggle = document.querySelector<HTMLButtonElement>('.tree-toggle')!;
  const setTree = (open: boolean) => {
    body.classList.toggle('tree-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setTree(!body.classList.contains('tree-open')));

  const q = document.querySelector<HTMLInputElement>('#q')!;
  const list = document.querySelector<HTMLUListElement>('#q-results')!;
  let hits: Hit[] = [];
  let active = -1;
  let pf: any;
  let seq = 0;

  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const load = async () => {
    if (pf !== undefined) return pf;
    try {
      pf = await import(/* @vite-ignore */ `${base}/pagefind/pagefind.js`);
    } catch {
      pf = null; // dev server: index only exists after build
    }
    return pf;
  };

  const render = () => {
    list.hidden = hits.length === 0 && q.value.trim() === '';
    q.setAttribute('aria-expanded', String(!list.hidden));
    list.replaceChildren(
      ...(hits.length
        ? hits.map((h, i) => {
            const li = document.createElement('li');
            li.id = `hit-${i}`;
            li.setAttribute('role', 'option');
            li.setAttribute('aria-selected', String(i === active));
            const a = document.createElement('a');
            a.href = h.url;
            a.tabIndex = -1;
            const t = document.createElement('span');
            t.className = 'hit-title';
            t.textContent = h.title;
            const e = document.createElement('span');
            e.className = 'hit-excerpt';
            e.innerHTML = h.excerpt; // pagefind excerpt: escaped text + <mark>
            a.append(t, e);
            li.append(a);
            return li;
          })
        : [Object.assign(document.createElement('li'), { className: 'none', textContent: pf === null ? 'search index builds with npm run build' : 'no match' })]),
    );
    if (active >= 0) q.setAttribute('aria-activedescendant', `hit-${active}`);
    else q.removeAttribute('aria-activedescendant');
  };

  q.addEventListener('input', async () => {
    const term = q.value.trim();
    const my = ++seq;
    if (!term) { hits = []; active = -1; render(); return; }
    const p = await load();
    if (!p) { hits = []; render(); return; }
    const res = await p.search(term);
    const data = await Promise.all(res.results.slice(0, 8).map((r: any) => r.data()));
    if (my !== seq) return;
    hits = data.map((d: any) => ({ url: d.url, title: d.meta?.title ?? d.url, excerpt: d.excerpt }));
    active = hits.length ? 0 : -1;
    render();
  });

  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!hits.length) return;
      e.preventDefault();
      active = (active + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length;
      render();
    } else if (e.key === 'Enter' && active >= 0) {
      e.preventDefault();
      location.href = hits[active].url;
    } else if (e.key === 'Escape') {
      q.value = ''; hits = []; active = -1; render(); q.blur();
    }
  });

  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    const typing = t.closest('input, textarea, [contenteditable]');
    if (e.key === '/' && !typing) { e.preventDefault(); q.focus(); }
    if (e.key === 'Escape' && body.classList.contains('tree-open')) { setTree(false); toggle.focus(); }
  });
}
