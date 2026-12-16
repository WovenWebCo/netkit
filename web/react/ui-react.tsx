// ui-react.tsx — ui-kit 1.4.2 — the same shell behaviour as web/ui.js, for React and Next.js.
// Styling comes only from web/ui.css (import it once, globally). These components render the
// classes in docs/MARKUP.md and add behaviour; they take no style props on purpose.
// Next.js App Router: this file is a client module. Rules: spec/SPEC.md.
// fmt, flash, busy and useValidate mirror web/ui.js: change both together.
'use client';
import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

type Kind = '' | 'err';
type ToastState = { text: string; action?: string; onAction?: () => void; ms: number; id: number };
let toastId = 0;
type Ui = {
  /** [X1][X2] Status line + a message above `button` (pass it after an await; without it, the button clicked in the last 800ms) */
  status: (text: string, kind?: Kind, button?: HTMLElement | null) => void;
  toast: (text: string, action?: string, onAction?: () => void, ms?: number) => void;
  copy: (text: string | undefined | null, button?: HTMLElement | null) => Promise<void>;
  /** [C6][X9] Run fn with the button showing `label` and locked. Throw an Error to report a failure: inside a form it stays above the buttons until the next try, elsewhere it shows above the button. */
  busy: <T>(button: HTMLElement, label: string, fn: () => Promise<T>, opts?: { failed?: string }) => Promise<T | undefined>;
  /** Status line only, no message beside a button */
  say: (text: string, kind?: Kind) => void;
  setTheme: (v: 'auto' | 'light' | 'dark') => void;
};

const Ctx = createContext<Ui | null>(null);
const StatusCtx = createContext<{ text: string; kind: Kind }>({ text: '', kind: '' });

export function useUi(): Ui {
  const ui = useContext(Ctx);
  if (!ui) throw new Error('useUi() must be used inside <UiProvider>');
  return ui;
}

export function setTheme(v: 'auto' | 'light' | 'dark') {
  const r = document.documentElement;
  if (v === 'auto') delete r.dataset.theme; else r.dataset.theme = v;
  try { localStorage.setItem('ui-theme', v); } catch {}
}

// Put once in <head> so a saved theme applies before first paint. In a Next.js server layout paste the
// string itself (see README.md): server components can't read values from a client file.
export const themeScript =
  "try{const t=localStorage.getItem('ui-theme');if(t&&t!=='auto')document.documentElement.dataset.theme=t}catch{}";

// [T3] UK-style formatting. Same output as ui.fmt in web/ui.js.
export const fmt = {
  locale: 'en-GB',
  date: (d: Date | number | string) => new Intl.DateTimeFormat(fmt.locale, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)),
  time: (d: Date | number | string) => new Intl.DateTimeFormat(fmt.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(d)),
  dateTime: (d: Date | number | string) => fmt.date(d) + ', ' + fmt.time(d),
  num: (n: number, opts?: Intl.NumberFormatOptions) => new Intl.NumberFormat(fmt.locale, opts).format(n),
  ago(d: Date | number | string) {
    const s = (Date.now() - +new Date(d)) / 1000, far = Math.abs(s), rtf = new Intl.RelativeTimeFormat(fmt.locale, { numeric: 'auto' });
    if (far < 45) return 'just now';
    if (far < 3600) return rtf.format(-Math.round(s / 60), 'minute');
    if (far < 86400) return rtf.format(-Math.round(s / 3600), 'hour');
    if (far < 604800) return rtf.format(-Math.round(s / 86400), 'day');
    return fmt.date(d);
  },
};

/** Relative time with the exact time on hover: <When at={device.lastSeen} /> */
export function When({ at }: { at: Date | number | string | null | undefined }) {
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(t); }, []); // keeps "5 minutes ago" true
  if (at == null) return <>—</>;
  return <time dateTime={new Date(at).toISOString()} title={fmt.dateTime(at)}>{fmt.ago(at)}</time>;
}

