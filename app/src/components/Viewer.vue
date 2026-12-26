<template>
  <div ref="container" class="fbx-viewer" @click="logCamera">
    <template v-if="config.activePoints && showActivePoints">
      <template v-for="(point, i) in config.activePoints" :key="point.name">
        <div
          v-if="hasTranslation(point.translationKey + '.text') || isDebug"
          :key="point.name"
          class="active-point"
          :style="getActivePointPositionStyle(i)"
          @click="selectedActivePoint = point"
        >
          {{ point.name }}
        </div>
      </template>
    </template>
  </div>

  <RotationIcon :is-active="isRotationIconActive" />

  <Sidebar
    :is-active="isActive"
    :selected="hilightedBone"
    :config="props.config"
    @select="(i) => (hilightedBone = i)"
    :is-visible="isActive && isVisible"
  />

  <ActivePointInfo
    v-if="selectedActivePoint"
    :point="selectedActivePoint"
    @close="selectedActivePoint = null"
  />


</template>

<script setup>
import gsap from "gsap";
import { onMounted, onBeforeUnmount, ref, watch, reactive, computed } from "vue";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import ScenePreloadService from "@src/services/ScenePreloadService";
import { useRenderer3D } from "@src/composables/Renderer3D";
import Sidebar from "@src/components/Sidebar.vue";
import { tweenColor, transitionCamera } from "@src/utils/transitions";
import { toScreenPosition } from "@src/utils/utils3d";
import usePivotRotation from "@src/composables/PivotRotation";
import { useNavigationState } from "@src/composables/NavigationState";
import { useCameraController } from "@src/composables/CameraController";
import RendererManager from "../services/RendererManager";
import ActivePointInfo from "@src/components/ActivePointInfo.vue";
import RotationIcon from "@src/components/RotationIcon.vue";
import { useLanguage } from "@src/composables/Language";

const { hasTranslation } = useLanguage();

const props = defineProps({
  asset: { type: String, required: true },
  isActive: { type: Boolean, default: false },
  config: {
    type: Object,
    required: true,
  },
  cameraConfig: {
    type: Object,
    required: true,
  },
  isVisible: {
    type: Boolean,
    required: true,
  },
});

const originalBoneMaterialColor = 14997948;
const hilightedBoneMaterialColor = "#d98602";

const container = ref(null);
let render3d, cameraController;
const showActivePoints = ref(false);
const hilightedBone = ref(-1);
let showActivePointsTimeout = null;
let pivot = null;
let pivotRotation = null;
const activePointPositions = reactive([]);
const selectedActivePoint = ref(null);
const isRotationIconActive = ref(false);


const { resetAnimationActive } = useNavigationState();

const { initRenderer3D } = useRenderer3D();

function logCamera() {
  // console.log("Camera position: ", render3d.camera.position);
  // console.log("Camera target: ", render3d.controls.target);
}

const isDebug = computed(() => {
  return window.location.href.includes("debug=true");
});

watch(
  () => props.isVisible,
  (newVal) => {
    if (newVal) {
      render3d.startRendering(container.value, cameraController);
    } else {
      render3d.stopRendering();
    }
  }
);

watch(
  () => props.cameraConfig,
  (cameraConf) => {
    if (cameraController.controls) {
      transitionCamera(
        cameraController.controls,
        cameraConf.position,
        cameraConf.target,
        cameraConf.transitionTime,
        "power2.inOut"
      );
    }
  }
);

watch(
  () => props.config,
  (config, prevConfig) => {
    resetHilightedBoneMeshesInstantFromConfig(prevConfig);
  }
);

watch(
  () => props.iconCameraConfigType,
  (value) => {
    if (props.isActive) {
      return;
    }

    setIconCameraPosition();
  }
);

function tweenBoneColor(mesh, color) {
  tweenColor(mesh, color, 0.7, "power2.inOut", undefined, () => render3d.invalidate());
}

function hilightBoneMeshes() {
  if (!props.config.hilightedBones?.length) {
    return;
  }

  if (hilightedBone.value < 0) {
    return;
  }

  let i = 0;
  for (const activePoint of props.config.hilightedBones) {
    const color =
      hilightedBone.value === i
        ? hilightedBoneMaterialColor
        : originalBoneMaterialColor;
    for (const meshName of activePoint.meshes) {
      const mesh = render3d.scene.getObjectByName(meshName);
      tweenBoneColor(mesh, color);
    }
    i++;
  }
}

function resetHilightedBoneMeshes() {
  if (!props.config.hilightedBones?.length) {
    return;
  }

  for (const activePoint of props.config.hilightedBones) {
    for (const meshName of activePoint.meshes) {
      const mesh = render3d.scene.getObjectByName(meshName);
      tweenBoneColor(mesh, originalBoneMaterialColor);
    }
  }
}

function resetHilightedBoneMeshesInstant() {
  resetHilightedBoneMeshesInstantFromConfig(props.config);
}

function resetHilightedBoneMeshesInstantFromConfig(config) {
  if (!config.hilightedBones?.length) {
    return;
  }

  for (const activePoint of config.hilightedBones) {
    for (const meshName of activePoint.meshes) {
      const mesh = render3d.scene.getObjectByName(meshName);
      mesh?.material.color.set(originalBoneMaterialColor);
    }
  }
  render3d.invalidate();
}

