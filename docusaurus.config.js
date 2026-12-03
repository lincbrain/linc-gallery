import {themes as prismThemes} from 'prism-react-renderer';

const config = {
  title: 'LINC Gallery',
  staticDirectories: ['static'],
  tagline: 'Showcase of the science from a NIH BRAIN CONNECTS center',
  favicon: 'img/linc.logo.color+white.notext+square.png',

  url: 'https://gallery.lincbrain.org',
  baseUrl: '/',
  organizationName: 'lincbrain',
  projectName: 'linc-gallery',
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        theme: {
          customCss: './src/css/custom.css',
        },
        docs: false,
        gtag: {
          trackingID: 'G-JT8NM7QK71',
          anonymizeIP: true,
        },
      },
    ],
  ],

  themeConfig:
    ({
      image: 'img/linc.logo.color+white.png',
      navbar: {
        logo: {
          alt: 'Logo',
          src: 'img/linc.logo.color+white.alpha.notext.png',
          srcDark: 'img/linc.logo.color+black.alpha.notext.png',
        },
        items: [
          {to: '/dmri', label: 'Diffusion MRI', position: 'right'},
          {to: '/mri-xray', label: 'MRI & X-ray', position: 'right'},
          {to: '/pathways', label: 'Pathway Atlas', position: 'right'},
          {to: '/macaque-template', label: 'Macaque Template', position: 'right'},
          {to: '/axon-segmentation', label: 'Axon Segmentation', position: 'right'},
          {to: '/team', label: 'Team', position: 'right'},
          {to: 'https://connects.mgh.harvard.edu/', label: 'Project Homepage', position: 'right'},
        ],
      },
      footer: {
        style: 'light',
        links: [
          {
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/lincbrain/linc-gallery',
              },
            ],
          },
          {
            items: [
              {
                html: `<div style="text-align: right;">© ${new Date().getFullYear()} LINC</div>`,
              },
            ],
          },
        ],
      },
      colorMode: {
          defaultMode: 'light',
          disableSwitch: false,
          respectPrefersColorScheme: true,
        },
      prism: {
        theme: prismThemes.github,
      },
    }),
};

export default config;
