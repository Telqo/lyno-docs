import {useState, type CSSProperties, type ReactNode} from 'react';
import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import CodeBlock from '@theme/CodeBlock';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';

import styles from './index.module.css';

/* ── small building blocks ────────────────────────────────────────────── */

function Frame({
  name,
  children,
  variant = 'glass',
  right,
}: {
  name: string;
  children: ReactNode;
  variant?: 'glass' | 'solid';
  right?: ReactNode;
}) {
  return (
    <div className={variant === 'glass' ? styles.frame : styles.frameLight}>
      <div className={styles.frameBar}>
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.dot} />
        <span className={styles.frameName}>{name}</span>
        {right}
      </div>
      {children}
    </div>
  );
}

function Icon({path}: {path: string}) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

/* ── hero: one call, walking the folder ───────────────────────────────── */

const CALL_YAML = `extension: "200"
name: "Support"
steps:
  - id: greeting
    type: play
    file: ../../../sounds/welcome.wav
    when:
      days: [mon, tue, wed, thu, fri]
      hours: "09:00-17:30"

  - id: follow-me
    type: dial
    target:
      kind: followme
      stages:
        - targets: ["101"]          # Bob's desk
          timeout: 15s
        - targets: ["100", "external:0612345678"]
          timeout: 25s              # Alice + Bob's mobile

  - id: nobody-home
    type: play
    file: ../../../sounds/closed.wav

  - id: done
    type: hangup`;

/* The headline is a file path. Each segment "types" itself in, and the whole
   thing links to the section that shows the actual file. */
const PATH_SEGMENTS: {text: string; tone: 'dim' | 'tenant' | 'file'}[] = [
  {text: 'tenants/', tone: 'dim'},
  {text: 'acme/', tone: 'tenant'},
  {text: 'extensions/', tone: 'dim'},
  {text: '200.yaml', tone: 'file'},
];

/* ── config showcase ──────────────────────────────────────────────────── */

const SAMPLES = [
  {
    id: 'lyno.yaml',
    file: 'configs/lyno.yaml',
    lang: 'yaml',
    code: `sip:
  bind_host: 0.0.0.0
  bind_port: 5060

trunks:
  - name: carrier
    host: sip.provider.example
    auth:
      username: "12345678"
      password: "\${CARRIER_PASSWORD}"
    registration:
      enabled: true

outbound_routes:
  - name: national
    pattern: '^0[1-9]\\d{8}$'
    strip: 1
    prepend: "+31"
    trunk: carrier

default_trunk: carrier
tenants_dir: tenants
timezone: Europe/Amsterdam`,
  },
  {
    id: 'tenant.yaml',
    file: 'configs/tenants/acme/tenant.yaml',
    lang: 'yaml',
    code: `name: acme
domains: [acme.pbx.example.com]

dids:
  numbers: ["+31201234567"]

caller_id:
  number: "+31201234567"
  name: Acme

accounts:
  - username: alice
    password: "\${ALICE_PASSWORD}"
    extension: "100"
  - username: bob
    password: "\${BOB_PASSWORD}"
    extension: "101"

ring_groups:
  support:
    strategy: simultaneous
    targets: ["100", "101"]
    timeout: 30s

inbound_routes:
  - did: "+31201234567"
    destination: {type: extension, target: "200"}`,
  },
  {
    id: '200.yaml',
    file: 'configs/tenants/acme/extensions/200.yaml',
    lang: 'yaml',
    code: CALL_YAML,
  },
];

/* ── content ──────────────────────────────────────────────────────────── */

const WHY = [
  {
    title: 'It’s files, not a control panel',
    body: 'A tenant is a folder. A dialplan is a file. Opening hours change in a pull request, get a review, and bad ideas get a git revert — instead of clicking through forms at 2 a.m.',
    icon: 'M14 3v5h5M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 13h6M9 17h6',
  },
  {
    title: 'Tenants stay in their lane',
    body: 'Every customer brings its own domains, numbers and extension plan. Passwords live in the tenant’s own realm, so acme’s credentials never open globex’s door.',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6',
  },
  {
    title: 'Boring to operate, on purpose',
    body: 'Configuration is read once at startup and validated as a whole — every mistake reported in one pass, before the PBX takes a single call. Restart to apply. That’s the ops manual.',
    icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  },
];