function flash(b: HTMLElement & { _flash?: number }, text: string, kind: Kind) {
  const r = b.getBoundingClientRect();
  b.dataset.flashAt = r.left + r.width / 2 > innerWidth / 2 ? 'end' : 'start';
  b.dataset.flash = text;
  b.dataset.kind = kind;
  window.clearTimeout(b._flash);
  b.style.setProperty('--flash-w', Math.min(320, (b.dataset.flashAt === 'end' ? r.right : innerWidth - r.left) - 12) + 'px');
  b._flash = window.setTimeout(() => { delete b.dataset.flash; }, Math.max(1600, text.length * 60));
}

// [X3] One toast. The countdown waits while the pointer or keyboard focus is on it.
function Toast({ t, onDone }: { t: ToastState; onDone: () => void }) {
  const timer = useRef<number | undefined>(undefined), done = useRef(onDone);
  done.current = onDone;
  const stop = () => window.clearTimeout(timer.current);
  const go = () => { stop(); timer.current = window.setTimeout(() => done.current(), t.ms); };
  useEffect(() => { go(); return stop; }, []);
  return (
    <div className="toast" onPointerEnter={stop} onPointerLeave={go} onFocus={stop} onBlur={go}>
      <span>{t.text}</span>
      {t.action && <button type="button" onClick={() => { onDone(); t.onAction?.(); }}>{t.action}</button>}
    </div>
  );
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [st, setSt] = useState<{ text: string; kind: Kind }>({ text: '', kind: '' });
  const [toasts, setToasts] = useState<ToastState[]>([]);
  const last = useRef<{ b: HTMLElement; t: number } | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const b = (e.target as Element | null)?.closest?.('button');
      if (b) last.current = { b: b as HTMLElement, t: Date.now() };
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  const say = useCallback((text: string, kind: Kind = '') => setSt({ text, kind }), []);
  const status = useCallback((text: string, kind: Kind = '', button?: HTMLElement | null) => {
    setSt({ text, kind });
    const l = last.current;
    const b = button || (l && Date.now() - l.t < 800 && !l.b.closest('nav, .title, .seg, .toast, .acct-menu') ? l.b : null);
    if (b) flash(b, text, kind);
  }, []);

  const toast = useCallback((text: string, action?: string, onAction?: () => void, ms = 6000) => {
    // Up to three stack, so a second removal doesn't lose the first Undo
    setToasts(ts => [...ts.slice(-2), { text, action, onAction, ms, id: ++toastId }]);
  }, []);

  const copy = useCallback(async (text: string | undefined | null, button?: HTMLElement | null) => {
    if (!text) return status('Nothing to copy', 'err', button);
    try { await navigator.clipboard.writeText(text); status('Copied', '', button); }
    catch { status('Copy blocked by browser', 'err', button); }
  }, [status]);

  const busy = useCallback(async <T,>(button: HTMLElement, label: string, fn: () => Promise<T>, { failed }: { failed?: string } = {}) => {
    if (button.getAttribute('aria-busy') === 'true') return undefined;
    const form = button.closest('form');
    form?.querySelector('[data-failed]')?.remove();
    const text = button.textContent;
    button.setAttribute('aria-busy', 'true');
    button.setAttribute('aria-disabled', 'true');
    button.textContent = label;
    try { return await fn(); }
    catch (e) {
      console.error(e);
      const why = !navigator.onLine ? 'You\'re offline. Check your connection and try again.'
        : !(e as Error)?.message || e instanceof TypeError ? 'Something went wrong. Try again.' : (e as Error).message;
      if (!form) { status(why, 'err', button); return undefined; }
      const box = document.createElement('div'), b = document.createElement('b');
      box.className = 'notice err';
      box.setAttribute('role', 'alert');
      box.dataset.failed = '';
      b.textContent = failed || 'Not saved.';
      box.append(b, ' ' + why + (failed ? '' : ' Your changes are still here.'));
      (button.closest('.row') || button).before(box);
      say(failed || 'Not saved', 'err');
      return undefined;
    }
    finally { button.textContent = text; button.removeAttribute('aria-busy'); button.removeAttribute('aria-disabled'); }
  }, [status, say]);

  const ui = useRef<Ui>({ status, say, toast, copy, busy, setTheme });

  return (
    <Ctx.Provider value={ui.current}>
      <StatusCtx.Provider value={st}>
        {children}
        <div className="toasts" role="status">
          {toasts.map(t => <Toast key={t.id} t={t} onDone={() => setToasts(ts => ts.filter(x => x.id !== t.id))} />)}
        </div>
      </StatusCtx.Provider>
    </Ctx.Provider>
  );
}

