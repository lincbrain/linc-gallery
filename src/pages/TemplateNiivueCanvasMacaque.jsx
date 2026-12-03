import React, { useState } from "react";
import { Niivue, NVImage, DRAG_MODE } from "@niivue/niivue";
import BrowserOnly from "@docusaurus/BrowserOnly";

const FILES = {
  t2w: {
    name: "template_res-250um_desc-MSME_T2w.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/3ce/8d9/3ce8d9e7-fdbe-422b-a4d4-d3bf94fac0b9",
  },
  b0: {
    name: "template_res-250um_desc-mean_b0.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/76c/4ec/76c4ec40-0fe5-4d61-8fb8-21f91939fd6d",
  },
  dec: {
    name: "template_res-250um_desc-DTI_DEC.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/f17/b21/f17b2124-9fb9-4ea4-9e20-63627b887a76",
  },
  soma: {
    name: "template_res-250um_desc-SANDI_frac1.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/b6f/5a8/b6f5a83f-fc7e-483b-b6be-b46eb32a5588",
  },
  neurite: {
    name: "template_res-250um_desc-SANDI_frac2.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/8e7/c6c/8e7c6c7d-24cc-4c6d-8528-a9994d612456",
  },
  mask: {
    name: "template_res-250um_desc-brain_mask.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/f01/cd0/f01cd0c7-72bd-47a4-b4fb-74ba8ca3d1ef",
  },
  blockface: {
    name: "template_res-150um_desc-blockfacergb_photo.nii.gz",
    url: "https://dandiarchive.s3.amazonaws.com/blobs/d5e/b3a/d5eb3a95-557f-413b-9480-4e5b861d30f5",
  },
};

// Layers from bottom to top; later layers are drawn over earlier ones
const LAYER_ORDER = ["t2w", "b0", "dec", "soma", "neurite", "blockface"];

// Display windows follow the fiber_template figures: T2w and b0 up to their
// 99.5th percentile in the brain, soma and neurite fractions from 0 to 1
const SCALAR_LAYERS = {
  t2w: { colormap: "gray", cal_min: 0, cal_max: 1549 },
  b0: { colormap: "gray", cal_min: 0, cal_max: 1357 },
  soma: { colormap: "turbo", cal_min: 0, cal_max: 1 },
  neurite: { colormap: "turbo", cal_min: 0, cal_max: 1 },
};
const DEC_GAMMA = 1.6;

// NIfTI-1 header layout
const NII_HEADER_BYTES = 348;
const NII_DATA_OFFSET = 352;
const NII_UINT8 = 2;
const NII_FLOAT32 = 16;
const NII_RGBA32 = 2304;

function parseNiftiHeader(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, NII_HEADER_BYTES);
  if (view.getInt32(0, true) !== NII_HEADER_BYTES) {
    throw new Error("Expected a little-endian NIfTI-1 header");
  }
  const dims = [];
  for (let i = 0; i < 8; i++) dims.push(view.getInt16(40 + 2 * i, true));
  return {
    dims,
    datatype: view.getInt16(70, true),
    voxOffset: view.getFloat32(108, true),
    sclSlope: view.getFloat32(112, true),
    sclInter: view.getFloat32(116, true),
  };
}

// A single-file NIfTI-1 buffer with the source header's grid and space, and room
// for one 3D volume of the given datatype. Returns the buffer and its data bytes.
function makeNifti(sourceHeader, datatype, bytesPerVoxel) {
  const src = parseNiftiHeader(sourceHeader);
  const nVox = src.dims[1] * src.dims[2] * src.dims[3];
  const buffer = new ArrayBuffer(NII_DATA_OFFSET + nVox * bytesPerVoxel);
  new Uint8Array(buffer).set(sourceHeader.subarray(0, NII_HEADER_BYTES));
  const view = new DataView(buffer);
  view.setInt16(40, 3, true); // dim[0]: 3D
  for (let i = 4; i < 8; i++) view.setInt16(40 + 2 * i, 1, true);
  view.setInt16(68, 0, true); // intent_code
  view.setInt16(70, datatype, true);
  view.setInt16(72, 8 * bytesPerVoxel, true); // bitpix
  view.setFloat32(108, NII_DATA_OFFSET, true); // vox_offset
  view.setFloat32(112, 1, true); // scl_slope
  view.setFloat32(116, 0, true); // scl_inter
  view.setFloat32(124, 0, true); // cal_max
  view.setFloat32(128, 0, true); // cal_min
  return { buffer, data: new Uint8Array(buffer, NII_DATA_OFFSET), nVox };
}

