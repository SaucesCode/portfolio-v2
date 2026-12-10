import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import type { CaseContent } from '@/cases/types';
import type { Project } from '@/data/projects';

const blocks = new Set(['p', 'h2', 'h3', 'h4', 'dt', 'dd', 'figcaption', 'blockquote', 'pre', 'tr']);

function render(node: ReactNode): string {
  if (node == null || typeof node === 'boolean') return '';
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return String(node);
  if (Array.isArray(node)) return node.map(render).join('');
  if (!isValidElement(node)) return '';
  const { type, props } = node as ReactElement<{ children?: ReactNode }>;
  if (type === Fragment) return render(props.children);
  // Components inside a chapter are its interactive pieces, which have no text to read.
  if (typeof type !== 'string') return '';
  if (type === 'br') return '\n';
  const inner = render(props.children);
  if (type === 'li') return `\n- ${inner.trim()}\n`;
  if (blocks.has(type)) return `\n${inner.trim()}\n`;
  return inner;
}

/** The words of a chapter, as plain text with one paragraph or list item per line. */
export function textOf(node: ReactNode): string {
  return render(node)
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

/** What a chapter is called where the visitor reads it, by the id the index gives it. */
export function chapterTitle(content: CaseContent, id: string): string | undefined {
  const fixed: Record<string, string> = { glance: 'At a glance', figures: 'In three figures', 'try-it': 'Try it' };
  if (id === 'try-it' && !content.tryIt?.length) return undefined;
  return fixed[id] ?? content.chapters.find((chapter) => chapter.id === id)?.title;
}

/** A case study as text, in the order it is read: lede, facts, figures, then each chapter and its notes. */
export function caseStudyText(project: Project, content: CaseContent, baseUrl: string): string {
  const parts = [
    `## ${project.title}`,
    `Case study (${content.kind}, ${project.year}): ${baseUrl}${project.caseStudy}`,
    content.lede,
    content.facts.map((fact) => `- ${fact.term}: ${textOf(fact.detail)}`).join('\n'),
    `### In three figures\n${content.proof.map((point) => `- ${point.figure}: ${point.label}`).join('\n')}`,
    ...content.chapters.map((chapter) => {
      const notes = chapter.notes ? `\nFull notes:\n${textOf(chapter.notes)}` : '';
      return `### ${chapter.title}\n${textOf(chapter.body)}${notes}`;
    }),
  ];
  if (content.tryIt?.length) parts.push(`### Try it\nInteractive pieces on the study: ${content.tryIt.map((piece) => piece.title).join('; ')}.`);
  return parts.join('\n\n');
}
