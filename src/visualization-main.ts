import { createApp } from '@vue/runtime-dom'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'
import VisualizationApp from './views/visualization/VisualizationApp.vue'
import dataV from '@jiaminghi/data-view'

const app = createApp(VisualizationApp)

// 注册所有图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}
app.use(dataV)
app.use(ElementPlus)
app.mount('#app') 