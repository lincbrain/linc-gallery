# LINC Gallery

The LINC Gallery is a website that showcases the data from the [LINC project](https://connects.mgh.harvard.edu/), an NIH BRAIN CONNECTS center. It presents interactive brain imaging datasets, such as high-resolution diffusion MRI, tractography, HiP-CT, and a macaque brain template, alongside links to the related publications, data, and code.

The site is live at [gallery.lincbrain.org](https://gallery.lincbrain.org).

## Developer guide

The site is built with [Docusaurus](https://docusaurus.io/) and uses [NiiVue](https://niivue.com/) and [Neuroglancer](https://github.com/google/neuroglancer) for the in-browser viewers.

### Running locally

Requires Node 20 or newer.

```bash
npm install
npm start
```

### Deployment

Pushing to `main` builds the site and deploys it to GitHub Pages. Pull requests to `main` run a test build only.

### MRI & X-ray viewers

The two tabs of `/mri-xray` read separate copies of the Neuroglancer state. When the layers change, update both:

- Neuroglancer: the DANDI link in `src/pages/mri-xray.mdx`
- NiiVue: `static/neuroglancer/mri-xray-sfn2026.json`, and in `src/pages/XrayNiivueCanvas.jsx` `OVERVIEW_WINDOW` (contrast of the first image, instead of that of the state) and `REGIONS` (segment names)

`@niivue/niivue` and `@niivue/nv-ext-tile` are pinned prereleases: update them together.

The data state no orientation. `toRas` in `src/pages/XrayNiivueCanvas.jsx` sets it for the NiiVue tab from the segmentation: Neuroglancer's x, y, z run to superior, left and posterior. It is exact to the nearest axis; the brain itself is tilted by about 20 degrees. The specimen is a left hemisphere (`sub-Hb1_sample-lefthemi` on DANDI).

The NiiVue tab's cinematic 3D view needs a whole-volume copy of the image, which only the "Slices" settings keep. It cannot show the segmentation on a streamed image; the other settings use the standard render, which can.
