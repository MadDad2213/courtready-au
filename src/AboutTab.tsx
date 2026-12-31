import { Heart, Lock, ShieldAlert } from 'lucide-react';

export function AboutTab() {
  return (
    <div className="page-stack">
      <section className="panel" style={{ maxWidth: 760 }}>
        <header className="panel-header">
          <div>
            <h2 className="panel-title" style={{ fontSize: '1rem', textTransform: 'none', letterSpacing: '-0.01em' }}>
              Why I built this
            </h2>
          </div>
          <span className="badge badge-ok">
            <Lock size={12} /> 100% Local-First
          </span>
        </header>

        <div className="about-prose">
          <p>
            I built CourtReady AU because navigating Australian family law paperwork on your own
            can feel overwhelming.
          </p>
          <p>
            When you are already stretched thin, figuring out annexure labels, page numbering,
            bookmarks, and portal file-size limits at midnight is the last thing you need. And
            handing deeply personal family documents to a random cloud website just to merge or
            split a PDF never felt right.
          </p>
          <p>
            I wanted a calm, plain-English tool that did the fiddly formatting for you, without
            sending a single page off your own computer. No accounts, no subscriptions, and no
            guesswork.
          </p>
          <p>
            Everything you add to CourtReady AU stays on your device. Close the tab or export your
            bundle when you are done, and your files stay yours.
          </p>
        </div>

        <div className="banner banner-warn" style={{ marginTop: 14, marginBottom: 0 }}>
          <span>
            <ShieldAlert size={14} style={{ verticalAlign: 'text-bottom', marginRight: 6 }} />
            Just one important note: I am not a lawyer, and this tool is not affiliated with the
            courts. CourtReady AU only helps you organise and format documents. It does not give
            legal advice. Always check the current court rules and consider speaking with a
            qualified lawyer or Legal Aid about your own situation.
          </span>
        </div>

        <div className="info-note" style={{ marginTop: 12 }}>
          <Heart size={14} />
          <span>Built to run offline on your own device — zero accounts, zero uploads, zero tracking.</span>
        </div>
      </section>
    </div>
  );
}