// Fetch a gzipped NIfTI whose three color channels are stored as three volumes
// (uint8 0-255 or float32 0-1), and repack it as one RGBA volume while it streams
// in, so the full-size source never sits in memory. Voxels with any color are
// opaque; the rest are transparent.
async function fetchColorVolume(url, { uint8Lut = null, signal, onProgress } = {}) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  const total = Number(response.headers.get("Content-Length")) || 0;
  let received = 0;
  const counted = response.body.pipeThrough(
    new TransformStream({
      transform(chunk, controller) {
        received += chunk.byteLength;
        if (onProgress && total) onProgress(received / total);
        controller.enqueue(chunk);
      },
    })
  );
  const reader = counted.pipeThrough(new DecompressionStream("gzip")).getReader();

  let header = null; // the source header bytes
  let dataStart = Infinity; // offset in the decompressed file of the voxel data
  let pending = new Uint8Array(0); // bytes not yet consumed
  let position = 0; // offset in the decompressed file of pending[0]
  let out = null;
  let rgba = null;
  let nVox = 0;
  let bytesPerValue = 1;
  let valueIndex = 0; // index of the next value across all three volumes

  const writeValues = (values) => {
    const lastValue = 3 * nVox; // skip any channels beyond RGB
    let channel = Math.floor(valueIndex / nVox);
    let voxel = valueIndex - channel * nVox;
    let o = 4 * voxel + channel;
    const n = Math.min(values.length, Math.max(lastValue - valueIndex, 0));
    for (let j = 0; j < n; j++) {
      const v = values[j];
      rgba[o] = uint8Lut ? uint8Lut[v] : v <= 0 ? 0 : v >= 1 ? 255 : (v * 255 + 0.5) | 0;
      o += 4;
      if (++voxel === nVox) {
        voxel = 0;
        o = ++channel;
      }
    }
    valueIndex += values.length;
  };

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    let chunk = value;
    if (pending.length) {
      const joined = new Uint8Array(pending.length + chunk.length);
      joined.set(pending);
      joined.set(chunk, pending.length);
      chunk = joined;
    }
    if (!header) {
      if (chunk.length < NII_HEADER_BYTES) {
        pending = chunk;
        continue;
      }
      header = chunk.slice(0, NII_HEADER_BYTES);
      const hdr = parseNiftiHeader(header);
      if (hdr.dims[0] < 4 || hdr.dims[4] < 3) throw new Error("Expected three color volumes");
      if (hdr.datatype === NII_UINT8 && uint8Lut) bytesPerValue = 1;
      else if (hdr.datatype === NII_FLOAT32 && !uint8Lut) bytesPerValue = 4;
      else throw new Error(`Unsupported datatype ${hdr.datatype}`);
      if (hdr.sclSlope && hdr.sclSlope !== 1) throw new Error("Scaled color data is not supported");
      out = makeNifti(header, NII_RGBA32, 4);
      rgba = out.data;
      nVox = out.nVox;
      dataStart = hdr.voxOffset;
    }
    // Skip whatever lies between the header and the voxel data
    let start = dataStart - position;
    if (start >= chunk.length) {
      position += chunk.length;
      pending = new Uint8Array(0);
      continue;
    }
    start = Math.max(start, 0);
    const nValues = Math.floor((chunk.length - start) / bytesPerValue);
    const end = start + nValues * bytesPerValue;
    if (bytesPerValue === 1) {
      writeValues(chunk.subarray(start, end));
    } else if ((chunk.byteOffset + start) % 4 === 0) {
      writeValues(new Float32Array(chunk.buffer, chunk.byteOffset + start, nValues));
    } else {
      writeValues(new Float32Array(chunk.slice(start, end).buffer));
    }
    pending = chunk.slice(end);
    position += end;
  }
  if (!out || valueIndex < 3 * nVox) throw new Error(`Incomplete volume: ${url}`);

  for (let o = 0; o < rgba.length; o += 4) {
    rgba[o + 3] = rgba[o] | rgba[o + 1] | rgba[o + 2] ? 255 : 0;
  }
  clearOuterFaces(rgba, parseNiftiHeader(header).dims);
  return { buffer: out.buffer, rgba, header };
}

