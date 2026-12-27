<template>
  <div ref="output" class="log-output" @scroll="updateIsAtEnd">
    <div v-for="line in lines" :key="line.id" :class="line.level">
      {{ formatTime(line.time) }} {{ line.message }}
      <template v-if="line.count > 1">(×{{ line.count }})</template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import AppLog from "@src/services/AppLog";

const { lines } = AppLog;

const output = ref<HTMLElement | null>(null);
let isAtEnd = true;

function updateIsAtEnd() {
  const element = output.value;
  if (element) {
    isAtEnd = element.scrollHeight - element.scrollTop - element.clientHeight < 20;
  }
}

/** Follow new lines, unless someone has scrolled back to read older ones. */
function followEnd() {
  if (output.value && isAtEnd) {
    output.value.scrollTop = output.value.scrollHeight;
  }
}

onMounted(followEnd);
watch(lines, followEnd, { flush: "post" });

function formatTime(time: number): string {
  const date = new Date(time);
  const pad = (value: number) => String(value).padStart(2, "0");

  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}. ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
</script>

<style scoped>
.log-output {
  overflow-y: auto;
  overflow-wrap: anywhere;
  overscroll-behavior: contain;
  touch-action: pan-y;
  user-select: text;
  padding: 8px;
  border-radius: 4px;
  color: rgb(255, 255, 255);
  font-family: monospace;
  font-size: 12px;
}

.warn {
  color: rgb(255, 210, 120);
}

.error {
  color: rgb(255, 120, 120);
}
</style>
