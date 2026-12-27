<template>
  <div v-if="ScenePreloadService.ready.value && areTranslationsReady" class="relative content-1080p">
    <!-- <RouterView />  -->
    <component v-if="currentComponent" :is="currentComponent" />
    <NavBar />
    <div v-if="isLogVisible" class="log-window log-overlay">
      <p class="loader-title">
        Skeletal Anatomy ({{ currentRouteName }}) {{ pkg.version }}
      </p>
      <LogOutput class="log-overlay-output" />
    </div>
  </div>
  <div v-else class="relative content-1080p">
    <p class="loader-title">
      Skeletal Anatomy ({{ currentRouteName }}) {{ pkg.version }}
    </p>

    <p class="loader-progress">
      {{ ScenePreloadService.progress }}%
      <span v-if="ScenePreloadService.retrying.value || language.isRetryingTranslations()" class="loader-error">
        Some files could not be loaded. Trying again...
      </span>
    </p>

    <LogOutput class="log-window" />
  </div>
  <div class="relative rows">
    <div>
      <a href="index.html?screen1" class="btn btn-primary mr">Mugurkauls</a>
      <a href="index.html?screen2" class="btn btn-primary mr">Galvaskauss</a>
      <a href="index.html?screen3" class="btn btn-primary mr">Ribas un ekstremitātes</a>
      <!-- <a href="animation" class="btn btn-primary mr">Animation test</a> -->

      <div class="btn-group mr">
        <div
          v-for="lang in [Language.LV, Language.EN]"
          :key="lang"
          class="btn btn-secondary"
          :class="{ 'is-selected': language.selectedLanguage.value === lang }"
          @click="language.selectLanguage(lang)"
        >
          {{ lang.toUpperCase() }}
        </div>
      </div>
      <ToggleSwitch v-model="isLogVisible" class="switch">Show log</ToggleSwitch>
      <ToggleSwitch v-model="showAllActivePoints" class="switch">Show all points</ToggleSwitch>
      <ToggleSwitch v-model="isPerfVisible" class="switch">Show statistics</ToggleSwitch>
      <div @click="reloadTranslations" class="btn btn-primary mr">Reload translations</div>
    </div>
    <!-- <div v-if="isDev"> -->
    <div>
      <a href="index.html?animation" class="btn btn-primary mr">Model preview</a>
      <a href="index.html?clips" class="btn btn-primary mr">Animation clips</a>
    </div>
  </div>
</template>

<script setup lang="ts">
import TimeoutService from "@src/services/TimeoutService";
import PerfMonitor from "@src/services/PerfMonitor";
import { useActivePointDebug } from "@src/composables/ActivePointDebug";
import { computed, onMounted, type Component, ref, markRaw } from "vue";
import { useLanguage } from "@src/composables/Language";
import { Language } from "@src/services/TranslationsService";
import NavBar from "@src/components/NavBar.vue";
import ToggleSwitch from "@src/components/ToggleSwitch.vue";
import LogOutput from "@src/components/LogOutput.vue";
import ScenePreloadService, {
  type ScreenAssets,
} from "@src/services/ScenePreloadService";
import pkg from "../../package.json";
import { useNavigationState } from "@src/composables/NavigationState";
import Screen1Assets from "@src/helpers/Screen1Assets";
import Screen2Assets from "@src/helpers/Screen2Assets";
import Screen3Assets from "@src/helpers/Screen3Assets";
import AnimationTestAssets from "@src/helpers/AnimationTestAssets";
import AnimationClipsAssets from "@src/helpers/AnimationClipsAssets";
import Screen1 from "@src/views/Screen1.vue";
import Screen2 from "@src/views/Screen2.vue";
import Screen3 from "@src/views/Screen3.vue";
import AnimationTest from "@src/views/AnimationTest.vue";
import AnimationClips from "@src/views/AnimationClips.vue";

// const isDev = import.meta.env.DEV

const { resetNavigationState } = useNavigationState();

const language = useLanguage();
const currentComponent = ref<Component | null>(null);
const currentRouteName = ref<string | null>(null);
const areTranslationsReady = ref(false);
const isLogVisible = ref(false);
const { showAllActivePoints, resetActivePointDebug } = useActivePointDebug();
const isPerfVisible = computed({
  get: () => PerfMonitor.enabled.value,
  set: (isOn) => PerfMonitor.setEnabled(isOn),
});

interface ViewDef {
  name: string;
  assets: ScreenAssets;
  view: Component;
}

const routeAssets: Record<string, ViewDef> = {
  screen1: {
    name: "Mugurkauls",
    assets: Screen1Assets,
    view: Screen1,
  },
  screen2: {
    name: "Galvaskauss",
    assets: Screen2Assets,
    view: Screen2,
  },
  screen3: {
    name: "Ribas un ekstremitātes",
    assets: Screen3Assets,
    view: Screen3,
  },
  animation: {
    name: "Animation",
    assets: AnimationTestAssets,
    view: AnimationTest,
  },
  clips: {
    name: "Clips",
    assets: AnimationClipsAssets,
    view: AnimationClips,
  },
};

const getViewDef = (url: string) => {
  const name = Object.keys(routeAssets).find((key) => url.includes(key));
  return name ? routeAssets[name] : undefined;
};

async function reloadTranslations() {
  await language.reloadTranslations();
}

onMounted(async () => {

// console.log(window.location);

  const viewDef = getViewDef(window.location.href);
  currentRouteName.value = viewDef?.name ?? null;
  const assets = viewDef?.assets ?? { critical: [], animations: [], background: [] };
  if (viewDef?.view) {
    currentComponent.value = markRaw(viewDef?.view);
  }

  ScenePreloadService.preloadAssets(assets);

  TimeoutService.registerCallback((timeout: boolean) => {
    if (timeout) {
      resetNavigationState();
      language.selectLanguage(Language.LV);
      // Don't leave these on for visitors, unless the URL asks for them.
      isLogVisible.value = false;
      resetActivePointDebug();
      PerfMonitor.reset();
    }
  });

  language
    .loadTranslations([
      "translations/common.json",
      "translations/screen1.json",
      "translations/screen2.json",
      "translations/screen3.json",
    ])
    .then(() => {
      areTranslationsReady.value = true;
    })
    .catch((e: Error) => {
      console.error("Failed to load translations:", e.message);
    });
});
</script>

<style scoped>
.mr {
  margin-right: 8px;
}

.btn {
  margin-top: 8px;
}

.switch {
  margin: 8px 16px 0 8px;
}

.loader-title {
  font-size: 24px;
  font-weight: bold;
  color: rgb(255, 255, 255);
  margin-left: 8px;
  margin-top: 24px;
}

.loader-progress {
  font-size: 18px;
  color: rgb(255, 255, 255);
  margin-left: 8px;
  margin-top: 8px;
}

.loader-error {
  color: rgb(255, 120, 120);
}

.log-window {
  position: absolute;
  top: 120px;
  bottom: 0;
  left: 0;
  right: 0;
}

.log-overlay {
  z-index: 9000;
  display: flex;
  flex-direction: column;
  background: rgba(7, 7, 7, 0.85);
}

.log-overlay-output {
  flex: 1;
  min-height: 0;
}

.rows {
  display: flex;
  flex-direction: column;
}

.rows > div {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
}
</style>