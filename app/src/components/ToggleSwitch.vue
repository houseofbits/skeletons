<template>
  <label class="toggle-switch">
    <input v-model="isOn" type="checkbox" role="switch" />
    <span class="track" />
    <slot />
  </label>
</template>

<script setup lang="ts">
const isOn = defineModel<boolean>({ required: true });
</script>

<style scoped lang="scss">
.toggle-switch {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: #ffffff;
  font-size: 0.95rem;
  line-height: 1;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

input {
  position: absolute;
  opacity: 0;
  pointer-events: none;
}

.track {
  position: relative;
  width: 40px;
  height: 22px;
  border-radius: 11px;
  background: #6b7280;
  transition: background-color 160ms ease;

  &::after {
    content: "";
    position: absolute;
    top: 3px;
    left: 3px;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    background: #ffffff;
    transition: transform 160ms ease;
  }
}

input:checked + .track {
  background: #2563eb;

  &::after {
    transform: translateX(18px);
  }
}

input:focus-visible + .track {
  outline: 2px solid #ffffff;
  outline-offset: 2px;
}
</style>
