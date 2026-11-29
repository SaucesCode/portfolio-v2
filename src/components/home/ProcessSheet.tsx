import { phases, terms, type Term } from '@/data/terms';
import { Sheet } from '../sheet/Sheet';
import { homeSheet, sheetHeading } from './sheets';
import styles from './ProcessSheet.module.css';

const termBody = (id: Term['id']) => {
  const term = terms.find((t) => t.id === id);
  if (!term) throw new Error(`No term: ${id}`);
  return term.body;
};

const questions = [
  { question: 'How long does a project take?', answer: termBody('timeline') },
  { question: 'Can we work across time zones?', answer: termBody('timezones') },
  { question: 'What happens after launch?', answer: termBody('after-launch') },
];

/**
 * Sheet 04. The five steps are drawn as a chain of dimensions, one span per step with the payments
 * marked where they fall, then three questions answered in the terms' own words.
 */
export function ProcessSheet() {
  return (
    <Sheet {...homeSheet('process')}>
      <h2 id="process-title" className={sheetHeading}>
        How a project runs
      </h2>
      <ol aria-labelledby="process-title" className={styles.chain}>
        {phases.map((phase) => (
          <li key={phase.title} className={styles.step}>
            <p className={styles.measure}>
              <span data-phase-title>{phase.title}</span>
            </p>
            <p className={styles.note}>{phase.note}</p>
            {phase.pay && <p className={styles.pay}>{phase.pay}</p>}
          </li>
        ))}
      </ol>

      <div className={styles.faq}>
        {questions.map(({ question, answer }) => (
          <div key={question}>
            <h3 className="font-semiwide text-xl leading-tight font-semibold tracking-[-0.01em]">{question}</h3>
            <p data-answer className="mt-3 max-w-[52ch] text-graphite">
              {answer}
            </p>
          </div>
        ))}
      </div>
    </Sheet>
  );
}
