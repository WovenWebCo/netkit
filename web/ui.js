// ui.js — ui-kit 1.4.2 — shell behaviour for plain HTML / vanilla JS. No dependencies. Exposes window.ui.
// React apps use web/react/ui-react.tsx instead (same behaviour, same classes).
// Rules: spec/SPEC.md. Markup contract: docs/MARKUP.md.
//
//   ui.init(options)                     build nav, account menu, footer links, skip link, Menu button
//   ui.status(text, kind?, button?)      kind: '' | 'err'. Status line + a message beside `button` [X1][X2]
//   ui.busy(button, label, fn, opts?)    run async fn with the button showing `label` and locked [C6][X9]
//   ui.validate(form, rules)             check fields as people leave them; returns check(button) for submit [X4]
//   ui.seg(el, value, onPick)            segmented control [C5]
//   ui.pager(el, options)                Show more, or Previous / Next, under a long list [D6]
//   ui.guard(form)                       warn before leaving with unsaved edits [X7]
//   ui.toast(text, action?, onAction?)   bottom message, optional action such as Undo [X3]
//   ui.copy(text, button?)               clipboard + status
//   ui.crumbs(trail)                     breadcrumb from root to the current page's parent [N2]
//   ui.remember()                        save this page's URL (filters, sort) for the way back [N2]
//   ui.fmt.date|time|dateTime|num|ago|when   UK-style formatting [T3]
//   ui.setTheme('auto'|'light'|'dark')   remembered per browser [F3]
//   ui.search(find, { placeholder })     search box in the title bar that finds, copies and opens [L8]
//   ui.secret(el, getValue, { onUse })   masked value with Show (hides again after 30s) and Copy [C7]
(() => {
  const VERSION = '1.4.2';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const mk = area => ({
    get: k => { try { return window[area].getItem(k); } catch { return null; } },
    set: (k, v) => { try { window[area].setItem(k, v); } catch {} },
  });
  const store = mk('localStorage'), session = mk('sessionStorage');

  // [F3] Theme first. For zero flash, also put this line inline in <head>:
  // <script>try{const t=localStorage.getItem('ui-theme');if(t&&t!=='auto')document.documentElement.dataset.theme=t}catch{}</script>
  function setTheme(v) {
    if (v === 'auto') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = v;
    store.set('ui-theme', v);
  }
  { const t = store.get('ui-theme'); if (t && t !== 'auto') document.documentElement.dataset.theme = t; }

  // ── Feedback [X1][X2] ────────────────────────────────────────────────────────
  // Pass the button explicitly when you have it (always after an await). Without one, the message
  // still goes beside the button clicked in the last 800ms, which covers simple synchronous handlers.
  let last = null;
  document.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b) last = { b, t: Date.now() };
  }, true);

  function flash(b, text, kind) {
    const r = b.getBoundingClientRect();
    b.dataset.flashAt = r.left + r.width / 2 > innerWidth / 2 ? 'end' : 'start';
    b.dataset.flash = text;
    b.dataset.kind = kind;
    clearTimeout(b._flash);
    b.style.setProperty('--flash-w', Math.min(320, (b.dataset.flashAt === 'end' ? r.right : innerWidth - r.left) - 12) + 'px');
    b._flash = setTimeout(() => { delete b.dataset.flash; }, Math.max(1600, text.length * 60)); // longer text, longer to read
  }

  function say(text, kind = '') {
    const s = $('#status');
    if (s) { (s.querySelector('.msg') || s).textContent = text; s.dataset.kind = kind; }
  }
  function status(text, kind = '', button) {
    say(text, kind);
    const b = button || (last && Date.now() - last.t < 800 && !last.b.closest('nav, .title, .seg, .toast, .acct-menu') ? last.b : null);
    if (b) flash(b, text, kind);
  }

  // [C6] Busy button: shows `label`, ignores further clicks, restores itself. Throw an Error to report a failure:
  // inside a form it stays above the buttons until the next try [X9]; elsewhere it shows above the button [X1].
  async function busy(button, label, fn, { failed } = {}) {
    if (button.getAttribute('aria-busy') === 'true') return;
    const form = button.closest('form');
    form?.querySelector('[data-failed]')?.remove();
    const text = button.textContent;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    button.textContent = label;
    try { return await fn(); }
    catch (e) {
      console.error(e);
      // TypeErrors are the browser's own wording ("Failed to fetch"), not something to show people
      const why = !navigator.onLine ? 'You\'re offline. Check your connection and try again.'
        : !e?.message || e instanceof TypeError ? 'Something went wrong. Try again.' : e.message;
      if (!form) return status(why, 'err', button);
      (button.closest('.row') || button).insertAdjacentHTML('beforebegin', `<div class="notice err" role="alert" data-failed>` +
        `<b>${esc(failed || 'Not saved.')}</b> ${esc(why)}${failed ? '' : ' Your changes are still here.'}</div>`);
      say(failed || 'Not saved', 'err');
    }
    finally {
      button.textContent = text;
      button.removeAttribute('aria-busy');
      button.removeAttribute('aria-disabled');
    }
  }

  // [X7] Unsaved changes: mark on first edit, warn on leaving the page. Call .clean() after a successful save.
  function guard(form, message = 'Unsaved changes') {
    let dirty = false;
    const set = v => {
      if (v === dirty) return;
      dirty = v;
      form.toggleAttribute('data-dirty', v);
      if (v) say(message);
    };
    form.addEventListener('input', () => set(true));
    form.addEventListener('reset', () => set(false));
    addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    return { clean: () => set(false), get dirty() { return dirty; } };
  }

  // [X4] rules: { fieldId: value => 'what to fix' or '' }. Messages go in #fieldId-err.
  // Checks a field when it's left, re-checks while typing once it has an error, clears on reset.
  // Returns check(button): true when all is well; otherwise focuses the first problem and says how many.
  function validate(form, rules) {
    const show = (id, msg) => {
      const el = document.getElementById(id);
      document.getElementById(id + '-err').textContent = msg;
      if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      return !msg;
    };
    const check = id => show(id, rules[id](document.getElementById(id).value.trim()) || '');
    for (const id in rules) {
      const el = document.getElementById(id);
      // Not while a button is being pressed: the new message would push the button away and lose the click
      el.addEventListener('blur', () => { if (!form.querySelector('button:active')) check(id); });
      el.addEventListener('input', () => { if (el.hasAttribute('aria-invalid')) check(id); });
    }
    form.addEventListener('reset', () => { for (const id in rules) show(id, ''); });
    return button => {
      const bad = Object.keys(rules).filter(id => !check(id));
      if (!bad.length) return true;
      document.getElementById(bad[0]).focus();
      status(bad.length === 1 ? 'Fix 1 field' : `Fix ${bad.length} fields`, 'err', button);
      return false;
    };
  }

  // [C5] Segmented control: marks the pressed button. Returns mark(value) to change it from code.
  function seg(el, value, onPick) {
    const mark = v => el.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.value === v));
    mark(value);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { mark(b.value); onPick(b.value); } });
    return mark;
  }

  // [D6] Under a long list. Both kinds use one number, `page` (from 1); call again after every render:
  //   default        "Show 50 more"      rows = list.slice(0, page * size)
  //   pages: true    Previous / Next     rows = list.slice((page - 1) * size, page * size)
  function pager(el, { total, page, size = 50, pages = false, onPage }) {
    const last = Math.ceil(total / size), had = el.contains(document.activeElement) && document.activeElement.value;
    const btn = (to, label, off) => `<button type="button" value="${to}"${off ? ' disabled' : ''}>${label}</button>`;
    el.innerHTML = last < 2 ? '' : pages
      ? btn(page - 1, 'Previous', page <= 1) + `<span class="count">Page ${fmt.num(page)} of ${fmt.num(last)}</span>` + btn(page + 1, 'Next', page >= last)
      : (page < last ? btn(page + 1, `Show ${Math.min(size, total - page * size)} more`) : '') +
        `<span class="count">Showing ${fmt.num(Math.min(total, page * size))} of ${fmt.num(total)}</span>`;
    el.onclick = e => { const b = e.target.closest('button'); if (b) onPage(+b.value); };
    // Redrawing must not drop the keyboard user's place: stay on the same button, or the one that's left
    if (had) (el.querySelector(+had < page ? 'button:first-of-type:enabled' : 'button:last-of-type:enabled') || el.querySelector('button:enabled'))?.focus();
  }

  // [D1] The whole row opens what its link opens. The link inside is what the keyboard uses.
  document.addEventListener('click', e => {
    const tr = e.target.closest('tr[data-href]');
    if (tr && !e.target.closest('a, button, input, select, label') && !String(getSelection())) location.href = tr.dataset.href;
  });

  async function copy(text, button) {
    if (!text) return status('Nothing to copy', 'err', button);
    try { await navigator.clipboard.writeText(text); status('Copied', '', button); }
    catch { status('Copy blocked by browser', 'err', button); }
  }

  // [X3] Toast with an optional action (Undo). Up to three stack, so a second removal doesn't lose the first Undo.
  // The countdown waits while the pointer or keyboard focus is on it.
  function toast(text, action, onAction, ms = 6000) {
    let box = $('.toasts');
    if (!box) {
      box = document.createElement('div');
      box.className = 'toasts';
      box.setAttribute('role', 'status');
      document.body.append(box);
    }
    if (box.children.length > 2) box.firstChild.remove();
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span>${esc(text)}</span>`;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = action;
      b.onclick = () => { t.remove(); onAction?.(); };
      t.append(b);
    }
    box.append(t);
    let timer;
    const go = () => { clearTimeout(timer); timer = setTimeout(() => t.remove(), ms); };
    for (const e of ['pointerenter', 'focusin']) t.addEventListener(e, () => clearTimeout(timer));
    for (const e of ['pointerleave', 'focusout']) t.addEventListener(e, go);
    go();
  }

  // ── Formatting [T3] ──────────────────────────────────────────────────────────
  const fmt = {
    locale: 'en-GB',
    date: d => new Intl.DateTimeFormat(fmt.locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)),
    time: d => new Intl.DateTimeFormat(fmt.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d)),
    dateTime: d => fmt.date(d) + ', ' + fmt.time(d),
    num: (n, opts) => new Intl.NumberFormat(fmt.locale, opts).format(n),
    // "just now", "5 minutes ago", "yesterday", "in 3 days"; more than a week either way shows the date
    ago(d) {
      const s = (Date.now() - new Date(d)) / 1000, far = Math.abs(s), rtf = new Intl.RelativeTimeFormat(fmt.locale, { numeric: 'auto' });
      if (far < 45) return 'just now';
      if (far < 3600) return rtf.format(-Math.round(s / 60), 'minute');
      if (far < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
      if (far < 604800) return rtf.format(-Math.round(s / 86400), 'day');
      return fmt.date(d);
    },
    // HTML: relative time with the exact time on hover and for screen readers; no date shows a dash
    when: d => d == null ? '—' : `<time data-ago datetime="${new Date(d).toISOString()}" title="${fmt.dateTime(d)}">${fmt.ago(d)}</time>`,
  };

  // Keep "5 minutes ago" true while the page stays open
  setInterval(() => document.querySelectorAll('time[data-ago]').forEach(t => { t.textContent = fmt.ago(t.dateTime); }), 30000);

  // ── Shell [L1] ───────────────────────────────────────────────────────────────
  let cfg = { pages: [], icons: {}, section: null, canonical: null };
  const icon = k => `<svg class="ico" viewBox="0 0 16 16" aria-hidden="true">${cfg.icons[k] || ''}</svg>`;
  const here = () => location.pathname.split('/').pop() || 'index.html';

  // options:
  //   pages     [{ href, label, icon }] and '-' for a divider
  //   icons     { key: '<path …/>' } 16×16 line icons
  //   section   href of the nav item to mark current on pages not in the nav (detail pages)
  //   canonical this page's identity for the way back, e.g. 'site.html?id=3' (default: file name)
  //   account   { name, email, settingsHref?, others?: [{ name, email }], onSwitch?(acc), onSignOut() }  [L7]
  //   links     [{ href, label }] legal links: Privacy, Terms…  [L7]
  //   version   app version shown after the links
  function init(options = {}) {
    cfg = { ...cfg, ...options, section: options.section ?? options.parent ?? null };
    const nav = $('#nav'), main = $('main'), win = $('.win'), title = $('.title'), st = $('#status');
    const { account, links = [], version } = cfg;
    const footHtml = [...links.map(l => `<a href="${esc(l.href)}">${esc(l.label)}</a>`), version && `<span>v${esc(version)}</span>`]
      .filter(Boolean).join('<span aria-hidden="true"> · </span>');

    // [N1] Nav with the current page (or its section) marked
    if (nav) {
      nav.innerHTML = cfg.pages.map(p => p === '-' ? '<hr>' :
        `<a href="${esc(p.href)}"${p.href === here() ? ' aria-current="page"' : p.href === cfg.section ? ' aria-current="true"' : ''}>` +
        `${icon(p.icon)}<span>${esc(p.label)}</span></a>`).join('');
      // Phones: account and legal links live at the bottom of the menu panel instead of the title bar and status line
      if (account || footHtml) nav.insertAdjacentHTML('beforeend', '<div class="nav-extra">' +
        (account ? `<p class="who">Signed in as <b>${esc(account.email || account.name)}</b></p>` +
          (account.settingsHref ? `<a href="${esc(account.settingsHref)}">Account settings</a>` : '') +
          (account.others || []).map((o, i) => `<button type="button" data-switch="${i}">Switch to ${esc(o.email || o.name)}</button>`).join('') +
          '<button type="button" data-signout>Sign out</button>' : '') +
        (footHtml ? `<p class="foot">${footHtml}</p>` : '') + '</div>');
    }

    // [L7] Account button + menu in the title bar
    if (account && title) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'acct';
      b.setAttribute('popovertarget', 'acct-menu');
      b.setAttribute('aria-label', 'Account: ' + account.name);
      b.innerHTML = `<span>${esc(account.name)}</span>`;
      title.append(b);
      const m = document.createElement('div');
      m.id = 'acct-menu';
      m.className = 'acct-menu';
      m.popover = 'auto';
      m.innerHTML = `<p class="who">Signed in as <b>${esc(account.email || account.name)}</b></p>` +
        (account.settingsHref ? `<a href="${esc(account.settingsHref)}">Account settings</a>` : '') +
        ((account.others || []).length ? '<hr>' + account.others.map((o, i) => `<button type="button" data-switch="${i}">Switch to ${esc(o.email || o.name)}</button>`).join('') : '') +
        '<hr><button type="button" data-signout>Sign out</button>';
      document.body.append(m);
      // Browsers without anchor positioning: place the menu under the button by hand
      if (!CSS.supports('position-area: bottom')) m.addEventListener('toggle', e => {
        if (e.newState !== 'open') return;
        const r = b.getBoundingClientRect();
        Object.assign(m.style, { position: 'fixed', margin: '0', inset: 'auto', top: r.bottom + 4 + 'px', right: Math.max(8, innerWidth - r.right) + 'px' });
      });
    }
    if (account) document.addEventListener('click', e => {
      const sw = e.target.closest('[data-switch]'), so = e.target.closest('[data-signout]');
      if (sw) account.onSwitch?.(account.others[+sw.dataset.switch]);
      if (so) account.onSignOut?.();
    });

    // [X2] Status line: message on the left (announced to screen readers), legal links on the right
    if (st) {
      st.removeAttribute('role');
      st.innerHTML = `<span class="msg" role="status"></span>` + (footHtml ? `<span class="foot">${footHtml}</span>` : '');
    }

    // [N3] Skip link
    if (main) {
      main.id ||= 'main';
      main.tabIndex = -1;
      const a = document.createElement('a');
      a.className = 'skip';
      a.href = '#' + main.id;
      a.textContent = 'Skip to content';
      document.body.prepend(a);
    }

    // [L1] Menu button (only visible on phones)
    if (win && title && nav) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-btn';
      btn.setAttribute('aria-controls', nav.id);
      const set = open => {
        win.toggleAttribute('data-open', open);
        btn.setAttribute('aria-expanded', open);
        btn.textContent = open ? 'Close' : 'Menu';
      };
      btn.onclick = () => set(!win.hasAttribute('data-open'));
      addEventListener('keydown', e => { if (e.key === 'Escape' && win.hasAttribute('data-open')) { set(false); btn.focus(); } });
      set(false);
      title.append(btn);
    }

    // [L3] Let the page reach the screen edges so CSS can pad for the notch and home bar
    const vp = document.querySelector('meta[name=viewport]');
    if (vp && !vp.content.includes('viewport-fit')) vp.content += ', viewport-fit=cover';

    remember();
  }

  // [N2] Save this page's exact URL (with its filters) so breadcrumbs lead back to it as it was.
  // Call again after changing the URL with history.replaceState (e.g. when a filter changes).
  function remember() { session.set('ui-return:' + (cfg.canonical || here()), here() + location.search); }

  // [N2] Breadcrumb from the root to this page's parent: trail = [{ href, label }, …].
  // Each link goes to that level, with its filters restored. The parent link steps back in history
  // when we came straight from it, so its scroll position survives too. On phones only the parent shows.
  function crumbs(trail) {
    if (typeof trail === 'string') { // 1.0 form: crumbs('Item label') with init({ section })
      const p = cfg.pages.find(x => x.href === cfg.section);
      return p && crumbs([{ href: p.href, label: p.label }]);
    }
    if (!trail?.length) return;
    const el = document.createElement('div');
    el.className = 'crumbs';
    el.setAttribute('role', 'navigation');
    el.setAttribute('aria-label', 'Breadcrumb');
    el.innerHTML = trail.map(t => `<a href="${esc(session.get('ui-return:' + t.href) || t.href)}">${esc(t.label)}</a>`)
      .join('<span aria-hidden="true">›</span>');
    el.addEventListener('click', e => {
      const a = e.target.closest('a');
      if (!a) return;
      let ref = null;
      try { ref = new URL(document.referrer); } catch {}
      const to = new URL(a.href);
      if (ref && ref.origin === to.origin && ref.pathname + ref.search === to.pathname + to.search && history.length > 1) {
        e.preventDefault();
        history.back();
      }
    });
    $('main').prepend(el);
  }

  // [L8] Title-bar search. find(q) returns up to ~8 items: { label, value?, copy?: string, href?: string }.
  // Enter (or click) copies `copy`, or opens `href`. Arrow keys move. "/" focuses it from anywhere.
  function search(find, { placeholder = 'Search' } = {}) {
    const title = $('.title');
    if (!title) return;
    const box = document.createElement('div');
    box.className = 'search';
    box.innerHTML = `<input type="search" role="combobox" aria-expanded="false" aria-controls="search-list" aria-autocomplete="list" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" autocomplete="off"><ul id="search-list" role="listbox" hidden></ul>`;
    title.insertBefore(box, title.querySelector('.acct, .menu-btn'));
    const input = box.querySelector('input'), list = box.querySelector('ul');
    let items = [], sel = 0;
    const close = () => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const mark = i => {
      sel = i;
      [...list.children].forEach((li, j) => li.setAttribute('aria-selected', j === i));
      if (list.children[i]?.id) { input.setAttribute('aria-activedescendant', list.children[i].id); list.children[i].scrollIntoView({ block: 'nearest' }); }
    };
    const render = () => {
      const q = input.value.trim();
      if (!q) return close();
      items = find(q).slice(0, 8);
      list.innerHTML = items.length ? items.map((it, i) =>
        `<li role="option" id="sr-${i}"><span class="k">${esc(it.label)}</span>` +
        (it.value != null ? `<span class="v">${esc(it.value)}</span>` : '') +
        `<span class="do">${it.copy != null ? 'Copy' : 'Open'}</span></li>`).join('')
        : `<li class="none" role="option" aria-disabled="true">Nothing matches “${esc(q)}”</li>`;
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      mark(0);
    };
    const pick = i => {
      const it = items[i];
      if (!it) return;
      if (it.copy != null) {
        navigator.clipboard.writeText(it.copy).then(() => status('Copied ' + it.label), () => status('Copy blocked by browser', 'err'));
        input.select();
      }
      else if (it.href) location.href = it.href;
    };
    input.addEventListener('input', render);
    input.addEventListener('focus', () => input.value && render());
    input.addEventListener('keydown', e => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(sel + 1, items.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(sel - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape') { close(); }
    });
    list.addEventListener('mousedown', e => e.preventDefault());
    list.addEventListener('click', e => { const li = e.target.closest('li[id]'); if (li) pick([...list.children].indexOf(li)); });
    input.addEventListener('blur', close);
    addEventListener('keydown', e => {
      if (e.key === '/' && !e.target.closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); input.focus(); }
    });
    return input;
  }

  // [C7] Secret: el holds a .secret-val span and Show / Copy buttons (data-show, data-copy).
  // Shows for 30 seconds, then masks again. onUse('shown' | 'copied') is for an audit trail.
  function secret(el, getValue, { onUse, seconds = 30 } = {}) {
    const val = el.querySelector('.secret-val'), show = el.querySelector('[data-show]'), cp = el.querySelector('[data-copy]');
    const mask = '•'.repeat(10);
    let timer;
    const hide = () => { clearTimeout(timer); val.textContent = mask; show.textContent = 'Show'; };
    hide();
    show.addEventListener('click', () => {
      if (show.textContent === 'Hide') return hide();
      val.textContent = getValue();
      show.textContent = 'Hide';
      timer = setTimeout(hide, seconds * 1000);
      status(`Shown for ${seconds} seconds`, '', show);
      onUse?.('shown');
    });
    cp?.addEventListener('click', () => { copy(getValue(), cp); onUse?.('copied'); });
  }

  window.ui = { version: VERSION, init, status, busy, guard, validate, seg, pager, copy, toast, fmt, crumbs, remember, setTheme, search, secret, esc };
})();
