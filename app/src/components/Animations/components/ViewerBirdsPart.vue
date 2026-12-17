<template>
  <div>
    <div ref="container" class="fbx-viewer" @click="logCamera"></div>
    <slot />
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch, reactive } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import ScenePreloadService from "@src/services/ScenePreloadService";
import { useRenderer3D } from "@src/composables/Renderer3D";
import usePivotRotation from "@src/composables/PivotRotation";
import { boneMaterial, boneHilightMaterial, boneDarkMaterial } from "@src/helpers/Materials";
import { useCameraController } from "@src/composables/CameraController";
import gsap from "gsap";

const { initRenderer3D } = useRenderer3D();

const props = defineProps({
  isActive: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true },
  model: { type: String, reqquired: true },
  scene: { type: String, reqquired: true },
  isPlaying: { type: Boolean, default: false },
  cameraSettings: {
    type: Object, required: false
  },
  isViewExpanded: {
    type: Boolean, default: false
  }
});

const emit = defineEmits(["pivot-rotation"]);

const CAMERA_REPOS_ENABLED = false; // Set to true to enable camera repositioning and disable pivot rotation

const FOCUS_CHANGE_INTERVAL = 8000;

const currentCameraPos = reactive(new THREE.Vector3(0,0,0));
const currentCameraTarget = reactive(new THREE.Vector3(0,0,0));

const originalBoneMaterialColor = 14997948;
const container = ref(null);
let render3d, mixer, cameraController = null;
let bodyMaterial = boneMaterial.clone();
let isStopping = false;
let action = null;
let isFocused = false;
let focusedInterval = null;
let cameraPosTransition = null;
let cameraTargetTransition = null;

function logCamera() {
  if (CAMERA_REPOS_ENABLED) {
    console.log("Camera position: ", cameraController.camera.position.x, ",", cameraController.camera.position.y, ",", cameraController.camera.position.z);
    console.log("Camera target: ", cameraController.controls.target.x, ",", cameraController.controls.target.y, ",", cameraController.controls.target.z);
  }
}

watch(
  () => props.isVisible,
  (val) => {
    if (val) {
      render3d.startRendering(container.value, cameraController);
    } else {
      render3d.stopRendering();
    }
  }
);

watch(
  () => props.isActive,
  (newVal) => {

  },
  { immediate: true }
);

watch(
  () => props.isViewExpanded,
  (isViewExpanded) => {
      if (!props.cameraSettings) {
        return;
      }

      let pos = props.cameraSettings.wide.position;
      let target = props.cameraSettings.wide.target;
      let duration = 2;

      if (isViewExpanded) {
        pos = props.cameraSettings.focused.position;
        target = props.cameraSettings.focused.target;

        if (!CAMERA_REPOS_ENABLED) {
          scheduleFocusedAnimation();
        }
        isFocused = true;
      } else {
        pos = props.cameraSettings.icon.position;
        target = props.cameraSettings.icon.target;

        if (focusedInterval) {
          clearInterval(focusedInterval);
        }
        isFocused = false;
      }

      transitionCamera(pos, target, duration);
  },
  { immediate: true }
);

