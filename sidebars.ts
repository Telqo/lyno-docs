import type {SidebarsConfig} from '@docusaurus/plugin-content-docs';

/**
 * The sidebar is written by hand rather than generated: reading order matters
 * here — concepts before configuration, configuration before operations — and
 * autogeneration would sort by filename instead.
 *
 * Every category is also a page. Clicking a category heading lands on an index
 * of that section rather than only collapsing the group, so the headings work
 * as navigation and not just as furniture.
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
        'configuration/tenants',
        'configuration/accounts',
        'configuration/trunks',
        'configuration/data-directory',
      ],
    },
    {
      type: 'category',
      label: 'Routing',
      collapsed: false,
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
      collapsed: false,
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
      ],
    },
    {
      type: 'category',
      label: 'Operations',
      collapsed: false,
      link: {
        type: 'generated-index',
        title: 'Operations',
        description:
          'Running the thing: flags, the dashboard, the configuration editor, the management API, what the PBX writes down, containers, NAT, and what to do when a call does not arrive.',
        slug: '/operations',
      },
      items: [
        'operations/cli',
        'operations/dashboard',
        'operations/configure',
        'operations/api',
        'operations/webhooks',
        'operations/mobile',
        'operations/security',
        'operations/recording',
        'operations/call-logs',
        'operations/prompts',
        'operations/docker',
        'operations/nat',
        'operations/troubleshooting',
      ],
    },
    {
      type: 'category',
      label: 'Reference',
      collapsed: false,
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
