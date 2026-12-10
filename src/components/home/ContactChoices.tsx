'use client';

import { needs, type Need } from '@/lib/inquiry/rules';
import { openInquiry } from '../inquiry/open';
import { useActiveLine } from './ActiveLine';
import styles from './ContactChoices.module.css';

const QUESTION = 'What do you need?';

/** The real choice for a need, which keeps focus and takes it back when the form closes. */
const realChoice = (id: Need) => document.querySelector<HTMLButtonElement>(`[data-contact-choice="${id}"]`);

/**
 * The form's first question, asked before the form opens. Choosing a need opens the form with it
 * chosen. The real buttons sit in the contact copy: on phones they are shown there; from tablet
 * width they are drawn on the slab instead (`mirror`), which follows their focus and passes clicks
 * back to them, so keyboard and screen reader users meet one set of buttons in one place.
 */
export function ContactChoices({ mirror }: { mirror?: boolean }) {
  const { contactFocus, setContactFocus } = useActiveLine();

  if (mirror) {
    return (
      <div className={styles.mirror} aria-hidden>
        <p className={styles.mirrorQuestion}>{QUESTION}</p>
        <p className={styles.mirrorPointer}>Choose one below ↓</p>
        <div className={styles.mirrorList}>
          {needs.map((need) => (
            <button
              key={need.id}
              type="button"
              tabIndex={-1}
              className={styles.mirrorChoice}
              data-focused={contactFocus === need.id || undefined}
              onClick={() => {
                realChoice(need.id)?.focus({ preventScroll: true });
                openInquiry(undefined, need.id);
              }}
            >
              {need.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div role="group" aria-labelledby="contact-question" className={styles.group}>
      <p id="contact-question" className={styles.question}>
        {QUESTION}
      </p>
      {needs.map((need) => (
        <button
          key={need.id}
          type="button"
          className={styles.choice}
          data-contact-choice={need.id}
          onFocus={() => setContactFocus(need.id)}
          onBlur={() => setContactFocus(null)}
          onClick={() => openInquiry(undefined, need.id)}
        >
          {need.label}
        </button>
      ))}
    </div>
  );
}