const FEATURES = [
  {
    title: 'Multi-tenant for real',
    body: 'The SIP domain picks the tenant for phones, the DID picks it for inbound calls, and the digest realm keeps every password at home. Extension 100 exists five times without a fight.',
    icon: 'M17 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M22 20v-2a4 4 0 0 0-3-3.87M15 3.13a4 4 0 0 1 0 7.75',
  },
  {
    title: 'Trunks that find themselves',
    body: 'Provider gateways are discovered from DNS and refreshed every five minutes. A carrier that moves its gateways on a Friday does not take your inbound calls with it.',
    icon: 'M4 12a8 8 0 0 1 8-8M20 12a8 8 0 0 1-8 8M12 8a4 4 0 0 1 4 4M12 16a4 4 0 0 1-4-4',
  },
  {
    title: 'Dialplans read top to bottom',
    body: 'play, dial, moh, hangup — in order. A dial nobody answers falls through to the next step, which is why “greet, ring everyone, say we’re closed” is one short file.',
    icon: 'M4 6h16M4 12h10M4 18h13M18 10l3 2-3 2',
  },
  {
    title: 'Follow-me that follows',
    body: 'The desk first, then the mobile, then the colleague. First answer wins and everyone else stops ringing — including a loser that answered a heartbeat too late.',
    icon: 'M17 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 11l2 2 4-4',
  },
  {
    title: 'Opening hours built in',
    body: 'Days, hour ranges that wrap midnight, holiday date ranges, a timezone per tenant. Any step can carry a when: — and not: true inverts it when you feel brave.',
    icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  },
  {
    title: 'A dashboard in your terminal',
    body: 'Calls, registrations, trunk state and logs, filterable by tenant — the numbers on screen always describe what you’re looking at. -headless when it’s systemd’s turn to watch.',
    icon: 'M3 4h18v13H3zM8 21h8M12 17v4',
  },
  {
    title: 'An editor that can’t break prod',
    body: 'lyno -configure walks the whole configuration, validates before it writes, and refuses to delete anything still referenced. It cannot save a file the PBX would refuse to load.',
    icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  },
  {
    title: 'One 19 MB binary',
    body: 'A distroless image with no shell and no database to babysit, or a single Go binary on a host. If you can run a static binary, you can run a phone company.',
    icon: 'M21 16V8l-9-5-9 5v8l9 5zM3.3 7.5 12 12.5l8.7-5M12 22V12.5',
  },
];

const TUI = `┌─ Lyno  PBX by Telqo ──────────────────  0.0.0.0:5060 · 4/5 online · 1/1 trunks up · uptime 6h12m ─┐
│  Overview   Calls 2   Endpoints 5   Trunks 1   Logs                          tenant acme          │
├───────────────────────────────────────────────────────────────────────────────────────────────────┤
│   active calls        endpoints          trunks            calls since start                      │
│   2                   4/5                1/1               148                                    │
│   in progress         registered         reachable         131 answered · 15 missed · 2 live      │
│                                                                                                   │
│  Tenants                                                                                          │
│  TENANT    DOMAIN                     ONLINE   CALLS   DIDS                                       │
│  acme      acme.pbx.example.com       3/3      2       2      active                              │
│  globex    globex.pbx.example.com     1/2      0       1      idle                                │
│                                                                                                   │
│  Recent calls                                                                                     │
│  TIME      TENANT   FROM              TO        STATE       DURATION                              │
│  14:02:11  acme     +31612345678      200       answered    00:04:31                              │
│  13:58:02  acme     100               101       answered    00:00:47                              │
│  13:41:19  globex   +31201112233      900       missed      —                                     │
└───────────────────────────────────────────────────────────────────────────────────────────────────┘
 tab switch · t tenant · / filter · ? help · q quit`;

/* ── page ─────────────────────────────────────────────────────────────── */

function Hero() {
  return (
    <header className={styles.hero}>
      <div className={styles.wrap}>
        <p className={styles.kicker}>Lyno · an open-source PBX by telqo</p>

        <h1 className={styles.title}>
          <a
            className={styles.path}
            href="#the-file"
            aria-label="tenants/acme/extensions/200.yaml — jump to the file">
            {PATH_SEGMENTS.map((seg, i) => (
              <span
                key={seg.text}
                className={`${styles.seg} ${styles['seg_' + seg.tone]}`}
                style={{'--i': i} as CSSProperties}>
                {seg.text}
              </span>
            ))}
            <span className={styles.caret} aria-hidden="true" />
          </a>
          <span className={styles.claim}>
            is a complete <span className={styles.titleAccent}>phone system</span>.
          </span>
        </h1>

        <p className={styles.subtitle}>
          Lyno is an open-source, multi-tenant PBX in one Go binary. Extensions,
          trunks and opening hours are YAML files — versioned in git, reviewed
          like code.
        </p>

        <div className={`${styles.actions} ${styles.actionsCenter}`}>
          <Link className={styles.btnPrimary} to="/docs/quick-start">
            Get a dial tone
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h13M13 6l6 6-6 6" />
            </svg>
          </Link>
          <a className={styles.btnGhost} href="#the-file">
            What&rsquo;s in the folder
          </a>
        </div>

        <p className={styles.proof}>
          one binary · 19 MB image · no database · no web panel
        </p>
      </div>
    </header>
  );
}