// Resampling onto the template grid smeared edge values across the grid's outer
// faces (the back and bottom faces of the blockface); the tissue lies well inside
// them, so clear all six faces.
function clearOuterFaces(rgba, dims) {
  const [, nx, ny, nz] = dims;
  const clear = (x, y, z) => rgba.fill(0, 4 * (x + nx * (y + ny * z)), 4 * (x + nx * (y + ny * z)) + 4);
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      if (z === 0 || z === nz - 1 || y === 0 || y === ny - 1) {
        for (let x = 0; x < nx; x++) clear(x, y, z);
      } else {
        clear(0, y, z);
        clear(nx - 1, y, z);
      }
    }
  }
}

// An empty volume that sets the grid the viewer draws every layer on
function makeEmptyGrid(sourceHeader, name) {
  const { buffer } = makeNifti(sourceHeader, NII_UINT8, 1);
  return NVImage.loadFromUrl({
    url: name,
    buffer,
    name,
    colormap: "gray",
    cal_min: 0,
    cal_max: 1,
    colorbarVisible: false,
  });
}

// A small "i" button that shows a short note on hover, keyboard focus or tap.
// The note is placed under the row, inside the sidebar, so it is never clipped.
function InfoButton({ id, label, children }) {
  const [open, setOpen] = useState(false);
  const wrapper = React.useRef(null);

  // Touch screens have no hover, so a tap opens the note and a tap anywhere else closes it
  React.useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!wrapper.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  return (
    <span
      ref={wrapper}
      style={{ alignSelf: "center", display: "inline-flex", marginLeft: "6px" }}
      // Hover only for a mouse: after a tap, browsers send a mouse leave that would close the note
      onPointerEnter={(event) => event.pointerType === "mouse" && setOpen(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen(true)}
        onKeyDown={(event) => event.key === "Escape" && setOpen(false)}
        style={{
          display: "inline-flex",
          padding: 0,
          border: "none",
          background: "none",
          cursor: "help",
          color: open ? "var(--ifm-color-emphasis-800)" : "#888",
        }}
      >
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="8" cy="4.8" r="0.95" fill="currentColor" />
          <rect x="7.3" y="6.9" width="1.4" height="5" rx="0.7" fill="currentColor" />
        </svg>
      </button>
      <span
        role="tooltip"
        id={id}
        style={{
          display: open ? "block" : "none",
          position: "absolute",
          top: "100%",
          left: "21px",
          right: 0,
          zIndex: 10,
          marginTop: "2px",
          padding: "6px 8px",
          fontSize: "0.8em",
          lineHeight: 1.4,
          color: "var(--ifm-font-color-base)",
          background: "var(--ifm-background-surface-color)",
          border: "1px solid var(--ifm-color-emphasis-300)",
          borderRadius: "4px",
          boxShadow: "0 2px 6px rgba(0, 0, 0, 0.15)",
        }}
      >
        {children}
      </span>
    </span>
  );
}

function TemplateViewer() {
  const canvasRef = React.useRef(null);
  const niivue = React.useRef(null);
  const volumes = React.useRef({});
  const fineGrid = React.useRef(null); // the 0.15 mm grid (a promise), only while the blockface is shown
  const pendingFrame = React.useRef(0);
  const renderCount = React.useRef(0);

  const [isReady, setIsReady] = useState(false);
  const [visible, setVisible] = useState({
    t2w: true,
    b0: false,
    dec: false,
    soma: false,
    neurite: false,
    blockface: false,
  });
  const [blockfaceStatus, setBlockfaceStatus] = useState({ state: "waiting", progress: 0 });
  const [isOutline, setIsOutline] = useState(false);
  const [isCrosshair, setIsCrosshair] = useState(false);

  React.useEffect(() => {
    let alive = true;
    const controller = new AbortController();

    async function loadImages() {
      let nv = niivue.current;
      if (!nv) {
        nv = new Niivue({
          backColor: [0, 0, 0, 1],
          isColorbar: true,
          isRuler: false,
          crosshairWidth: 0,
          multiplanarPadPixels: 50,
          loadingText: "Loading...",
        });
        niivue.current = nv;
        await nv.attachToCanvas(canvasRef.current);
        await nv.setSliceType(nv.sliceTypeMultiplanar);
        nv.setMultiplanarLayout(3);
        nv.opts.dragMode = DRAG_MODE.slicer3D;
        nv.opts.isRadiologicalConvention = true;
      }

      // MRI channels, all on the 0.25 mm grid
      try {
        const scalarKeys = Object.keys(SCALAR_LAYERS);
        const decLut = new Uint8Array(256).map((_, v) =>
          Math.round(255 * Math.pow(v / 255, 1 / DEC_GAMMA))
        );
        const [mask, dec, ...scalars] = await Promise.all([
          NVImage.loadFromUrl({ ...FILES.mask, colorbarVisible: false }),
          fetchColorVolume(FILES.dec.url, { uint8Lut: decLut, signal: controller.signal }),
          ...scalarKeys.map((key) =>
            NVImage.loadFromUrl({ ...FILES[key], ...SCALAR_LAYERS[key], colorbarVisible: false })
          ),
        ]);
        if (!alive) return;

        // Show the MRI channels inside the brain mask, as in the fiber_template figures
        const inBrain = mask.img;
        scalars.forEach((volume) => {
          if (volume.img.length !== inBrain.length) throw new Error("Grids differ");
          for (let i = 0; i < inBrain.length; i++) if (!inBrain[i]) volume.img[i] = 0;
        });
        if (dec.rgba.length !== 4 * inBrain.length) throw new Error("Grids differ");
        for (let i = 0; i < inBrain.length; i++) if (!inBrain[i]) dec.rgba.fill(0, 4 * i, 4 * i + 4);

        // Draw the mask as a magenta outline only, which stands out on every layer
        mask.hdr.intent_code = 1002; // NIFTI_INTENT_LABEL
        mask.setColormapLabel({ R: [0, 255], G: [0, 0], B: [0, 255], A: [0, 0], I: [0, 1] });

        const loaded = { mask };
        scalarKeys.forEach((key, i) => (loaded[key] = scalars[i]));
        loaded.dec = await NVImage.loadFromUrl({
          url: FILES.dec.name,
          buffer: dec.buffer,
          name: FILES.dec.name.replace(".gz", ""),
          colorbarVisible: false,
        });
        loaded.grid250 = await makeEmptyGrid(dec.header, "grid_res-250um.nii");
        if (!alive) return;
        volumes.current = loaded;
        // Start on the sagittal, coronal and axial planes with the largest brain area
        nv.scene.crosshairPos = [0.43, 0.5, 0.5];
        setIsReady(true);
      } catch (error) {
        if (!alive) return;
        console.error(error);
        nv.opts.loadingText = "The template could not be loaded. Please refresh the page.";
        nv.drawScene();
        return;
      }

      // Blockface, on its own 0.15 mm grid, after the MRI channels
      setBlockfaceStatus({ state: "loading", progress: 0 });
      try {
        let shownPercent = 0;
        const blockface = await fetchColorVolume(FILES.blockface.url, {
          signal: controller.signal,
          onProgress: (fraction) => {
            const percent = Math.floor(100 * fraction);
            if (alive && percent !== shownPercent) {
              shownPercent = percent;
              setBlockfaceStatus({ state: "loading", progress: percent });
            }
          },
        });
        if (!alive) return;
        const name = FILES.blockface.name.replace(".gz", "");
        const volume = await NVImage.loadFromUrl({
          url: name,
          buffer: blockface.buffer,
          name,
          colorbarVisible: false,
        });
        if (!alive) return;
        volumes.current = { ...volumes.current, blockface: volume, blockfaceHeader: blockface.header };
        setBlockfaceStatus({ state: "ready", progress: 100 });
      } catch (error) {
        if (!alive) return;
        console.error(error);
        setBlockfaceStatus({ state: "error", progress: 0 });
      }
    }

    // The viewer is hidden on small screens (see custom.css), so load only once it is shown
    const smallScreen = window.matchMedia("(max-width: 600px)");
    const onScreenChange = (event) => {
      if (!event.matches) {
        smallScreen.removeEventListener("change", onScreenChange);
        loadImages();
      }
    };
    if (smallScreen.matches) {
      smallScreen.addEventListener("change", onScreenChange);
    } else {
      loadImages();
    }
    return () => {
      alive = false;
      controller.abort();
      smallScreen.removeEventListener("change", onScreenChange);
      cancelAnimationFrame(pendingFrame.current);
      renderCount.current++; // drop a redraw still waiting for the 0.15 mm grid
      // NiiVue's window listeners would keep it, and the layers it shows, in memory
      // after the page is left
      const nv = niivue.current;
      if (nv) {
        nv.cleanup();
        nv.volumes = [];
        nv.back = null;
        nv.overlays = [];
        niivue.current = null;
      }
      volumes.current = {};
      fineGrid.current = null;
    };
  }, []);

  // Draw the checked layers. Only these are passed to NiiVue, which redraws every
  // layer it holds on each change. While the blockface is shown, the layers are
  // drawn on its finer 0.15 mm grid; otherwise on the 0.25 mm grid of the MRI.
  // The 0.15 mm grid takes 73 MB, so it is made when the blockface is turned on
  // and released when it is turned off.
  React.useEffect(() => {
    const nv = niivue.current;
    if (!isReady || !nv) return;
    cancelAnimationFrame(pendingFrame.current);
    const render = ++renderCount.current;
    pendingFrame.current = requestAnimationFrame(async () => {
      const vols = volumes.current;
      const showBlockface = visible.blockface && vols.blockface;
      let grid = vols.grid250;
      if (showBlockface) {
        if (!fineGrid.current) fineGrid.current = makeEmptyGrid(vols.blockfaceHeader, "grid_res-150um.nii");
        grid = await fineGrid.current;
        if (render !== renderCount.current) return; // a newer change has taken over
      } else {
        fineGrid.current = null;
      }

      const layers = LAYER_ORDER.filter((key) => visible[key] && vols[key]).map((key) => vols[key]);
      if (isOutline) layers.push(vols.mask);
      layers.forEach((volume) => (volume.opacity = 1));

      // One colorbar for the soma and neurite fractions, which share a range.
      // None while the blockface is shown, as it covers the fractions.
      const fractions = showBlockface ? [] : ["neurite", "soma"].filter((key) => visible[key]);
      ["soma", "neurite"].forEach((key) => {
        vols[key].colorbarVisible = key === fractions[0];
      });

      nv.opts.atlasOutline = isOutline ? 1 : 0;
      nv.volumes = [grid, ...layers];
      nv.back = nv.volumes[0];
      nv.overlays = nv.volumes.slice(1);
      nv.updateGLVolume();
    });
  }, [isReady, visible, isOutline]);

  React.useEffect(() => {
    const nv = niivue.current;
    if (!isReady || !nv) return;
    nv.opts.crosshairWidth = isCrosshair ? 1 : 0;
    nv.drawScene();
  }, [isReady, isCrosshair]);

  const toggle = (key) => (event) => {
    const checked = event.target.checked;
    setVisible((current) => ({ ...current, [key]: checked }));
  };

  const noteStyle = { fontSize: "0.8em", color: "#888", marginLeft: "5px" };
  // A flex row keeps a wrapped label's second line aligned with its first,
  // instead of falling back under the checkbox.
  const checkboxRow = (id, label, checked, disabled, onChange, info = null) => (
    <div style={{ display: "flex", alignItems: "baseline", position: "relative" }}>
      <input type="checkbox" id={id} checked={checked} disabled={disabled} onChange={onChange} style={{ flexShrink: 0 }} />
      <label htmlFor={id} style={{ marginLeft: "5px" }}>
        {label}
      </label>
      {info}
    </div>
  );
  const layerCheckbox = (key, label, disabled = !isReady, info = null) =>
    checkboxRow(`template-${key}`, label, visible[key], disabled, toggle(key), info);

  const blockfaceReady = isReady && blockfaceStatus.state === "ready";
  const cellLeft = { padding: "6px", borderTop: "none", borderBottom: "none", borderLeft: "none", borderRight: "1px solid var(--ifm-color-emphasis-300)", background: "var(--ifm-background-color)" };
  const cellRight = { padding: "6px", border: "none", background: "var(--ifm-background-color)" };

  return (
    <div className="sidebar-and-niivue-container">
      <aside className="sidebar-container">
        <div className="global-controls">
          <h4>Layers</h4>
          {layerCheckbox("t2w", "T2-weighted MRI")}
          {layerCheckbox("b0", "Non-diffusion-weighted MRI (b0)")}
          {layerCheckbox("dec", "Direction-encoded color (DEC) map")}
          {layerCheckbox("soma", "Intra-soma signal fraction")}
          {layerCheckbox("neurite", "Intra-neurite signal fraction")}
          {layerCheckbox(
            "blockface",
            "Blockface photo",
            !blockfaceReady,
            <InfoButton id="template-blockface-info" label="About the blockface photo">
              The blockface photo is a larger download (188 MB), so its checkbox turns on a little after the MRI images.
            </InfoButton>
          )}
          {isReady && blockfaceStatus.state === "loading" && (
            <div style={noteStyle}>Loading (188 MB)... {blockfaceStatus.progress}%</div>
          )}
          {blockfaceStatus.state === "error" && <div style={noteStyle}>Could not be loaded</div>}
          {checkboxRow("template-outline", "Brain mask outline", isOutline, !isReady, (event) => setIsOutline(event.target.checked))}
          {checkboxRow("template-crosshair", "Crosshair", isCrosshair, !isReady, (event) => setIsCrosshair(event.target.checked))}
          <div>
            <hr />
            <h4>Mouse controls</h4>
            <table style={{ width: "100%", fontSize: "0.9em" }}>
              <tbody>
                <tr style={{ border: "none" }}>
                  <td style={cellLeft}>Scroll slices</td>
                  <td style={cellRight}>Scroll wheel</td>
                </tr>
                <tr>
                  <td style={cellLeft}>Move crosshair</td>
                  <td style={cellRight}>Left click</td>
                </tr>
                <tr>
                  <td style={cellLeft}>Pan</td>
                  <td style={cellRight}>Middle click</td>
                </tr>
                <tr>
                  <td style={cellLeft}>Zoom</td>
                  <td style={cellRight}>Right click</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </aside>
      <div className="niivue-container">
        <canvas ref={canvasRef} id="niivue-canvas-template-macaque"></canvas>
      </div>
    </div>
  );
}

export const TemplateNiivueCanvasMacaque = () => (
  <BrowserOnly fallback={<div>Loading...</div>}>{() => <TemplateViewer />}</BrowserOnly>
);

export default TemplateNiivueCanvasMacaque;