/**
 * [X7] Warn before leaving with unsaved edits. `dirty` comes from your form state.
 * Covers closing the tab, reloading and full page loads. Client-side route changes (Next.js <Link>,
 * router.push) do not fire beforeunload: guard those in your router if the app needs it.
 */
export function useUnsaved(dirty: boolean, message = 'Unsaved changes') {
  const { say } = useUi();
  useEffect(() => {
    if (!dirty) return;
    say(message);
    const onLeave = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    addEventListener('beforeunload', onLeave);
    return () => removeEventListener('beforeunload', onLeave);
  }, [dirty, message, say]);
}

// [X2][L7] Status line: message left, legal links right
export function StatusLine({ foot }: { foot?: ReactNode }) {
  const { text, kind } = useContext(StatusCtx);
  return (
    <div className="status" id="status" data-kind={kind}>
      <span className="msg" role="status">{text}</span>
      {foot && <span className="foot">{foot}</span>}
    </div>
  );
}

export type Page = { href: string; label: string; icon?: string } | '-';
export type Account = {
  name: string; email?: string; settingsHref?: string;
  others?: { name: string; email?: string }[];
  onSwitch?: (a: { name: string; email?: string }) => void;
  onSignOut: () => void;
};

function Foot({ links = [], version, Link }: { links?: { href: string; label: string }[]; version?: string; Link: any }) {
  const parts: ReactNode[] = links.map(l => <Link key={l.href} href={l.href}>{l.label}</Link>);
  if (version) parts.push(<span key="v">v{version}</span>);
  return <>{parts.map((p, i) => <span key={i}>{i > 0 && <span aria-hidden="true"> · </span>}{p}</span>)}</>;
}

function AccountItems({ account, Link }: { account: Account; Link: any }) {
  return (
    <>
      <p className="who">Signed in as <b>{account.email || account.name}</b></p>
      {account.settingsHref && <Link href={account.settingsHref}>Account settings</Link>}
      {account.others?.map(o => (
        <button key={o.email || o.name} type="button" onClick={() => account.onSwitch?.(o)}>Switch to {o.email || o.name}</button>
      ))}
      <button type="button" onClick={account.onSignOut}>Sign out</button>
    </>
  );
}

/**
 * [L1] The window. `current` is the active path; `section` marks a nav item on detail pages.
 * `wide` [L5] allows 1280px for dashboards. `Link` lets Next.js pass its <Link>.
 */
export function Shell({ title, pages, current, section, icons = {}, account, links, version, wide, search, Link = 'a', children }: {
  title: string; pages: Page[]; current: string; section?: string; icons?: Record<string, string>;
  account?: Account; links?: { href: string; label: string }[]; version?: string; wide?: boolean;
  /** [L8] A <Search find={…} /> for the title bar */
  search?: ReactNode;
  Link?: any; children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);
  useEffect(() => setOpen(false), [current]);
  const hasFoot = !!(links?.length || version);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className={wide ? 'win wide' : 'win'} data-open={open || undefined}>
        <div className="title">
          {title}
          {search}
          {account && (
            <button type="button" className="acct" popoverTarget="acct-menu" aria-label={'Account: ' + account.name}>
              <span>{account.name}</span>
            </button>
          )}
          <button type="button" className="menu-btn" aria-controls="nav" aria-expanded={open} onClick={() => setOpen(o => !o)}>
            {open ? 'Close' : 'Menu'}
          </button>
        </div>
        <nav id="nav">
          {pages.map((p, i) => p === '-' ? <hr key={i} /> : (
            <Link key={p.href} href={p.href}
              aria-current={p.href === current ? 'page' : p.href === section ? 'true' : undefined}>
              {p.icon && <svg className="ico" viewBox="0 0 16 16" aria-hidden="true" dangerouslySetInnerHTML={{ __html: icons[p.icon] ?? '' }} />}
              <span>{p.label}</span>
            </Link>
          ))}
          {(account || hasFoot) && (
            <div className="nav-extra">
              {account && <AccountItems account={account} Link={Link} />}
              {hasFoot && <p className="foot"><Foot links={links} version={version} Link={Link} /></p>}
            </div>
          )}
        </nav>
        <main id="main" tabIndex={-1}>{children}</main>
        <StatusLine foot={hasFoot ? <Foot links={links} version={version} Link={Link} /> : undefined} />
      </div>
      {account && (
        <div id="acct-menu" className="acct-menu" popover="auto">
          <AccountItems account={account} Link={Link} />
        </div>
      )}
    </>
  );
}

