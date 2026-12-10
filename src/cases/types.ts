import type { ReactNode } from 'react';
import type { Shot } from '@/data/projects';

/** One figure that carries the study, with the words that make it true. */
export interface ProofPoint {
  figure: string;
  label: string;
}

/** What the slab shows while a chapter is read. */
export interface ChapterFace {
  shot: Shot;
  alt: string;
  /** Said beside the picture when it shows sample content, such as "Demonstration data". */
  badge?: string;
  /** Pictures that are not 16:10 (phone screens) are matted instead of cropped. */
  fit?: 'cover' | 'contain';
}

/** One screen's worth of a case study, read beside the slab. */
export interface Chapter {
  id: string;
  title: string;
  /** Leave it out to keep the previous chapter's picture on the slab. */
  face?: ChapterFace;
  body: ReactNode;
  /** The longer version, behind "Read the full notes": what the short body leaves out. */
  notes?: ReactNode;
}

/** An interactive piece, opened full-screen from the study's last chapter. */
export interface TryIt {
  id: string;
  /** The button: "Open the live demo". */
  label: string;
  /** The dialog's title. */
  title: string;
  node: ReactNode;
}

/** A case study as the homepage's index opens it in place. */
export interface CaseContent {
  slug: string;
  /** After "Case study" in the label: "Desktop software". */
  kind: string;
  lede: string;
  facts: { term: string; detail: ReactNode }[];
  proof: ProofPoint[];
  /** The first chapter's picture. */
  hero: ChapterFace;
  chapters: Chapter[];
  tryIt?: TryIt[];
}

/** What the study's own address says about it to search engines and link previews. */
export interface CaseMeta {
  copy: { title: string; description: string };
  /** The main entity's type and its own fields, merged into the study's structured data. */
  entity: Record<string, unknown>;
}
