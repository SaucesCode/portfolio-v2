export const site = {
  name: 'James Patrick De Mesa',
  url: 'https://www.saucescode.xyz',
  role: 'Full-stack software engineer',
  country: 'Philippines',
  email: 'jamesspatrickdm@gmail.com',
  github: 'https://github.com/SaucesCode',
  githubHandle: 'SaucesCode',
  availability: 'Currently taking on new projects, local and international.',
  /** The About section's opening, in James's own words; the assistant reads it too. */
  about:
    'I like building software that’s actually useful to someone. What I enjoy most is the building itself: watching a project go from a plan to something real, piece by piece, until the moment it works. That moment, when a sale goes through, a page loads properly on a phone, or the numbers add up, is the part I never get tired of.',
  linkedin: 'https://www.linkedin.com/in/james-patrick-de-mesa-93582424b/',
} as const;

export const inquiryHref = `mailto:${site.email}?subject=${encodeURIComponent('Project inquiry')}`;
