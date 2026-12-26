import React, { useState } from "react";
import { NiiVue, DRAG_MODE, SLICE_TYPE } from "@niivue/niivue";
import BrowserOnly from "@docusaurus/BrowserOnly";
import { useColorMode } from "@docusaurus/theme-common";

const trackList = [
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/057/b13/057b1335-7a8c-42d3-8f32-6462cf591ed2",
      name: "subHa1_sample-righthemi_space-orig_tract-AnteriorCommissure_track-ifod_tractogram.trk",
      label: "Anterior Commissure",
      rgba255: [86, 142, 167, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/c93/749/c937498f-9091-4b5c-9616-b42c7d1570d6",
      name: "subHa1_sample-righthemi_space-orig_tract-AnasaLenticularis_track-ifod_tractogram.trk",
      label: "Ansa Lenticularis",
      rgba255: [206, 100, 128, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/bb5/ce0/bb5ce075-4d1f-45b5-b5f1-24424f9ce73c",
      name: "subHa1_sample-righthemi_space-orig_tract-FasciculusRetroflexus_track-ifod_tractogram.trk",
      label: "Fasciculus Retroflexus",
      rgba255: [64, 198, 98, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/a27/bd9/a27bd9f3-d39d-4028-a5e5-a9a0e1076c8a",
      name: "subHa1_sample-righthemi_space-orig_tract-ForniX_track-ifod_tractogram.trk",
      label: "Fornix",
      rgba255: [60, 133, 145, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/5c5/c8b/5c5c8b8e-36f5-4969-8076-7ded305a76b5",
      name: "subHa1_sample-righthemi_space-orig_tract-LenticularFasciculus_track-ifod_tractogram.trk",
      label: "Lenticular Fasciculus",
      rgba255: [235, 119, 116, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/b15/a70/b15a7028-5dd5-4f68-a660-09b78fec6d0a",
      name: "subHa1_sample-righthemi_space-orig_tract-MedialLemniscus_track-ifod_tractogram.trk",
      label: "Medial Lemniscus",
      rgba255: [205, 190, 247, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/91a/9c9/91a9c939-d6df-40eb-8cf1-7ef8050cff1c",
      name: "subHa1_sample-righthemi_space-orig_tract-MammilloThalamicTract_track-ifod_tractogram.trk",
      label: "MammilloThalamic Tract",
      rgba255: [53, 113, 56, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/146/486/14648661-3a08-4979-8d1d-3bcf9b514d97",
      name: "subHa1_sample-righthemi_space-orig_tract-OpticTract_track-ifod_tractogram.trk",
      label: "Optic Tract",
      rgba255: [78, 93, 123, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/255/ff6/255ff677-dc6a-4bbe-9d61-167260f01ae0",
      name: "subHa1_sample-righthemi_space-orig_tract-StriaMedullaris_track-ifod_tractogram.trk",
      label: "Stria Medullaris",
      rgba255: [194, 53, 222, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/f90/1f6/f901f6a5-c6c4-4bbd-b938-df9695a7f805",
      name: "subHa1_sample-righthemi_space-orig_tract-StriaTerminalis_track-ifod_tractogram.trk",
      label: "Stria Terminalis",
      rgba255: [155, 103, 204, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/7ed/08a/7ed08a74-5429-46b6-8cbb-398eb39a6517",
      name: "subHa1_sample-righthemi_space-orig_tract-SubthalamicFasciculus_track-ifod_tractogram.trk",
      label: "Subthalamic Fasciculus",
      rgba255: [144, 204, 110, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/155/d98/155d9864-c4c8-4e98-8568-b91a9f9f4d60",
      name: "subHa1_sample-righthemi_space-orig_tract-STNPPN_track-ifod_tractogram.trk",
      label: "STN-PPN",
      rgba255: [71, 110, 172, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/86a/a3d/86aa3dc6-825a-4fb8-9bc2-0516e8c1efd1",
      name: "subHa1_sample-righthemi_space-orig_tract-STNSN_track-ifod_tractogram.trk",
      label: "STN-SN",
      rgba255: [161, 62, 230, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/ef9/1da/ef91da4a-a26a-452a-9e06-fdaf0bd57dd0",
      name: "subHa1_sample-righthemi_space-orig_tract-GPiHb_track-ifod_tractogram.trk",
      label: "GPi-Hb",
      rgba255: [159, 246, 71, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/aa8/b63/aa8b63fa-4648-4947-819b-44ccd07fcd22",
      name: "subHa1_sample-righthemi_space-orig_tract-GPiPf_track-ifod_tractogram.trk",
      label: "GPi-Pf",
      rgba255: [89, 126, 173, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/09f/2a6/09f2a6f3-5a5f-4dc6-8346-2a4426b9a4b2",
      name: "subHa1_sample-righthemi_space-orig_tract-MedialForebrainBundle_track-ifod_tractogram.trk",
      label: "Medial Forebrain Bundle",
      rgba255: [204, 111, 66, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/d24/d43/d24d4342-5e7f-4949-be4f-9841902e0174",
      name: "subHa1_sample-righthemi_space-orig_tract-STN4_track-ifod_tractogram.trk",
      label: "STN-4",
      rgba255: [125, 158, 137, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/31f/3a7/31f3a7ac-4be9-4eab-af9d-a6853bc62d6b",
      name: "subHa1_sample-righthemi_space-orig_tract-STN6_track-ifod_tractogram.trk",
      label: "STN-6",
      rgba255: [52, 218, 61, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/084/d7b/084d7b96-dfd9-4de6-993d-ad4e957c64f2",
      name: "subHa1_sample-righthemi_space-orig_tract-STNFEF_track-ifod_tractogram.trk",
      label: "STN-FEF",
      rgba255: [246, 142, 115, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/ece/c24/ecec24d7-fdf3-44ce-a504-bc8824affcac",
      name: "subHa1_sample-righthemi_space-orig_tract-AnsaSubthalamica_track-ifod_tractogram.trk",
      label: "Ansa Subthalamica",
      rgba255: [152, 255, 156, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/a96/c69/a96c6998-4b94-4168-9f28-bbf9bd8202f5",
      name: "subHa1_sample-righthemi_space-orig_tract-STNvlPFC_track-ifod_tractogram.trk",
      label: "STN-vlPFC",
      rgba255: [130, 126, 229, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/e65/eb6/e65eb6db-e42e-4f7d-aead-08bb063b43eb",
      name: "subHa1_sample-righthemi_space-orig_tract-STNdmPFC_track-ifod_tractogram.trk",
      label: "STN-dmPFC",
      rgba255: [227, 57, 114, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/810/25a/81025a19-0b88-4057-bad0-d454486187c3",
      name: "subHa1_sample-righthemi_space-orig_tract-STNvmPFC_track-ifod_tractogram.trk",
      label: "STN-vmPFC",
      rgba255: [144, 203, 133, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/a5f/c22/a5fc2243-108b-45e1-8d6e-679fc9bf24a7",
      name: "subHa1_sample-righthemi_space-orig_tract-STNdlPFC_track-ifod_tractogram.trk",
      label: "STN-dlPFC",
      rgba255: [154, 138, 61, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/947/c38/947c38e4-005e-4f30-b790-cc5e6280a05d",
      name: "subHa1_sample-righthemi_space-orig_tract-ThDmPFC_track-ifod_tractogram.trk",
      label: "Th-dmPFC",
      rgba255: [88, 121, 153, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/046/ccb/046ccb72-c7e7-4d3f-9668-2afac1326316",
      name: "subHa1_sample-righthemi_space-orig_tract-ThVlPFC_track-ifod_tractogram.trk",
      label: "Th-vlPFC",
      rgba255: [92, 113, 228, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/062/4ad/0624ad1d-c6a6-4576-8c81-0017a65c58cf",
      name: "subHa1_sample-righthemi_space-orig_tract-ThDlPFC_track-ifod_tractogram.trk",
      label: "Th-dlPFC",
      rgba255: [141, 61, 111, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/701/1c2/7011c255-feda-48f2-b482-4529295f7e6e",
      name: "subHa1_sample-righthemi_space-orig_tract-ThVmPFC_track-ifod_tractogram.trk",
      label: "Th-vmPFC",
      rgba255: [255, 59, 203, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/32e/872/32e87270-df86-4b67-add3-92670efcceeb",
      name: "subHa1_sample-righthemi_space-orig_tract-ThFEF_track-ifod_tractogram.trk",
      label: "Th-FEF",
      rgba255: [224, 234, 91, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/dbf/a87/dbfa879d-2083-4219-9ab3-e92d834fa9d8",
      name: "subHa1_sample-righthemi_space-orig_tract-PuVlPFC_track-ifod_tractogram.trk",
      label: "Pu-vlPFC",
      rgba255: [154, 251, 88, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/4a0/a5b/4a0a5b37-6671-480d-9beb-2f80b46e889d",
      name: "subHa1_sample-righthemi_space-orig_tract-PuDmPFC_track-ifod_tractogram.trk",
      label: "Pu-dmPFC",
      rgba255: [225, 82, 67, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/e7a/8c8/e7a8c8b5-0ecd-4c26-a91e-d5a3688e9630",
      name: "subHa1_sample-righthemi_space-orig_tract-PuDlPFC_track-ifod_tractogram.trk",
      label: "Pu-dlPFC",
      rgba255: [233, 212, 213, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/d6e/84d/d6e84d66-a161-469b-af44-80f17f09a41d",
      name: "subHa1_sample-righthemi_space-orig_tract-PuVmPFC_track-ifod_tractogram.trk",
      label: "Pu-vmPFC",
      rgba255: [55, 211, 129, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/126/8d5/1268d5d7-7b1c-4ffc-800c-128aecdfdf03",
      name: "subHa1_sample-righthemi_space-orig_tract-DentatoThalamicTract_track-ifod_tractogram.trk",
      label: "DentatoThalamic Tract",
      rgba255: [215, 173, 144, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/1b6/171/1b61716c-5826-4aa2-91ba-2a138dd29e98",
      name: "subHa1_sample-righthemi_space-orig_tract-GPiPPN_track-ifod_tractogram.trk",
      label: "GPi-PPN",
      rgba255: [97, 118, 212, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/7ed/08a/7ed08a74-5429-46b6-8cbb-398eb39a6517",
      name: "subHa1_sample-righthemi_space-orig_tract-PuSN_track-ifod_tractogram.trk",
      label: "Pu-SN",
      rgba255: [225, 168, 180, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/31f/305/31f3054f-0c9a-476c-99ee-674b70c8968e",
      name: "subHa1_sample-righthemi_space-orig_tract-Pu4_track-ifod_tractogram.trk",
      label: "Pu-4",
      rgba255: [126, 216, 211, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/ef2/b7b/ef2b7bb5-3705-457f-b950-d6476508bc9e",
      name: "subHa1_sample-righthemi_space-orig_tract-Pu6_track-ifod_tractogram.trk",
      label: "Pu-6",
      rgba255: [122, 227, 220, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/9b0/e05/9b0e05eb-9d54-407a-bd1d-2eb2fa470aff",
      name: "subHa1_sample-righthemi_space-orig_tract-Th4_track-ifod_tractogram.trk",
      label: "Th-4",
      rgba255: [232, 88, 232, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/462/1f2/4621f201-d6c5-4337-beed-564fdde488ef",
      name: "subHa1_sample-righthemi_space-orig_tract-Th6_track-ifod_tractogram.trk",
      label: "Th-6",
      rgba255: [207, 244, 115, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/59c/f30/59cf300d-3237-4070-ace9-47e2464c78f0",
      name: "subHa1_sample-righthemi_space-orig_tract-Th10ml_track-ifod_tractogram.trk",
      label: "Th-10ml",
      rgba255: [213, 73, 178, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/e69/17c/e6917c03-be5c-4c7f-9593-94ad0049f765",
      name: "subHa1_sample-righthemi_space-orig_tract-Th10v_track-ifod_tractogram.trk",
      label: "Th-10v",
      rgba255: [245, 213, 52, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/1e6/f74/1e6f740a-bfbd-4719-9878-c24bbcb97086",
      name: "subHa1_sample-righthemi_space-orig_tract-ThOpro_track-ifod_tractogram.trk",
      label: "Th-Opro",
      rgba255: [235, 152, 134, 255],
    },
    {
      url: "https://dandiarchive.s3.amazonaws.com/blobs/f5d/04e/f5d04ea8-e03e-4748-978c-74c6a8ad1968",
      name: "subHa1_sample-righthemi_space-orig_tract-ThOFC_track-ifod_tractogram.trk",
      label: "Th-OFC",
      rgba255: [252, 58, 109, 255],
    },
];

const nucleiLabelList = {
  R:      [0, 244, 199, 136, 193, 148, 205,  83, 128, 233, 206],
  G:      [0,  64,  52, 206, 226, 224, 125, 215, 106,  69, 136],
  B:      [0, 172, 164, 220, 240, 191, 182, 216,  85, 255, 129],
  A:      [0, 255, 255, 255, 255, 255, 255, 255, 255, 255, 255],
  I:      [0,   1,   2,   3,   4,   5,   6,   7,   8,   9,  10],
  labels: [
    "Background",
    "Subthalamic Nucleus",
    "Substantia Nigra",
    "Zona Incerta",
    "Globus Pallidus Internus",
    "Globus Pallidus Externus",
    "Peduncolopontine Nucleus",
    "Red Nucleus",
    "Field Forel 2",
    "Mammillary Body",
    "Habenula",
  ],
};

// NiiVue 1.0 draws every streamline segment as a tube. The tracts step 0.2 mm in
// 0.4 mm voxels (25 million points), so keep every 4th point (within 0.23 mm of
// the original path) to fit them in GPU memory.
const POINT_STRIDE = 4;
const TRK_HEADER_BYTES = 1000;

// A copy of a TRK file with fewer points per streamline, and no scalars or properties
function thinTrk(buffer) {
  const header = new Uint8Array(buffer.slice(0, TRK_HEADER_BYTES));
  const view = new DataView(header.buffer);
  const wordsPerPoint = 3 + view.getInt16(36, true); // n_scalars
  const nProperties = view.getInt16(238, true);
  view.setInt16(36, 0, true);
  view.setInt16(238, 0, true);
  const ints = new Int32Array(buffer, TRK_HEADER_BYTES);
  const out = new Int32Array(ints.length);
  let o = 0;
  for (let i = 0; i < ints.length; ) {
    const nPoints = ints[i++];
    const nKept = Math.ceil((nPoints - 1) / POINT_STRIDE) + 1;
    out[o++] = nKept;
    for (let k = 0; k < nKept; k++) {
      const p = i + wordsPerPoint * Math.min(k * POINT_STRIDE, nPoints - 1);
      out[o++] = ints[p];
      out[o++] = ints[p + 1];
      out[o++] = ints[p + 2];
    }
    i += wordsPerPoint * nPoints + nProperties;
  }
  return [header, out.subarray(0, o)];
}

export const PathwaysNiivueCanvas = () => (
    <BrowserOnly fallback={<div>Loading...</div>}>
  {() => {
  const niivue_render = React.useRef(null);
  const niivue_slice = React.useRef(null);

  const { colorMode } = useColorMode();
  const isDark = colorMode === 'dark';
  const backColor = isDark ? [0, 0, 0, 1] : [1, 1, 1, 1];
  const imageColormap = isDark ? 'gray' : 'whiteBackgroundGray';

  const [isReady, setIsReady] = useState(false);

  React.useEffect(() => {
    let alive = true;
    let attached;
    const controller = new AbortController();
    async function loadImages() {
    niivue_slice.current = new NiiVue({backgroundColor: backColor,
                                  crosshairWidth: 1,
                                  isLegendVisible: false,
                                  sliceType: SLICE_TYPE.CORONAL,
                                  secondaryDragMode: DRAG_MODE.slicer3D,
                                  isRadiological: true,
                                  volumeIsNearestInterpolation: true,
                                  meshThicknessOn2D: 1,
                                  placeholderText: 'Please do not refresh.'});
    niivue_render.current = new NiiVue({backgroundColor: backColor,
                                  is3DCrosshairVisible: false,
                                  isOrientCubeVisible: true,
                                  sliceType: SLICE_TYPE.RENDER,
                                  placeholderText: 'Loading (1-2 minutes)...'});

    attached = Promise.all([
      niivue_slice.current.attachToCanvas(document.getElementById('niivue-canvas-slice')),
      niivue_render.current.attachToCanvas(document.getElementById('niivue-canvas-render')),
    ]);
    await attached;
    if (!alive) return;

    const whiteBackgroundGray = {
      R: [255, 0, 255],
      G: [255, 0, 255],
      B: [255, 0, 255],
      A: [255, 255, 255],
      I: [0, 1, 255]
    };
    niivue_slice.current.addColormap('whiteBackgroundGray', whiteBackgroundGray);
    niivue_slice.current.addColormap('pathwayNuclei', nucleiLabelList);


    const imageList = [
          {
            url:"https://dandiarchive.s3.amazonaws.com/blobs/5df/2ec/5df2ec3d-ec43-4a33-aa38-49a141f8f05d",
            name: "sub-Ha1_sample-RightHemi_acq-HighRes_desc-highb+mean+norm+brain.nii.gz",
            colormap: imageColormap,
          },
      ];
    const nucleiList=[
          {
            url:"https://dandiarchive.s3.amazonaws.com/blobs/0a3/8c1/0a38c1b3-2f80-41a3-9514-ee09e0834247",
            name: "sub-Ha1_sample-righthemi_atlas-BGPathwaysMaffei2026_space-orig_label-SubcorcticalNuclei_dseg.nii.gz",
            colormap: 'pathwayNuclei',
          },
      ];

    // Download each tract once
    const downloads = new Map();
    for (const track of trackList) {
      if (!downloads.has(track.url)) {
        downloads.set(track.url, fetch(track.url, { signal: controller.signal }).then((response) => {
          if (!response.ok) throw new Error(`Failed to load ${track.url}: ${response.statusText}`);
          return response.arrayBuffer();
        }).then(thinTrk));
      }
    }
    const tracks = await Promise.all(
      trackList.map(async ({ url, name, rgba255 }) => ({
        url: new File(await downloads.get(url), name),
        ambient: 1, // unlit, in the exact colors of the tract list
        specular: 0,
        tractOptions: { colorBy: 'fixed', fixedColor: rgba255, fiberRadius: 0.1, fiberSides: 3 },
      }))
    );

    if (!alive) return;

    // Load data
    await niivue_render.current.loadMeshes(tracks);
    if (!alive) return;
    // The viewers share the tube geometry and each upload it to their own GPU context
    await Promise.all(niivue_render.current.meshes.map((mesh) => niivue_slice.current.addMesh(mesh)));

    if (!alive) return;
    await niivue_slice.current.loadVolumes([...imageList, ...nucleiList]);
    if (alive) setIsReady(true);
    }
    loadImages().catch((error) => {
      if (alive) throw error;
    });
    // destroy() during the attachment would leave its listeners behind
    return () => {
      alive = false;
      controller.abort();
      attached.catch(() => {}).then(() => {
        niivue_slice.current.destroy();
        niivue_render.current.destroy();
      });
    };
  }, []);

  // React to light/dark toggles to update the background of both canvases and
  // the slice image colormap
  React.useEffect(() => {
    [niivue_slice.current, niivue_render.current].forEach((nv) => {
      if (!nv) return;
      nv.backgroundColor = backColor;
    });
    if (niivue_slice.current?.volumes?.length) {
      niivue_slice.current.setVolume(0, { colormap: imageColormap });
    }
  }, [colorMode, isReady]);

  // Handlers for showing MRI, crosshair, and each tract
  const [isMRI, setIsMRI] = useState(true);

  const handleMRIChange = (event) => {
      const mriState = event.target.checked;
      niivue_slice.current.setVolume(0, { opacity: mriState ? 1 : 0 });
      setIsMRI(mriState);
    };

  const [isCrosshair, setIsCrosshair] = useState(true);

  const handleCrosshairChange = (event) => {
      const crosshairState = event.target.checked;
      niivue_slice.current.crosshairWidth = crosshairState ? 1 : 0;
      setIsCrosshair(crosshairState);
    };

  // Animate, looping continuously through the coronal slices
  const [isPlaying, setIsPlaying] = useState(false);
  const playRafRef = React.useRef(null);
  const playLastTimeRef = React.useRef(0);
  const SLICES_PER_SECOND = 12;

  const animateCoronalSlice = (now) => {
    const nv = niivue_slice.current;
    if (!nv || !nv.volumes.length) {
      playRafRef.current = requestAnimationFrame(animateCoronalSlice);
      return;
    }
    if (!playLastTimeRef.current) playLastTimeRef.current = now;
    const elapsed = (now - playLastTimeRef.current) / 1000; // seconds
    playLastTimeRef.current = now;

    const numSlices = nv.volumes[0].dims[2];
    // Advance the crosshair fraction by the elapsed time, looping at the volume edge
    const [x, y0, z] = nv.crosshairPos;
    let y = y0 - (SLICES_PER_SECOND / numSlices) * elapsed;
    y -= Math.floor(y); // wrap into [0, 1) to loop continuously
    nv.crosshairPos = [x, y, z];

    playRafRef.current = requestAnimationFrame(animateCoronalSlice);
  };

  const handlePlayToggle = () => {
    if (isPlaying) {
      cancelAnimationFrame(playRafRef.current);
      playRafRef.current = null;
      setIsPlaying(false);
    } else {
      playLastTimeRef.current = 0;
      playRafRef.current = requestAnimationFrame(animateCoronalSlice);
      setIsPlaying(true);
    }
  };

  // Stop the animation when the component unmounts
  React.useEffect(() => () => {
    if (playRafRef.current) cancelAnimationFrame(playRafRef.current);
  }, []);

  const [isOrientCube, setIsOrientCube] = useState(true);

  const handleOrientCubeChange = (event) => {
      const orientCubeState = event.target.checked;
      niivue_render.current.isOrientCubeVisible = orientCubeState;
      setIsOrientCube(orientCubeState);
    };

  // Continuously rotate the 3D render view
  const [isRotating, setIsRotating] = useState(false);
  const rotateIntervalRef = React.useRef(null);

  const stepRotation = () => {
    const nv = niivue_render.current;
    if (!nv) return;
    // Increment the azimuth to spin the camera around the volume, wrapping at 360
    nv.azimuth = (nv.azimuth + 2) % 360;
  };

  const handleRotateToggle = () => {
    if (isRotating) {
      clearInterval(rotateIntervalRef.current);
      rotateIntervalRef.current = null;
      setIsRotating(false);
    } else {
      rotateIntervalRef.current = setInterval(stepRotation, 50);
      setIsRotating(true);
    }
  };

  // Stop the rotation when the component unmounts
  React.useEffect(() => () => {
    if (rotateIntervalRef.current) clearInterval(rotateIntervalRef.current);
  }, []);

  const [tractVisibility, setTractVisibility] = useState(
    trackList.map(() => true)
  );

  // The viewers share the meshes, so set each one once and redraw both
  const showTract = (index, visible) => niivue_render.current.setMesh(index, { visible });

  const handleTractChange = (index, event) => {
    const tractState = event.target.checked;
    showTract(index, tractState);
    niivue_slice.current.drawScene();
    setTractVisibility(prev => prev.map((v, i) => i === index ? tractState : v));
  };

  const handleShowAllTracts = (event) => {
    const tractState = event.target.checked;
    trackList.forEach((_, i) => showTract(i, tractState));
    niivue_slice.current.drawScene();
    setTractVisibility(trackList.map(() => tractState));
  };

  const [nucleiVisibility, setNucleiVisibility] = useState(
    nucleiLabelList.labels.map(() => true)
  );

  const updateNuclei = (visibility) => {
    niivue_slice.current.setVolume(1, { hiddenLabels: visibility.flatMap((v, i) => (v ? [] : [i])) });
    setNucleiVisibility(visibility);
  };

  const handleNucleusChange = (index, event) =>
    updateNuclei(nucleiVisibility.map((v, i) => (i === index ? event.target.checked : v)));

  const handleShowAllNuclei = (event) =>
    updateNuclei(nucleiVisibility.map((v, i) => i === 0 || event.target.checked));

  return (
      <div className="sidebar-and-niivue-container">
        <aside class="sidebar-container">
          <div class="global-controls">
            <h4>Coronal View</h4>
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
                id="showCrosshair"
                checked={isCrosshair}
                onChange={handleCrosshairChange}
              />
              <label htmlFor="showCrosshair" style={{ marginLeft: "5px" }}>
                Crosshair
              </label>
            </div>
            <div style={{ marginTop: "8px" }}>
              <button
                type="button"
                className="button button--sm button--primary"
                onClick={handlePlayToggle}
              >
                {isPlaying ? "⏸ Pause slices" : "▶ Play slices"}
              </button>
            </div>

            <hr />
            <h4>3D View</h4>
            <div>
              <input
                type="checkbox"
                id="showOrientCube"
                checked={isOrientCube}
                onChange={handleOrientCubeChange}
              />
              <label htmlFor="showOrientCube" style={{ marginLeft: "5px" }}>
                Orientation cube
              </label>
            </div>
            <div style={{ marginTop: "8px" }}>
              <button
                type="button"
                className="button button--sm button--primary"
                onClick={handleRotateToggle}
              >
                {isRotating ? "⏸ Pause rotation" : "▶ Rotate view"}
              </button>
            </div>

            <hr />
            <h4>Nuclei</h4>
            <div>
              <input
                type="checkbox"
                id="showAllNuclei"
                checked={nucleiVisibility.slice(1).every(v => v)}
                onChange={handleShowAllNuclei}
                disabled={!isReady}
              />
              <label htmlFor="showAllNuclei" style={{ marginLeft: "5px" }}>
                Show all
              </label>
            </div>
            {nucleiLabelList.labels.map((label, index) => index === 0 ? null : (
              <div key={index}>
                <input
                  type="checkbox"
                  id={`nucleus-${index}`}
                  checked={nucleiVisibility[index]}
                  onChange={(event) => handleNucleusChange(index, event)}
                  disabled={!isReady}
                />
                <span
                  style={{
                    display: "inline-block",
                    width: "12px",
                    height: "12px",
                    marginLeft: "5px",
                    marginRight: "4px",
                    backgroundColor: `rgba(${nucleiLabelList.R[index]}, ${nucleiLabelList.G[index]}, ${nucleiLabelList.B[index]}, 1)`,
                    flexShrink: 0,
                  }}
                />
                <label htmlFor={`nucleus-${index}`}>
                  {label}
                </label>
              </div>
            ))}

            <hr />
            <h4>Tracts</h4>
            <div>
              <input
                type="checkbox"
                id="showAllTracts"
                checked={tractVisibility.every(v => v)}
                onChange={handleShowAllTracts}
                disabled={!isReady}
              />
              <label htmlFor="showAllTracts" style={{ marginLeft: "5px" }}>
                Show all
              </label>
            </div>
            {trackList.map((tract, index) => (
              <div key={index}>
                <input
                  type="checkbox"
                  id={`tract-${index}`}
                  checked={tractVisibility[index]}
                  onChange={(event) => handleTractChange(index, event)}
                  disabled={!isReady}
                />
                <span
                  style={{
                    display: "inline-block",
                    width: "12px",
                    height: "12px",
                    marginLeft: "5px",
                    marginRight: "4px",
                    backgroundColor: `rgba(${tract.rgba255[0]}, ${tract.rgba255[1]}, ${tract.rgba255[2]}, ${tract.rgba255[3] / 255})`,
                    flexShrink: 0,
                  }}
                />
                <label htmlFor={`tract-${index}`}>
                  {tract.label}
                </label>
              </div>
            ))}

            <div>
              <hr />
              <h4>Coronal View Mouse Controls</h4>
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
          <canvas id="niivue-canvas-slice" style={{ flex: 1, minWidth: 0 }}></canvas>
          <canvas id="niivue-canvas-render" style={{ flex: 1, minWidth: 0 }}></canvas>
        </div>
      </div>
  );
}}
  </BrowserOnly>
);

export default PathwaysNiivueCanvas;
