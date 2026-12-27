import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

/**
 * The sidebar is written by hand rather than generated: reading order matters
 * here — learn the model, describe the system, then run it — and autogeneration
 * would sort by filename instead.
 *
 * Grouping follows the question a reader is holding, not the directory a file
 * happens to sit in. `operations/prompts` is filed under Dialplans because it
 * belongs beside the audio format it produces, and `configuration/data-directory`
 * under Recording and logs because it describes the tree those two write into.
 * Breadcrumbs follow this tree, so only the URL still shows the old home.
 *
 * Every category is also a page. Clicking a category heading lands on an index
 * of that section rather than only collapsing the group, so the headings work
 * as navigation and not just as furniture.
 *
 * The first two categories open by default — that is the reading path for
 * someone arriving. The rest start collapsed so the whole map fits on a screen;
 * Docusaurus expands whichever category holds the current page.
 */
const sidebars: SidebarsConfig = {
  docs: [
    'intro',
    'quick-start',
    {
      type: 'category',
      label: 'Concepts',
      collapsed: false,
      link: {
        type: 'generated-index',
        title: 'Concepts',
        description:
          'How Lyno thinks: what a tenant owns, how a call finds its way in, and what the process looks like from the outside.',
        slug: '/concepts',
      },
      items: ['concepts/multi-tenancy', 'concepts/call-flow', 'concepts/architecture'],
    },
    {
      type: 'category',
      label: 'Configuration',
      collapsed: false,
      link: {
        type: 'generated-index',
        title: 'Configuration',
        description:
          'The documents on disk: how they are shaped, and what a tenant, an account and a trunk are made of.',
        slug: '/configuration',
      },
      items: [
        'configuration/files-and-paths',
        'configuration/remote',
        'configuration/reload',
        'configuration/tenants',
        'configuration/accounts',
        'configuration/trunks',
      ],
    },
    {
      type: 'category',
      label: 'Routing',
      collapsed: true,
      link: {
        type: 'generated-index',
        title: 'Routing',
        description:
          'Which tenant owns an inbound call, which trunk carries an outbound one, and how tenants reach each other.',
        slug: '/routing',
      },
      items: ['routing/inbound', 'routing/outbound', 'routing/inter-tenant'],
    },
    {
      type: 'category',
      label: 'Dialplans',
      collapsed: true,
      // This section already has a written overview, so it is the landing page
      // instead of a generated index.
      link: {type: 'doc', id: 'dialplans/overview'},
      items: [
        'dialplans/steps',
        'dialplans/ring-groups',
        'dialplans/ivr',
        'dialplans/queues',
        'dialplans/voicemail',
        'dialplans/feature-codes',
        'dialplans/time-conditions',
        'dialplans/audio',
        'operations/prompts',
      ],
    },
    {
      type: 'category',
      label: 'Recording and logs',
      collapsed: true,
      link: {
        type: 'generated-index',
        title: 'Recording and logs',
        description:
          'What the PBX writes down: the one writable tree, a JSON file per call, and stereo WAV with a sidecar beside it.',
        slug: '/recording-and-logs',
      },
      items: [
        'configuration/data-directory',
        'operations/call-logs',
        'operations/recording',
      ],
    },
    {
      type: 'category',
      label: 'Integrations',
      collapsed: true,
      link: {
        type: 'generated-index',
        title: 'Integrations',
        description:
          'Reaching Lyno from outside: an HTTP interface you ask, events that tell you, and apps that ring as one more phone.',
        slug: '/integrations',
      },
      items: ['operations/api', 'operations/webhooks', 'operations/mobile'],
    },
    {
      type: 'category',
      label: 'Running Lyno',
      collapsed: true,
      link: {
        type: 'generated-index',
        title: 'Running Lyno',
        description:
          'Getting it up and keeping it there: flags, the live view, the editor, containers, NAT, the guard, and what to do when a call does not arrive.',
        slug: '/running',
      },
      items: [
        'operations/cli',
        'operations/dashboard',
        'operations/configure',
        'operations/docker',
        'operations/nat',
        'operations/security',
        'operations/troubleshooting',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      collapsed: true,
      link: {
        type: 'generated-index',
        title: 'Configuration reference',
        description:
          'Every key of every file, with its default and what happens when you leave it out.',
        slug: '/reference',
      },
      items: [
        'reference/global-config',
        'reference/tenant-config',
        'reference/extension-config',
      ],
    },
  ],
};

export default sidebars;
