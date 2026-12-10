/**
 * James's background, from his CV and GitHub profile, as he approved it for the assistant and
 * llms.txt. Left out on purpose: his phone number, postcode, his current employer's name and the
 * office job unrelated to software.
 */
export const profile = {
  location: 'Lucena City, Philippines',
  languages: ['English', 'Filipino'],
  /** In James's own words, for "what is he like" and "why does he do this". */
  statement:
    'I build things because I like seeing them work. Every project has a moment when it stops being a plan and becomes something real: the first sale goes through, the page holds together on a phone, the numbers add up. Getting a project to that point, and to a finished product people can actually use, is what I’m in this for.',
  experience:
    'He has been writing software since 2020, when he began a computer programming track, and has worked as a freelance full-stack developer and automation specialist since January 2023. He is currently also a software engineer at a company building a microinsurance system for member management, claims and financial workflows, and is still taking on new projects.',
  clients:
    'Since 2023 he has built and deployed work for freelance clients, with authentication, role-based access and deployment. He names no clients, and none of the projects on this site is client work: each says whether it is a personal project, a concept build or his capstone.',
  education: [
    {
      credential: 'Bachelor of Science in Information Technology',
      school: 'Dalubhasaan ng Lungsod ng Lucena',
      years: '2022–2026',
      result: 'graduated. His capstone was QuickAid',
    },
    {
      credential: 'TVL Information and Communication Technology, Computer Programming',
      school: 'AMA Computer College, Lucena Campus',
      years: '2020–2022',
      result: 'graduated with High Honors',
    },
  ],
  work: [
    'System Developer Intern, Lucena City LEDIPO (February–May 2026): built the landing page of a city government website in React and TypeScript, designed the admin panel for managing its content, built shared React components, made the public pages responsive and accessible, and turned department staff’s requirements into working features with the development team.',
  ],
  awards: ['Excellence in Capstone Research (2026), for QuickAid'],
  certifications: [
    { name: 'Networking Basics', issuer: 'Cisco Networking Academy', date: '2025-12', when: 'December 2025' },
    { name: 'Ethical Hacker', issuer: 'Cisco Networking Academy', date: '2025-01', when: 'January 2025' },
    { name: 'Introduction to Cybersecurity', issuer: 'Cisco Networking Academy', date: '2024-12', when: 'December 2024' },
    { name: 'Legacy Responsive Web Design (V8)', issuer: 'freeCodeCamp', date: '2025-03', when: 'March 2025' },
  ],
  /** Everything he works with; a single project's stack is only what that project lists. */
  skills: [
    'Front end: React, React Native (Expo), Next.js, JavaScript, TypeScript, HTML, CSS, Tailwind CSS, TanStack Query, Leaflet, responsive design and accessibility',
    'WordPress: custom block themes, Gutenberg, Full Site Editing and PHP',
    'Back end: Node.js, Express, Python, Django and Django REST Framework, REST API design, JWT authentication and role-based access control',
    'Data: PostgreSQL, MongoDB, SQL and relational data modelling',
    'Automation and AI: n8n workflows connecting APIs, webhooks, Google Sheets and email, and the Gemini API',
    'Tools: Git, GitHub, Postman, Playwright, Vite, Render and Vercel',
  ],
  automation:
    'He also builds automations in n8n that connect APIs, Google Sheets and email, so data stops being copied by hand. Ask for it like any other project.',
  /** From his GitHub profile: how he works. */
  approach: [
    'Understand the workflow first: the data and business rules should make sense before the interface grows around them.',
    'Keep the boundaries clear: authentication, authorization, validation and API behaviour are designed on purpose.',
    'Build for real use: responsive interfaces, meaningful feedback and maintainable code matter as much as features.',
    'Verify and improve: reproducible tests, written decisions, and honest notes on work still in progress.',
  ],
};
