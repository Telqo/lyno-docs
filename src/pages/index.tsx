import {useState, type ReactNode} from 'react';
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

/* ── hero: one call, as a document ────────────────────────────────────── */

const CALL_YAML = `configVersion: lyno/v1
kind: Extension
metadata:
  name: "200"
  tenant: acme
spec:
  description: Support
  steps:
    - id: greeting
      type: play
      file: ../sounds/welcome.wav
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
      file: ../sounds/closed.wav

    - id: done
      type: hangup`;

/* What scrolls through the hero: a stream of documents, one after another,
   because that is what the configuration is. Short lines on purpose — the pane
   is narrow, and a wrapped line would break the scroll rhythm. */
const HERO_YAML = `configVersion: lyno/v1
kind: Trunk
metadata:
  name: carrier
spec:
  host: sip.provider.example
  registration:
    enabled: true
---
configVersion: lyno/v1
kind: Tenant
metadata:
  name: acme
spec:
  domains: [acme.pbx.example]
  dids:
    numbers: ["+31201234567"]
---
configVersion: lyno/v1
kind: Account
metadata:
  name: alice        # SIP username
  tenant: acme
spec:
  extension: "100"
---
configVersion: lyno/v1
kind: Queue
metadata:
  name: support
  tenant: acme
spec:
  strategy: fewestrecent
  agents: ["100", "101"]
  maxWait: 5m
---
configVersion: lyno/v1
kind: Extension
metadata:
  name: "200"
  tenant: acme
spec:
  steps:
    - id: greeting
      type: play
      file: ../sounds/open.wav
      when:
        days: [mon, tue, wed]
        hours: "09:00-17:30"
    - id: support
      type: queue
      target:
        kind: queue
        name: support
    - id: after-hours
      type: voicemail
      target:
        kind: mailbox
        name: "100"
---
`;

/* ── config showcase ──────────────────────────────────────────────────── */

const SAMPLES = [
  {
    id: 'System',
    file: 'the singleton, plus what it talks to',
    lang: 'yaml',
    code: `configVersion: lyno/v1
kind: System
spec:
  sip:
    bindHost: 0.0.0.0
    bindPort: 5060
    transports: [udp]
  defaultTrunk: carrier
  timezone: Europe/Amsterdam
---
configVersion: lyno/v1
kind: Trunk
metadata:
  name: carrier
spec:
  host: sip.provider.example
  auth:
    username: "12345678"
    password: "\${CARRIER_PASSWORD}"
  registration:
    enabled: true
---
configVersion: lyno/v1
kind: OutboundRoute
metadata:
  name: national          # no tenant: the global fallback
spec:
  priority: 20
  pattern: '^0[1-9]\\d{8}$'
  strip: 1
  prepend: "+31"
  trunk: carrier`,
  },
  {
    id: 'Tenant',
    file: 'a customer, and what lives inside it',
    lang: 'yaml',
    code: `configVersion: lyno/v1
kind: Tenant
metadata:
  name: acme
spec:
  domains: [acme.pbx.example.com]
  dids:
    numbers: ["+31201234567"]
  callerId:
    number: "+31201234567"
    name: Acme
---
configVersion: lyno/v1
kind: Account
metadata:
  name: alice            # the SIP username
  tenant: acme
spec:
  password: "\${ALICE_PASSWORD}"
  extension: "100"
---
configVersion: lyno/v1
kind: Queue
metadata:
  name: support
  tenant: acme
spec:
  strategy: fewestrecent
  agents: ["100", "101"]
  ringTimeout: 20s
  maxWait: 5m
  moh: default
---
configVersion: lyno/v1
kind: Mailbox
metadata:
  name: "100"            # the extension it belongs to
  tenant: acme
spec:
  displayName: Alice
  pin: "4821"
  email: alice@example.com
---
configVersion: lyno/v1
kind: InboundRoute
metadata:
  name: main-line
  tenant: acme
spec:
  did: "+31201234567"
  destination: {type: extension, target: "200"}`,
  },
  {
    id: 'Extension',
    file: 'a dialplan: ordered steps',
    lang: 'yaml',
    code: CALL_YAML,
  },
];

/* ── content ──────────────────────────────────────────────────────────── */