onMounted(() => {
  cameraController = useCameraController(
    "turtle-camera",
    container.value,
    CAMERA_REPOS_ENABLED
  );
  render3d = initRenderer3D();

  render3d.registerRenderCallback((delta) => {
    if (mixer) {
      mixer.update(delta);

      // action.timeScale = THREE.MathUtils.damp(
      //   action.timeScale,
      //   targetTimeScale,
      //   TIMESCALE_FADE_SPEED,
      //   delta
      // )
    }

    // bodyMaterial.opacity = THREE.MathUtils.damp(
    //   bodyMaterial.opacity,
    //   targetOpacity,
    //   MATERIAL_FADE_SPEED,
    //   delta
    // )
  });

  if (props.isVisible) {
    render3d.startRendering(container.value, cameraController);
  }


       let pos = props.cameraSettings.wide.position;
      let target = props.cameraSettings.wide.target;

      if (props.isViewExpanded) {
        pos = props.cameraSettings.wide.position;
        target = props.cameraSettings.wide.target;
      } else {
        pos = props.cameraSettings.icon.position;
        target = props.cameraSettings.icon.target;
      }  
  cameraController.camera.position.set(
    pos.x,
    pos.y,
    pos.z
  );
  cameraController.controls.target.set(
    target.x,
    target.y,
    target.z
  );

  cameraController.camera.fov = 25;
  cameraController.controls.update();

  const catFallScene = ScenePreloadService.getAsset(props.scene).clone();
  render3d.scene.add(catFallScene);

  const model = ScenePreloadService.getAsset(props.model);
  model.name = "Group";

  const pivotRotation = usePivotRotation(container.value);
  pivotRotation.setOnRotationCallback(() => {
    emit("pivot-rotation");
  });
  pivotRotation.setEnabled(!CAMERA_REPOS_ENABLED);
  pivotRotation.setLimits(-3.79, 2.046);
  pivotRotation.pivot.add(model);
  render3d.scene.add(pivotRotation.pivot);

  render3d.scene.traverse((child) => {
    if (child.isLight) {
      child.castShadow = true;
      child.shadow.normalBias = 0.01;
      child.shadow.bias = -0.0001;
      child.shadow.mapSize.width = 2048;
      child.shadow.mapSize.height = 2048;
    }
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.frustumCulled = false;
      
      if (child.name === "body" || child.material.name === "birdBoneMaterial"  || child.name === "ribs1" ||  child.name === "ribs2") {
        child.material = bodyMaterial;
        // bodyMaterial.transparent = true;
        // bodyMaterial.opacity = 1;
      }

      if (child.name === "ribs1" || child.material.name === "breastBone") {
        child.material = boneHilightMaterial.clone();
      }
    }
  });

  const light = new THREE.AmbientLight(new THREE.Color(0.1, 0.1, 0.1));
  light.intensity = 3;
  render3d.scene.add(light);

  const animatedModel = render3d.scene.getObjectByName("Group");
  if (animatedModel && animatedModel.animations?.length > 0) {
    const clips = animatedModel.animations;
    mixer = new THREE.AnimationMixer(animatedModel);
    mixer.timeScale = 0.7;//1.0; //0.2;

    if (clips[0] !== undefined){
      action = mixer.clipAction(clips[0]);
      action.time = 0;
      action.play();
    }

  }

  onBeforeUnmount(render3d.dispose);
});

function triggerFocusChange() {
    isFocused = !isFocused;

    let pos = props.cameraSettings.wide.position;
    let target = props.cameraSettings.wide.target;

    if (isFocused) {
      pos = props.cameraSettings.focused.position;
      target = props.cameraSettings.focused.target;
    }

    transitionCamera(pos, target, 4);
}

function scheduleFocusedAnimation() {  
  if (focusedInterval) {
    clearInterval(focusedInterval);
  }

  focusedInterval = setInterval(triggerFocusChange, FOCUS_CHANGE_INTERVAL);
}

function transitionCamera(camPosition, camTarget, duration) {
  if (!cameraController) {
    return;
  }

  cameraPosTransition?.kill();
  cameraTargetTransition?.kill();

  cameraPosTransition = gsap.to(cameraController.camera.position, {
      x: camPosition.x,
      y: camPosition.y,
      z: camPosition.z,
      duration: duration,
      ease: "power2.out",
      onUpdate: () => {
        cameraController.controls.update();
      },
    });

    cameraTargetTransition = gsap.to(cameraController.controls.target, {
      x: camTarget.x,
      y: camTarget.y,
      z: camTarget.z,
      duration: duration,
      ease: "power2.out",
      onUpdate: () => {
        cameraController.controls.update();
      },
    });
}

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
</style>