/**
 * [N2] Breadcrumb from the root to this page's parent. Put filters in the URL (?q=) and pass the
 * hrefs with them, so each level comes back as it was.
 */
export function Crumbs({ trail, Link = 'a' }: { trail: { href: string; label: string }[]; Link?: any }) {
  return (
    <div className="crumbs" role="navigation" aria-label="Breadcrumb">
      {trail.map((t, i) => (
        <Fragment key={t.href}>
          {i > 0 && <span aria-hidden="true">›</span>}
          <Link href={t.href}>{t.label}</Link>
        </Fragment>
      ))}
    </div>
  );
}

// Segmented control: 2–4 exclusive options, the pressed button is its own feedback
export function Seg<T extends string>({ label, options, value, onChange }: {
  label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );
}

// [S2] Skeleton cell content: one line tall, matching the loaded row
export function Skel({ width = '60%' }: { width?: string }) {
  return <span className="skel" style={{ width }} />;
}

/**
 * [D6] Under a long list. Both kinds use one number, `page` (from 1):
 * default: "Show 50 more", rows = list.slice(0, page * size)
 * pages: Previous / Next, rows = list.slice((page - 1) * size, page * size)
 */
export function Pager({ total, page, size = 50, pages = false, onPage }: {
  total: number; page: number; size?: number; pages?: boolean; onPage: (page: number) => void;
}) {
  const last = Math.ceil(total / size);
  if (last < 2) return null;
  return (
    <div className="pager" aria-live="polite">
      {pages ? (
        <>
          {/* aria-disabled keeps keyboard focus here on the first and last page */}
          <button type="button" aria-disabled={page <= 1 || undefined} onClick={() => page > 1 && onPage(page - 1)}>Previous</button>
          <span className="count">Page {fmt.num(page)} of {fmt.num(last)}</span>
          <button type="button" aria-disabled={page >= last || undefined} onClick={() => page < last && onPage(page + 1)}>Next</button>
        </>
      ) : (
        <>
          {page < last && <button type="button" onClick={() => onPage(page + 1)}>Show {Math.min(size, total - page * size)} more</button>}
          <span className="count">Showing {fmt.num(Math.min(total, page * size))} of {fmt.num(total)}</span>
        </>
      )}
    </div>
  );
}

/**
 * [X4] rules: { fieldId: value => 'what to fix' or '' }. Render an empty <div className="msg-err" id="fieldId-err" />
 * under each field. Returns check(button): true when all is well; otherwise focuses the first problem.
 *   const check = useValidate(formRef, RULES);   onSubmit: if (!check(button)) return;
 */
export function useValidate(form: RefObject<HTMLFormElement | null>, rules: Record<string, (v: string) => string | undefined>) {
  const { status } = useUi();
  const r = useRef(rules);
  r.current = rules;
  const show = (id: string, msg: string) => {
    const el = document.getElementById(id) as HTMLInputElement | null, out = document.getElementById(id + '-err');
    if (!el || !out) return true;
    out.textContent = msg;
    if (msg) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
    return !msg;
  };
  const check = (id: string) => show(id, r.current[id]((document.getElementById(id) as HTMLInputElement | null)?.value.trim() ?? '') || '');
  useEffect(() => {
    const f = form.current;
    if (!f) return;
    // Not while a button is being pressed: the new message would push the button away and lose the click
    const left = (e: Event) => { const id = (e.target as Element).id; if (r.current[id] && !f.querySelector('button:active')) check(id); };
    const typed = (e: Event) => { const t = e.target as Element; if (r.current[t.id] && t.hasAttribute('aria-invalid')) check(t.id); };
    const reset = () => Object.keys(r.current).forEach(id => show(id, ''));
    f.addEventListener('focusout', left); f.addEventListener('input', typed); f.addEventListener('reset', reset);
    return () => { f.removeEventListener('focusout', left); f.removeEventListener('input', typed); f.removeEventListener('reset', reset); };
  }, []);
  return (button?: HTMLElement | null) => {
    const bad = Object.keys(r.current).filter(id => !check(id));
    if (!bad.length) return true;
    document.getElementById(bad[0])?.focus();
    status(bad.length === 1 ? 'Fix 1 field' : `Fix ${bad.length} fields`, 'err', button);
    return false;
  };
}