const MODEL = [
  {
    title: 'The documents are the source of truth',
    body: 'There is no database. Every resource is a document that says what it is, so a change is a diff you can review and revert. What the PBX writes — call logs, recordings, voicemail — goes to a separate data directory, never back into these files.',
    icon: 'M14 3v5h5M6 3h8l5 5v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 13h6M9 17h6',
  },
  {
    title: 'Flexible where it matters',
    body: 'Twelve step types compose in any order, and every step can carry a time condition. Anything set globally — recording, storage, voicemail, mail, security — can be overridden by a tenant, field by field.',
    icon: 'M4 6h6v6H4zM14 6h6v6h-6zM9 18h6M12 12v6M7 12v3h10v-3',
  },
  {
    title: 'Scales by adding a document',
    body: 'Tenants share the SIP listeners and carrier trunks but nothing else: their own domains, numbers, extensions and dialplans. Extension 100 can exist in every one of them, and the next tenant is one more document.',
    icon: 'M3 21h18M5 21V7l7-4 7 4v14M9 21v-6h6v6',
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
    body: 'Twelve step types per extension, run top to bottom. A dial nobody answers falls through to the next step.',
    icon: 'M4 6h16M4 12h10M4 18h13M18 10l3 2-3 2',
  },
  {
    title: 'Follow-me and ring groups',
    body: 'Ring in stages, or everyone at once. The first answer wins and the remaining legs are cancelled.',
    icon: 'M17 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0M17 11l2 2 4-4',
  },
  {
    title: 'IVR menus',
    body: 'Keypad menus that live on the tenant, so several plans can share one. Keys may be more than one digit, matched longest-first.',
    icon: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4zM10 16h4v4h-4z',
  },
  {
    title: 'Call queues',
    body: 'Four strategies, static and dynamic agents, music and a periodic announcement while the caller waits.',
    icon: 'M6 3h12M6 21h12M8 3v4l4 4 4-4V3M8 21v-4l4-4 4 4v4',
  },
  {
    title: 'Voicemail',
    body: 'Per-mailbox greetings, PIN retrieval and a message-waiting lamp. Notification by email with the recording attached.',
    icon: 'M4 8h16v10H4zM4 8l8 6 8-6',
  },
  {
    title: 'Call recording',
    body: 'Stereo WAV — caller left, far end right — with a JSON sidecar. Kept on disk or uploaded to S3.',
    icon: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM5 11a7 7 0 0 0 14 0M12 18v3',
  },
  {
    title: 'Call logs',
    body: 'One JSON record per call plus a per-day index, written straight to disk. Direction and outcome from a closed set.',
    icon: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7M9 8h4',
  },
  {
    title: 'Management API',
    body: 'Read call logs, recordings, voicemail, status and security over HTTP with a scoped bearer token. Off by default, loopback-bound.',
    icon: 'M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M8 21H5a2 2 0 0 1-2-2v-3M16 21h3a2 2 0 0 0 2-2v-3M9 12h6',
  },
  {
    title: 'Source-address guard',
    body: 'Packet rate limits, bans after repeated auth failures, and per-tenant ceilings on concurrency, call rate and outbound minutes.',
    icon: 'M12 3l8 3v6c0 4.5-3.2 7.9-8 9-4.8-1.1-8-4.5-8-9V6z',
  },
  {
    title: 'Feature codes and transfer',
    body: 'Do-not-disturb and forwarding are ordinary steps, so a feature code is just an extension. Blind transfer needs no configuration.',
    icon: 'M12 4v16M4.5 8l15 8M19.5 8l-15 8',
  },
  {
    title: 'Time conditions',
    body: 'Days, hour ranges that wrap midnight and holidays, in the tenant’s timezone. Any step can carry a when:.',
    icon: 'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  },
  {
    title: 'Terminal dashboard',
    body: 'Calls, endpoints, trunks, security and logs in one view. Filter by tenant and every counter follows.',
    icon: 'M3 4h18v13H3zM8 21h8M12 17v4',
  },
  {
    title: 'Configuration editor',
    body: 'lyno -configure walks the whole config, validates before writing, and refuses to delete anything still referenced.',
    icon: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  },
  {
    title: 'Prompt generation',
    body: 'lyno -tts synthesises a whole prompt set from a manifest, before the PBX runs and never during a call.',
    icon: 'M12 3v10.5a3 3 0 1 1-2-2.8V6l8-2v7.5a3 3 0 1 1-2-2.8',
  },
  {
    title: 'One static binary',
    body: 'A single Go binary, or a distroless image of about 19 MB. No shell in it, no database beside it.',
    icon: 'M21 16V8l-9-5-9 5v8l9 5zM3.3 7.5 12 12.5l8.7-5M12 22V12.5',
  },
];

const TUI = `┌─ Lyno  PBX by Telqo ─────────────────── 0.0.0.0:5060 · 4/5 online · 1/1 trunks up · uptime 6h12m ─┐
│  Overview   Calls 2   Endpoints 5   Trunks 1   Security 1   Logs        tenant acme               │
├───────────────────────────────────────────────────────────────────────────────────────────────────┤
│   active calls       endpoints          trunks             calls finished     banned ips          │
│   2                  4/5                1/1                148                1                   │
│   in progress        registered         reachable          15 missed          412 rejected        │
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
 tab switch · t tenant · / filter · x act · ? help · q quit`;

/* ── page ─────────────────────────────────────────────────────────────── */

/* One line of YAML, tinted by hand. Prism is not worth loading for this: the
   pane is decorative, the grammar it needs is a key, a value and a comment. */
function YamlLine({line}: {line: string}) {
  const trimmed = line.trim();

  if (trimmed === '---') {
    return <span className={styles.yamlRule}>---</span>;
  }
  if (trimmed.startsWith('#')) {
    return <span className={styles.yamlComment}>{line}</span>;
  }

  const m = /^(\s*)(- )?([A-Za-z][\w.]*)(:)(.*)$/.exec(line);
  if (!m) {
    return <span className={styles.yamlValue}>{line}</span>;
  }

  const [, indent, dash, key, colon, rest] = m;
  const isKind = key === 'kind';
  /* A trailing comment on a value line is dimmed separately. */
  const hash = rest.indexOf('#');
  const value = hash === -1 ? rest : rest.slice(0, hash);
  const comment = hash === -1 ? '' : rest.slice(hash);

  return (
    <>
      {indent}
      {dash ? <span className={styles.yamlDash}>{dash}</span> : null}
      <span className={isKind ? styles.yamlKind : styles.yamlKey}>{key}</span>
      <span className={styles.yamlDash}>{colon}</span>
      <span className={isKind ? styles.yamlKindValue : styles.yamlValue}>
        {value}
      </span>
      {comment ? <span className={styles.yamlComment}>{comment}</span> : null}
    </>
  );
}

/* The documents scroll past, endlessly. The track holds two copies of the same
   YAML and travels exactly one copy's worth, so the loop has no seam. Duration
   is derived from the line count rather than hardcoded, so editing HERO_YAML
   changes how much scrolls by and not how fast it moves.

   Pausing on hover and holding still under prefers-reduced-motion are both
   handled in CSS — no state, no timers, nothing to get out of sync. */
function YamlScroll() {
  const lines = HERO_YAML.trimEnd().split('\n');

  return (
    <a
      className={styles.yamlPane}
      href="#the-file"
      aria-label="The configuration, scrolling by — jump to the examples">
      <div className={styles.yamlViewport}>
        <div
          className={styles.yamlTrack}
          style={{animationDuration: `${lines.length * 0.85}s`}}
          aria-hidden="true">
          {[0, 1].map((copy) =>
            lines.map((line, i) => (
              <div key={`${copy}-${i}`} className={styles.yamlLine}>
                <YamlLine line={line} />
              </div>
            )),
          )}
        </div>
      </div>
    </a>
  );
}

function Hero() {
  return (
    <header className={styles.hero}>
      <div className={styles.wrap}>
        <p className={styles.kicker}>Lyno · an open-source PBX by telqo</p>

        <YamlScroll />

        <h1 className={styles.title}>
          <span className={styles.claim}>
            A PBX you <span className={styles.titleAccent}>declare</span>, not
            administer.
          </span>
        </h1>

        <p className={styles.subtitle}>
          Lyno is a multi-tenant PBX in a single Go binary. Tenants, trunks,
          extensions, IVR menus, queues and voicemail are YAML documents — no
          database, no admin panel. It reads the whole set at startup,
          validates it, and runs what it says.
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
          one static binary · ~19 MB image · no database · no web panel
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
        <h2 className={styles.sectionTitle}>Simple to hold in your head</h2>
        <p className={styles.sectionLead}>
          There is no hidden state to reason about: what the files say is what
          the PBX does. Everything else on this page follows from these three.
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
            <h2 className={styles.sectionTitle}>Write it down, Lyno runs it</h2>
            <p className={styles.sectionLead}>
              A tenant, a trunk, an extension, a queue — each one is a document
              that says what it is. Nothing gets applied in a particular order
              and nothing lives in a database: Lyno reads the set you point{' '}
              <code>-config</code> at, and that set is the system. Where the
              documents sit carries no meaning — one file, a file per tenant, or
              a tree something generates.
            </p>
            <p className={styles.showcaseNote}>
              <code>metadata.name</code> is a resource&rsquo;s identity and{' '}
              <code>metadata.tenant</code> its namespace, so a queue called
              support in one tenant is unrelated to one in another. Order lives
              in a <code>priority</code> rather than in file order.{' '}
              <code>lyno -validate</code> reads the whole set and either accepts
              it or names the document that is wrong — the PBX never starts
              half-configured.
            </p>
            <div className={styles.actions}>
              <Link className={styles.btnBlue} to="/docs/reference/global-config">
                Read the full reference
              </Link>
            </div>
          </div>

          <div>
            <div className={styles.tabs} role="tablist" aria-label="Kinds of configuration document">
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
          <code>lyno</code> opens a live dashboard: calls, endpoints, trunks,
          security and logs. Hang up a call, drop a registration or lift a ban
          without leaving it. Add <code>-headless</code> to log to stderr
          instead, under systemd or in a container.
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
      description="Lyno is an open-source multi-tenant PBX in a single Go binary. Trunks, extensions, IVR menus, queues, voicemail and recording are configured in YAML files, read and validated once at startup.">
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
