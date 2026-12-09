'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { site } from '@/data/site';
import { inquiryMailto } from '@/lib/inquiry/email';
import { checkField, MESSAGE_MAX, needs, timelines, type Field, type Need } from '@/lib/inquiry/rules';
import { CopyEmail } from '../CopyEmail';
import panel from '../panel/Panel.module.css';
import { INQUIRY_OPEN_EVENT, type InquiryOpenDetail } from './open';
import styles from './InquiryPanel.module.css';

type Draft = Record<Field, string>;
type Status =
  | { kind: 'editing' }
  | { kind: 'sending' }
  | { kind: 'sent'; email: string }
  | { kind: 'failed'; limited: boolean }
  // Sending is off, and the inquiry went to the visitor's own email app; whether it was sent is theirs.
  | { kind: 'handed' };

const DRAFT_KEY = 'inquiry:draft';
const STARTED_KEY = 'inquiry:started';
const empty: Draft = { need: '', message: '', timeline: '', name: '', email: '' };
const order: Field[] = ['need', 'message', 'timeline', 'name', 'email'];

/**
 * Storage can be blocked by privacy settings; the draft then lives only as long as the page. When
 * the visitor started travels with the draft, so a restored draft is not mistaken for a bot.
 */
function loadDraft(): { draft: Draft; startedAt: number } | null {
  try {
    const saved = sessionStorage.getItem(DRAFT_KEY);
    if (!saved) return null;
    return { draft: { ...empty, ...(JSON.parse(saved) as Partial<Draft>) }, startedAt: Number(sessionStorage.getItem(STARTED_KEY)) || 0 };
  } catch {
    return null;
  }
}

function saveDraft(draft: Draft | null, startedAt = 0) {
  try {
    if (draft) {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      sessionStorage.setItem(STARTED_KEY, String(startedAt));
    } else {
      sessionStorage.removeItem(DRAFT_KEY);
      sessionStorage.removeItem(STARTED_KEY);
    }
  } catch {
    // Storage blocked: the draft is kept in the page only.
  }
}

const hasText = (draft: Draft) => order.some((field) => draft[field].trim());

/**
 * "Start a project": every link marked data-inquiry opens this form instead of a mail app. The
 * links stay real mailto: links, so they still work before this script loads.
 */
