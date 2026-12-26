import React, { useState } from "react";
import { NiiVue, BUDGET_PLANS, DRAG_MODE, SHOW_RENDER, SLICE_TYPE, VOLUME_RENDER_MODE } from "@niivue/niivue";
import { fetchOmeZarr, omeZarrChunkedSource, omeZarrVolumesFrom } from "@niivue/nv-ext-tile/zarr";
import useBaseUrl from "@docusaurus/useBaseUrl";

// The layers, transforms and windows come from the Neuroglancer state. Its space is
// that of the HiP-CT scan, which has no stated orientation. The segmentation shows it:
// x runs to superior, y to left and z to posterior. The NiiVue world is right,
// anterior, superior, in mm, from the same origin.
const toRas = ([x, y, z]) => [y.map((v) => -v), z.map((v) => -v), x];
const STATE_PATH = "/neuroglancer/mri-xray-sfn2026.json";
// The first image, the HiP-CT overview, has its own window here: about the 0.2 to 99.9
// percentiles of its nonzero voxels. The very darkest (about 1000) are stray voxels.
const OVERVIEW_WINDOW = [28000, 37500];
const SEGMENTATION_ID = "segmentation";
const CROSSHAIR_WIDTH = 2;

// The state has no names for its segments. Their numbers are FreeSurfer's (FreeSurferColorLUT.txt).
const REGIONS = {
  2: "Left-Cerebral-White-Matter",
  3: "Left-Cerebral-Cortex",
  4: "Left-Lateral-Ventricle",
  5: "Left-Inf-Lat-Vent",
  7: "Left-Cerebellum-White-Matter",
  8: "Left-Cerebellum-Cortex",
  10: "Left-Thalamus",
  11: "Left-Caudate",
  12: "Left-Putamen",
  13: "Left-Pallidum",
  14: "3rd-Ventricle",
  17: "Left-Hippocampus",
  18: "Left-Amygdala",
  26: "Left-Accumbens-area",
  42: "Right-Cerebral-Cortex",
  46: "Right-Cerebellum-White-Matter",
  47: "Right-Cerebellum-Cortex",
  77: "WM-hypointensities",
  85: "Optic-Chiasm",
  819: "Left-HypoThal-noMB",
  821: "Left-Fornix",
  822: "Right-Fornix",
  843: "Left-MammillaryBody",
  865: "Left-Basal-Forebrain",
  869: "Left-SeptalNuc",
};

const LEFT_DRAGS = [
  ["crosshairPan", "Crosshair + pan"],
  ["crosshair", "Crosshair"],
  ["pan", "Pan"],
  ["roiSelection", "Zoom to box"],
  ["windowing", "Windowing"],
  ["contrast", "Contrast from box"],
  ["measurement", "Measure"],
  ["none", "None"],
];

// NiiVue's own keys, active while the pointer is over the image
const KEYS = [
  ["V", "Next view: axial, coronal, sagittal, all, 3D"],
  ["C", "Next clip plane position"],
  ["A", "Choose which of six clip planes C moves"],
  ["H, L", "Move the crosshair to the patient's left or right (3D view: rotate)"],
  ["J, K", "Move the crosshair back or forward (3D view: tilt)"],
  ["Ctrl+U, Ctrl+D", "Move the crosshair up or down"],
];

// A slices plan streams the 2D slices at their zoom and draws the 3D view from one
// whole-volume copy, which cinematic rendering needs. The GPU budget covers both.
const MiB = 1024 * 1024;
const slicesPlan = (floorMaxEdge, budgetMiB) => ({ ...BUDGET_PLANS.slices, floorMaxEdge, budgetBytes: budgetMiB * MiB });
const PLANS = {
  "Slices 256 (192 MB)": slicesPlan(256, 192),
  "Slices 384 (640 MB)": slicesPlan(384, 640),
  "Slices 512 (1.5 GB)": slicesPlan(512, 1536),
  "Focus (1.5 GB)": BUDGET_PLANS.focus,
  "Uniform (1.5 GB)": BUDGET_PLANS.uniform,
  "Interactive (1.5 GB)": BUDGET_PLANS.interactive,
};
const DEFAULT_PLAN = "Slices 384 (640 MB)";

const bucketUrl = (layer) => layer.source.url.split("|")[0].replace(/\/$/, "");

