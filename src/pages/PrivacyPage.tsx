import { auth0ClientId, isAuth0Configured } from '../auth/auth0Config';
import { SiteFooter } from '../site/SiteFooter';
import { SiteHeader } from '../site/SiteHeader';
import { SiteLink } from '../site/SiteLink';

const LAST_UPDATED = '2026-12-31';

const SECTIONS: { id: string; heading: string; paragraphs: string[] }[] = [
  {
    id: 'your-files',
    heading: 'Your files stay on your device',
    paragraphs: [
      'The PDFs, images, case details, notes, timelines, reminders, costs and checklist ticks you add to CourtReady AU are stored only in your browser, on the device you are using. They are not uploaded, and we cannot see them.',
      isAuth0Configured
        ? `You do not need an account. If you choose to sign in, Auth0 handles your sign-in details and sets sign-in cookies in your browser, such as auth0.${auth0ClientId}.is.authenticated. We set no other cookies, and we do not use analytics, advertising or tracking.`
        : 'You do not need an account. We do not use analytics, advertising or tracking, and we do not set cookies.',
    ],
  },
  {
    id: 'website-hosting',
    heading: 'What the website host receives',
    paragraphs: [
      'This website is hosted by Cloudflare. Like any website host, it receives basic connection details when your browser loads a page, such as your IP address, browser type and the page requested. It does not receive your documents or anything you type into the app.',
      'Your internet provider, or anyone who manages your network, may be able to see that you visited this website.',
    ],
  },
  {
    id: 'other-websites',
    heading: 'Links to other websites',
    paragraphs: [
      'Links to courts, legislation and support services open other websites, which have their own privacy policies. Quick Exit opens the Bureau of Meteorology website.',
    ],
  },
  {
    id: 'shared-devices',
    heading: 'If someone else can use your device',
    paragraphs: [
      'Anyone who can open your browser profile may be able to open your saved matter. Quick Exit leaves the page quickly, but it does not delete your saved files, your downloads or your full browsing history.',
      'If you are worried that someone is checking your device, consider using one they cannot access.',
    ],
  },
  {
    id: 'deleting-backups',
    heading: 'Deleting and backing up your information',
    paragraphs: [
      'To delete everything, clear the saved site data for CourtReady AU in your browser settings. Files you have exported or downloaded stay on your device until you delete them yourself.',
      'Clearing site data cannot be undone, so save an encrypted backup first if you want to keep your work. We cannot recover lost files or a forgotten backup password.',
    ],
  },
  {
    id: 'not-legal-advice',
    heading: 'Not legal advice, and not a court website',
    paragraphs: [
      'CourtReady AU is an independent tool. It gives general information, not legal advice. It is not affiliated with or endorsed by the Federal Circuit and Family Court of Australia, the Commonwealth Courts Portal or any court.',
    ],
  },
];

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-AU', { dateStyle: 'long' }).format(
    new Date(`${isoDate}T00:00:00`),
  );
}

export function PrivacyPage() {
  return (
    <div className="site-shell">
      <SiteHeader subtitle="Privacy" />

      <main id="main-content" tabIndex={-1} className="site-section">
        <div className="site-container">
          <div className="site-section-head">
            <h1 style={{ margin: '0 0 8px', fontSize: '2em', color: 'var(--heading)' }}>
              Privacy Policy
            </h1>
            <p>
              CourtReady AU works on your device. Last updated{' '}
              <time dateTime={LAST_UPDATED} className="tabular-nums">
                {formatDate(LAST_UPDATED)}
              </time>
              .
            </p>
          </div>

          <article className="site-card">
            {SECTIONS.map((section) => (
              <section key={section.id} id={section.id} className="site-guide-section">
                <h2 style={{ margin: '0 0 8px', fontSize: '1.2em', color: 'var(--heading)' }}>
                  {section.heading}
                </h2>
                {section.paragraphs.map((para) => (
                  <p key={para} style={{ margin: '0 0 10px', lineHeight: 1.65, color: 'var(--text)' }}>
                    {para}
                  </p>
                ))}
              </section>
            ))}
            <p style={{ margin: 0, lineHeight: 1.65 }}>
              Need help staying safe? See the{' '}
              <SiteLink to="/support">Crisis &amp; Support Directory</SiteLink>.
            </p>
          </article>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