watch(
  () => props.isActive,
  (newVal) => {
    pivotRotation.setEnabled(newVal);
    selectedActivePoint.value = null;

    if (newVal) {
      isRotationIconActive.value = true;

      render3d.releaseAllRenderersExceptCurrent();

      if (showActivePointsTimeout) {
        clearTimeout(showActivePointsTimeout);
        showActivePointsTimeout = null;
      }
      showActivePointsTimeout = setTimeout(() => {
        showActivePoints.value = true;
        render3d.invalidate();
      }, 600);

      resetHilightedBoneMeshesInstant();
    } else {
      isRotationIconActive.value = false;
      if (pivot) {
        gsap.to(pivot.rotation, {
          y: 0,
          duration: 3,
          ease: "power2.out",
          onUpdate: () => render3d.invalidate(true),
        });
      }

      if (showActivePointsTimeout) {
        clearTimeout(showActivePointsTimeout);
        showActivePointsTimeout = null;
      }
      showActivePoints.value = false;
      hilightedBone.value = -1;
      resetAnimationActive();
      resetHilightedBoneMeshesInstant();
    }
  }
);

watch(
  () => hilightedBone.value,
  () => {
    if (hilightedBone.value >= 0) {
      hilightBoneMeshes();
    } else {
      resetHilightedBoneMeshes();
    }
  }
);

function getActivePointText(i) {
  return props.config.hilightedBones[i]?.text ?? "undefined";
}

function prepareActivePoints() {
  activePointPositions.value = [];
  if (props.config.hilightedBones.length === 0) {
    return;
  }

  for (const activePoint of props.config.hilightedBones) {
    const pointGroup = render3d.scene.getObjectByName(activePoint.name);
    if (pointGroup) {
      const point = toScreenPosition(
        pointGroup,
        render3d.camera,
        render3d.renderer
      );
      activePointPositions.value.push(point);
    }
  }
}

function prepareMeshMaterials() {
  if (props.config.hilightedBones?.length > 0) {
    for (const activePoint of props.config.hilightedBones) {
      for (const meshName of activePoint.meshes) {
        const mesh = render3d.scene.getObjectByName(meshName);
        if (mesh && mesh.material) {
          const material = mesh.material.clone();
          mesh.material = material;
        }
      }
    }
  }
}

function initCamera() {
  transitionCamera(
    cameraController.controls,
    props.cameraConfig.position,
    props.cameraConfig.target,
    props.cameraConfig.transitionTime,
    "power2.inOut"
  );
}

function initPivot() {
  const model = render3d.scene.getObjectByName("model-group");
  if (model == undefined) {
    return;
  }

  pivotRotation = usePivotRotation(container.value);

  pivotRotation.setOnRotationCallback(() => {
    isRotationIconActive.value = false;
    render3d.invalidate(true);
  });

  pivotRotation.pivot.add(model);
  render3d.scene.add(pivotRotation.pivot);
  pivot = pivotRotation.pivot;
}

function getActivePointPositionStyle(i) {
  if (activePointPositions[i] != undefined) {
    return {
      left: `${activePointPositions[i].x}px`,
      top: `${activePointPositions[i].y}px`,
    };
  }

  return null;
}

function calculateActivePointPositions() {
  if (
    props.config.activePoints === undefined ||
    !render3d.getRenderer() ||
    cameraController.camera === undefined
  ) {
    return {};
  }

  // Runs before the frame is drawn, so matrices may still be those of the previous one.
  cameraController.camera.updateMatrixWorld();

  for (const [i, point] of props.config.activePoints.entries()) {
    const pointNode = render3d.scene.getObjectByName(point.modelNodeName);
    if (!pointNode) {
      return {};
    }

    pointNode.updateWorldMatrix(true, false);
    const screenPosition = toScreenPosition(
      pointNode,
      cameraController.camera,
      render3d.getRenderer()
    );

    activePointPositions[i] = screenPosition;
  }
}

onMounted(() => {
  cameraController = useCameraController("MainCamera", container.value, false);
  render3d = initRenderer3D("demand");
  cameraController.controls.addEventListener("change", () => render3d.invalidate());

  render3d.registerRenderCallback((delta) => {
    if (showActivePoints.value) {
      calculateActivePointPositions();
    }
  });

  if (props.isVisible) {
    render3d.startRendering(container.value, cameraController);
  }

  const assetScene = ScenePreloadService.getAsset(props.asset);
  if (assetScene) {
    render3d.scene.add(assetScene.clone());
  } else {
    console.error(props.asset, "not found");
  }

  render3d.scene.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = child.material.clone();
      child.frustumCulled = false;
    }

    if (child.isLight) {
      child.intensity = child.intensity * 600;
      child.shadow.mapSize.width = 2048;
      child.shadow.mapSize.height = 2048;
    }
  });

  const backgroundModel = render3d.scene.getObjectByName("background");
  if (backgroundModel) {
    const c = backgroundModel.material.emissive;
    const scale = 2;
    backgroundModel.material.emissive.set(
      c.r * scale,
      c.g * scale,
      c.b * scale
    );
  }

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
  render3d.scene.add(ambientLight);

  prepareMeshMaterials();

  initPivot();

  initCamera();

  onBeforeUnmount(render3d.dispose);
});
</script>

<style>
.fbx-viewer {
  width: 100%;
  height: 100%;
  display: block;
  background: #000;
}

.fbx-viewer canvas {
  width: 100% !important;
  height: 100% !important;
  display: block;
}

.camera-btn {
  position: absolute;
  z-index: 20;
  bottom: 10px;
  left: 10px;
}

.active-point {
  position: absolute;
  /* z-index: 20; */
  margin-left: -17px;
  margin-top: -17px;
  width: 35px;
  height: 35px;
  border-radius: 50%;
  background: rgba(245, 167, 0, 0.6);
  border: 2px solid rgba(255, 255, 255, 0.8);
  color: rgba(255, 255, 255, 0.8);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  cursor: pointer;
  /* transition: top 0.1s linear, left 0.1s linear; */
}
</style>