export type SearchItem = { label: string; value?: string; copy?: string; href?: string };

/**
 * [L8] Title-bar search: finds, copies and opens. Pass it to <Shell search={…}>.
 * find(q) returns up to ~8 items. Enter or a click copies `copy`, or opens `href` (onOpen, e.g. router.push).
 * Never return secrets from find() [C7].
 */
export function Search({ find, placeholder = 'Search', onOpen }: {
  find: (q: string) => SearchItem[]; placeholder?: string; onOpen?: (href: string) => void;
}) {
  const { status } = useUi();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const items = q.trim() ? find(q.trim()).slice(0, 8) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target as Element)?.closest?.('input, textarea, select, [contenteditable]')) { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const pick = (it?: SearchItem) => {
    if (!it) return;
    if (it.copy != null) {
      navigator.clipboard.writeText(it.copy).then(() => status('Copied ' + it.label), () => status('Copy blocked by browser', 'err'));
      input.current?.select();
    } else if (it.href) {
      setOpen(false);
      if (onOpen) onOpen(it.href); else location.href = it.href;
    }
  };

  return (
    <div className="search">
      <input ref={input} type="search" role="combobox" aria-expanded={open && !!q.trim()} aria-controls="search-list" aria-autocomplete="list"
        aria-activedescendant={open && items[sel] ? `sr-${sel}` : undefined} aria-label={placeholder} placeholder={placeholder} autoComplete="off"
        value={q} onChange={e => { setQ(e.target.value); setOpen(true); setSel(0); }} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)}
        onKeyDown={e => {
          if (!open) return;
          if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, items.length - 1)); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
          else if (e.key === 'Enter') { e.preventDefault(); pick(items[sel]); }
          else if (e.key === 'Escape') setOpen(false);
        }} />
      {open && !!q.trim() && (
        <ul id="search-list" role="listbox" onMouseDown={e => e.preventDefault()}>
          {items.length ? items.map((it, i) => (
            <li key={i} id={`sr-${i}`} role="option" aria-selected={i === sel} onClick={() => pick(it)}>
              <span className="k">{it.label}</span>
              {it.value != null && <span className="v">{it.value}</span>}
              <span className="do">{it.copy != null ? 'Copy' : 'Open'}</span>
            </li>
          )) : <li className="none" role="option" aria-disabled="true">Nothing matches “{q.trim()}”</li>}
        </ul>
      )}
    </div>
  );
}

/**
 * [C7] The value and buttons cells of a secret row in a .kv table:
 * <tr><td>Door code</td><SecretCells value={() => fetchDoorCode(id)} onUse={how => log(how)} /></tr>
 * `value` may be a function that fetches it, so the secret only leaves the server when someone asks.
 */
export function SecretCells({ value, onUse, seconds = 30 }: {
  value: string | (() => Promise<string>); onUse?: (how: 'shown' | 'copied') => void; seconds?: number;
}) {
  const { status, copy } = useUi();
  const [shown, setShown] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const get = async () => (typeof value === 'function' ? value() : value);
  return (
    <>
      <td><span className="secret-val">{shown ?? '•'.repeat(10)}</span></td>
      <td className="act">
        <button type="button" onClick={async e => {
          const b = e.currentTarget;
          if (shown !== null) { window.clearTimeout(timer.current); return setShown(null); }
          setShown(await get());
          timer.current = window.setTimeout(() => setShown(null), seconds * 1000);
          status(`Shown for ${seconds} seconds`, '', b);
          onUse?.('shown');
        }}>{shown !== null ? 'Hide' : 'Show'}</button>{' '}
        <button type="button" onClick={async e => { const b = e.currentTarget; await copy(await get(), b); onUse?.('copied'); }}>Copy</button>
      </td>
    </>
  );
}
