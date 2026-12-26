<template>
  <div class="birds-animation-container">
    <viewer-birds-part
      class="viewer-bird"
      :class="{
        'viewer-active': activeIndex === 0,
        'viewer-icon1': getIcon1Index() === 0,
        'viewer-icon2': getIcon2Index() === 0,
      }"
      :isActive="props.isActive"
      :isVisible="props.isVisible"
      :isPlaying="isPlaying"
      :cameraSettings="cameraSettingsOwl"
      :isViewExpanded="activeIndex === 0"
      model="owl"
      scene="birdsOwlScene"
    >
      <div class="birds-text-container" :class="{active: activeIndex === 0}">
        <span class="birds-text">{{ translate('animation.birds.owl') }}</span>
      </div>

      <div
        :class="{ 'expand-icon-visible': activeIndex !== 0 }"
        class="expand-icon"
        @click="activeIndex = 0"
      >
        <IconExpand :size="32" />
      </div>
    </viewer-birds-part>

    <viewer-birds-part
      class="viewer-bird"
      :class="{
        'viewer-active': activeIndex === 1,
        'viewer-icon1': getIcon1Index() === 1,
        'viewer-icon2': getIcon2Index() === 1,
      }"
      :isActive="props.isActive"
      :isVisible="props.isVisible"
      :isPlaying="isPlaying"
      :cameraSettings="cameraSettingsPenguin"
      :isViewExpanded="activeIndex === 1"
      model="penguin"
      scene="birdsPenguinScene"
      @pivot-rotation="
        () => {
          isRotationIconActive = false;
        }
      "
    >
      <div class="birds-text-container" :class="{active: activeIndex === 1}">
        <span class="birds-text">{{ translate('animation.birds.penguin') }}</span>
      </div>

      <div
        :class="{ 'expand-icon-visible': activeIndex !== 1 }"
        class="expand-icon"
        @click="activeIndex = 1"
      >
        <IconExpand :size="32" />
      </div>
    </viewer-birds-part>

    <viewer-birds-part
      class="viewer-bird"
      :class="{
        'viewer-active': activeIndex === 2,
        'viewer-icon1': getIcon1Index() === 2,
        'viewer-icon2': getIcon2Index() === 2,
      }"
      :isActive="props.isActive"
      :isVisible="props.isVisible"
      :isPlaying="isPlaying"
      :cameraSettings="cameraSettingsOstritch"
      :isViewExpanded="activeIndex === 2"
      model="ostritch"
      scene="birdsOstrichScene"
      @pivot-rotation="
        () => {
          isRotationIconActive = false;
        }
      "
    >
      <div class="birds-text-container" :class="{active: activeIndex === 2}">
        <span class="birds-text">{{ translate('animation.birds.ostrich') }}</span>
      </div>

      <div
        :class="{ 'expand-icon-visible': activeIndex !== 2 }"
        class="expand-icon"
        @click="activeIndex = 2"
      >
        <IconExpand :size="32" />
      </div>
    </viewer-birds-part>
  </div>
</template>

<script setup>
import {
  reactive,
  onMounted,
  onUnmounted,
  onBeforeUnmount,
  ref,
  watch,
} from "vue";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import ScenePreloadService from "@src/services/ScenePreloadService";
import { useRenderer3D } from "@src/composables/Renderer3D";
import usePivotRotation from "@src/composables/PivotRotation";
import { useCameraController } from "@src/composables/CameraController";
import RotationIcon from "@src/components/RotationIcon.vue";
import ViewerBirdsPart from "@src/components/Animations/components/ViewerBirdsPart.vue";
import IconExpand from "@src/components/IconExpand.vue";
import { useNavigationState } from "@src/composables/NavigationState";
import { translate } from "@src/composables/Language";

const { initRenderer3D } = useRenderer3D();

const { setRotationIconActive } = useNavigationState();

const props = defineProps({
  isActive: { type: Boolean, default: false },
  isVisible: { type: Boolean, default: true },
});

const ANIMATION_STATE_CHANGE_INTERVAL = 10000; // 10 seconds

const isRotationIconActive = ref(true);
const isPlaying = ref(false);
let timerAnimationState = null;

const activeIndex = ref(0);

function getIcon1Index() {
  if (activeIndex.value == 0) {
    return 1;
  }

  if (activeIndex.value == 1) {
    return 0;
  }

  if (activeIndex.value == 2) {
    return 0;
  }

  return 1;
}

function getIcon2Index() {
  if (activeIndex.value == 0) {
    return 2;
  }

  if (activeIndex.value == 1) {
    return 2;
  }

  if (activeIndex.value == 2) {
    return 1;
  }

  return 2;
}

