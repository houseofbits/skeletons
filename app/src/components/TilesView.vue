<template>
  <NavTile v-for="(tile, i) in tiles" :key="tile.asset" :is-active="isNavTileSelected(i + 1)" :title="translate(tile.title)"
    :width="tile.width" :height="tile.height" :left="tile.x" :top="tile.y" @click="setSelectedNavTile(i + 1)">
    <Viewer :is-visible="isVisible(i+1)" :asset="tile.asset" :is-active="isNavTileSelected(i + 1)" :config="config[i]"
      :camera-config="getCameraConfig(i)" />
  </NavTile>
</template>

<script setup lang="ts">
// import { useLanguage } from "@src/composables/Language";
import Viewer from "@src/components/Viewer.vue";
import NavTile from "@src/components/NavTile.vue";
import { useNavigationState } from "../composables/NavigationState";
import { reactive } from "vue";
import TileOccupancyService from '@src/services/TileOccupancyService';
import useTimeoutInterval from "../composables/TimeoutInterval";
import CameraConfigTypes from '@src/types/CameraConfigTypes';
import { translate } from "@src/composables/Language";

// const { translate } = useLanguage();
const { selectedNavTile, setSelectedNavTile, areNavTilesView,
  isNavTileSelected } = useNavigationState();

const props = defineProps({
  config: {
    type: Object,
    required: true,
  },
  animate: {
    type: Boolean,
    default: true,
  },
  isVisible: { type: Boolean, default: true },
});

function isVisible(id: number) {
  if (!props.isVisible) {
    return false;
  } 
  
  if (selectedNavTile.value === null) {
    return true; 
  }

  return selectedNavTile.value === id;
}

const service = new TileOccupancyService();

interface TileSettings {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  asset: string;
};

const tiles = reactive<TileSettings[]>([
  {
    x: 1,
    y: 1,
    width: 1,
    height: 1,
    title: "common.title_fish",
    asset: 'fish',
  },
  {
    x: 2,
    y: 1,
    width: 1,
    height: 1,
    title: "common.title_frog",
    asset: 'frog',
  },
  {
    x: 3,
    y: 1,
    width: 1,
    height: 1,
    title: "common.title_lizard",
    asset: 'lizard',
  },
  {
    x: 1,
    y: 2,
    width: 1,
    height: 1,
    title: "common.title_pigeon",
    asset: 'pigeon',
  },
  {
    x: 2,
    y: 2,
    width: 2,
    height: 1,
    title: "common.title_jackal",
    asset: 'jackal',
  },
]);

function updateTiles(id: number, sx: number, sy: number, tx: number, ty: number, copy: boolean) {
  let width = 1, height = 1, x = tx, y = ty;
  if (copy) {
    width = (sx != tx) ? 2 : 1;
    height = (sy != ty) ? 2 : 1;
    x = Math.min(sx, tx);
    y = Math.min(sy, ty);
  }

  const tile = tiles[id - 1];
  if (tile) {
    tile.x = x + 1;
    tile.y = y + 1;
    tile.width = width;
    tile.height = height;
  }
}

function getCameraConfig(index: number) {
  if (!tiles[index]) {
    return;
  }

  const cam = props.config[index].cameraConfig;
  if (isNavTileSelected(index + 1)) {
    return cam[CameraConfigTypes.CAMERA_FULL];
  }

  if (tiles[index].width > tiles[index].height) {
    return cam[CameraConfigTypes.CAMERA_ICON_HORIZ];
  }

  if (tiles[index].width < tiles[index].height) {
    return cam[CameraConfigTypes.CAMERA_ICON_VERT];
  }

  return cam[CameraConfigTypes.CAMERA_ICON_RECT];
}

if (props.animate) {
  useTimeoutInterval(() => {
    if (props.isVisible && areNavTilesView()) {
      service.resolveTiles(updateTiles);
    }
  }, 4000);
}

</script>

<style scoped lang="scss"></style>
