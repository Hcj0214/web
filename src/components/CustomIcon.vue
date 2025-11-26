<template>
  <div class="custom-icon" :style="iconStyle">
    <img :src="iconSrc" :alt="type" class="icon-image">
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  type: {
    type: String,
    required: true
  },
  width: {
    type: String,
    default: '180px'
  },
  height: {
    type: String,
    default: '50px'
  }
})

const iconSrc = computed(() => {
  return new URL(`../assets/icons/${props.type}.png`, import.meta.url).href
})

const iconStyle = computed(() => ({
  width: props.width,
  height: props.height
}))
</script>

<style scoped>
.custom-icon {
  display: inline-block;
  margin: -1px 0;
}

.icon-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style> 