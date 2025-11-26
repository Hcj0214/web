<template>
  <div class="visualization-app">
    <visualization-page />
  </div>
</template>

<script setup lang="ts">
import VisualizationPage from './index.vue'
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.visualization-app {
  width: 100vw;
  height: 100vh;
  background: #000;
  color: #fff;
}
</style> 