// Rows of a Neuroglancer layer transform: input x, y, z in meters to right,
// anterior, superior in meters, whatever order the state lists the dimensions in.
function layerAffine({ source: { transform } }, inputNames) {
  const axes = ["x", "y", "z"];
  if (!transform) return toRas(axes.map((row) => [...axes.map((column) => Number(row === column)), 0]));
  const outputNames = Object.keys(transform.outputDimensions);
  return toRas(axes.map((name) => {
    const row = transform.matrix[outputNames.indexOf(name)];
    // The linear part is in physical units, the translation in output voxels
    return [
      ...axes.map((column) => row[inputNames.indexOf(column)]),
      row.at(-1) * transform.outputDimensions[name][0],
    ];
  }));
}

const scaleTranslation = (affine, scale) => affine.map(([a, b, c, t]) => [a, b, c, t * scale]);

// Punch 2 has 16-voxel chunks: uncapped, a view is thousands of range requests at
// once and Chrome fails them with ERR_INSUFFICIENT_RESOURCES. Each image has its own
// queue, or the next one would wait for all that the last has asked for.
const MAX_REQUESTS = 64;
function makeCappedFetch() {
  let requests = 0;
  const waiting = [];
  return async (url, init) => {
    if (requests >= MAX_REQUESTS) await new Promise((resolve) => waiting.push(resolve));
    else requests++;
    try {
      return await fetch(url, init);
    } finally {
      if (waiting.length) waiting.shift()(); // hands its slot over
      else requests--;
    }
  };
}

async function openImage(layer) {
  const zarr = await fetchOmeZarr(bucketUrl(layer), { fetch: makeCappedFetch() });
  zarr.info.affine = scaleTranslation(layerAffine(layer, zarr.axes.map((axis) => axis.name)), 1e6); // micrometers
  zarr.info.isAffineCalibrated = true;
  return zarr;
}

// Stores in micrometers would make a scene in micrometers; the overlays are in mm
const NIFTI_UNITS_MM = 2;
function streamInMm(zarr) {
  const source = omeZarrChunkedSource(zarr);
  if ((source.xyztUnits & 7) === NIFTI_UNITS_MM) return source;
  return {
    ...source,
    xyztUnits: NIFTI_UNITS_MM,
    affine: source.affine.map((v, i) => (i < 12 ? v / 1e3 : v)),
    levels: source.levels.map((level) => ({ ...level, spacing: level.spacing.map((v) => v / 1e3) })),
  };
}

// Neuroglancer precomputed line annotations: each spatial index level adds
// streamlines to the coarser ones. The first two of six show about 3,000.
const ANNOTATION_LEVELS = 2;

