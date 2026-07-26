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
      // Entry points, not a second copy of the sidebar: first-timers take the
      // quick start, people building a system open Documentation, people with a
      // specific job in mind pick it out of Guides, and people who already run
      // one come back for a key name in Reference. Guides is a short list of
      // tasks on purpose — it does not grow with every new page.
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
          label: 'Guides',
          position: 'left',
          items: [
            {to: '/docs/configuration/trunks', label: 'Connect a carrier trunk'},
            {to: '/docs/dialplans/ivr', label: 'Build an IVR menu'},
            {to: '/docs/dialplans/voicemail', label: 'Set up voicemail'},
            {to: '/docs/operations/recording', label: 'Record calls'},
            {to: '/docs/operations/docker', label: 'Run in Docker'},
            {to: '/docs/operations/troubleshooting', label: 'Troubleshoot a call'},
          ],
        },
        {to: '/docs/reference', label: 'Reference', position: 'left'},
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
          // The same six tasks as the navbar dropdown, so there is one list of
          // entry points rather than two that drift apart.
          title: 'Guides',
          items: [
            {label: 'Connect a carrier trunk', to: '/docs/configuration/trunks'},
            {label: 'Build an IVR menu', to: '/docs/dialplans/ivr'},
            {label: 'Set up voicemail', to: '/docs/dialplans/voicemail'},
            {label: 'Record calls', to: '/docs/operations/recording'},
            {label: 'Run in Docker', to: '/docs/operations/docker'},
            {label: 'Troubleshoot a call', to: '/docs/operations/troubleshooting'},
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