export function InquiryPanel() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const startedAt = useRef(0);
  const key = useRef('');
  const [draft, setDraft] = useState<Draft>(empty);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<Status>({ kind: 'editing' });
  const [available, setAvailable] = useState(true);

  const focusField = (field: Field) => {
    const target = formRef.current?.querySelector<HTMLElement>(field === 'need' ? 'input[name="need"]' : `#inquiry-${field}`);
    target?.focus();
  };

  const open = useCallback((opening?: string, need?: Need) => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    const saved = loadDraft();
    setDraft((current) => {
      const base = saved?.draft ?? (hasText(current) ? current : empty);
      const started = !base.message.trim() && opening ? { ...base, message: opening } : base;
      // A choice already in the draft is the visitor's; a need chosen on the way in never replaces it.
      return need && !started.need ? { ...started, need } : started;
    });
    setStatus((current) => (current.kind === 'sent' || current.kind === 'handed' ? { kind: 'editing' } : current));
    if (saved?.startedAt) startedAt.current = saved.startedAt;
    if (!startedAt.current) startedAt.current = Date.now();
    // Ask before the visitor types whether sending works; if the check itself fails, the form stays.
    fetch('/api/inquiry', { cache: 'no-store' })
      .then((response) => response.json() as Promise<{ enabled?: boolean }>)
      .then((body) => setAvailable(body.enabled !== false))
      .catch(() => setAvailable(true));
    if (!key.current) key.current = crypto.randomUUID();
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog.showModal();
    // With the first question answered on the way in, the visitor starts at the next one.
    requestAnimationFrame(() => focusField(need ? 'message' : 'need'));
  }, []);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-inquiry]');
      if (!link) return;
      event.preventDefault();
      link.focus();
      open(link.dataset.inquiry || undefined);
    };
    const onOpen = (event: Event) => {
      const detail = (event as CustomEvent<InquiryOpenDetail>).detail;
      open(detail?.opening, detail?.need);
    };
    document.addEventListener('click', onClick, true);
    window.addEventListener(INQUIRY_OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener(INQUIRY_OPEN_EVENT, onOpen);
    };
  }, [open]);

  const update = (field: Field, value: string) => {
    const next = { ...draft, [field]: value };
    setDraft(next);
    saveDraft(hasText(next) ? next : null, startedAt.current);
    if (errors[field]) setErrors((current) => ({ ...current, [field]: checkField(field, value) ?? undefined }));
    if (status.kind === 'failed') setStatus({ kind: 'editing' });
  };

  const blur = (field: Field, next: EventTarget | null) => {
    // Moving straight to Send: submit checks every field, and an error appearing now would shift the
    // button out from under the pointer and swallow the click.
    if (next instanceof HTMLButtonElement && next.type === 'submit') return;
    if (draft[field].trim()) setErrors((current) => ({ ...current, [field]: checkField(field, draft[field]) ?? undefined }));
  };

  const fallbackHref = inquiryMailto(site.email, draft);

  // The draft stays: nothing tells the page whether the visitor sent the email in the end.
  const handOff = () => {
    const link = document.createElement('a');
    link.href = fallbackHref;
    formRef.current?.append(link);
    link.click();
    link.remove();
    setStatus({ kind: 'handed' });
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (status.kind === 'sending') return;
    const found = Object.fromEntries(order.map((field) => [field, checkField(field, draft[field]) ?? undefined])) as Partial<Record<Field, string>>;
    setErrors(found);
    const first = order.find((field) => found[field]);
    if (first) return focusField(first);
    if (!available) return handOff();

    setStatus({ kind: 'sending' });
    const trap = (formRef.current?.elements.namedItem('hp_leave_empty') as HTMLInputElement | null)?.value ?? '';
    try {
      const response = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...draft, trap, elapsedMs: Date.now() - startedAt.current, idempotencyKey: key.current }),
      });
      if (response.ok) {
        setStatus({ kind: 'sent', email: draft.email.trim() });
        setDraft(empty);
        saveDraft(null);
        key.current = crypto.randomUUID();
        startedAt.current = 0;
        return;
      }
      const body = (await response.json().catch(() => ({}))) as { state?: string; field?: Field; message?: string };
      if (body.state === 'invalid' && body.field) {
        setErrors({ [body.field]: body.message });
        setStatus({ kind: 'editing' });
        return focusField(body.field);
      }
      setStatus({ kind: 'failed', limited: response.status === 429 });
    } catch {
      setStatus({ kind: 'failed', limited: false });
    }
  };

  const describedBy = (field: Field, extra?: string) => [errors[field] && `inquiry-${field}-error`, extra].filter(Boolean).join(' ') || undefined;
  const error = (field: Field) =>
    errors[field] && (
      <p id={`inquiry-${field}-error`} className={panel.error}>
        {errors[field]}
      </p>
    );
  const sending = status.kind === 'sending';

  return (
    <dialog
      ref={dialogRef}
      className={panel.dialog}
      aria-labelledby="inquiry-title"
      onClose={() => openerRef.current?.focus()}
      onClick={(event) => event.target === dialogRef.current && dialogRef.current?.close()}
    >
      <div className={panel.frame}>
        <header className={panel.head}>
          <h2 id="inquiry-title" className={panel.title}>
            Start a project
          </h2>
          <button type="button" className={panel.close} onClick={() => dialogRef.current?.close()}>
            Close
          </button>
        </header>

        {status.kind === 'handed' ? (
          <div className={`${panel.body} ${styles.stack}`} role="status">
            <p className={styles.sentTitle}>Your email app should open with this ready to send.</p>
            <p className={panel.note}>Nothing opened? Copy James’s address and paste your message into any email.</p>
            <div className={styles.fallback}>
              <a href={fallbackHref} className={panel.mail}>
                Open it again
              </a>
              <CopyEmail email={site.email} />
            </div>
            <button type="button" className={`${panel.submit} ${styles.send}`} onClick={() => setStatus({ kind: 'editing' })}>
              <span>Back to the form</span>
              <span aria-hidden className={panel.arrow}>
                ←
              </span>
            </button>
          </div>
        ) : status.kind === 'sent' ? (
          <div className={`${panel.body} ${styles.stack}`} role="status">
            <p className={styles.sentTitle}>Sent. James will reply to {status.email}.</p>
            <p className={panel.note}>Replies usually arrive within one business day.</p>
            <button type="button" className={`${panel.submit} ${styles.send}`} onClick={() => dialogRef.current?.close()}>
              <span>Done</span>
              <span aria-hidden className={panel.arrow}>
                →
              </span>
            </button>
          </div>
        ) : (
          <form ref={formRef} className={`${panel.body} ${styles.stack}`} onSubmit={submit} noValidate aria-busy={sending}>
            <fieldset className={panel.field} aria-describedby={describedBy('need')} aria-invalid={errors.need ? true : undefined}>
              <legend className={`${panel.label} ${styles.legend}`}>What do you need?</legend>
              <div className={panel.rows}>
                {needs.map((need, i) => (
                  <label key={need.id} className={panel.row}>
                    <input type="radio" name="need" value={need.id} checked={draft.need === need.id} disabled={sending} onChange={() => update('need', need.id)} />
                    <span aria-hidden className={panel.number}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>{need.label}</span>
                  </label>
                ))}
              </div>
              {error('need')}
            </fieldset>

            <div className={panel.field}>
              <label htmlFor="inquiry-message" className={panel.label}>
                Tell me about it
              </label>
              <textarea
                id="inquiry-message"
                className={panel.input}
                rows={4}
                maxLength={MESSAGE_MAX + 200}
                value={draft.message}
                readOnly={sending}
                placeholder="What it’s for, who will use it, and anything you already have."
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={describedBy('message')}
                onChange={(event) => update('message', event.target.value)}
                onBlur={(event) => blur('message', event.relatedTarget)}
              />
              {draft.message.length > MESSAGE_MAX - 200 && (
                <p className={`${panel.label} ${styles.count}`}>
                  {draft.message.trim().length.toLocaleString('en')}/{MESSAGE_MAX.toLocaleString('en')}
                </p>
              )}
              {error('message')}
            </div>

            <div className={panel.field}>
              <label htmlFor="inquiry-timeline" className={panel.label}>
                When do you need it? <span className={styles.optional}>Optional</span>
              </label>
              <select
                id="inquiry-timeline"
                className={panel.input}
                value={draft.timeline}
                disabled={sending}
                aria-describedby={describedBy('timeline')}
                onChange={(event) => update('timeline', event.target.value)}
              >
                <option value="">Choose a timeframe</option>
                {timelines.map((timeline) => (
                  <option key={timeline.id} value={timeline.id}>
                    {timeline.label}
                  </option>
                ))}
              </select>
              {error('timeline')}
            </div>

            <div className={styles.pair}>
              <div className={panel.field}>
                <label htmlFor="inquiry-name" className={panel.label}>
                  Your name
                </label>
                <input
                  id="inquiry-name"
                  className={panel.input}
                  autoComplete="name"
                  value={draft.name}
                  readOnly={sending}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={describedBy('name')}
                  onChange={(event) => update('name', event.target.value)}
                  onBlur={(event) => blur('name', event.relatedTarget)}
                />
                {error('name')}
              </div>
              <div className={panel.field}>
                <label htmlFor="inquiry-email" className={panel.label}>
                  Your email
                </label>
                <input
                  id="inquiry-email"
                  type="email"
                  className={panel.input}
                  autoComplete="email"
                  inputMode="email"
                  value={draft.email}
                  readOnly={sending}
                  aria-invalid={errors.email ? true : undefined}
                  aria-describedby={describedBy('email')}
                  onChange={(event) => update('email', event.target.value)}
                  onBlur={(event) => blur('email', event.relatedTarget)}
                />
                {error('email')}
              </div>
            </div>

            {/* Never shown, and named so autofill leaves it alone; only bots that fill every input reach it. */}
            <div data-trap hidden>
              <label htmlFor="inquiry-hp">Leave this empty</label>
              <input id="inquiry-hp" name="hp_leave_empty" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>

            <div aria-live="polite">
              {status.kind === 'failed' && (
                <div className={panel.problem}>
                  <p>
                    {status.limited
                      ? 'You’ve sent a few already. Try again later, or email James directly.'
                      : 'That didn’t send. Your message is still here.'}
                  </p>
                  <div className={styles.fallback}>
                    <a href={fallbackHref} className={panel.mail}>
                      Email it instead
                    </a>
                    <CopyEmail email={site.email} />
                  </div>
                </div>
              )}
            </div>

            <div className={styles.foot}>
              <button type="submit" className={`${panel.submit} ${styles.send}`} disabled={sending} aria-disabled={sending}>
                <span>{sending ? 'Sending…' : available ? 'Send to James' : 'Open in your email app'}</span>
                <span aria-hidden className={panel.arrow}>
                  →
                </span>
              </button>
              <p className={panel.note}>
                James replies within one business day.
                <br />
                {available ? 'Your message is emailed to James; this site doesn’t store it.' : 'Sending opens your email app with all of this filled in.'}
              </p>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
