import { phases, terms, type Term } from '@/data/terms';
import { slabSide } from '@/lib/scroll-index/lines';
import { Section } from './Section';
import lines from './Lines.module.css';
import styles from './ProcessSection.module.css';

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
 * The five steps are lines: each one, at the band, steps the page a stop darker toward the closing
 * section and sets its number on the slab. The three questions follow, always open and never lines.
 */
export function ProcessSection() {
  return (
    <Section id="process" label="Process & FAQ" meta={`${phases.length} steps`} title="How a project runs" lead="step:0" slab={slabSide.process}>
      <ol aria-labelledby="process-title" className={lines.list}>
        {phases.map((phase, i) => (
          <li key={phase.title} data-line={`step:${i}`} className={lines.line}>
            <h3 data-line-name data-text={phase.title} data-phase-title className={lines.name}>
              {phase.title}
            </h3>
            <div data-line-details className={lines.details}>
              <p>{phase.note}</p>
              {phase.pay && <p className={lines.mono}>{phase.pay}</p>}
            </div>
          </li>
        ))}
      </ol>

      <div data-faq className={styles.faq}>
        {questions.map(({ question, answer }) => (
          <div key={question}>
            <h3 className="font-semiwide text-xl leading-tight font-semibold tracking-[-0.01em]">{question}</h3>
            <p data-answer className="mt-3 max-w-[52ch]">
              {answer}
            </p>
          </div>
        ))}
      </div>
    </Section>
  );
}