async function fetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`);
  return response.arrayBuffer();
}

// The annotations as a TCK file in mm, joining segments that meet end to end
async function fetchStreamlines(layer) {
  const url = bucketUrl(layer);
  const info = JSON.parse(new TextDecoder().decode(await fetchBytes(`${url}/info`)));
  const sizes = { rgb: 3, rgba: 4, uint8: 1, int8: 1, uint16: 2, int16: 2, uint32: 4, int32: 4, float32: 4 };
  const propertyBytes = info.properties.reduce((sum, { type }) => sum + sizes[type], 0);
  const stride = 24 + 4 * Math.ceil(propertyBytes / 4);
  const affine = scaleTranslation(layerAffine(layer, Object.keys(info.dimensions)), 1e3);
  const cells = info.spatial.slice(0, ANNOTATION_LEVELS).flatMap(({ key, grid_shape: [nx, ny, nz] }) =>
    Array.from({ length: nx * ny * nz }, (_, i) => `${key}/${i % nx}_${Math.floor(i / nx) % ny}_${Math.floor(i / nx / ny)}`)
  );
  const buffers = await Promise.all(cells.map((cell) => fetchBytes(`${url}/${cell}`)));

  const points = [];
  const addPoint = ([x, y, z]) => affine.forEach(([a, b, c, t]) => points.push(a * x + b * y + c * z + t));
  for (const buffer of buffers) {
    const view = new DataView(buffer);
    const count = Number(view.getBigUint64(0, true));
    let previousEnd = [];
    for (let i = 0; i < count; i++) {
      const p = [0, 1, 2, 3, 4, 5].map((j) => view.getFloat32(8 + i * stride + 4 * j, true));
      if (p[0] !== previousEnd[0] || p[1] !== previousEnd[1] || p[2] !== previousEnd[2]) {
        if (points.length) points.push(NaN, NaN, NaN);
        addPoint(p);
      }
      previousEnd = p.slice(3);
      addPoint(previousEnd);
    }
  }
  points.push(NaN, NaN, NaN, Infinity, Infinity, Infinity);
  const header = "mrtrix tracks\ndatatype: Float32LE\nfile: . 64\nEND\n".padEnd(64, "\n");
  return new File([header, new Float32Array(points)], "tractography.tck");
}

// The image alone sets the bounds of the scene. The crosshair is a fraction of them, so
// an overlay that grew them would move it, and shrink a small sample to a dot.
function withoutBounds(object) {
  object.extentsMin = [Infinity, Infinity, Infinity];
  object.extentsMax = [-Infinity, -Infinity, -Infinity];
  return object;
}

async function loadTracts(layer) {
  // A viewer without a canvas parses the file, so the mesh is complete when added
  const parser = new NiiVue();
  await parser.loadMeshes([{ url: await fetchStreamlines(layer), ambient: 1, specular: 0, tractOptions: { fiberRadius: 0.1, fiberSides: 3 } }]);
  const [mesh] = parser.meshes;
  // NiiVue has red, green, blue for left-right, anterior-posterior, superior-inferior.
  // Neuroglancer and the direction-encoded image follow the axes of the diffusion MRI,
  // where they stand for anterior-posterior, superior-inferior, left-right.
  mesh.colors = mesh.colors.map((c) => (c & 0xff000000) | ((c >>> 8) & 0xffff) | ((c & 0xff) << 16));
  return withoutBounds(mesh);
}

async function loadSegmentation(layer) {
  // As above, so that it is oriented before it is added. Its NIfTI affine is the
  // transform of the Neuroglancer layer.
  const parser = new NiiVue();
  parser.addColormap("xraySegmentation", segmentColormap(layer)); // shared by all viewers
  await parser.loadVolumes([{
    url: bucketUrl(layer),
    name: "segmentation.nii.gz",
    id: SEGMENTATION_ID,
    colormap: "xraySegmentation",
    opacity: layer.selectedAlpha,
  }]);
  const { affine } = parser.volumes[0].hdr;
  await parser.setVolumeAffine(0, [...toRas(affine), [0, 0, 0, 1]]);
  return withoutBounds(parser.volumes[0]);
}

// The colors and names of the segments, as a NiiVue label colormap
function segmentColormap({ segmentColors }) {
  const ids = Object.keys(segmentColors).map(Number);
  const channel = (offset) => ids.map((id) => parseInt(segmentColors[id].slice(offset, offset + 2), 16));
  return {
    R: channel(1), G: channel(3), B: channel(5),
    A: ids.map((id) => (id ? 255 : 0)),
    I: ids,
    labels: ids.map((id) => REGIONS[id] ?? ""),
  };
}

// NiiVue ignores its keys while an input has the focus. React's onChange fires while
// choosing, the DOM's once chosen.
const blurOnceChosen = (input) => {
  if (input) input.onchange = () => input.blur();
};

// Crosshair position, image intensity and region. A streamed intensity is always marked
// as approximate: NiiVue does not tell which resolution it was read at.
function describeLocation({ mm, values }, isStreamed) {
  const region = values.find(({ id }) => id === SEGMENTATION_ID);
  const intensities = values.filter((value) => value !== region)
    .filter(({ value }) => Number.isFinite(value)) // NaN beside a tilted image
    .map(({ value }) => `${isStreamed ? "~" : ""}${Number(value.toFixed(4))}`);
  return [
    `${mm.map((v) => v.toFixed(3)).join(", ")} mm`,
    intensities.length ? `Intensity ${intensities.join(", ")}` : "Outside the image",
    region && (region.label || "No region"),
  ].filter(Boolean).join("  |  ");
}

// The part of the image that each slice shows, as outlines for the 3D view. A slice
// is a plane of voxels, tilted in mm if the image is, so it is clipped in voxels.
function sliceOutlines(nv) {
  const tiles = nv.getScreenTiles();
  const isRender = ({ axCorSag }) => axCorSag === SLICE_TYPE.RENDER;
  if (!nv.volumes.length || !tiles.some(isRender)) return [];
  const { dimsRAS } = nv.volumes[0];
  return tiles.filter((tile) => !isRender(tile)).flatMap(({ leftTopWidthHeight: [left, top, width, height] }) => {
    // Half a pixel inside, as the far edges belong to no slice
    const corners = [[0.5, 0.5], [width - 0.5, 0.5], [0.5, height - 0.5]].map(([x, y]) => nv.canvasToMM(left + x, top + y));
    if (!corners.every(Boolean)) return [];
    const [origin, right, down] = corners.map((mm) => nv.mm2vox(mm));
    let polygon = [origin, right, right.map((v, k) => v + down[k] - origin[k]), down];
    for (let k = 0; k < 3; k++) {
      for (const [bound, sign] of [[-0.5, 1], [dimsRAS[k + 1] - 0.5, -1]]) {
        const isInside = (corner) => sign * (corner[k] - bound) >= 0;
        polygon = polygon.flatMap((corner, i) => {
          const previous = polygon.at(i - 1);
          const kept = isInside(corner) ? [corner] : [];
          if (isInside(previous) === isInside(corner)) return kept;
          const fraction = (bound - previous[k]) / (corner[k] - previous[k]);
          return [previous.map((v, axis) => v + fraction * (corner[axis] - v)), ...kept];
        });
      }
    }
    return polygon.length < 3 ? [] : [{ cornersMM: polygon.map((v) => nv.vox2mm(v)), color: [0.2, 0.9, 1, 1], isSliceVisible: false }];
  });
}

export const XrayNiivueCanvas = () => {
  const stateUrl = useBaseUrl(STATE_PATH);
  const canvasRef = React.useRef(null);
  const niivue = React.useRef(null);
  const segmentation = React.useRef(null); // promises of the overlays, once asked for
  const tracts = React.useRef(null);

  const [layers, setLayers] = useState([]);
  const [image, setImage] = useState(null); // name of the image layer selected
  const [shown, setShown] = useState(null); // and of the one on screen
  const [chunked, setChunked] = useState(null); // its handle, if it is streamed
  const [error, setError] = useState("");
  const [isSegmentationPending, setIsSegmentationPending] = useState(false);
  const [isTractographyPending, setIsTractographyPending] = useState(false);
  const [location, setLocation] = useState("");
  const [contrast, setContrast] = useState(""); // once changed from that of the state
  const [isSegmentation, setIsSegmentation] = useState(false);
  const [isTractography, setIsTractography] = useState(false);
  const [isCrosshair, setIsCrosshair] = useState(true);
  const [leftDrag, setLeftDrag] = useState(LEFT_DRAGS[0][0]);
  const [plan, setPlan] = useState(DEFAULT_PLAN);

  React.useEffect(() => {
    let alive = true;
    const nv = new NiiVue({
      backgroundColor: [0, 0, 0, 1],
      crosshairWidth: CROSSHAIR_WIDTH,
      meshXRay: 0.5, // shows the crosshair and tracts through the 3D surface
      isLegendVisible: false,
      isOrientCubeVisible: true,
      isRulerVisible: true,
      isRadiological: true,
      sliceType: SLICE_TYPE.MULTIPLANAR,
      showRender: SHOW_RENDER.ALWAYS,
      primaryDragMode: DRAG_MODE[leftDrag],
      secondaryDragMode: DRAG_MODE.roiSelection, // zoom to box
      renderDragMode: "rotate",
      isViewModeHotKeyEnabled: true,
      isKeyboardShortcutEnabled: true,
      volumeCinematic: { isDeferredLighting: true }, // the faster of its two methods
      meshThicknessOn2D: 1,
      placeholderText: "Loading...",
    });
    niivue.current = nv;
    nv.addEventListener("locationChange", ({ detail }) => setLocation(describeLocation(detail, Boolean(nv.volumes[0]?.chunkSource))));
    nv.addEventListener("volumeUpdated", ({ detail: { volume, changes } }) => {
      if (volume !== nv.volumes[0] || (changes.calMin ?? changes.calMax) === undefined) return;
      const { calMin, calMax } = volume;
      // The colors keep their hue only if all three channels change
      if (nv.volumeIsChannelStack) [1, 2].forEach((channel) => nv.setVolume(channel, { calMin, calMax }));
      setContrast(`  |  Contrast ${[calMin, calMax].map((v) => Number(v.toPrecision(6))).join("..")}`);
    });
    for (const event of ["chunkStreamProgress", "chunkStreamIdle"]) nv.addEventListener(event, () => nv.createOnLocationChange());
    // At the end of each frame, when the slices are laid out. Setting the outlines draws another.
    nv.registerOverlayRenderer({
      drawOverlay() {
        const outlines = sliceOutlines(nv);
        if (JSON.stringify(outlines) !== JSON.stringify(nv.planeOutlines)) nv.planeOutlines = outlines;
      },
    });
    const attached = nv.attachToCanvas(canvasRef.current);
    (async () => {
      await attached;
      const state = await (await fetch(stateUrl)).json();
      if (!alive) return;
      setLayers(state.layers);
      setImage(state.layers[0].name);
    })().catch((error) => {
      console.error(error);
      if (alive) setError("The viewer could not be loaded. Please refresh the page.");
    });
    return () => {
      alive = false;
      // destroy() during the attachment would leave its listeners behind
      attached.catch(() => {}).then(() => nv.destroy());
    };
  }, []);

  // One image at a time is the background, streamed at its own resolution. The
  // crosshair stays at the same place in HiP-CT space, if the image reaches it.
  React.useEffect(() => {
    const layer = layers.find(({ name }) => name === image);
    if (!layer || image === shown) return undefined;
    const nv = niivue.current;
    let alive = true;
    let current = shown;
    setError("");
    (async () => {
      const zarr = await openImage(layer);
      if (!alive) return;
      const isColor = zarr.channelCount === 3;
      const channels = isColor && (await omeZarrVolumesFrom(zarr, { channels: [0, 1, 2], level: 0 }));
      const [calMin, calMax] = layer === layers[0] ? OVERVIEW_WINDOW : layer.shaderControls?.normalized?.range ?? [];
      if (!alive) return;

      const position = nv.volumes.length ? nv.getCrosshairPos() : null;
      chunked?.dispose();
      current = null;
      setShown(null);
      setContrast("");
      setChunked(null);
      await nv.removeAllVolumes();
      if (!alive) return;
      nv.volumeIsChannelStack = isColor;
      nv.volumeRenderMode = isColor ? VOLUME_RENDER_MODE.COMPOSITE : VOLUME_RENDER_MODE.CINEMATIC;
      if (isColor) {
        await nv.loadVolumes(channels.map((channel, i) => ({
          ...channel, colormap: ["Red", "Green", "Blue"][i], calMin: 0, calMax: 255,
        })));
      } else {
        const handle = await nv.loadChunkedVolume(streamInMm(zarr), { name: layer.name, calMin, calMax, budgetPlan: PLANS[plan] });
        if (!alive) return handle.dispose();
        setChunked(handle);
      }
      if (!alive) return;

      const { extentsMin, extentsMax, dimsRAS } = nv.volumes[0];
      // In voxels, as the bounds in mm of a tilted image include empty corners
      const isInside = position && nv.mm2vox(position).every((v, i) => v >= -0.5 && v <= dimsRAS[i + 1] - 0.5);
      nv.setCrosshairPos(isInside ? position : [0, 1, 2].map((i) => (extentsMin[i] + extentsMax[i]) / 2));
      nv.pan2Dxyzmm = [0, 0, 0, 1];
      // Lengths in mm that suit a head by default
      const size = Math.max(...[0, 1, 2].map((i) => extentsMax[i] - extentsMin[i]));
      nv.crosshairGap = 0.05 * size;
      nv.volumeCinematic = { aoRadiusMM: 0.02 * size };
      setShown(image);
    })().catch((cause) => {
      if (!alive) return;
      console.error(cause);
      setError(`${image} could not be loaded.`);
      setImage(current); // so that it can be selected again
    });
    return () => { alive = false; };
  }, [layers, image]);

  React.useEffect(() => {
    chunked?.setBudgetPlan(PLANS[plan]).catch((cause) => {
      console.error(cause);
      setError("This detail setting could not be applied.");
    });
  }, [chunked, plan]);

  // The segmentation is an overlay, so it is added again after each image change
  React.useEffect(() => {
    if (!shown || !isSegmentation) return undefined;
    setError("");
    const nv = niivue.current;
    let alive = true;
    const layer = layers.find(({ type }) => type === "segmentation");
    setIsSegmentationPending(true);
    segmentation.current ??= loadSegmentation(layer);
    segmentation.current.then(async (volume) => {
      if (!alive) return;
      await nv.addVolume(volume);
      nv.createOnLocationChange(); // names the region
      if (alive) setIsSegmentationPending(false);
    }).catch((cause) => {
      console.error(cause);
      segmentation.current = null;
      if (!alive) return;
      setError("The segmentation could not be loaded.");
      setIsSegmentation(false);
    });
    return () => {
      alive = false;
      setIsSegmentationPending(false);
      const index = nv.volumes.findIndex((volume) => volume.id === SEGMENTATION_ID);
      if (index > 0) nv.removeVolume(index).then(() => nv.createOnLocationChange());
    };
  }, [shown, isSegmentation]);

  React.useEffect(() => {
    if (!isTractography) return undefined;
    setError("");
    const nv = niivue.current;
    let alive = true;
    setIsTractographyPending(true);
    tracts.current ??= loadTracts(layers.find(({ type }) => type === "annotation"));
    tracts.current.then(async (mesh) => {
      if (!alive) return;
      await (nv.meshes.length ? nv.setMesh(0, { visible: true }) : nv.addMesh(mesh));
      if (alive) setIsTractographyPending(false);
    }).catch((cause) => {
      console.error(cause);
      tracts.current = null;
      if (!alive) return;
      setError("The tractography could not be loaded.");
      setIsTractography(false);
    });
    return () => {
      alive = false;
      setIsTractographyPending(false);
      if (nv.meshes.length) nv.setMesh(0, { visible: false });
    };
  }, [isTractography]);

  const isLoading = !image || image !== shown;
  const pending = [isSegmentationPending && "segmentation", isTractographyPending && "tractography"].filter(Boolean);
  const status = error || (isLoading ? "Loading..." : pending.length ? `Loading the ${pending.join(" and ")}...` : "");

  const checkbox = (id, label, checked, onChange) => (
    <label>
      <input type="checkbox" id={id} checked={checked} onChange={onChange} disabled={!layers.length} />
      {label}
    </label>
  );

  const dropdown = (id, label, value, options, onChange, disabled) => (
    <label>
      {label}
      <select id={id} value={value} onChange={(event) => onChange(event.target.value)} disabled={disabled}>
        {!value && <option value="" disabled></option>}
        {options.map(([name, text = name]) => <option key={name} value={name}>{text}</option>)}
      </select>
    </label>
  );

  return (
    <div className="toolbar-and-niivue-container">
      <div className="viewer-toolbar" role="group" aria-label="Viewer controls">
        {dropdown("xray-image", "Image", image ?? "", layers.filter(({ type }) => type === "image").map(({ name }) => [name]),
          setImage, !layers.length)}
        {checkbox("xray-segmentation", "Segmentation", isSegmentation, (event) => setIsSegmentation(event.target.checked))}
        {checkbox("xray-tractography", "Tractography", isTractography, (event) => setIsTractography(event.target.checked))}
        {checkbox("xray-crosshair", "Crosshair", isCrosshair, (event) => {
          setIsCrosshair(event.target.checked);
          niivue.current.crosshairWidth = event.target.checked ? CROSSHAIR_WIDTH : 0;
        })}
        <label>
          Background
          <input type="color" id="xray-background" defaultValue="#000000" disabled={!layers.length} ref={blurOnceChosen} onChange={({ target }) => {
            niivue.current.backgroundColor = [1, 3, 5].map((i) => parseInt(target.value.slice(i, i + 2), 16) / 255).concat(1);
          }} />
        </label>
        {dropdown("xray-left-drag", "Left drag", leftDrag, LEFT_DRAGS, (name) => {
          setLeftDrag(name);
          niivue.current.primaryDragMode = DRAG_MODE[name];
        })}
        {/* The direction-encoded colors are held in memory, so have no plan */}
        {dropdown("xray-plan", "Detail", plan, Object.keys(PLANS).map((name) => [name]), setPlan, !chunked)}
        <details>
          <summary>Keys</summary>
          <div>
            Point at the image, then press:
            <dl>
              {KEYS.map(([key, action]) => <React.Fragment key={key}><dt>{key}</dt><dd>{action}</dd></React.Fragment>)}
            </dl>
          </div>
        </details>
      </div>
      {/* NiiVue ignores its keys while a toolbar control has the focus */}
      <div className="niivue-container" onPointerEnter={() => document.activeElement?.closest(".viewer-toolbar select, .viewer-toolbar [type=checkbox]")?.blur()}>
        <canvas ref={canvasRef}></canvas>
      </div>
      <div className="viewer-status">
        <span>{isLoading ? "" : location + contrast}</span>
        <span role="status">{status}</span>
      </div>
    </div>
  );
};

export default XrayNiivueCanvas;
