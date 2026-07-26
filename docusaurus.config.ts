import {themes as prismThemes} from 'prism-react-renderer';
import type {Config} from '@docusaurus/types';
import type * as Preset from '@docusaurus/preset-classic';

const config: Config = {
  title: 'Lyno PBX',
  tagline: 'A multi-tenant PBX in Go, described entirely in YAML',
  favicon: 'img/favicon.svg',

  future: {
    v4: true,
    faster: true,
  },

  url: 'https://lyno.telqo.net',
  baseUrl: '/',

  organizationName: 'telqo',
  projectName: 'lyno',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  markdown: {
    mermaid: true,
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },
  themes: [
    '@docusaurus/theme-mermaid',
    // Offline search: the index is built at `docusaurus build` and shipped as
    // static JSON, so there is no Algolia account and no request leaves the
    // reader's browser. Note that it only works in a production build —
    // `docusaurus start` shows no search bar.
    [
      require.resolve('@easyops-cn/docusaurus-search-local'),
      {
        hashed: true,
        indexDocs: true,
        indexBlog: false,
        indexPages: false,
        docsRouteBasePath: '/docs',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchResultLimits: 10,
        searchResultContextMaxLength: 60,
        searchBarShortcutHint: false,
      },
    ],
  ],

  presets: [
    [
      'classic',
      {
        docs: {
          sidebarPath: './sidebars.ts',
          routeBasePath: 'docs',
          editUrl: 'https://github.com/telqo/lyno-docs/tree/main/',
          // showLastUpdateTime needs git history; enable it once this
          // directory has at least one commit.
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: 'img/social-card.svg',
    colorMode: {
      defaultMode: 'light',
      respectPrefersColorScheme: true,
    },
    docs: {
      sidebar: {hideable: true, autoCollapseCategories: false},
    },
    mermaid: {
      theme: {light: 'neutral', dark: 'dark'},
      options: {
        flowchart: {curve: 'basis', nodeSpacing: 34, rankSpacing: 46},
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      },
    },
    navbar: {
      title: 'Lyno',
      hideOnScroll: false,
      logo: {
        alt: 'Lyno',
        src: 'img/logo.svg',
      },
      // Three entry points, in the order people arrive by: first-timers take
      // the quick start, people building a system open Documentation, people
      // who already run one come back for a key name in Reference.
      items: [
        {to: '/docs/quick-start', label: 'Quick start', position: 'left'},
        {
          type: 'docSidebar',
          sidebarId: 'docs',
          position: 'left',
          label: 'Documentation',
        },
        {
          type: 'dropdown',
          label: 'Reference',
          position: 'left',
          items: [
            {to: '/docs/reference/global-config', label: 'Global configuration'},
            {to: '/docs/reference/tenant-config', label: 'Tenant configuration'},
            {to: '/docs/reference/extension-config', label: 'Extension configuration'},
            {to: '/docs/operations/cli', label: 'Command line flags'},
            {to: '/docs/configuration/files-and-paths', label: 'Files and paths'},
          ],
        },
        {
          type: 'dropdown',
          label: 'Operations',
          position: 'left',
          items: [
            {to: '/docs/operations/docker', label: 'Docker'},
            {to: '/docs/operations/dashboard', label: 'Dashboard'},
            {to: '/docs/operations/configure', label: 'Configuration editor'},
            {to: '/docs/operations/recording', label: 'Call recording'},
            {to: '/docs/operations/call-logs', label: 'Call logs'},
            {to: '/docs/operations/api', label: 'Management API'},
            {to: '/docs/operations/webhooks', label: 'Webhooks'},
            {to: '/docs/operations/mobile', label: 'Mobile apps'},
            {to: '/docs/operations/security', label: 'Security'},
            {to: '/docs/operations/prompts', label: 'Prompt audio'},
            {to: '/docs/operations/nat', label: 'NAT and firewalls'},
            {to: '/docs/operations/troubleshooting', label: 'Troubleshooting'},
          ],
        },
        {type: 'search', position: 'right'},
        {
          href: 'https://github.com/telqo/lyno',
          position: 'right',
          className: 'navbar__github',
          'aria-label': 'GitHub repository',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            {label: 'Introduction', to: '/docs/intro'},
            {label: 'Quick start', to: '/docs/quick-start'},
            {label: 'Configuration reference', to: '/docs/reference/global-config'},
          ],
        },
        {
          title: 'Guides',
          items: [
            {label: 'Multi-tenancy', to: '/docs/concepts/multi-tenancy'},
            {label: 'Dialplans', to: '/docs/dialplans/overview'},
            {label: 'IVR menus', to: '/docs/dialplans/ivr'},
            {label: 'Call queues', to: '/docs/dialplans/queues'},
            {label: 'Voicemail', to: '/docs/dialplans/voicemail'},
            {label: 'Docker', to: '/docs/operations/docker'},
          ],
        },
        {
          title: 'Project',
          items: [
            {label: 'GitHub', href: 'https://github.com/telqo/lyno'},
            {label: 'Container image', href: 'https://github.com/telqo/lyno/pkgs/container/lyno'},
            {label: 'Troubleshooting', to: '/docs/operations/troubleshooting'},
          ],
        },
      ],
      logo: {
        alt: 'telqo',
        src: 'img/telqo-white.svg',
        href: 'https://telqo.nl',
        width: 132,
      },
      copyright: `Lyno PBX — an open-source PBX by Telqo. Copyright © ${new Date().getFullYear()} Telqo.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.nightOwl,
      additionalLanguages: ['bash', 'yaml', 'go', 'json', 'ini'],
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 4,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
