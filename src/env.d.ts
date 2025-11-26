/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

// 添加 Vue 相关类型声明
declare module 'vue' {
  export interface GlobalComponents {
    ElIcon: typeof import('element-plus')['ElIcon']
    ElMenu: typeof import('element-plus')['ElMenu']
    ElMenuItem: typeof import('element-plus')['ElMenuItem']
    ElSubMenu: typeof import('element-plus')['ElSubMenu']
  }
}

// 添加 Vue Router 类型声明
declare module 'vue-router' {
  interface RouteMeta {
    title?: string
    icon?: string
  }
}

declare module '@element-plus/icons-vue'
declare module 'element-plus'
declare module 'pinia'
declare module '@vue/runtime-core' 