function Why() {
  return (
    <section className={styles.section}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>Why Lyno</span>
        <h2 className={styles.sectionTitle}>
          Phone systems got complicated. Lyno disagrees.
        </h2>
        <p className={styles.sectionLead}>
          Somewhere between the rack in the closet and the cloud panel with four
          hundred checkboxes, phone systems stopped being something one person
          could hold in their head. Lyno is the counter-offer.
        </p>

        <div className={styles.why}>
          {WHY.map((w) => (
            <div key={w.title} className={styles.whyCard}>
              <div className={styles.featureIcon}>
                <Icon path={w.icon} />
              </div>
              <h3 className={styles.featureTitle}>{w.title}</h3>
              <p className={styles.featureBody}>{w.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Configuration() {
  const [active, setActive] = useState(SAMPLES[0].id);
  const sample = SAMPLES.find((s) => s.id === active)!;

  return (
    <section id="the-file" className={`${styles.section} ${styles.sectionAlt}`}>
      <div className={styles.wrap}>
        <div className={styles.showcase}>
          <div>
            <span className={styles.eyebrow}>Configuration</span>
            <h2 className={styles.sectionTitle}>This is the whole thing. Really.</h2>
            <p className={styles.sectionLead}>
              One shared file for listeners, trunks and global routing. One
              folder per tenant, self-contained enough to copy between machines.
              One file per extension. There is no step four.
            </p>
            <p className={styles.showcaseNote}>
              Anything that can be global or per-tenant resolves the same way:
              the tenant&rsquo;s value if set, otherwise the global one.
              Validation reads the whole tree and reports every problem in one
              pass — the editor literally cannot save a config the PBX would
              refuse.
            </p>
            <div className={styles.actions}>
              <Link className={styles.btnBlue} to="/docs/reference/global-config">
                Read the full reference
              </Link>
            </div>
          </div>

          <div>
            <div className={styles.tabs} role="tablist" aria-label="Configuration files">
              {SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={s.id === active}
                  className={`${styles.tab} ${s.id === active ? styles.tabActive : ''}`}
                  onClick={() => setActive(s.id)}>
                  {s.id}
                </button>
              ))}
            </div>
            <Frame name={sample.file} variant="solid">
              <CodeBlock language={sample.lang}>{sample.code}</CodeBlock>
            </Frame>
          </div>
        </div>
      </div>
    </section>
  );
}

function Features() {
  return (
    <section className={styles.section}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>What’s in the box</span>
        <h2 className={styles.sectionTitle}>
          Everything a phone system needs. Nothing it doesn’t.
        </h2>
        <div className={styles.features}>
          {FEATURES.map((f) => (
            <div key={f.title} className={styles.feature}>
              <div className={styles.featureIcon}>
                <Icon path={f.icon} />
              </div>
              <h3 className={styles.featureTitle}>{f.title}</h3>
              <p className={styles.featureBody}>{f.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Dashboard() {
  return (
    <section className={styles.section}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>Operations</span>
        <h2 className={styles.sectionTitle}>Built for people who live in a terminal</h2>
        <p className={styles.sectionLead}>
          Start <code>lyno</code> and you&rsquo;re looking at your PBX: calls,
          registrations, trunks and logs in one view. Filters are global —
          narrow to a tenant and every number on screen narrows with you. And
          finished calls stay on screen, because “what just happened?” is the
          whole reason you opened the dashboard.
        </p>

        <div className={styles.tuiFrame}>
          <div className={styles.frameBar}>
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.dot} />
            <span className={styles.frameName}>./bin/lyno -config configs/lyno.yaml</span>
          </div>
          <pre className={styles.tui}>{TUI}</pre>
        </div>
      </div>
    </section>
  );
}

function CallToAction() {
  return (
    <div className={styles.wrap}>
      <section className={styles.cta}>
        <h2 className={styles.ctaTitle}>Ten minutes and a softphone</h2>
        <p className={styles.ctaBody}>
          That&rsquo;s what the quick start needs — no trunk, no carrier
          contract, no cloud account. Point <code>-config</code> at a path that
          doesn&rsquo;t exist and Lyno bootstraps a fresh system for you.
        </p>
        <div className={styles.ctaActions}>
          <Link className={styles.btnPrimary} to="/docs/quick-start">
            Start the quick start
          </Link>
          <Link className={styles.btnGhost} to="/docs/operations/docker">
            Or run it in Docker
          </Link>
        </div>
      </section>
    </div>
  );
}

export default function Home(): ReactNode {
  const {siteConfig} = useDocusaurusContext();
  return (
    <Layout
      title={siteConfig.title}
      description="Lyno is a multi-tenant PBX in one Go binary. Extensions, trunks and opening hours are YAML files — a phone system that lives in git.">
      <main className={styles.page}>
        <Hero />
        <Why />
        <Configuration />
        <Features />
        <Dashboard />
        <CallToAction />
      </main>
    </Layout>
  );
}
