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
        # Bob's desk first, then Alice and Bob's mobile
        - targets: ["101"]
          timeout: 15s
        - targets: ["100", "external:0612345678"]
          timeout: 25s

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

const MODEL = [
  {
    title: 'The files are the source of truth',
    body: 'There is no database and no admin API. A tenant is a folder, a dialplan is a file, and what is in them is what the PBX does — so a change is a diff, a review is a pull request, and a rollback is git revert.',
    icon: 'M14 3v5h5M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 13h6M9 17h6',
  },
  {
    title: 'Tenants are separated by domain and DID',
    body: 'Phones are attributed to a tenant by the SIP domain they register with, inbound calls by the DID they arrive on. The digest realm is the tenant’s own domain, so one tenant’s credentials cannot be replayed against another. Extension 100 can exist in every tenant.',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6',
  },
  {
    title: 'Read once, validated as a whole',
    body: 'Configuration is loaded at startup and checked in a single pass, with every error reported at once rather than one per run. There is no hot reload: restart the PBX to apply a change.',
    icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  },
];

const FEATURES = [
  {
    title: 'Carrier trunks',
    body: 'Register with a provider or authenticate by source IP. Gateway addresses come from DNS, refreshed every five minutes.',
    icon: 'M4 12a8 8 0 0 1 8-8M20 12a8 8 0 0 1-8 8M12 8a4 4 0 0 1 4 4M12 16a4 4 0 0 1-4-4',
  },
  {
    title: 'Number routing',
    body: 'Outbound routes match on regex, then strip and prepend before picking a trunk. Inbound routes map a DID to an extension or ring group.',
    icon: 'M3 12h12M11 8l4 4-4 4M19 5v14M21 5v14',
  },
  {
    title: 'Dialplans',
    body: 'Ordered steps per extension: play, dial, moh, hangup. A dial nobody answers falls through to the next step.',
    icon: 'M4 6h16M4 12h10M4 18h13M18 10l3 2-3 2',
  },
  {
    title: 'Follow-me and ring groups',
    body: 'Ring in stages, or everyone at once. The first answer wins and the remaining legs are cancelled.',
    icon: 'M17 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 11l2 2 4-4',
  },
  {
    title: 'Time conditions',
    body: 'Days, hour ranges that wrap midnight and holidays, in the tenant’s timezone. Any step can carry a when:.',
    icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  },
  {
    title: 'Terminal dashboard',
    body: 'Calls, endpoints, trunks and logs in one view. Filter by tenant and every counter follows.',
    icon: 'M3 4h18v13H3zM8 21h8M12 17v4',
  },
  {
    title: 'Configuration editor',
    body: 'lyno -configure walks the whole config, validates before writing, and refuses to delete anything still referenced.',
    icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  },
  {
    title: 'One static binary',
    body: 'A single Go binary, or a distroless image of about 19 MB. No shell in it, no database beside it.',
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
            Multi-tenant PBX.{' '}
            <span className={styles.titleAccent}>Plain YAML.</span>
          </span>
        </h1>

        <p className={styles.subtitle}>
          Every tenant, trunk, account, extension and dialplan is a YAML file —
          read once at startup, validated as a whole, versioned in git.
        </p>

        <div className={`${styles.actions} ${styles.actionsCenter}`}>
          <Link className={styles.btnPrimary} to="/docs/quick-start">
            Quick start
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 12h13M13 6l6 6-6 6" />
            </svg>
          </Link>
          <a className={styles.btnGhost} href="#the-file">
            See the configuration
          </a>
        </div>

        <p className={styles.proof}>
          one static binary · ~19 MB image · no database · no admin API
        </p>
      </div>
    </header>
  );
}

function Model() {
  return (
    <section className={styles.section}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>How it works</span>
        <h2 className={styles.sectionTitle}>Three things to know up front</h2>
        <p className={styles.sectionLead}>
          Lyno makes a few decisions for you and sticks to them. Everything else
          on this page follows from these three.
        </p>

        <div className={styles.why}>
          {MODEL.map((m) => (
            <div key={m.title} className={styles.whyCard}>
              <div className={styles.featureIcon}>
                <Icon path={m.icon} />
              </div>
              <h3 className={styles.featureTitle}>{m.title}</h3>
              <p className={styles.featureBody}>{m.body}</p>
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
            <h2 className={styles.sectionTitle}>Three kinds of file, and that is all</h2>
            <p className={styles.sectionLead}>
              One global file for the SIP listeners, carrier trunks and outbound
              routes. One folder per tenant holding its domains, numbers,
              accounts and inbound routes — self-contained enough to copy
              between machines. One file per extension holding its dialplan.
            </p>
            <p className={styles.showcaseNote}>
              Anything that can be set globally or per tenant resolves the same
              way: the tenant&rsquo;s value if present, otherwise the global
              one. <code>lyno -validate</code> checks the whole tree without
              starting the PBX, and the editor runs that same validation before
              it writes.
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
    <section className={`${styles.section} ${styles.sectionAlt}`}>
      <div className={styles.wrap}>
        <span className={styles.eyebrow}>Capabilities</span>
        <h2 className={styles.sectionTitle}>What Lyno does</h2>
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
        <h2 className={styles.sectionTitle}>Run it, watch it</h2>
        <p className={styles.sectionLead}>
          <code>lyno</code> opens a live dashboard: calls, endpoints, trunks and
          logs. Add <code>-headless</code> to log to stderr instead, under
          systemd or in a container.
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
        <h2 className={styles.ctaTitle}>Ten minutes and two softphones</h2>
        <p className={styles.ctaBody}>
          That is all the quick start needs — no trunk and no carrier contract,
          which come later and are optional. Point <code>-config</code> at a
          path that does not exist and Lyno writes a working configuration to
          start from.
        </p>
        <div className={styles.ctaActions}>
          <Link className={styles.btnPrimary} to="/docs/quick-start">
            Read the quick start
          </Link>
          <Link className={styles.btnGhost} to="/docs/operations/docker">
            Run it in Docker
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
      description="Lyno is an open-source multi-tenant PBX in a single Go binary. Trunks, tenants, accounts, extensions and dialplans are YAML files, read and validated once at startup.">
      <main className={styles.page}>
        <Hero />
        <Configuration />
        <Model />
        <Features />
        <Dashboard />
        <CallToAction />
      </main>
    </Layout>
  );
}
