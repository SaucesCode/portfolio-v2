import { GeoTrace } from '@/components/case/GeoTrace';
import { getCaseStudy } from '@/data/projects';
import { allBarangays, municipalities, outliers } from '@/lib/quickaid-geo';
import type { CaseContent, CaseMeta } from './types';

const project = getCaseStudy('quickaid');

export const meta: CaseMeta = {
  copy: {
    title: 'QuickAid: mapping assistance applications by barangay',
    description:
      'Case study: a React and Django system for crisis-assistance applications, approvals and payouts, with a map that places each application in its barangay, never at a home address.',
  },
  entity: { '@type': 'SoftwareApplication', applicationCategory: 'BusinessApplication', operatingSystem: 'Web browser' },
};

const form = {
  shot: { src: '/work/quickaid/apply-address.jpg', width: 2304, height: 1381 },
  alt: 'QuickAid’s public application form, step 2 of 4, in English and Filipino: province Quezon, municipality Sariaya, barangay Bignay 2 and a street address, followed by personal details.',
  badge: 'Fictional details, typed in on the live form; nothing was submitted',
};

export const content: CaseContent = {
  slug: project.slug,
  kind: 'Geospatial software',
  lede: 'An applicant management system for crisis assistance, with a map that shows which barangays requests come from, never which houses.',
  facts: [
    { term: 'What it is', detail: project.provenance },
    { term: 'My part', detail: 'Data model, API, geocoding, the map and much of the interface' },
    { term: 'Built with', detail: project.builtWith },
    { term: 'Where it stands', detail: 'Last updated May 2026, with no automated tests yet' },
  ],
  proof: [
    { figure: `${allBarangays.length}`, label: `barangays geocoded ahead of time, across ${municipalities.length} municipalities in Quezon province` },
    { figure: '110 m', label: 'the most a point is shifted north–south or east–west of its barangay, so no marker sits at anyone’s home' },
    { figure: '56', label: 'API endpoints that need a signed-in staff account; only three are public' },
  ],
  hero: form,
  chapters: [
    {
      id: 'application-to-payout',
      notes: (
        <>
          <h3>Why it exists</h3>
          <p>
            Medical, burial and educational assistance all start with an intake form, then a check for repeat requests, an approved
            list, a payout and a report. On paper, each of those steps is another copy of the same information, and nobody can see
            at a glance where the requests are coming from. QuickAid puts the whole path in one system for the staff who run it, and
            gives applicants a form they can fill in on their own phone.
          </p>
          <h3>The five steps</h3>
          <ul>
            <li>
              Apply: a four-step public form in English and Filipino, or staff registering an applicant in person. Staff can share a
              QR code, and applications sent through it are credited to them.
            </li>
            <li>
              Check: every application belongs to one person record, keyed on name and birthday, so repeat requests line up in one
              history. A new application is marked suspicious if its phone number was used with a different birthday or name, or by
              three or more people.
            </li>
            <li>
              Approve: staff upload the approved list as a CSV or Excel file. Each upload records how many rows were approved, were
              already approved or matched no one, and keeps an audit log.
            </li>
            <li>Pay out: payouts run in batches by type of assistance and payout date, each with a budget and one claim per applicant.</li>
            <li>
              Report: analytics on geography, demographics and income, trends, staff performance and budget, exported as PDF or
              Excel. Intake sheets and certificates print from the record.
            </li>
          </ul>
        </>
      ),
      title: 'From application to payout',
      body: (
        <ul>
          <li>
            Apply: a four-step public form in English and Filipino, or staff registering someone in person. Applications sent
            through a staff member’s QR code are credited to them.
          </li>
          <li>
            Check: every application belongs to one person record, keyed on name and birthday. A phone number used with
            another birthday or name, or by three or more people, marks it suspicious.
          </li>
          <li>Approve and pay out: staff upload the approved list as CSV or Excel; payouts run in budgeted batches, one claim each.</li>
          <li>Report: analytics on place, people, income, staff and budget, exported as PDF or Excel.</li>
        </ul>
      ),
    },
    {
      id: 'map',
      notes: (
        <ul>
          <li>
            The applicant picks a barangay from a list. The form offers only the barangays of six municipalities in Quezon province.
            The record keeps that barangay’s official code; the street address is stored as text and never looked up.
          </li>
          <li>
            QuickAid looks up the barangay’s reference point. Each barangay was geocoded once, ahead of time, with a small tool that
            queried the Photon geocoder one request per second, tried three spellings of each place and graded every answer high,
            medium or low. The results ship with the backend and are cached in memory for a week.
          </li>
          <li>
            It moves the point a short random distance: up to 0.001° in each direction, about 110 metres. Applications from the same
            barangay spread out instead of stacking on one dot, and no marker sits at anyone’s home.
          </li>
          <li>
            If a barangay is missing, it asks Photon. The live lookup is cached for 30 days and offset up to 0.002°. If that fails
            too, the application is saved without a location rather than with a wrong one.
          </li>
          <li>
            Signed-in staff see the map: up to the 2,000 most recent applications, as clustered markers or a heatmap, over street or
            satellite tiles, filtered by municipality, barangay and type of assistance.
          </li>
        </ul>
      ),
      title: 'Where a point on the map comes from',
      body: (
        <>
          <p>
            The applicant picks a barangay from a list; the street address is stored as text and never looked up. Each
            barangay was geocoded once, ahead of time, against the Photon geocoder, trying three spellings and grading every
            answer high, medium or low.
          </p>
          <p>
            The server moves the barangay’s point up to 0.001° each way, about 110 metres, so applications spread out instead
            of stacking and no marker sits at a home. A barangay that is missing is looked up live; if that fails, the
            application is saved without a location rather than with a wrong one.
          </p>
        </>
      ),
    },
    {
      id: 'put-together',
      notes: (
        <>
          <ul>
            <li>Browser: a React 19 single-page app. Leaflet draws the map with marker clusters and a heat layer; Recharts draws the analytics.</li>
            <li>Vercel: hosts the public site and the staff app.</li>
            <li>Django REST API: applicants, approvals, payouts, analytics, exports and staff accounts, with geocoding in the applicant model.</li>
            <li>PostgreSQL: regions, provinces, municipalities and barangays by official code, and every applicant’s history.</li>
          </ul>
          <h3>Who can reach what</h3>
          <p>
            Three endpoints are public: the application form, a contact form and the list of staff behind the QR links. Fifty-six
            need a signed-in staff account, and seven are for administrators only, such as creating staff accounts. Sign-in uses
            JSON Web Tokens.
          </p>
          <h3>Places as data</h3>
          <p>
            Regions, provinces, municipalities and barangays are tables keyed by their official Philippine Standard Geographic Code,
            imported from a public code list, so the form’s cascading lists and the map’s filters read from the same source.
          </p>
        </>
      ),
      title: 'How it is put together',
      body: (
        <>
          <p>
            A React 19 app on Vercel, with Leaflet for the map and Recharts for analytics, talks to a Django REST API over
            PostgreSQL. Regions, provinces, municipalities and barangays are tables keyed by their official geographic code, so
            the form’s lists and the map’s filters read from one source.
          </p>
          <p>
            Three endpoints are public: the application form, a contact form and the staff list behind the QR links. Fifty-six
            need a signed-in staff account, and seven are for administrators only.
          </p>
        </>
      ),
    },
    {
      id: 'not-done',
      notes: (
        <ul>
          <li>
            There are no automated tests. The test file in the backend is the empty one Django creates, and the frontend has testing
            libraries installed but no tests.
          </li>
          <li>
            Sign-in tokens are kept in the browser’s local storage, where any script on the page could read them, and the access
            token lasts ten hours.
          </li>
          <li>
            A rate limit for public applications, ten an hour per address, is written but not attached to the form’s endpoint.
            Exports are limited to five an hour per user.
          </li>
          <li>
            Automated geocoding needs a human check: {outliers.length} reference points landed about{' '}
            {Math.round(outliers[0]?.kmFromCity ?? 0)} km away and were not flagged.
          </li>
          <li>
            The map endpoint caches its results under one key whatever the filters, so filtering also has to happen in the browser,
            which it does.
          </li>
          <li>
            The staff screens need a login and are not shown. The screenshots are of the public form, with fictional details typed
            in and nothing submitted.
          </li>
          <li>
            QuickAid’s public pages describe the AICS assistance programme and carry the DSWD name and logo. This case study does not
            claim any affiliation, commission or endorsement, and leaves those pages out.
          </li>
        </ul>
      ),
      title: 'What is not done yet',
      body: (
        <ul>
          <li>There are no automated tests.</li>
          <li>Sign-in tokens sit in the browser’s local storage, and the access token lasts ten hours.</li>
          <li>A rate limit for public applications is written but not attached to the form’s endpoint.</li>
          <li>
            Automated geocoding needs a human check: {outliers.length} reference points landed about{' '}
            {Math.round(outliers[0]?.kmFromCity ?? 0)} km away and were not flagged. The map in Try it shows them.
          </li>
          <li>
            The staff screens need a login and are not shown. QuickAid’s public pages carry the DSWD name; this case study
            claims no affiliation or endorsement.
          </li>
        </ul>
      ),
    },
  ],
  tryIt: [
    {
      id: 'geo-trace',
      label: `The ${allBarangays.length} reference points`,
      title: 'Where a point on the map comes from',
      node: (
        <>
          <GeoTrace />
          <p className="mt-6 max-w-[70ch] text-[0.9375rem]">
            Reference points and barangay names come from the project’s own data file; the eight positions shown for each
            barangay were produced by running QuickAid’s geocoding function. No applicant data is used.
          </p>
        </>
      ),
    },
  ],
};
