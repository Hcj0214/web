<template>
  <router-view></router-view>
</template>

<style>
@import './styles/responsive.scss';

html, body {
  margin: 0;
  padding: 0;
  height: 100%;
  width: 100%;
  font-size: var(--root-font-size, 16px);
  -webkit-text-size-adjust: 100%;
  -webkit-tap-highlight-color: transparent;
}

#app {
  height: 100%;
  width: 100%;
  overflow-x: hidden;
  -webkit-overflow-scrolling: touch;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* 移动端优化 */
@media (max-width: 768px) {
  input, 
  select, 
  textarea {
    font-size: 16px !important; /* 防止iOS缩放 */
  }
  
  button {
    min-height: 44px; /* 确保触摸目标足够大 */
  }
}
</style> 