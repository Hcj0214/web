<template>
  <el-menu
    :default-active="activeMenu"
    :collapse="isCollapse"
    :unique-opened="true"
    class="el-menu-vertical"
  >
    <template v-for="menu in menus" :key="menu.path">
      <!-- 没有子菜单的情况 -->
      <el-menu-item 
        v-if="!menu.children?.length" 
        :index="menu.path"
        @click="handleMenuClick(menu)"
      >
        <el-icon v-if="menu.meta?.icon">
          <component :is="menu.meta.icon" />
        </el-icon>
        <template #title>{{ menu.meta?.title }}</template>
      </el-menu-item>

      <!-- 有子菜单的情况 -->
      <el-sub-menu 
        v-else 
        :index="menu.path"
      >
        <template #title>
          <el-icon v-if="menu.meta?.icon">
            <component :is="menu.meta.icon" />
          </el-icon>
          <span>{{ menu.meta?.title }}</span>
        </template>
        
        <el-menu-item 
          v-for="subMenu in menu.children"
          :key="subMenu.path"
          :index="subMenu.path"
          @click="handleMenuClick(subMenu)"
        >
          <el-icon v-if="subMenu.meta?.icon">
            <component :is="subMenu.meta.icon" />
          </el-icon>
          <template #title>{{ subMenu.meta?.title }}</template>
        </el-menu-item>
      </el-sub-menu>
    </template>
  </el-menu>
</template>

<script setup lang="ts">
import { computed } from '@vue/runtime-core'
import { useRoute, useRouter } from 'vue-router'

interface MenuItem {
  path: string
  name?: string
  meta?: {
    title?: string
    icon?: string
  }
  children?: MenuItem[]
}

const route = useRoute()
const router = useRouter()

defineProps<{
  isCollapse: boolean
  menus: MenuItem[]
}>()

const activeMenu = computed(() => route.path)

// 菜单点击处理
const handleMenuClick = (menu: MenuItem) => {
  // 如果是可视化菜单，直接在新标签页打开
  if (menu.name === 'Visualization') {
    const url = `${window.location.origin}/visualization.html`
    window.open(url, '_blank')
    return
  }
  
  // 其他菜单使用路由跳转
  if (route.path !== menu.path) {
    router.push(menu.path)
  }
}
</script>

<style scoped>
.el-menu-vertical {
  height: 100%;
  border-right: none;
}

.el-menu-vertical:not(.el-menu--collapse) {
  width: 200px;
}

/* 确保点击区域样式正确 */
.el-menu-item div {
  display: flex;
  align-items: center;
  width: 100%;
  height: 100%;
}
</style> 