import { getCaseStudy } from '@/data/projects';
import type { CaseContent, CaseMeta } from './types';

const project = getCaseStudy('sentinel-fs');
const shot = (name: string) => ({ src: `/work/sentinel-fs/${name}.jpg`, width: 1440, height: 900 });

const markers = ['package.json', '.git', 'pyproject.toml', 'Cargo.toml', '.sln', 'node_modules', '.venv'];

const routes = [
  ['github.com, gitlab.com', 'Developer\\Downloads'],
  ['figma.com, canva.com, dribbble.com', 'Design\\Downloads'],
  ['mail.google.com, outlook.live.com', 'Documents\\Email Attachments'],
];

export const meta: CaseMeta = {
  copy: {
    title: 'SentinelFS: an offline Windows file organizer',
    description:
      'Case study: an Electron and React desktop app that sorts Windows downloads by the site they came from, leaves coding projects and portable apps alone, and can undo every move.',
  },
  entity: { '@type': 'SoftwareApplication', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Windows', softwareVersion: '1.3.0' },
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Desktop software',
  lede: 'A Windows file organizer that sorts downloads by the site they came from, works entirely offline, and can put every file back.',
  facts: [
    { term: 'What it is', detail: project.provenance },
    { term: 'My part', detail: 'Design, code and releases' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Where it stands', detail: 'Version 1.3.0, released 6 December 2026; the installer is not yet code-signed' },
  ],
  proof: [
    { figure: '0', label: 'web requests leave an installed copy: it cancels every one, and its pages may open no connections' },
    { figure: 'Every move', label: 'is logged, and one file or a whole batch goes back in a click, even across drives' },
    { figure: '3 releases', label: 'in a month, from version 1.0.0 on 6 November to 1.3.0 on 6 December 2026' },
  ],
  hero: {
    shot: project.poster,
    alt: 'SentinelFS’s Organize view on a Downloads folder of nineteen files, each with the folder it will move to: an invoice from mail.google.com to Finance, a Figma file from figma.com to Design\\Downloads, an installer to Installers.',
    badge: 'Demonstration files',
  },
  chapters: [
    {
      id: 'undo',
      title: 'Undo',
      face: {
        shot: shot('slab-back'),
        alt: 'The History view: nineteen moved files, each with its old path, its new folder, the time and a Restore button, and an Export JSON button.',
        badge: 'Demonstration files',
      },
      body: <p>Every move is listed with where the file was and where it went, and each one can be restored.</p>,
    },
    {
      id: 'clean-up',
      notes: (
        <>
          <p>
            Finding duplicates by hashing every file would be slow on a full Downloads folder. SentinelFS compares sizes first,
            then the first 64 KB of the files that match, and computes a full SHA-256 hash only for those still alike, a few at a
            time, with progress and a cancel button.
          </p>
          <p>
            The cleanup also finds archives sitting next to the folder they were unpacked into, and installers older than a chosen
            age. Nothing is deleted: everything goes to a quarantine folder and can be restored from History. A move to another
            drive is copied, checked and only then removed from the first.
          </p>
        </>
      ),
      title: 'Clean up',
      face: {
        shot: shot('cleanup'),
        alt: 'The Cleanup view, archives and installers: two installers unused for over a month and a zip whose folder already exists, 55.1 MB in all, each marked Quarantine.',
        badge: 'Demonstration files',
      },
      body: (
        <>
          <p>Duplicates, archives that were already unpacked and old installers are moved aside, never deleted.</p>
          <p>
            To find duplicates without hashing every file, it compares sizes first, then the first 64 KB of the files that
            match, and computes a full SHA-256 hash only for those still alike. Everything goes to a quarantine folder and
            can be restored from History. A move to another drive is copied, checked and only then removed from the first.
          </p>
        </>
      ),
    },
    {
      id: 'rules',
      notes: (
        <>
          <p>
            Rules match a file’s name, the site it came from or its extension, and a tester shows where a file would go before
            anything moves.
          </p>
          <p>
            When the recorded address is a storage server rather than a site, SentinelFS uses the page the download was started
            from instead. Each folder can keep its own recipe of rules and layout, and the tray can watch several folders at once.
          </p>
        </>
      ),
      title: 'Where a file goes',
      face: {
        shot: shot('rules'),
        alt: 'The Rules view: five profiles on the left and the General Purpose rules on the right, with a tester sending Landing-Page-v3.fig from figma.com to Design\\Downloads.',
        badge: 'Demonstration files',
      },
      body: (
        <>
          <p>
            Most organizers sort by extension, so every PDF lands in one folder. When a browser or mail app saves a file on
            a Windows NTFS drive, Windows keeps a small record of the address it came from. SentinelFS reads that record on
            the computer, with no network call, and sorts by the site.
          </p>
          <ul data-routes>
            {routes.map(([from, to]) => (
              <li key={to}>
                <span>{from}</span>
                <span aria-hidden>→</span>
                <span className="sr-only">goes to</span>
                <span>{to}</span>
              </li>
            ))}
          </ul>
        </>
      ),
    },
    {
      id: 'leaves-alone',
      notes: (
        <>
          <p>
            A folder of loose files is one thing; a coding project or an unpacked app is another, and moving its pieces apart
            breaks it. SentinelFS skips any folder that holds a project marker and any folder that looks like a portable app. It
            also refuses to touch its own program files.
          </p>
          <p>
            In an installed copy, every web request is cancelled before it starts, and the interface’s content policy allows no
            connections at all. The interface runs isolated and sandboxed, and reaches the file system only through a narrow bridge
            of named actions.
          </p>
        </>
      ),
      title: 'What it leaves alone',
      body: (
        <>
          <p>
            Moving the pieces of a coding project or an unpacked app apart breaks it. SentinelFS skips any folder that holds
            a project marker, such as{' '}
            {markers.map((marker, i) => (
              <span key={marker}>
                <code>{marker}</code>
                {i < markers.length - 2 ? ', ' : i === markers.length - 2 ? ' or ' : ''}
              </span>
            ))}
            , and any folder that looks like a portable app.
          </p>
          <p>
            It reads everything in a folder, so it should not be able to send any of it anywhere. In an installed copy, every
            web request is cancelled before it starts, and the interface’s content policy allows no connections at all.
          </p>
        </>
      ),
    },
    {
      id: 'not-done',
      notes: (
        <ul>
          <li>There are no automated tests. Each release was checked by hand on a folder of demonstration files.</li>
          <li>
            The installer is not code-signed yet, so Windows SmartScreen warns before it runs. Free signing has been requested from
            the SignPath Foundation.
          </li>
          <li>
            It is Windows only: the download record it reads is a feature of Windows’ NTFS drives. Files without one fall back to the
            rules for names and extensions.
          </li>
        </ul>
      ),
      title: 'What is not done yet',
      body: (
        <ul>
          <li>There are no automated tests yet.</li>
          <li>
            The installer is not code-signed yet, so Windows SmartScreen warns before it runs. Free signing has been
            requested from the SignPath Foundation.
          </li>
          <li>
            It is Windows only: the download record it reads is a feature of Windows’ NTFS drives. Files without one fall back
            to the rules for names and extensions.
          </li>
        </ul>
      ),
    },
  ],
};
