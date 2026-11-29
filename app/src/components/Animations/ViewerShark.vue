<template>
  <div>
    <div ref="container" class="fbx-viewer" @click="logCamera"></div>
  </div>

  <RotationIcon :is-active="isRotationIconActive" />
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, watch } from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import ScenePreloadService from "@src/services/ScenePreloadService";
import { useRenderer3D } from "@src/composables/Renderer3D";
import usePivotRotation from "@src/composables/PivotRotation";
import { boneMaterial, boneHilightMaterial } from "@src/helpers/Materials";
import { useCameraController } from "@src/composables/CameraController";
import RotationIcon from "@src/components/RotationIcon.vue";

const { initRenderer3D } = useRenderer3D();

const props = defineProps({
  isActive: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true },
});

const IS_DEBUG = false

const isRotationIconActive = ref(true);
const originalBoneMaterialColor = 14997948;
const container = ref(null);
let render3d, mixer, cameraController;

function logCamera() {
  if (IS_DEBUG) {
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
  },
);

watch(() => props.isActive, (newVal) => {
  if (newVal) {
    isRotationIconActive.value = true;
  }
}, { immediate: true });

onMounted(() => {
  cameraController = useCameraController('turtle-camera', container.value, IS_DEBUG);
  render3d = initRenderer3D();

  render3d.registerRenderCallback((delta) => {
    if (mixer) {
      mixer.update(delta);
    }
  });

  if (props.isVisible) {
    render3d.startRendering(container.value, cameraController);
  }

  cameraController.camera.position.set(-37.27683617120948 , 11.564062971479556 , 49.7138877277662);
  cameraController.controls.target.set( -1.929462305608601 , 9.28115381339881 , -2.752742986088798);

  cameraController.camera.fov = 25;
  cameraController.controls.update();

  const catFallScene = ScenePreloadService.getAsset('sharkScene').clone();
  render3d.scene.add(catFallScene);

  const model = ScenePreloadService.getAsset('sharkJaw');
  model.name = 'Group';

  const pivotRotation = usePivotRotation(container.value);
  pivotRotation.setOnRotationCallback(() => {
    isRotationIconActive.value = false;
  }); 
  pivotRotation.setEnabled(!IS_DEBUG);
  pivotRotation.setLimits(-1.86, 1.52);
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

      if (child.material.name === 'bone_MAT.001') {
        child.material = boneMaterial;
      }

      if (child.material.name === 'selection_MAT.001') {
        child.material = boneHilightMaterial;
      }      
    }
  });

  const light = new THREE.AmbientLight(new THREE.Color(0.1, 0.1, 0.1));
  light.intensity = 2;
  render3d.scene.add(light);
  // console.log(render3d.scene);

  const animatedModel = render3d.scene.getObjectByName('Group');
  if (animatedModel && animatedModel.animations?.length > 0) {
    // console.log(animatedModel);
    const clips = animatedModel.animations;
    mixer = new THREE.AnimationMixer(animatedModel)
    mixer.timeScale = 1.0;//0.2;

    const action = mixer.clipAction(clips[0]);
    action.time = 0;//200 / 30;
    action.play();
  }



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
</style>