const cameraSettingsOwl = {
  wide: {
    position: new THREE.Vector3(
      3.9348762982779375,
      3.7295913965989427,
      8.896190507717387
    ),
    target: new THREE.Vector3(
      0.026844340369176725,
      1.9966453981496834,
      -0.3449701125435597
    ),
  },
  focused: {
    position: new THREE.Vector3(
      -1.3805419629499898,
      1.7687210043595698,
      3.696088306808056
    ),
    target: new THREE.Vector3(
      0.12225164745075588,
      1.7746231289409125,
      -0.5124668104413683
    ),
  },
  icon: {
    position: new THREE.Vector3(
      1.8027415386206986 , 3.755530885975298 , 10.666797857881397
    ),
    target: new THREE.Vector3(
      0.06895707385887626 , 2.2245335238002375 , -0.3756464036260692
    ),
  },
};

const cameraSettingsPenguin = {
  wide: {
    position: new THREE.Vector3(
      10.212142856229466 , 1.4104370612080657 , 8.549931171338555
    ),
    target: new THREE.Vector3(
      -0.7765410403701483 , 2.8914594411778634 , -0.12669006158507595
    ),
  },
  focused: {
    position: new THREE.Vector3(
      3.4991200032293373 , 0.4885082756066783 , 5.66726377240963
    ),
    target: new THREE.Vector3(
      -0.4058857072703184 , 3.0537081188402637 , -0.33700003780227616
    ),
  },
  icon: {
    position: new THREE.Vector3(
      8.260788987372173 , 9.807613892671567 , 8.344645508436209
    ),
    target: new THREE.Vector3(
       -0.36949892738086104 , 2.2161690841944375 , 0.2134433230991869
    ),
  },
};

const cameraSettingsOstritch = {
  wide: {
    position: new THREE.Vector3(
      13.804242221593721 , 6.3585526352369275 , 21.59138619581913
    ),
    target: new THREE.Vector3(
      -1.2712204145144306 , 5.013258850917358 , -0.9902224549751575
    ),
  },
  focused: {
    position: new THREE.Vector3(
      3.17495383067092 , 2.7265238339916764 , 9.9181730061662
    ),
    target: new THREE.Vector3(
      -0.4032063830958992 , 4.974662426368203 , -1.275443686901819
    ),
  },
  icon: {
    position: new THREE.Vector3(
      10.873633452600261 , 11.568344045500563 , 19.13852845384351
    ),
    target: new THREE.Vector3(
      -1.1533777672701053 , 3.917702966651981 , -0.8300893961633997
    ),
  },
};

watch(
  () => props.isActive,
  (newVal) => {
    setRotationIconActive(newVal);
  }
);

// The state is shared, so mounting while inactive must not reset it for another animation.
if (props.isActive) {
  setRotationIconActive(true);
}

watch(
  () => props.isVisible,
  (isVisible) => {
    clearInterval(timerAnimationState);
    isPlaying.value = false;

    if (isVisible) {
      timerAnimationState = setInterval(() => {
        isPlaying.value = !isPlaying.value;
      }, ANIMATION_STATE_CHANGE_INTERVAL);
    }
  },
  { immediate: true }
);

onUnmounted(() => clearInterval(timerAnimationState));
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

.viewer-bird {
  height: 1080px;
  display: block;
  border: solid 1px rgba(180, 180, 180, 0.2);
  transition: all 400ms ease-in;
}

.viewer-active {
  position: absolute;
  top: 0;
  left: 639px;
  width: 1279px;
  height: 1080px;
  display: block;
  z-index: 20;
  transition: all 300ms ease-in;
}

.viewer-icon1 {
  position: absolute;
  top: 0;
  left: 0px;
  width: 639px;
  height: 540px;
  display: block;
  z-index: 9;
  transition: all 100ms ease-out;
}

.viewer-icon2 {
  position: absolute;
  top: 540px;
  left: 0px;
  width: 639px;
  height: 540px;
  display: block;
  z-index: 9;
  transition: all 100ms ease-out;
}

.birds-text-container {
  position: absolute;
  height: 50px;
  width: 639px;
  bottom: 0px;
  left: 0px;
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: end;
}

.birds-text {
  font-size: 36px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 20px;
  margin-left: 20px;
  transition: all 300ms ease-out;
}

.foot-subtext {
  font-size: 30px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.6);
  margin-bottom: 40px;
  margin-right: 40px;
}

.expand-icon {
  position: absolute;
  top:0;
  left:0;
  bottom: 0;
  right: 0;
  /* background: red; */
  opacity: 0;
  transition: all 300ms ease-out;
  padding: 20px;
  display:flex;
  align-items: end;
  justify-content: end;
  pointer-events: none;
}

.expand-icon-visible {
  opacity: 1;
  pointer-events: all;
}

.birds-text-container.active .birds-text {
  font-size: 48px;
  font-weight: bold;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 40px;
  margin-left: 40px;
}

.birds-animation-container {
  width: 1920px;
  height: 1080px;
  background: #000;
}
</style>
