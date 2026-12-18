<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  size?: number | string
  color?: string
  title?: string
}

const props = withDefaults(defineProps<Props>(), {
  size: 24,
  color: 'rgba(255,255,255,0.6)',
  title: undefined,
})

const iconSize = computed(() =>
  typeof props.size === 'number' ? `${props.size}px` : props.size
)
</script>

<template>
  <svg :width="iconSize" :height="iconSize" viewBox="0 0 3022 3022" fill="none" xmlns="http://www.w3.org/2000/svg"
    :aria-label="title" :aria-hidden="title ? undefined : 'true'" :role="title ? 'img' : undefined">
    <title v-if="title">{{ title }}</title>

    <path
      d="M3021.63 1038.69C3021.63 1134.3 2944.11 1211.82 2848.5 1211.82C2752.9 1211.82 2675.38 1134.3 2675.38 1038.69V591.078L2026.66 1239.79C1959.06 1307.39 1849.45 1307.39 1781.84 1239.79C1714.24 1172.18 1714.24 1062.57 1781.84 994.967L2430.55 346.256H1982.94C1887.33 346.256 1809.81 268.735 1809.81 173.128C1809.81 77.5205 1887.33 0 1982.94 0H2848.5C2944.11 0 3021.63 77.5205 3021.63 173.128V1038.69Z"
      :fill="color" />
    <path
      d="M994.967 1781.84C1062.57 1714.24 1172.18 1714.24 1239.79 1781.84C1307.39 1849.45 1307.39 1959.06 1239.79 2026.66L591.078 2675.38H1038.69C1134.3 2675.38 1211.82 2752.9 1211.82 2848.5C1211.82 2944.11 1134.3 3021.63 1038.69 3021.63H173.128C77.5205 3021.63 0 2944.11 0 2848.5V1982.94C0 1887.33 77.5205 1809.81 173.128 1809.81C268.735 1809.81 346.256 1887.33 346.256 1982.94V2430.55L994.967 1781.84Z"
      :fill="color"/>
  </svg>

</template>
