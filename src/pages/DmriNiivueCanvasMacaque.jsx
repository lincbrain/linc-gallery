import React, { useState } from "react";
import { NiiVue, DRAG_MODE, MULTIPLANAR_TYPE, OVERLAY_ALPHA_BLEND, OVERLAY_COLOR_BLEND, SLICE_TYPE } from "@niivue/niivue";
import BrowserOnly from "@docusaurus/BrowserOnly";

export const DmriNiivueCanvasMacaque = () => (
    <BrowserOnly fallback={<div>Loading...</div>}>
  {() => {

  const niivue_highres = React.useRef(null);
  const niivue_lowres = React.useRef(null);

  const [isReady, setIsReady] = useState(false);

  React.useEffect(() => {
    let alive = true;
    let attached;
    async function loadImages() {
        if (niivue_highres.current && niivue_lowres.current) return;

        const options = {
                                    backgroundColor: [0, 0, 0, 1],
                                    isColorbarVisible: true,
                                    crosshairWidth: 0,
                                    tileMargin: 50,
                                    sliceType: SLICE_TYPE.MULTIPLANAR,
                                    multiplanarType: MULTIPLANAR_TYPE.ROW,
                                    secondaryDragMode: DRAG_MODE.slicer3D,
                                    isRadiological: true,
                                    isSagittalNoseLeft: false,
                                    // Draw later layers over earlier ones
                                    volumeOverlayAlphaBlend: OVERLAY_ALPHA_BLEND.UNION,
                                    volumeOverlayColorBlend: OVERLAY_COLOR_BLEND.OVER,
                                    placeholderText: 'Please do not refresh. Loading (~1 minute)...',
                                };
        niivue_highres.current = new NiiVue({ ...options, volumeIsNearestInterpolation: true });
        niivue_lowres.current = new NiiVue(options);
        attached = Promise.all([
          niivue_highres.current.attachToCanvas(document.getElementById('niivue-canvas-slice-macaque-highres')),
          niivue_lowres.current.attachToCanvas(document.getElementById('niivue-canvas-slice-macaque-lowres')),
        ]);
        await attached;
        if (!alive) return;

        const imageListHighRes = [
            {
              name: "sub-M3_sample-brain_acq-HighRes+MultiShell_desc-CSD+fodf+l0.nii.gz",  
              url: "https://dandiarchive.s3.amazonaws.com/blobs/e56/e59/e56e5984-8b5f-40dc-99f7-e2bda53cfd25",
              opacity: 1,
            },
            {
              name: "sub-M3_sample-Brain_acq-HighRes+MultiShell_desc-CSD+dec+univec.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/564/a89/564a89d2-cb11-4e4b-a881-282c1ffc54a4",
              opacity: 1,
            },
            {
              name: "sub-M3_sample-Brain_acq-HighRes+MultiShell_desc-CSD+dec+scalar.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/707/fa1/707fa179-20a3-4d5b-bce6-a5f574836417",
              opacity: 0,
              calMin: 0,
              calMax: 0.9,
            },
            {
              name: "sub-M3_sample-Brain_acq-HighRes+MultiShell_desc-CSD+tdi+univec.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/f98/4d4/f984d4eb-3159-4017-80c2-32d388d4fa5f",
              opacity: 0,
            },
            {
              name: "sub-M3_sample-Brain_acq-HighRes+MultiShell_desc-CSD+tdi+scalar.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/0e4/ef2/0e4ef272-96d6-4df4-a408-6344032cece1",
              opacity: 0,
              calMin: 0,
              calMax: 1100,
            },
        ];
        const imageListLowRes = [
            {
              name: "sub-M3_sample-Brain_acq-MultiDim_desc-T2w.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/34a/5a6/34a5a64e-927f-40a9-95e7-88b33fc6d8aa",
              opacity: 0,
              calMin: 0,
              calMax: 75000,
            },
            {
              name: "sub-M3_sample-Brain_acq-MultiDim_desc-MultiTE+fsoma.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/d5a/67c/d5a67cdd-b37d-4db1-b433-a2ca78cb80a4",
              colormap: "turbo",
              opacity: 0,
              calMin: 0,
              calMax: 1,
            },
            {
              name: "sub-M3_sample-Brain_acq-MultiDim_desc-MultiTE+fneurite.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/8b7/394/8b7394a4-a318-4fc6-9a53-c62fb1457f58",
              colormap: "turbo",
              opacity: 0,
              calMin: 0,
              calMax: 1,
            },
            {
              name: "sub-M3_sample-Brain_acq-MultiDim_desc-MultiTE+Rsoma.nii.gz",
              url: "https://dandiarchive.s3.amazonaws.com/blobs/8e6/92f/8e692f33-d709-4da8-927a-2ae9d9f71d88",
              colormap: "turbo",
              opacity: 0,
              calMin: 2,
              calMax: 8,
            },
        ];

        // Load data
        await niivue_lowres.current.loadVolumes(imageListLowRes.map((image) => ({ ...image, isColorbarVisible: false })));
        if (!alive) return;

        await niivue_highres.current.loadVolumes(imageListHighRes.map((image) => ({ ...image, isColorbarVisible: false })));
        if (!alive) return;
        await niivue_highres.current.loadImgV1(1);
        await niivue_highres.current.loadImgV1(3);
        await niivue_highres.current.setModulationImage(niivue_highres.current.volumes[1].id, niivue_highres.current.volumes[2].id)
        await niivue_highres.current.setModulationImage(niivue_highres.current.volumes[3].id, niivue_highres.current.volumes[4].id)
        niivue_highres.current.crosshairPos = [0.66, 0.5, 0.5];
        setIsReady(true);
      }

    // destroy() during the attachment would leave its listeners behind
    const cleanup = () => {
      alive = false;
      attached?.catch(() => {}).then(() => {
        niivue_highres.current.destroy();
        niivue_lowres.current.destroy();
      });
    };

    // Load only when the tab is first shown, not at page load
    const tabPanel = document.getElementById('niivue-canvas-slice-macaque-highres')?.closest('[role="tabpanel"]');
    if (!tabPanel || !tabPanel.hasAttribute('hidden')) {
      loadImages();
      return cleanup;
    }

    // Load once the tab becomes visible
    const observer = new MutationObserver(() => {
      if (!tabPanel.hasAttribute('hidden')) {
        observer.disconnect();
        loadImages();
      }
    });
    observer.observe(tabPanel, { attributes: true, attributeFilter: ['hidden'] });
    return () => {
      observer.disconnect();
      cleanup();
    };
  }, []);

  // Handlers for displaying each volume with checkboxes
  const [isMRI, setIsMRI] = useState(true);
  const [isFODF, setIsFODF] = useState(true);
  const [isDensity, setIsDensity] = useState(false);
  const [isSoma, setIsSoma] = useState(false);
  const [isNeurite, setIsNeurite] = useState(false);
  const [isSomaRadius, setIsSomaRadius] = useState(false);
  const [isCrosshair, setIsCrosshair] = useState(false);

  const showLowResCanvas = isSoma || isNeurite || isSomaRadius;

  const handleMRIChange = (event) => {
      const mriState = event.target.checked;
      niivue_highres.current.setVolume(0, { opacity: mriState ? 1 : 0 });
      setIsMRI(mriState);
    };
  const handleFODFChange = (event) => {
      const fodfState = event.target.checked;
      niivue_highres.current.setVolume(1, { opacity: fodfState ? 1 : 0 });
      setIsFODF(fodfState);
    };
  const handleDensityChange = (event) => {
      const densityState = event.target.checked;
      niivue_highres.current.setVolume(3, { opacity: densityState ? 1 : 0 });
      setIsDensity(densityState);
    };
  // One scale at a time: the soma and neurite fractions share theirs
  const updateLowRes = (soma, neurite, somaRadius) => {
      const nv = niivue_lowres.current;
      nv.setVolume(0, { opacity: (soma || neurite || somaRadius) ? 1 : 0 });
      nv.setVolume(1, { opacity: soma ? 1 : 0, isColorbarVisible: soma && !somaRadius });
      nv.setVolume(2, { opacity: neurite ? 1 : 0, isColorbarVisible: neurite && !soma && !somaRadius });
      nv.setVolume(3, { opacity: somaRadius ? 1 : 0, isColorbarVisible: somaRadius });
    };
  const handleSomaChange = (event) => {
      updateLowRes(event.target.checked, isNeurite, isSomaRadius);
      setIsSoma(event.target.checked);
    };
  const handleNeuriteChange = (event) => {
      updateLowRes(isSoma, event.target.checked, isSomaRadius);
      setIsNeurite(event.target.checked);
    };
  const handleSomaRadiusChange = (event) => {
      updateLowRes(isSoma, isNeurite, event.target.checked);
      setIsSomaRadius(event.target.checked);
    };
  const handleCrosshairChange = (event) => {
      const crosshairState = event.target.checked;
      niivue_highres.current.crosshairWidth = crosshairState ? 1 : 0;
      niivue_lowres.current.crosshairWidth = crosshairState ? 1 : 0;
      setIsCrosshair(crosshairState);
    };

  return (
      <div className="sidebar-and-niivue-container">
        <aside class="sidebar-container">
          <div class="global-controls">
            <h4>Layers</h4>
            <div style={{ fontSize: "0.8em", fontStyle: "italic", color: "#888", marginBottom: "4px" }}>
              Axonal architecture
            </div>
            <div>
              <input
                type="checkbox"
                id="showMRI"
                checked={isMRI}
                onChange={handleMRIChange}
                disabled={!isReady}
              />
              <label htmlFor="showMRI" style={{ marginLeft: "5px" }}>
                Isotropic component (l0)
              </label>
            </div>
            <div>
              <input
                type="checkbox"
                id="showFODF"
                checked={isFODF}
                onChange={handleFODFChange}
                disabled={!isReady}
              />
              <label htmlFor="showFODF" style={{ marginLeft: "5px" }}>
                Direction-encoded color (DEC) map
              </label>
            </div>
            <div>
              <input
                type="checkbox"
                id="showDensity"
                checked={isDensity}
                onChange={handleDensityChange}
                disabled={!isReady}
              />
              <label htmlFor="showDensity" style={{ marginLeft: "5px" }}>
                Tract density
              </label>
            </div>
            <div style={{ fontSize: "0.8em", fontStyle: "italic", color: "#888", marginTop: "8px", marginBottom: "4px" }}>
              Tissue microstructure
            </div>
            <div>
              <input
                type="checkbox"
                id="showSoma"
                checked={isSoma}
                onChange={handleSomaChange}
                disabled={!isReady}
              />
              <label htmlFor="showSoma" style={{ marginLeft: "5px" }}>
                Intra-soma signal fraction
              </label>
            </div>
            <div>
              <input
                type="checkbox"
                id="showNeurite"
                checked={isNeurite}
                onChange={handleNeuriteChange}
                disabled={!isReady}
              />
              <label htmlFor="showNeurite" style={{ marginLeft: "5px" }}>
                Intra-neurite signal fraction
              </label>
            </div>
            <div>
              <input
                type="checkbox"
                id="showSomaRadius"
                checked={isSomaRadius}
                onChange={handleSomaRadiusChange}
                disabled={!isReady}
              />
              <label htmlFor="showSomaRadius" style={{ marginLeft: "5px" }}>
                Soma radius
              </label>
            </div>
            <div style={{ fontSize: "0.8em", fontStyle: "italic", color: "#888", marginTop: "8px", marginBottom: "4px" }}>
              Display options
            </div>
            <div>
              <input
                type="checkbox"
                id="showCrosshair"
                checked={isCrosshair}
                onChange={handleCrosshairChange}
              />
              <label htmlFor="showCrosshair" style={{ marginLeft: "5px" }}>
                Crosshair
              </label>
            </div>
            <div style={{ paddingTop: "0px" }}>
              <hr />
              <h4>Mouse controls</h4>
              <table style={{ width: '100%', fontSize: '0.9em' }}>
                <tbody>
                  <tr style={{ border: 'none' }}>
                    <td style={{ padding: '6px', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: '1px solid var(--ifm-color-emphasis-300)', background: 'var(--ifm-background-color)' }}>Scroll slices</td>
                    <td style={{ padding: '6px' , borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: 'none', background: 'var(--ifm-background-color)' }}>Scroll wheel</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: '1px solid var(--ifm-color-emphasis-300)', background: 'var(--ifm-background-color)' }}>Move crosshair</td>
                    <td style={{ padding: '6px', border: 'none', background: 'var(--ifm-background-color)' }}>Left click</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: '1px solid var(--ifm-color-emphasis-300)', background: 'var(--ifm-background-color)' }}>Pan</td>
                    <td style={{ padding: '6px', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: 'none', background: 'var(--ifm-background-color)' }}>Middle click</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '6px', borderTop: 'none', borderBottom: 'none', borderLeft: 'none', borderRight: '1px solid var(--ifm-color-emphasis-300)', background: 'var(--ifm-background-color)' }}>Zoom</td>
                    <td style={{ padding: '6px', border: 'none', background: 'var(--ifm-background-color)' }}>Right click</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </aside>
        <div className="niivue-container">
          <div style={{ display: showLowResCanvas ? 'none' : 'flex', flex: 1, minWidth: 0 }}>
            <canvas id="niivue-canvas-slice-macaque-highres"></canvas>
          </div>
          <div style={{ display: showLowResCanvas ? 'flex' : 'none', flex: 1, minWidth: 0 }}>
            <canvas id="niivue-canvas-slice-macaque-lowres"></canvas>
          </div>
        </div>
      </div>
  );
}}
  </BrowserOnly>
);

export default DmriNiivueCanvasMacaque;
