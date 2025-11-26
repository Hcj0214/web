<template>
  <dv-full-screen-container class="visualization-container">
    <div class="header">
      <div class="header-bg"></div>
      <div class="title-section">
        <!-- 在标题图片左侧添加装饰贴图 -->
        <img src="@/assets/decoration-left.png" alt="装饰" class="decoration-image-left">
        <img src="@/assets/title-image.png" alt="智慧果园信息采集与展示平台" class="title-image">
        <!-- 添加右侧装饰贴图 -->
        <img src="@/assets/decoration-right.png" alt="装饰" class="decoration-image-right">
        <div class="decoration-wrapper">
          <div class="decoration-left">
            <div class="date-time">
              <span>{{ currentDate }}</span>
              <span>    </span>
              <span>{{ currentTime }}</span>
              <span>  </span>
              <span> </span>
              <span>{{ currentDay }}</span>
            </div>

          </div>
          <div class="decoration-right">
            <div class="weather-info">
              <span>天气：{{ weatherCondition }}</span>
              <span>  </span>
              <span>空气质量：{{ airQuality }}</span>
            </div>

          </div>
        </div>
      </div>
    </div>

    <div class="dashboard">
      <!-- 左侧指标数据模块 -->
      <div class="left-panel">
        <div class="custom-border-box">
          <div class="panel-header">
            <h3 class="panel-title">指标数据</h3>
          </div>
          <div class="indicators-grid">
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="temperature" class="indicator-icon" />
                <span class="indicator-label">温度</span>
                <h2 class="indicator-value">{{ monitoringData.environment_temperature }} °C</h2>
              </div>
            </div>
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="humidity" class="indicator-icon" />
                <span class="indicator-label">湿度</span>
                <h2 class="indicator-value">{{ monitoringData.relative_humidity }} %</h2>
              </div>
            </div>
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="wind" class="indicator-icon" />
                <span class="indicator-label">风速</span>
                <h2 class="indicator-value">{{ monitoringData.wind_speed }} m/s</h2>
              </div>
            </div>
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="pressure" class="indicator-icon" />
                <span class="indicator-label">气压</span>
                <h2 class="indicator-value">{{ monitoringData.air_pressure }} kPa</h2>
              </div>
            </div>
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="rain" class="indicator-icon" />
                <span class="indicator-label">降雨量</span>
                <h2 class="indicator-value">{{ monitoringData.precipitation }} mm</h2>
              </div>
            </div>
            <div class="indicator">
              <div class="indicator-content">
                <CustomIcon type="co2" class="indicator-icon" />
                <span class="indicator-label">CO2浓度</span>
                <h2 class="indicator-value">{{ monitoringData.co2_content }} ppm</h2>
              </div>
            </div>
          </div>
          
          <!-- 添加统计图部分 -->
          <div class="statistics-chart">
            <div class="panel-header">
              <h3 class="panel-title">土壤数据</h3>
            </div>
            <div class="chart-items">
              <div class="chart-item" v-for="(item, index) in soilStats" :key="index">
                <span class="stat-label">{{ item.label }}</span>
                <div class="progress-bar">
                  <div class="progress" :style="{
                    width: item.percentage + '%',
                    backgroundColor: item.color || '#4FD8FF'
                  }"></div>
                </div>
                <div class="stat-info">
                  <span class="stat-value">{{ item.value }}{{ item.unit }}</span>
                </div>
              </div>
            </div>
            
            <!-- 修改折线图容器部分 -->
            <div class="line-chart-container">
              <div class="panel-header">
                <h3 class="panel-title">统计数据</h3>
              </div>
              <div class="chart-header">
                <div class="chart-selects">
                  <el-date-picker
                    v-model="dateRange"
                    type="daterange"
                    range-separator="至"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    size="small"
                    :shortcuts="dateShortcuts"
                  />
                  <el-select v-model="selectedIndicator" placeholder="选择指标" size="small">
                    <el-option
                      v-for="item in indicators"
                      :key="item.value"
                      :label="item.label"
                      :value="item.value"
                    />
                  </el-select>
                </div>
              </div>
              <div ref="lineChartRef" class="line-chart" style="position: relative; z-index: 1;"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 中间模块 -->
      <div class="center-panel">
        <!-- 地图模块 -->
        <div class="map-module panel">
          <div class="custom-border map-border">
            <div class="map-container">
              <div ref="map3dRef" class="map-3d">
                <!-- 视频展示层 -->
                <div v-if="showVideo" class="map-video-container">
                  <div class="video-header">
                    <h3>{{ currentVideo.title }}</h3>
                    <div class="back-btn" @click="backToMap">
                      <img src="@/assets/back-icon.png" alt="返回" class="back-icon">
            </div>
                  </div>
                  <div class="video-overlay-info">
                    <div class="video-info-container">
                      <div class="video-loading-icon">📹</div>
                      <p class="video-info-text">海康视频插件正在加载中</p>
                      <p class="video-tip-text">请稍等</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <!-- 病虫害检测模块 -->
        <div class="pest-module panel">
          <div class="custom-border pest-border">
            <div class="panel-header">
              <h3 class="panel-title">病虫害检测</h3>
              </div>
            <div class="pest-scroll-container"
                 @mouseenter="stopPestScroll" 
                 @mouseleave="startPestScroll">
              <div class="pest-cards" :style="{ transform: `translateX(${-currentIndex * 100}%)` }">
                <!-- 原始卡片 -->
                <div v-for="(item, index) in pestWarnings" :key="index" class="pest-card">
                  <div class="pest-card-header">
                    <div class="pest-location">
                      <i class="el-icon-location"></i>
                      <span>{{ item.location }}</span>
              </div>
                    <div class="pest-status" :class="item.status">{{ item.statusText }}</div>
              </div>
                  <div class="pest-card-body">
                    <div class="pest-image-wrapper">
                      <img :src="item.image" class="pest-image" />
            </div>
                    <div class="pest-info">
                      <div class="pest-info-item">
                        <div class="info-label">可能病害：</div>
                        <div class="info-value">{{ item.possibleDisease }}</div>
                      </div>
                      <div class="pest-info-item strategy">
                        <div class="info-label">处理策略：</div>
                        <div class="info-value">{{ item.strategy }}</div>
                      </div>
                    </div>
                  </div>
                </div>
                <!-- 复制第一个卡片实现无缝循环 -->
                <div v-if="pestWarnings.length > 0" :key="'duplicate-0'" class="pest-card">
                  <div class="pest-card-header">
                    <div class="pest-location">
                      <i class="el-icon-location"></i>
                      <span>{{ pestWarnings[0].location }}</span>
              </div>
                    <div class="pest-status" :class="pestWarnings[0].status">{{ pestWarnings[0].statusText }}</div>
              </div>
                  <div class="pest-card-body">
                    <div class="pest-image-wrapper">
                      <img :src="pestWarnings[0].image" class="pest-image" />
            </div>
                    <div class="pest-info">
                      <div class="pest-info-item">
                        <div class="info-label">可能病害：</div>
                        <div class="info-value">{{ pestWarnings[0].possibleDisease }}</div>
                      </div>
                      <div class="pest-info-item strategy">
                        <div class="info-label">处理策略：</div>
                        <div class="info-value">{{ pestWarnings[0].strategy }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧两个模块 -->
      <div class="right-panel">
        <!-- 经验建议 -->
        <div class="device-status panel">
          <div class="custom-border advice-border">
            <div class="panel-header">
              <h3 class="panel-title">经验建议</h3>
              </div>
            <div class="advice-scroll-container" 
                 @mouseenter="stopAdviceScroll" 
                 @mouseleave="startAdviceScroll">
              <div class="advice-cards" :style="{ transform: `translateY(${-adviceIndex * 100}%)` }">
                <div v-for="(item, index) in adviceList" :key="index" class="advice-card">
                  <div class="advice-header">
                    <div class="advice-title">{{ item.type }}</div>
                    <div class="advice-time">{{ item.createTime }}</div>
              </div>
                  <div class="advice-content">{{ item.content }}</div>
                </div>
                <!-- 复制第一个建议到末尾实现无缝循环 -->
                <div v-if="adviceList.length > 0" class="advice-card">
                  <div class="advice-header">
                    <div class="advice-title">{{ adviceList[0].type }}</div>
                    <div class="advice-time">{{ adviceList[0].createTime }}</div>
              </div>
                  <div class="advice-content">{{ adviceList[0].content }}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 预警信息 -->
        <div class="warning-info panel">
          <div class="custom-border yield-border">
            <div class="panel-header">
              <h3 class="panel-title">产量预估</h3>
              </div>
            <div class="yield-forecast">
              <div class="yield-stats">
                <div class="yield-total">
                  <div class="yield-icon">
              
              </div>
                  <div class="yield-info">
                    <div class="yield-label">预计总产量</div>
                    <div class="yield-value">{{ yieldSummary.total_yield.toFixed(1) }}<span class="unit">吨</span></div>
              </div>
            </div>
                <div class="yield-total">
                  <div class="yield-icon">
              
        </div>
                  <div class="yield-info">
                    <div class="yield-label">预计总产值</div>
                    <div class="yield-value">{{ (yieldSummary.total_value).toFixed(1) }}<span class="unit">万元</span></div>
                  </div>
                </div>
              </div>
              <div class="maturity-list">
                <div class="maturity-item" v-for="(item, index) in maturityData" :key="index">
                  <div class="maturity-info">
                    <div class="area-info">
                      <el-icon><Location /></el-icon>
                      <span class="area-name">{{ item.name }}</span>
                    </div>
                    <div class="maturity-badge" :class="item.maturityClass">
                      <span class="maturity-percent">成熟度: {{ item.maturity }}%</span>
                    </div>
                  </div>
                  <div class="maturity-progress">
                    <div class="progress-bar">
                      <div class="progress" :style="{ width: item.maturity + '%', background: item.progressColor }"></div>
                    </div>
                    <div class="estimate-info">
                      <el-icon><Timer /></el-icon>
                      <span class="estimate-days">预计{{ item.days }}天后成熟</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加标签容器 -->
    <div class="landmark-tooltip" ref="tooltipRef" style="display: none;">
      <div class="tooltip-content">
        <h3 class="tooltip-title"></h3>
        <div class="tooltip-info"></div>
      </div>
    </div>
  </dv-full-screen-container>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, nextTick, onUnmounted } from '@vue/runtime-core'
import type { Ref } from '@vue/runtime-core'
import { 
  Sunny,
  Cloudy,
  WindPower,
  Odometer,
  Umbrella,
  Opportunity,
  Crop,
  Location,
  Timer,
  Money,
  Back,
  Loading,
  ArrowLeft
} from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import type { EChartsOption } from 'echarts'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ExtrudeGeometry } from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { meshPoint } from './backgroundMesh/index.js'
import { circleUf, outerCircle, innerCircle, diffuseCircle, gradientPlane } from './backgroundCircle/index.js'
import gsap from 'gsap'
import { getVideoStream } from '@/api/video'
import { ElMessage } from 'element-plus'
import CustomIcon from '@/components/CustomIcon.vue'
import { getAdviceList } from '@/api/visualization'
import { getLatestMonitoring } from '@/api/visualization'
import { getOrchardMonitoringDetail } from '@/api/visualization'
import { getPestDetections } from '@/api/visualization'
import { getYieldSummary } from '@/api/visualization'
import { getMaturityPredictions } from '@/api/visualization'
import { getDailyAverageEnvironmentData } from '@/api/visualization'
import {
  initHikSDK,
  connectToServer,
  setSecretConfig,
  initWindowParams,
  setParentWindow,
  setWindowGeometry,
  showWindow,
  hideWindow,
  startPreview,
  initResource,
  disconnect,
  addGlobalWebSocketListener,
  embeddedShowVideo,
  updateParentWindow,
  getSDKInstance,
  resetSDKState,
  optimizedEmbeddedVideoDisplay,
  setWindowAlwaysOnTop
} from '@/utils/hikVisionSDK'
import { getAccessToken } from '@/api/device'
import { getHikIotToken } from '@/api/device'

// 首先声明 currentGarden
const currentGarden = ref('修文猕猴桃园')

// 添加果园ID映射
const orchardIdMap = {
  '修文猕猴桃园': 1,
  '贵大农场': 2,
  '安顺果蔬大棚': 3
} as const

// 默认成熟度数据
const defaultMaturityData = [
  {
    name: '1号地块',
    maturity: 85,
    days: 5,
    maturityClass: 'high',
    progressColor: 'linear-gradient(90deg, #52c41a, #95de64)'
  },
  {
    name: '2号地块',
    maturity: 65,
    days: 12,
    maturityClass: 'medium',
    progressColor: 'linear-gradient(90deg, #4FD8FF, #87e8de)'
  },
  {
    name: '3号地块',
    maturity: 45,
    days: 20,
    maturityClass: 'low',
    progressColor: 'linear-gradient(90deg, #FF9800, #FFB74D)'
  }
]

// 获取成熟度等级
const getMaturityClass = (maturity: number): string => {
  if (maturity >= 75) return 'high'
  if (maturity >= 50) return 'medium'
  return 'low'
}

// 获取进度条颜色
const getProgressColor = (maturity: number): string => {
  if (maturity >= 75) {
    return 'linear-gradient(90deg, #52c41a, #95de64)'
  } else if (maturity >= 50) {
    return 'linear-gradient(90deg, #4FD8FF, #87e8de)'
  }
  return 'linear-gradient(90deg, #FF9800, #FFB74D)'
}

const currentDate = computed(() => {
  const date = new Date();
  return date.toLocaleDateString(); // 获取当前日期
});

const currentTime = computed(() => {
  const date = new Date();
  return date.toLocaleTimeString(); // 获取当前时间
});

const currentDay = computed(() => {
  const date = new Date();
  return date.toLocaleString('zh-CN', { weekday: 'long' }); // 获取当前星期
});

const weatherCondition = ref('晴天'); // 示例天气情况
const airQuality = ref('良好'); // 示例空气质量

// 添加类型定义
interface SoilStat {
  label: string
  value: string
  unit: string
  percentage: number
  color: string
}

interface Indicator {
  label: string
  value: string
}

// 修改土壤指标统计数据的结构和初始值
const soilStats = ref([
  { label: '温度', value: '', unit: '℃', percentage: 0, color: '#4FD8FF' },
  { label: '湿度', value: '', unit: '%', percentage: 0, color: '#4FD8FF' },
  { label: 'PH', value: '', unit: '', percentage: 0, color: '#4FD8FF' },
  { label: '土壤EC', value: '', unit: '', percentage: 0, color: '#4FD8FF' },
  { label: '总辐射', value: '', unit: '', percentage: 0, color: '#4FD8FF' },
  { label: '氮含量', value: '', unit: '', percentage: 0, color: '#4FD8FF' },
  { label: '磷含量', value: '', unit: '', percentage: 0, color: '#4FD8FF' },
  { label: '钾含量', value: '', unit: '', percentage: 0, color: '#4FD8FF' }
])

// 替换年月选择为日期范围
const dateRange = ref([
  new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7天前
  new Date() // 今天
])

// 添加日期快捷选项
const dateShortcuts = [
  {
    text: '最近一周',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 7)
      return [start, end]
    }
  },
  {
    text: '最近一月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 30)
      return [start, end]
    }
  },
  {
    text: '最近三月',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setTime(start.getTime() - 3600 * 1000 * 24 * 90)
      return [start, end]
    }
  }
]

// 修改指标选项
const indicators = ref([
  { label: '空气温度', value: 'temperature' },
  { label: '空气湿度', value: 'humidity' }
])

const selectedIndicator = ref('temperature')
const lineChartRef = ref()
let lineChart: echarts.ECharts | null = null

// 添加地图相关的 ref
const map3dRef = ref<HTMLDivElement>()
let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let points: THREE.Group
let circles: THREE.Group
let gridHelper: THREE.GridHelper
let mapGroup: THREE.Group
let stopRendering = false  // 保留这个声明

// 在 script setup 中添加
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()
let hoveredMesh: THREE.Mesh | null = null

// 创建高亮材质
const highlightMaterial = new THREE.MeshPhongMaterial({
  color: 0x6fddff,
  transparent: true,
  opacity: 0.9,
  side: THREE.DoubleSide,
  shininess: 90,
  specular: 0x6fddff,
  emissive: 0x4FD8FF,
  emissiveIntensity: 0.5
})

// 创建原始材质（保存用于恢复）
const mainMaterial = new THREE.MeshPhongMaterial({
  color: 0x0c4d35,  // 稍微浅一点的绿色
  transparent: true,
  opacity: 0.9,
  side: THREE.DoubleSide,
  shininess: 90,
  specular: 0x33ff99,  // 更浅的绿色高光
  emissive: 0x004422,  // 稍微浅一点的发光
  emissiveIntensity: 0.2,
  depthWrite: true
})

// 修改地标创建函数，将颜色改为黄色
const createLandmark = (position: THREE.Vector3, scale: number = 1, id: string) => {
  const group = new THREE.Group()

  // 创建四棱锥，尖端朝下
  const pyramidGeometry = new THREE.ConeGeometry(0.08, 0.2, 4)
  const pyramidMaterial = new THREE.MeshPhongMaterial({
    color: 0xFFD700,  // 金黄色
    transparent: true,
    opacity: 0.9,
    shininess: 150,
    emissive: 0xFFD700,  // 金黄色发光
    emissiveIntensity: 0.6,
    side: THREE.DoubleSide
  })
  
  const pyramid = new THREE.Mesh(pyramidGeometry, pyramidMaterial)
  pyramid.rotation.x = -Math.PI / 2
  pyramid.rotation.y = 0
  pyramid.rotation.z = 0
  pyramid.position.z = 0.1
  group.add(pyramid)

  // 设置地标位置和缩放
  group.position.copy(position)
  group.position.z = 0.6
  group.scale.set(scale, scale, scale)

  // 添加动画数据
  group.userData.initialHeight = group.position.z
  group.userData.phase = Math.random() * Math.PI * 2
  group.userData.isHovered = false // 添加悬停状态
  group.userData.targetHeight = group.position.z // 添加目标高度
  group.userData.landmarkId = id

  // 修改动画更新函数
  group.userData.update = (time: number) => {
    // 基础浮动动画
    const baseHeight = group.userData.initialHeight + Math.sin(time + group.userData.phase) * 0.03
    
    // 如果处于悬停状态，增加额外高度
    const targetHeight = group.userData.isHovered ? baseHeight + 0.1 : baseHeight
    
    // 平滑过渡到目标高度
    group.position.z += (targetHeight - group.position.z) * 0.1
    
    // 发光强度变化
    const pulseIntensity = (Math.sin(time * 2 + group.userData.phase) + 1) / 2
    const emissiveIntensity = group.userData.isHovered ? 1.5 : (0.8 + pulseIntensity * 0.4)  // 增加发光强度
    pyramidMaterial.emissiveIntensity = emissiveIntensity
  }
  
  return group
}

// 修改鼠标移动事件处理函数
const onPointerMove = (event: MouseEvent) => {
  if (!map3dRef.value) return

  const rect = map3dRef.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(new THREE.Vector2(x, y), camera)
  const intersects = raycaster.intersectObjects(mapGroup.children, true)
  
  let foundLandmark = false
  let hoveredObject: THREE.Object3D | null = null
  
  // 重置所有地标的悬停状态
  mapGroup.children.forEach(child => {
    if (child.userData.landmarkId) {
      child.userData.isHovered = false
    }
  })

  for (const intersect of intersects) {
    let obj: THREE.Object3D | null = intersect.object
    while (obj && !obj.userData.landmarkId) {
      obj = obj.parent
    }
    
    if (obj && obj.userData.landmarkId) {
      const info = landmarkInfo[obj.userData.landmarkId]
      if (info) {
        showTooltip(event, info)
        obj.userData.isHovered = true // 设置悬停状态
        foundLandmark = true
        hoveredObject = obj
        break
      }
    }
  }
  
  if (!foundLandmark) {
    hideTooltip()
  }
}

// 添加边界线材质
const createBorderLineMaterial = () => {
  return new THREE.LineBasicMaterial({
    color: 0x33ff99,  // 更浅的亮绿色边界线
    transparent: true,
    opacity: 0.8,
    linewidth: 1
  })
}

// 添加发光边界线材质
const createGlowLineMaterial = () => {
  return new THREE.ShaderMaterial({
    uniforms: {
      color: { value: new THREE.Color(0x33ff99) },  // 更浅的亮绿色发光
      time: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform float time;
      varying vec2 vUv;
      void main() {
        float strength = (sin(time * 2.0) * 0.5 + 0.5) * 0.8;
        gl_FragColor = vec4(color, strength);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide
  })
}

// 在 createMapGeometry 函数之前添加创建地标的函数
const createMapGeometry = (geoJson: any) => {
  // 创建主要地图材质
  const mainMaterial = new THREE.MeshPhongMaterial({
    color: 0x0c4d35,  // 稍微浅一点的绿色
    transparent: true,
    opacity: 0.9,
    side: THREE.FrontSide,
    shininess: 90,
    specular: 0x33ff99,  // 更浅的绿色高光
    emissive: 0x004422,  // 稍微浅一点的发光
    emissiveIntensity: 0.2,
    depthWrite: true  // 确保深度写入
  })

  // 创建侧面材质
  const sideMaterial = new THREE.MeshPhongMaterial({
    color: 0x0a3d2a,  // 稍微浅一点的绿色
    transparent: true,
    opacity: 0.85,
    side: THREE.FrontSide,
    shininess: 50,
    emissive: 0x003311,  // 稍微浅一点的发光
    emissiveIntensity: 0.1,
    depthWrite: true  // 确保深度写入
  })

  // 创建底面材质
  const bottomMaterial = new THREE.MeshPhongMaterial({
    color: 0x0a3d2a,  // 稍微浅一点的绿色
    transparent: true,
    opacity: 0.85,
    side: THREE.BackSide,
    shininess: 50,
    emissive: 0x003311,  // 稍微浅一点的发光
    emissiveIntensity: 0.1,
    depthWrite: true  // 确保深度写入
  })

  geoJson.features.forEach((feature: any) => {
    if (feature.geometry.type === 'Polygon' || feature.geometry.type === 'MultiPolygon') {
      const shapes: THREE.Shape[] = []
      const coordinates = feature.geometry.type === 'Polygon' 
        ? [feature.geometry.coordinates] 
        : feature.geometry.coordinates

      coordinates.forEach((polygon: number[][][]) => {
        polygon.forEach((ring: number[][]) => {
          const shape = new THREE.Shape()
          const points: THREE.Vector2[] = []
          
          ring.forEach((coord: number[], index: number) => {
            const [x, y] = coord
            if (index === 0) {
              shape.moveTo(x, y)
            } else {
              shape.lineTo(x, y)
            }
            points.push(new THREE.Vector2(x, y))
          })
          
          shapes.push(shape)

          // 创建主要地图几何体
          const geometry = new ExtrudeGeometry(shapes, {
            depth: 0.5,
            bevelEnabled: true,
            bevelThickness: 0.05,
            bevelSize: 0.05,
            bevelOffset: 0,
            bevelSegments: 5
          })

          // 创建主要地图网格，使用三种材质
          const meshMaterial = mainMaterial.clone()
          const mesh = new THREE.Mesh(geometry, [
            meshMaterial,         // 顶面
            sideMaterial.clone(), // 侧面
            bottomMaterial.clone() // 底面
          ])

          // 只使用 computeVertexNormals
          geometry.computeVertexNormals()

          mesh.userData = {
            name: feature.properties.name,
            originalMaterial: meshMaterial,
            originalPosition: {
              z: mesh.position.z
            }
          }
          mapGroup.add(mesh)

          // 添加区域名称
          if (feature.properties && feature.properties.name) {
            const center = geometry.boundingBox?.getCenter(new THREE.Vector3())
            if (center) {
              const text = createTextSprite(feature.properties.name)
              text.position.set(center.x, center.y, 0.6)  // 增加文字高度
              text.renderOrder = 1  // 设置渲染顺序
              mapGroup.add(text)
            }
          }

          // 添加边界线
          const borderPoints: THREE.Vector3[] = []
          ring.forEach((coord: number[]) => {
            borderPoints.push(new THREE.Vector3(coord[0], coord[1], 0.51)) // 略高于地图表面
          })
          // 闭合边界线
          borderPoints.push(borderPoints[0].clone())

          // 创建边界线几何体
          const borderGeometry = new THREE.BufferGeometry().setFromPoints(borderPoints)
          
          // 创建普通边界线
          const borderLine = new THREE.Line(
            borderGeometry,
            createBorderLineMaterial()
          )
          mapGroup.add(borderLine)

          // 创建发光边界线
          const glowLine = new THREE.Line(
            borderGeometry,
            createGlowLineMaterial()
          )
          glowLine.userData.isGlowLine = true
          mapGroup.add(glowLine)
        })
      })

      // 居中地图
      const box = new THREE.Box3().setFromObject(mapGroup)
      const center = box.getCenter(new THREE.Vector3())
      mapGroup.position.sub(center)

      // 修改光照设置
      const ambientLight = new THREE.AmbientLight(0xffffff, 0.7)
      scene.add(ambientLight)

      const directionalLight = new THREE.DirectionalLight(0x33ff99, 1.5)  // 更浅的绿色直射光
      directionalLight.position.set(5, 5, 5)
      scene.add(directionalLight)

      // 在创建网格后添加
      console.log('网格组位置:', mapGroup.position)
      console.log('网格组旋转:', mapGroup.rotation)

      // 在处理完所有地图几何体后，添加地标
      geoJson.features.forEach((feature: any) => {
        if (feature.properties && feature.properties.name) {
          const coordinates = feature.geometry.coordinates[0][0]
          const centerX = coordinates.reduce((sum: number, coord: number[]) => sum + coord[0], 0) / coordinates.length
          const centerY = coordinates.reduce((sum: number, coord: number[]) => sum + coord[1], 0) / coordinates.length

          if (feature.properties.name === '贵阳市') {
            // 贵阳市的地标位置保持不变
            const landmark1 = createLandmark(new THREE.Vector3(centerX - 0.2, centerY - 0.2, 0.5), 1, 'landmark-guiyang-1')
            const landmark2 = createLandmark(new THREE.Vector3(centerX + 0.2, centerY + 0.2, 0.5), 1, 'landmark-guiyang-2')
            mapGroup.add(landmark1)
            mapGroup.add(landmark2)
          } else if (feature.properties.name === '安顺市') {
            // 调整安顺市地标的位置，使用更小的偏移量
            const landmark = createLandmark(new THREE.Vector3(centerX + 0.15, centerY - 0.1, 0.5), 1, 'landmark-anshun')
            mapGroup.add(landmark)
          }
        }
      })
    }
  })
}

// 修改文字精灵创建函数，调小文字
const createTextSprite = (text: string) => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  if (!context) return new THREE.Sprite()

  // 保持画布尺寸
  canvas.width = 256
  canvas.height = 128

  context.fillStyle = 'rgba(0, 0, 0, 0.0)'
  context.fillRect(0, 0, canvas.width, canvas.height)
  
  // 调小字体大小
  context.font = 'Bold 24px Arial'  // 从32px调整到24px
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  
  // 调整发光效果
  context.shadowColor = 'rgba(79, 216, 255, 0.5)'
  context.shadowBlur = 8  // 稍微减小发光范围
  context.shadowOffsetX = 0
  context.shadowOffsetY = 0
  
  // 调整描边宽度
  context.strokeStyle = '#0a2b48'
  context.lineWidth = 4  // 从6减小到4
  context.strokeText(text, canvas.width / 2, canvas.height / 2)
  
  context.fillStyle = '#4fd8ff'
  context.fillText(text, canvas.width / 2, canvas.height / 2)

  const texture = new THREE.CanvasTexture(canvas)
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  
  const spriteMaterial = new THREE.SpriteMaterial({ 
    map: texture,
    transparent: true,
    opacity: 1,
    depthTest: true,    // 启用深度测试
    depthWrite: false   // 禁用深度写入
  })

  const sprite = new THREE.Sprite(spriteMaterial)
  sprite.renderOrder = 1  // 设置渲染顺序
  sprite.scale.set(1.5, 0.75, 1)  // 从2.0, 1.0调整到1.5, 0.75
  sprite.userData.areaName = text
  return sprite
}

// 修改地图初始化函数
const initMap3D = () => {
  return new Promise((resolve) => {
    if (!map3dRef.value) {
      console.warn('地图容器未找到')
      resolve(false)
      return
    }

    try {
      initThreeScene()

      // 首先尝试从本地加载数据
      fetch('/map-data/guizhou.json')
        .then(response => {
          if (!response.ok) {
            // 如果本地加载失败，则从远程加载
            console.log('本地数据加载失败，尝试从远程加载')
            return fetch('https://geo.datav.aliyun.com/areas_v3/bound/520000_full.json')
          }
          return response
        })
        .then(response => response.json())
        .then(geoJson => {
          // 计算地图的边界
          let minX = Infinity, maxX = -Infinity
          let minY = Infinity, maxY = -Infinity

          // 遍历所有坐标点找出边界
          geoJson.features.forEach(feature => {
            feature.geometry.coordinates[0][0].forEach(coord => {
              minX = Math.min(minX, coord[0])
              maxX = Math.max(maxX, coord[0])
              minY = Math.min(minY, coord[1])
              maxY = Math.max(maxY, coord[1])
            })
          })

          // 计算地图中心点和尺寸
          const mapCenter = {
            x: (minX + maxX) / 2,
            y: (minY + maxY) / 2
          }
          
          const mapSize = {
            width: maxX - minX,
            height: maxY - minY
          }

          // 先创建地图几何体
          createMapGeometry(geoJson)

          // 处理城市标签
          geoJson.features.forEach(feature => {
            if (feature.properties && feature.properties.name) {
              const coordinates = feature.geometry.coordinates[0][0]
              const centerX = coordinates.reduce((sum, coord) => sum + coord[0], 0) / coordinates.length
              const centerY = coordinates.reduce((sum, coord) => sum + coord[1], 0) / coordinates.length
              
              const text = createTextSprite(feature.properties.name)
              text.position.set(centerX, centerY, 0.6)  // 增加文字高度
              text.renderOrder = 1  // 设置渲染顺序
              mapGroup.add(text)
            }
          })
          
          resolve(true)
        })
        .catch(error => {
          console.error('加载地图数据失败:', error)
          resolve(false)
        })
    } catch (error) {
      console.error('地图初始化失败:', error)
      resolve(false)
    }
  })
}

// 修改场景初始化函数，移除之前的背景网格创建
const initThreeScene = () => {
  if (!map3dRef.value) return

  scene = new THREE.Scene()
  scene.background = new THREE.Color(0x0a1a2a)

  camera = new THREE.PerspectiveCamera(
    35,
    map3dRef.value.clientWidth / map3dRef.value.clientHeight,
    0.1,
    1000
  )
  
  // 设置相机的初始位置（远处）
  camera.position.set(-6.0, -13.5, 24)  // 设置一个较远的起始位置
  camera.up.set(0, 0, 1)

  renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    logarithmicDepthBuffer: true
  })
  renderer.setSize(map3dRef.value.clientWidth, map3dRef.value.clientHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setClearColor(0x191919, 1)
  renderer.sortObjects = true
  
  map3dRef.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.dampingFactor = 0.05
  controls.minDistance = 3
  controls.maxDistance = 15
  controls.maxPolarAngle = Math.PI / 2
  controls.enablePan = false
  controls.target.set(0, 0, 0)
  
  // 禁用控制器，等动画完成后再启用
  controls.enabled = false

  mapGroup = new THREE.Group()
  scene.add(mapGroup)

  // 添加水平网格辅助
  const gridHelper = new THREE.GridHelper(30, 40, 0x6fddff, 0x6fddff)
  gridHelper.rotation.x = Math.PI / 2
  gridHelper.position.z = -1
  // 添加透明度设置
  gridHelper.material.opacity = 0.3
  gridHelper.material.transparent = true
  scene.add(gridHelper)

  // 添加点
  const points = meshPoint()
  scene.add(points)

  // 在创建网格后添加圆形装饰
  const circles = circleUf()
  scene.add(circles)

  // 添加鼠标移动事件监听
  renderer.domElement.addEventListener('pointermove', onPointerMove)

  // 创建相机进场动画
  gsap.to(camera.position, {
    x: -2.0,
    y: -4.5,
    z: 8,
    duration: 2.5,
    ease: "power2.inOut",
    onComplete: () => {
      // 动画完成后启用控制器
      controls.enabled = true
    }
  })

  // 同时旋转相机
  gsap.to(camera.rotation, {
    x: 0,
    y: 0,
    z: 0,
    duration: 2.5,
    ease: "power2.inOut"
  })

  // 修改动画循环
  const animate = () => {
    if (stopRendering) {
      return
    }
    requestAnimationFrame(animate)
    controls.update()
    
    // 更新点的动画
    if (points.userData.update) {
      points.userData.update(Date.now() * 0.001)
    }
    
    // 更新圆形装饰的动画
    if (circles.userData.update) {
      circles.userData.update(Date.now() * 0.001)
    }

    // 更新地标动画
    const time = Date.now() * 0.001
    mapGroup.children.forEach(child => {
      if (child.userData.update) {
        child.userData.update(time)
      }
    })
    
    renderer.render(scene, camera)
  }
  animate()

  // 添加鼠标事件监听
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  renderer.domElement.addEventListener('click', onPointerClick)
}

// 获取统计数据
const fetchStatisticsData = async () => {
  try {
    if (!dateRange.value?.[0] || !dateRange.value?.[1]) {
      console.warn('日期范围未设置')
      return
    }

    const orchardId = orchardIdMap[currentGarden.value] || 1
    const startTime = dateRange.value[0].toISOString().slice(0, 19)
    const endTime = dateRange.value[1].toISOString().slice(0, 19)
    const dataType = selectedIndicator.value as 'temperature' | 'humidity'

    console.log('获取统计数据:', {
      orchardId,
      startTime,
      endTime,
      dataType
    })

    const response = await getDailyAverageEnvironmentData({
      start_time: startTime,
      end_time: endTime,
      orchard_id: orchardId,
      data_type: dataType
    })

    if (response && response.data && Array.isArray(response.data)) {
      // 转换数据格式：record_date -> date, average_value -> value
      const chartData = response.data.map((item: any) => ({
        date: item.record_date,
        value: item.average_value
      }))
      updateChart(chartData)
    } else {
      console.warn('获取统计数据失败: 数据格式不正确', response)
      ElMessage.warning('获取统计数据失败')
    }
  } catch (error) {
    console.error('获取统计数据异常:', error)
    ElMessage.error('获取统计数据异常')
  }
}

// 更新图表数据
const updateChart = (data: Array<{ date: string; value: number }>) => {
  if (!lineChart) {
    initChart().then(() => {
      if (lineChart && data.length > 0) {
        updateChart(data)
      }
    })
    return
  }

  const dates = data.map(item => {
    const date = new Date(item.date)
    return `${date.getMonth() + 1}/${date.getDate()}`
  })
  const values = data.map(item => item.value)

  const unit = selectedIndicator.value === 'temperature' ? '°C' : '%'
  
  const option = {
    grid: {
      top: 20,
      right: 20,
      bottom: 30,
      left: 30,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dates,
      axisLine: {
        lineStyle: { color: 'rgba(127, 255, 212, 0.3)' }
      }
    },
    yAxis: {
      type: 'value',
      name: unit,
      axisLine: { show: false },
      splitLine: {
        lineStyle: { color: 'rgba(127, 255, 212, 0.1)' }
      }
    },
    series: [{
      data: values,
      type: 'line',
      smooth: true,
      lineStyle: {
        color: '#00FF7F',
        width: 3
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(84,255,159,0.3)' },
          { offset: 1, color: 'rgba(84,255,159,0)' }
        ])
      }
    }]
  }

  lineChart.setOption(option)
}

// 修改初始化函数
const initChart = () => {
  return new Promise((resolve) => {
    try {
      const container = lineChartRef.value
      if (!container?.clientWidth || !container?.clientHeight) {
        console.warn('图表容器尺寸无效:', {
          width: container?.clientWidth,
          height: container?.clientHeight
        })
        resolve(false)
        return
      }

      // 销毁已有实例
      if (lineChart) {
        lineChart.dispose()
      }

      // 创建新实例
      lineChart = echarts.init(container)
      
      // 初始化后立即获取数据
      fetchStatisticsData()
      
      resolve(true)
    } catch (error) {
      console.error('图表初始化失败:', error)
      resolve(false)
    }
  })
}

// 修改监听器，监听日期范围变化
watch(dateRange, () => {
  nextTick(() => {
    fetchStatisticsData() // 更新统计数据
  })
})

// 监听指标选择变化
watch(selectedIndicator, () => {
  nextTick(() => {
    fetchStatisticsData() // 更新统计数据
  })
})

// 监听果园变化
watch(currentGarden, () => {
  nextTick(() => {
    fetchStatisticsData() // 更新统计数据
  })
})

// 在mounted时初始化两个图表
onMounted(async () => {
  await new Promise(resolve => setTimeout(resolve, 500))
  
  try {
    // 添加全局WebSocket消息监听器
    addGlobalWebSocketListener()
    
    // 定义页面可见性变化处理函数
    const handleVisibilityChange = async () => {
      if (!document.hidden && showVideo.value) {
        // 页面变为可见且视频正在显示时，确保海康窗口显示并重新调整位置
        console.log('可视化页面变为可见，确保海康视频显示并重新调整位置')
        try {
          await updateParentWindow()
          await showWindow()
          
          // 关键：重新调整视频窗口位置到地图区域
          console.log('重新调整海康视频窗口位置到地图区域...')
          // 添加延迟确保父窗口更新完成
          await new Promise(resolve => setTimeout(resolve, 300))
          await adjustVideoToMapArea()
          console.log('海康视频窗口位置已重新调整到地图区域')
          
          console.log('可视化页面可见时海康视频已显示并定位')
        } catch (error) {
          console.error('可视化页面可见时显示海康视频失败:', error)
        }
      } else if (document.hidden && showVideo.value) {
        // 页面变为隐藏且视频正在显示时，隐藏海康窗口
        console.log('可视化页面变为隐藏，隐藏海康视频')
        try {
          await hideWindow()
          console.log('可视化页面隐藏时海康视频已隐藏')
        } catch (error) {
          console.error('可视化页面隐藏时隐藏海康视频失败:', error)
        }
      }
    }
    
    // 添加页面可见性监听，确保海康视频跟随页面状态
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    // 延迟触发父窗口更新，确保在新窗口中也能正确显示海康插件
    setTimeout(async () => {
      try {
        console.log('页面初始化完成，尝试更新海康插件父窗口绑定...')
        await updateParentWindow()
        console.log('父窗口更新完成')
      } catch (error) {
        console.error('更新父窗口失败:', error)
      }
    }, 2000) // 延迟2秒，确保页面完全加载
    
    // 先初始化地图
    await initMap3D()
    
    // 设置父窗口，只在挂载时执行一次
    if (isVisualizationPage()) {
      console.log('✅ 可视化页面已挂载，设置海康插件父窗口...');
      try {
        await setParentWindow();
        console.log('✅ 父窗口设置成功');
      } catch (error) {
        console.error('❌ 设置父窗口失败:', error);
      }
    }
    
    // 再初始化其他图表
    await initChart()
    
    // 添加统一的 resize 监听
    window.addEventListener('resize', handleResize)
    
    // 添加页面缩放监听，确保视频窗口跟随缩放
    let resizeTimeout: number
    const debouncedResize = () => {
      clearTimeout(resizeTimeout)
      resizeTimeout = setTimeout(handleResize, 100) // 100ms防抖
    }
    
    // 监听多种可能的尺寸变化事件
    window.addEventListener('resize', debouncedResize)
    window.addEventListener('orientationchange', debouncedResize)
    
    // 监听浏览器缩放
    let lastScale = window.devicePixelRatio || 1
    const checkScale = () => {
      const currentScale = window.devicePixelRatio || 1
      if (Math.abs(currentScale - lastScale) > 0.1) {
        console.log('检测到页面缩放变化:', lastScale, '->', currentScale)
        lastScale = currentScale
        handleResize()
      }
    }
    
    // 定期检查缩放变化
    const scaleCheckInterval = setInterval(checkScale, 500)
  } catch (error) {
    console.error('初始化失败:', error)
  }
})

// 在 unmounted 中清理
onUnmounted(() => {
  // 移除 resize 监听
  window.removeEventListener('resize', handleResize)
  
  // 清理其他资源
  if (lineChart) {
    lineChart.dispose()
    lineChart = null
  }
  
  if (renderer) {
    renderer.dispose()
  }
  
  if (controls) {
    controls.dispose()
  }
  
  if (adviceTimer) {
    clearInterval(adviceTimer)
  }
  
  // 移除事件监听
  if (renderer) {
    renderer.domElement.removeEventListener('pointermove', onPointerMove)
    renderer.domElement.removeEventListener('click', onPointerClick)
  }
  
  // 清理所有 GSAP 动画
  gsap.killTweensOf(camera.position)
  gsap.killTweensOf(camera.rotation)
})

// 生成模拟数据
const generateMockData = () => {
  if (!dateRange.value?.[0] || !dateRange.value?.[1]) return []
  
  const start = new Date(dateRange.value[0])
  const end = new Date(dateRange.value[1])
  const days = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(start)
    date.setDate(date.getDate() + i)
    
    let value
    switch (selectedIndicator.value) {
      case 'temperature':
        value = 25 + Math.sin(i) * 5 // 20-30度
        break
      case 'humidity':
        value = 70 + Math.cos(i) * 10 // 60-80%
        break
      case 'ph':
        value = 6.5 + Math.sin(i) * 0.5 // 6-7
        break
      case 'ec':
        value = 250 + Math.cos(i) * 20 // 230-270
        break
      case 'radiation':
        value = 800 + Math.sin(i) * 200 // 600-1000
        break
      case 'nitrogen':
        value = 40 + Math.cos(i) * 10 // 30-50
        break
      case 'phosphorus':
        value = 35 + Math.sin(i) * 5 // 30-40
        break
      case 'potassium':
        value = 25 + Math.cos(i) * 7 // 18-32
        break
      default:
        value = 50 + Math.random() * 10
    }
    
    return {
      date: date.toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' }),
      value: Number(value.toFixed(1))
    }
  })
}

// 获取单位
const getUnit = (indicator: string) => {
  const units: Record<string, string> = {
    temperature: '°C',
    humidity: '%',
    ph: '',
    ec: '',
    radiation: 'W/m²',
    nitrogen: 'mg/kg',
    phosphorus: 'mg/kg',
    potassium: 'mg/kg'
  }
  return units[indicator] || ''
}

// 修改病虫害预警数据结构
const pestWarnings = ref([
  {
    location: '果园球机一号',
    name: '褐斑病',
    image: '/path/to/image1.jpg',
    status: 'pending',
    statusText: '待处理',
    possibleDisease: '叶片褐斑病',
    strategy: '1. 及时清除病叶并集中销毁\n2. 喷施75%百菌清可湿性粉剂500倍液\n3. 加强果园通风和水分管理'
  },
  {
    location: '果园球机二号',
    name: '炭疽病',
    image: '/path/to/image2.jpg',
    status: 'done',
    statusText: '已处理',
    possibleDisease: '果实炭疽病',
    strategy: '1. 清除病果并深埋处理\n2. 喷施50%多菌灵可湿性粉剂800倍液\n3. 调整修剪方式，改善通风条件'
  },
  {
    location: '果园球机三号',
    name: '白粉病',
    image: '/path/to/image3.jpg',
    status: 'pending',
    statusText: '待处理',
    possibleDisease: '叶片白粉病',
    strategy: '1. 剪除病枝，减少病源\n2. 喷施40%硫磺悬浮剂400倍液\n3. 增施有机肥，提高植株抗性'
  }
])

// 添加病虫害检测数据获取方法
const fetchPestDetections = async () => {
  try {
    console.log('正在获取病虫害检测数据...')
    const response = await getPestDetections({})
    console.log('获取到的病虫害检测数据:', response)
    
    if (response && Array.isArray(response) && response.length > 0) {
      // 转换API返回的数据为组件需要的格式
      pestWarnings.value = response.map(item => ({
        location: item.areaName || item.plot_name || '未知位置',
        status: item.status || 'pending',
        statusText: item.status === '待处理' ? '待处理' : '已处理',
        image: item.detection_image || '/path/to/default-image.jpg',
        possibleDisease: item.pest_type || '未知病害',
        strategy: item.strategy || '暂无处理策略'
      }))
      console.log('更新后的病虫害数据:', pestWarnings.value)
    } else {
      console.log('没有获取到病虫害检测数据，使用默认数据')
    }
  } catch (error) {
    console.error('获取病虫害检测数据失败:', error)
  }
}

// 添加这一行声明
const currentIndex = ref(0);

// 修改滚动逻辑函数
const autoScroll = () => {
  if (pestWarnings.value.length === 0) return
  
  // 使用与经验建议相同的步长实现连续滚动
  currentIndex.value += 0.002
  
  // 当滚动到复制的第一个卡片时，无缝重置到真正的第一个卡片
  if (currentIndex.value >= pestWarnings.value.length) {
    currentIndex.value = 0
  }
}

let scrollTimer: number | null = null

onMounted(() => {
  // ... 其他已有的 mounted 代码 ...
  
  // 启动自动滚动
  scrollTimer = window.setInterval(() => {
    autoScroll()
  }, 50) // 使用更短的间隔实现更平滑的滚动
})

onUnmounted(() => {
  // ... 其他已有的 unmounted 代码 ...
  
  // 清除滚动定时器
  if (scrollTimer) {
    clearInterval(scrollTimer)
  }
})

// 添加停止和开始病虫害轮播的方法
const stopPestScroll = () => {
  if (scrollTimer) {
    clearInterval(scrollTimer)
    scrollTimer = null
  }
}

const startPestScroll = () => {
  if (!scrollTimer) {
    scrollTimer = window.setInterval(() => {
      autoScroll()
    }, 50) // 使用更短的间隔实现更平滑的滚动
  }
}

// 添加经验建议相关的响应式变量
const adviceList = ref<{
  title: string
  time: string
  content: string
  type?: string
}[]>([])
const adviceLoading = ref(false)
const adviceError = ref(false)
const adviceIndex = ref(0)
let adviceTimer: number | null = null

// 添加日期格式化函数
const formatDate = (date: Date): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

// 添加经验建议数据获取方法
const fetchExperienceAdvice = async () => {
  adviceLoading.value = true
  adviceError.value = false
  
  try {
    const response = await getAdviceList()
    
    if (response && response.data && response.data.length > 0) {
      // 转换API返回的数据为组件需要的格式
      adviceList.value = response.data.map(item => ({
        title: item.type || '经验建议',
        time: formatDate(new Date(item.createTime)),
        content: item.content,
        type: item.type
      }))
    } else {
      // 如果没有数据，显示提示信息
      adviceList.value = [{
        title: '暂无建议',
        time: formatDate(new Date()),
        content: '当前时间范围内没有相关建议信息'
      }]
    }
    
    adviceLoading.value = false
  } catch (error) {
    console.error('Failed to fetch experience advice:', error)
    ElMessage.error('获取经验建议数据失败')
    adviceError.value = true
    adviceLoading.value = false
    
    // 出错时显示错误提示
    adviceList.value = [{
      title: '数据加载失败',
      time: formatDate(new Date()),
      content: '获取经验建议数据失败，请检查网络连接或联系技术支持'
    }]
  }
}

// 修改经验建议滚动逻辑
const scrollAdvice = () => {
  if (adviceList.value.length === 0) return
  // 使用小数递增实现连续滚动
  adviceIndex.value += 0.002
  
  // 当滚动到复制的第一个建议位置时，无缝重置到真正的第一个建议位置
  // 这样就实现了无缝循环滚动效果
  if (adviceIndex.value >= adviceList.value.length) {
    adviceIndex.value = 0
  }
}

// 添加停止和开始滚动的方法
const stopAdviceScroll = () => {
  if (adviceTimer) {
    clearInterval(adviceTimer)
    adviceTimer = null
  }
}

const startAdviceScroll = () => {
  if (!adviceTimer) {
    adviceTimer = window.setInterval(() => {
      scrollAdvice()
    }, 50) // 使用更短的间隔实现更平滑的滚动
  }
}

// 修改组件挂载时获取数据的逻辑
onMounted(() => {
  // ... existing code ...
  fetchPestDetections() // 添加病虫害检测数据获取
  fetchExperienceAdvice() // 添加经验建议数据获取
  startAdviceScroll()
})

// 监听日期范围变化，更新经验建议数据
watch(dateRange, () => {
  fetchExperienceAdvice()
}, { deep: true })

// 在果园选择变化时重新获取数据
watch(currentGarden, () => {
  // 可根据需要添加果园特定的病虫害检测筛选
  fetchPestDetections()
  // 可根据需要添加果园特定的经验建议筛选
  fetchExperienceAdvice()
})

// 在组件卸载时清理定时器
onUnmounted(() => {
  stopAdviceScroll()
})

// 获取初始成熟度数据的异步函数
const getInitialMaturityData = async () => {
  const orchardId = orchardIdMap[currentGarden.value]
  console.log('🔍 获取初始成熟度数据，当前果园:', currentGarden.value, '果园ID:', orchardId)
  
  if (!orchardId) {
    console.warn('⚠️ 果园ID不存在，返回空数组')
    return []
  }
  
  try {
    console.log('📡 正在调用API获取初始数据: /maturity-predictions?orchard_id=' + orchardId)
    const predictions = await getMaturityPredictions(orchardId)
    console.log('✅ 初始API调用成功，返回数据:', predictions)
    
    if (predictions && predictions.length > 0) {
      const result = predictions.map(item => ({
        name: item.area_name,
        maturity: item.maturity,
        days: item.days_to_maturity,
        maturityClass: getMaturityClass(item.maturity),
        progressColor: getProgressColor(item.maturity)
      }))
      console.log('✅ 初始成熟度数据处理完成:', result)
      return result
    } else {
      console.warn('⚠️ 初始API返回数据为空')
      return []
    }
  } catch (error) {
    console.error('❌ 获取初始成熟度预测数据失败:', error)
    return []
  }
}

// 添加成熟度数据 - 直接调用API获取修文数据
const maturityData = ref<{
  name: string
  maturity: number
  days: number
  maturityClass: string
  progressColor: string
}[]>([])

// 立即获取初始数据
getInitialMaturityData().then(data => {
  maturityData.value = data
  console.log('🎯 maturityData初始化完成:', maturityData.value)
})

// 立即获取统计数据
fetchStatisticsData().then(() => {
  console.log('🎯 统计数据初始化完成')
}).catch(error => {
  console.error('❌ 统计数据初始化失败:', error)
})

// 合并处理窗口大小变化的函数
const handleResize = async () => {
  // 处理折线图的 resize
  if (lineChart) {
    lineChart.resize()
  }
  
  // 处理 Three.js 场景的 resize
  if (map3dRef.value && camera && renderer) {
    camera.aspect = map3dRef.value.clientWidth / map3dRef.value.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(map3dRef.value.clientWidth, map3dRef.value.clientHeight)
  }
  
  // 如果视频正在显示，实时更新海康视频窗口位置和大小以保持相对位置
  if (showVideo.value && map3dRef.value) {
    try {
      console.log('检测到页面尺寸变化，重新调整海康视频窗口位置...')
      const mapRect = map3dRef.value.getBoundingClientRect()
      console.log('新的地图容器位置:', mapRect)
      
      const newGeometry = {
        x: Math.round(mapRect.left + window.scrollX),
        y: Math.round(mapRect.top + window.scrollY + 40), // 向下偏移40像素
        width: Math.round(mapRect.width),
        height: Math.round(mapRect.height - 40) // 相应减少高度以保持在容器内
      }
      
      console.log('新的视频窗口几何位置:', newGeometry)
      
      await setWindowGeometry(newGeometry)
      console.log('海康视频窗口位置已更新，保持相对位置不变')
    } catch (error) {
      console.error('更新海康视频窗口位置失败:', error)
    }
  }
}

// 添加标签相关的 ref
const tooltipRef = ref<HTMLDivElement>()

// ... existing code ...
interface LandmarkInfo {
  title: string
  info: string
  deviceId: string
  channelId: string
  resourceId: string
  token: string
}

interface LandmarkInfoMap {
  [key: string]: LandmarkInfo
}

const landmarkInfo: LandmarkInfoMap = {
  'landmark-guiyang-1': {
    title: '修文猕猴桃园',
    info: '贵州省贵阳市修文县扎佐镇',
    deviceId: 'FY2751283',
    channelId: '1',
    resourceId: 'FY2751283_1',
    token: 'tk.BARERTAxCUs5NDQyNTM4MQExBXZpZGVvASoAAAP0gGfc3pYAAAAAAAAAACxXVUVySmVEbG5pYXl1bnU3N2h4dHJVNzhSSnZxOERWbVFJVXZYd3FtSHpFPR4QMGiAjU-NQiOed6-UqHQXHQMvKiokAAA_'
  },
  'landmark-guiyang-2': {
    title: '贵大农场',
    info: '贵州省贵阳市花溪区贵州大学',
    deviceId: 'FY2751224',
    channelId: '1',
    resourceId: 'FY2751224_1',
    token: 'tk.BARERTAxCUs5NDQyNTM4MQExBXZpZGVvASoAAAP0gGfc3pYAAAAAAAAAACxXVUVySmVEbG5pYXl1bnU3N2h4dHJVNzhSSnZxOERWbVFJVXZYd3FtSHpFPR4QMGiAjU-NQiOed6-UqHQXHQMvKiokAAA_'
  },
  'landmark-anshun': {
    title: '安顺果蔬大棚',
    info: '贵州省安顺市西秀区',
    deviceId: 'FY2751236',
    channelId: '1',
    resourceId: 'FY2751236_1',
    token: 'tk.BARERTAxCUs5NDQyNTM4MQExBXZpZGVvASoAAAP0gGfc3pYAAAAAAAAAACxXVUVySmVEbG5pYXl1bnU3N2h4dHJVNzhSSnZxOERWbVFJVXZYd3FtSHpFPR4QMGiAjU-NQiOed6-UqHQXHQMvKiokAAA_'
  }
}
// ... existing code ...

// 添加显示标签的函数
const showTooltip = (event: MouseEvent, info: { title: string, info: string }) => {
  if (!tooltipRef.value) return
  
  tooltipRef.value.style.display = 'block'
  tooltipRef.value.style.left = `${event.clientX + 10}px`
  tooltipRef.value.style.top = `${event.clientY + 10}px`
  
  const titleEl = tooltipRef.value.querySelector('.tooltip-title')
  const infoEl = tooltipRef.value.querySelector('.tooltip-info')
  
  if (titleEl) titleEl.textContent = info.title
  if (infoEl) infoEl.textContent = info.info
}

// 添加隐藏标签的函数
const hideTooltip = () => {
  if (!tooltipRef.value) return
  tooltipRef.value.style.display = 'none'
}

// 假设在地图初始化部分的代码
const landmarks: LandmarkMap = {
  'landmark-guiyang-1': {
    title: '修文猕猴桃园',
    info: '位于贵阳市修文县，主要种植猕猴桃'
  },
  'landmark-guiyang-2': {
    title: '贵大农场',
    info: '位于贵阳市花溪区，主要种植猕猴桃'
  },
  'landmark-anshun': {
    title: '安顺果蔬大棚',
    info: '位于安顺市，主要种植蔬菜和水果'
  }
}

// 如果有相关的提示框或标签，也需要更新
const createTooltip = (landmark) => {
  const tooltip = document.createElement('div')
  tooltip.className = 'landmark-tooltip'
  tooltip.innerHTML = `
    <h3 class="tooltip-title">${landmark.name}</h3>
    <div class="tooltip-info">${landmark.info}</div>
  `
  return tooltip
}

// 添加各个地标的详细数据
const gardensData = {
  '修文猕猴桃园': {
    indicators: {
      temperature: 25.5,
      humidity: 68,
      soilMoisture: 42,
      illumination: 6500,
      co2: 450,
      windSpeed: 2.3
    },
    pestWarnings: [
      {
        type: '病害预警',
        name: '软腐病',
        location: '3号地块',
        level: '中度',
        time: '2024-03-07 10:30'
      },
      {
        type: '虫害预警',
        name: '红蜘蛛',
        location: '5号地块',
        level: '轻度',
        time: '2024-03-07 09:15'
      }
    ],
    advice: [
      {
        title: '水肥管理建议',
        time: '2024-03-07 15:00',
        content: '修文园区土壤偏干，建议增加灌溉频次，每次灌溉用水量8-10吨/亩。同时补充钾肥20kg/亩。'
      },
      {
        title: '病虫害防治建议',
        time: '2024-03-07 14:30',
        content: '发现软腐病早期症状，建议使用50%多菌灵可湿性粉剂1000倍液喷施，7天后复查。'
      }
    ],
    production: [
      {
        name: '1号地块',
        maturity: 85,
        days: 5,
        maturityClass: 'high',
        progressColor: 'linear-gradient(90deg, #52c41a, #95de64)'
      },
      {
        name: '2号地块',
        maturity: 75,
        days: 8,
        maturityClass: 'high',
        progressColor: 'linear-gradient(90deg, #52c41a, #95de64)'
      }
    ]
  },
  '贵大猕猴桃园': {
    indicators: {
      temperature: 24.8,
      humidity: 72,
      soilMoisture: 45,
      illumination: 6200,
      co2: 430,
      windSpeed: 1.8
    },
    pestWarnings: [
      {
        type: '病害预警',
        name: '炭疽病',
        location: '2号地块',
        level: '轻度',
        time: '2024-03-07 11:20'
      }
    ],
    advice: [
      {
        title: '整形修剪建议',
        time: '2024-03-07 15:30',
        content: '贵大园区藤蔓生长旺盛，建议对2、3号地块进行及时修剪，保持通风透光。'
      },
      {
        title: '授粉管理建议',
        time: '2024-03-07 14:00',
        content: '花期即将来临，建议提前准备授粉工具，确保授粉质量。'
      }
    ],
    production: [
      {
        name: '3号地块',
        maturity: 65,
        days: 12,
        maturityClass: 'medium',
        progressColor: 'linear-gradient(90deg, #4FD8FF, #87e8de)'
      },
      {
        name: '4号地块',
        maturity: 55,
        days: 15,
        maturityClass: 'medium',
        progressColor: 'linear-gradient(90deg, #4FD8FF, #87e8de)'
      }
    ]
  },
  '安顺果蔬大棚': {
    indicators: {
      temperature: 26.2,
      humidity: 75,
      soilMoisture: 48,
      illumination: 5800,
      co2: 480,
      windSpeed: 0.5
    },
    pestWarnings: [
      {
        type: '环境预警',
        name: '湿度过高',
        location: '1号大棚',
        level: '中度',
        time: '2024-03-07 12:00'
      }
    ],
    advice: [
      {
        title: '环境调控建议',
        time: '2024-03-07 13:30',
        content: '大棚内湿度偏高，建议适当开启通风设备，增加通风频次，预防病害发生。'
      },
      {
        title: '温度管理建议',
        time: '2024-03-07 12:00',
        content: '预计明日气温升高，建议提前调整大棚遮阳系统，避免温度过高。'
      }
    ],
    production: [
      {
        name: '5号地块',
        maturity: 45,
        days: 20,
        maturityClass: 'low',
        progressColor: 'linear-gradient(90deg, #FF9800, #FFB74D)'
      },
      {
        name: '6号地块',
        maturity: 35,
        days: 25,
        maturityClass: 'low',
        progressColor: 'linear-gradient(90deg, #FF9800, #FFB74D)'
      }
    ]
  }
}

// 修改监控数据相关的响应式变量
const monitoringData = ref({
  environment_temperature: 0,
  relative_humidity: 0,
  wind_speed: 0,
  air_pressure: 0,
  precipitation: 0,
  co2_content: 0,
  wind_direction: '',
  weather_condition: ''
})

// 修改获取最新监控数据的方法
const fetchLatestMonitoring = async (orchardId: number) => {
  try {
    console.log('开始获取监控数据，果园ID:', orchardId)
    const response = await getLatestMonitoring(orchardId)
    console.log('监控数据API响应原始数据:', response)
    
    if (!response) {
      console.warn('监控数据API返回为空')
      return
    }

    // 从 latestFastEnvironment 中获取数据
    const environmentData = response.latestFastEnvironment || {}
    
    monitoringData.value = {
      environment_temperature: Number(environmentData.environment_temperature) || 0,
      relative_humidity: Number(environmentData.relative_humidity) || 0,
      wind_speed: Number(environmentData.wind_speed) || 0,
      air_pressure: Number(environmentData.air_pressure) || 0,
      precipitation: Number(environmentData.precipitation) || 0,
      co2_content: Number(environmentData.co2_content) || 0,
      wind_direction: environmentData.wind_direction ? `${environmentData.wind_direction}°` : '未知',
      weather_condition: environmentData.weather_condition || '未知'
    }
    
    console.log('转换后的监控数据:', monitoringData.value)
  } catch (error) {
    console.error('获取监控数据失败:', error)
    ElMessage.error('获取监控数据失败，请检查网络连接或联系管理员')
  }
}

// 修改显示数据的计算属性
const currentIndicators = computed(() => ({
  temperature: monitoringData.value.environment_temperature,
  humidity: monitoringData.value.relative_humidity,
  windSpeed: monitoringData.value.wind_speed,
  airPressure: monitoringData.value.air_pressure,
  precipitation: monitoringData.value.precipitation,
  co2: monitoringData.value.co2_content
}))

// 在组件挂载时获取默认果园的数据
onMounted(() => {
  // 获取默认果园（修文猕猴桃园）的监控数据
  fetchLatestMonitoring(1)
})

// 添加视频相关的ref

// 修改视频源映射
const videoSources = {
  '修文猕猴桃园': {
    url: '/test-videos/test1.mp4',  // 使用测试视频
    title: '修文猕猴桃园实时监控'
  },
  '贵大农场': {
    url: '/test-videos/test2.mp4',
    title: '贵大农场实时监控'
  },
  '安顺果蔬大棚': {
    url: '/test-videos/test3.mp4',
    title: '安顺果蔬大棚实时监控'
  }
}

// 修改点击事件处理函数
const onPointerClick = (event: MouseEvent) => {
  if (!map3dRef.value) return

  const rect = map3dRef.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(new THREE.Vector2(x, y), camera)
  const intersects = raycaster.intersectObjects(mapGroup.children, true)

  for (const intersect of intersects) {
    let obj: THREE.Object3D | null = intersect.object
    while (obj && !obj.userData.landmarkId) {
      obj = obj.parent
    }
    
    if (obj && obj.userData.landmarkId) {
      const info = landmarkInfo[obj.userData.landmarkId]
    if (info) {
        const videoInfo = videoSources[info.title]
        if (videoInfo) {
          // 使用handleVideoDisplay函数来处理视频显示
          handleVideoDisplay(obj)
        }
        break
      }
    }
  }
}

// 修改返回地图的方法
const backToMap = async () => {
  console.log('开始返回地图操作...')
  
  // 首先立即隐藏视频覆盖层，确保用户能看到地图
  showVideo.value = false
  console.log('视频覆盖层已隐藏')
  
  // 确保tooltip被隐藏
  if (tooltipRef.value) {
    tooltipRef.value.style.display = 'none'
  }
  
  // 清理resize监听器
  if (window.currentVideoResizeHandler) {
    console.log('清理视频窗口resize监听器...')
    try {
      window.removeEventListener('resize', window.currentVideoResizeHandler)
      window.currentVideoResizeHandler = null
    } catch (error) {
      console.warn('清理resize监听器失败:', error)
    }
  }
  
  // 尝试隐藏海康视频窗口（如果海康初始化失败，这里可能会报错，但不影响返回功能）
  try {
    console.log('尝试隐藏海康视频窗口...')
    await Promise.race([
      hideWindow(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('隐藏窗口超时')), 3000))
    ])
    console.log('海康视频窗口已隐藏')
  } catch (error) {
    console.warn('隐藏海康视频窗口失败（可能海康未初始化）:', error)
    // 不阻塞返回流程
  }
  
  // 尝试断开海康连接（如果海康初始化失败，这里可能会报错，但不影响返回功能）
  try {
    console.log('尝试断开海康连接...')
    await Promise.race([
      disconnect(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('断开连接超时')), 3000))
    ])
    console.log('海康连接已断开')
  } catch (error) {
    console.warn('断开海康连接失败（可能海康未初始化）:', error)
    // 不阻塞返回流程
  }
  
  console.log('返回地图操作完成')
}

// 修改点击地标后显示视频的函数
const handleVideoDisplay = async (obj: any) => {
  // 首先检查是否在正确的页面
  if (!isVisualizationPage()) {
    console.log('当前不在可视化页面，无法显示视频');
    ElMessage.warning('请在可视化大屏页面中操作');
    return;
  }

  if (obj && obj.userData && obj.userData.landmarkId) {
    const info = landmarkInfo[obj.userData.landmarkId]
    if (info) {
      try {
        console.log('开始处理视频显示，地标信息:', {
          title: info.title,
          deviceId: info.deviceId,
          channelId: info.channelId,
          resourceId: info.resourceId
        })

        // 显示视频覆盖层
        showVideo.value = true
        currentVideo.value = {
          title: info.title + ' - 实时监控',
          channelId: info.channelId,
          resourceId: info.resourceId
        }

        console.log('等待DOM更新...')
        await nextTick()

        // 1. 重新初始化对应设备的海康SDK
        console.log('切换设备，重新初始化SDK，目标设备:', info.deviceId)
        
        // 先断开当前连接并重置SDK状态
        try {
          await disconnect()
          resetSDKState() // 重置SDK状态
        } catch (error) {
          console.log('断开连接时出错（可能之前已断开）:', error)
          resetSDKState() // 即使断开失败也要重置状态
        }
        
        // 重新初始化对应设备的SDK，并且不隐藏窗口
        const initResult = await initVideoSDK(info.deviceId, false)
        if (!initResult) {
          throw new Error('重新初始化SDK失败')
        }

        // 开始实时预览
        console.log('开始实时预览...')
        const previewResult = await startPreview({
          type: 1,
          deviceSerial: info.deviceId,
          channelNo: parseInt(info.channelId)
        })
        if (!previewResult) {
          throw new Error('开启实时预览失败')
        }
        console.log('实时预览已开启')

        // 关键：取消窗口的"总在最前"属性，防止它覆盖其他应用
        console.log('取消视频窗口的"总在最前"属性...');
        await setWindowAlwaysOnTop(false);

        // 添加短暂延迟，确保插件有足够时间响应状态变化
        await new Promise(resolve => setTimeout(resolve, 200));
        
        console.log('海康SDK已重新初始化，开始显示视频...')

        // 2. 使用优化的嵌入式视频显示
        if (map3dRef.value) {
          try {
            console.log('开始使用优化的视频显示流程...')
            
            // 使用优化的嵌入式视频显示函数
            const displayResult = await optimizedEmbeddedVideoDisplay(
              map3dRef.value,
              info.deviceId,
              parseInt(info.channelId)
            )
            
            if (!displayResult) {
              throw new Error('优化的视频显示失败')
            }
            
            console.log('优化的视频显示成功')

            // 添加窗口大小变化监听，实时调整视频窗口位置
            const resizeHandler = () => {
              const newMapRect = map3dRef.value?.getBoundingClientRect()
              if (newMapRect) {
                const videoHeaderHeight = 50 // 保持与优化函数一致
                const newGeometry = {
                  x: Math.round(newMapRect.left + window.scrollX),
                  y: Math.round(newMapRect.top + window.scrollY + videoHeaderHeight),
                  width: Math.round(newMapRect.width),
                  height: Math.round(newMapRect.height - videoHeaderHeight)
                }
                setWindowGeometry(newGeometry)
            }
            }
            
            // 添加监听器
            window.addEventListener('resize', resizeHandler)
            
            // 存储清理函数以便后续清理
            window.currentVideoResizeHandler = resizeHandler

          } catch (error) {
            console.error('优化视频显示过程中出错:', error)
            ElMessage.error('视频显示失败')
          }
        } else {
          console.error('未找到地图容器元素')
          ElMessage.error('地图容器未就绪')
        }
      } catch (error) {
        console.error('处理视频显示时出错:', error)
        ElMessage.error('视频显示失败')
      }
    } else {
      console.error('未找到对应的地标信息')
      ElMessage.error('未找到视频信息')
    }
  }
}

// 添加视频错误处理函数
const handleVideoError = (error: Event) => {
  console.error('视频加载失败:', error)
  ElMessage.error({
    message: '视频加载失败，请检查视频文件是否存在',
    type: 'error'
  })
}

// 在 script setup 中添加动画循环函数
const animate = () => {
  if (stopRendering) {
    return
  }
  requestAnimationFrame(animate)
  controls.update()
  
  // 更新装饰元素的动画
  if (points) {
    points.userData.update(Date.now() * 0.001)
  }
  if (circles) {
    circles.userData.update(Date.now() * 0.001)
  }
  
  // 渲染场景
  renderer.render(scene, camera)
}

// 在 script 部分修改折线图配置
const updateLineChart = () => {
  const option = {
    // ... 其他配置保持不变
    series: [{
      type: 'line',
      data: chartData,
      smooth: true,
      color: '#51FF29',  // 修改为更亮的绿色
      lineStyle: {
        color: '#51FF29',  // 更亮的绿色
        width: 2
      },
      itemStyle: {
        color: '#51FF29'  // 数据点颜色也改为更亮的绿色
      },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          {
            offset: 0,
            color: 'rgba(81, 255, 41, 0.3)'  // 更亮的绿色渐变开始
          },
          {
            offset: 1,
            color: 'rgba(81, 255, 41, 0.1)'  // 更亮的绿色渐变结束
          }
        ])
      }
    }]
  }
  
  lineChart?.setOption(option)
}

// 在重新创建地图前添加这个函数
const updateMaterials = (object) => {
  if (!object) return; // 添加检查，确保对象存在
  
  if (object.material) {
    // 更新网格对象的材质
    if (object.material.color) {
      if (object.userData.isMainSurface) {
        object.material.color.setHex(0x0c4d35);  // 主表面绿色
        object.material.emissive.setHex(0x004422);  // 发光颜色
        object.material.specular.setHex(0x33ff99);  // 高光颜色
      } else if (object.userData.isSideSurface) {
        object.material.color.setHex(0x0a3d2a);  // 侧面颜色
        object.material.emissive.setHex(0x003311);  // 发光颜色
      }
    }
    object.material.needsUpdate = true;
  }
  
  // 递归处理子对象
  if (object.children) {
    object.children.forEach(child => updateMaterials(child));
  }
}

// 添加变量用于存储原始地图和相关组件
let originalMapGroup: THREE.Group | null = null;
let originalPoints: THREE.Group | null = null;
let originalCircles: THREE.Group | null = null;
let originalGridHelper: THREE.GridHelper | null = null;
let originalAmbientLight: THREE.AmbientLight | null = null;
let originalDirectionalLight: THREE.DirectionalLight | null = null;

// 保存初始地图状态
let initialMapState = {
  mapData: null,  // 用于保存初始GeoJSON数据
  loaded: false   // 标记是否已保存初始状态
};

// 初始化时创建主场景并保存备份
const initMap = async () => {
  // 创建场景
  scene = new THREE.Scene();
  
  // 其他初始化代码...
  
  // 保存初始GeoJSON数据
  try {
    const response = await fetch('/guizhou.json');
    initialMapState.mapData = await response.json();
    initialMapState.loaded = true;
    console.log('初始地图数据保存成功');
  } catch (error) {
    console.error('无法保存初始地图数据:', error);
  }
}

// 完全替换重置地图函数
const resetMap = async () => {
  // 停止当前渲染循环
  stopRendering = true;
  
  // 完全重置场景
  if (initialMapState.loaded && initialMapState.mapData) {
    // 清除当前场景
    scene.clear();
    
    // 重建相机
    camera = new THREE.PerspectiveCamera(60, map3dRef.value?.clientWidth / map3dRef.value?.clientHeight, 0.1, 1000);
    camera.position.set(-0.2, -0.5, 1.2);
    camera.lookAt(0, 0, 0);
    
    // 重新创建光照
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    const directionalLight = new THREE.DirectionalLight(0x33ff99, 1.5);
    directionalLight.position.set(5, 5, 5);
    scene.add(ambientLight);
    scene.add(directionalLight);
    
    // 重新创建地图组和装饰元素
    mapGroup = new THREE.Group();
    createMapGeometry(initialMapState.mapData);
    
    points = meshPoint();
    circles = circleUf();
    gridHelper = new THREE.GridHelper(30, 30, 0x333333, 0x222222);
    gridHelper.position.set(0, 0, -1);
    
    // 添加所有元素到场景
    scene.add(mapGroup);
    scene.add(points);
    scene.add(circles);
    scene.add(gridHelper);
    
    // 重置控制器
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.1;
    controls.minDistance = 1.0;
    controls.maxDistance = 10;
    controls.maxPolarAngle = Math.PI / 2 - 0.1;
    controls.update();
    } else {
    console.error('无法重置地图，初始数据未保存');
  }
  
  // 重启渲染循环
  stopRendering = false;
  animate();
  
  // 隐藏提示框
  if (tooltipRef.value) {
    tooltipRef.value.style.display = 'none';
  }
}

// 删除不需要的函数
// 修改初始化代码，添加名称以便后续查找
const initThreeJS = () => {
  // ... 现有代码 ...
  
  // 为主要对象添加名称，方便在克隆后查找
  mapGroup.name = 'mapGroup';
  points.name = 'points';
  circles.name = 'circles';
  gridHelper.name = 'gridHelper';
  
  // ... 现有代码 ...
}

// 创建地标
const createLandmarks = () => {
  const landmarkPositions = {
    'landmark-guiyang-1': { x: 0.38, y: 0.42, z: 0.5, title: '修文猕猴桃园' },
    'landmark-guiyang-2': { x: 0.44, y: 0.32, z: 0.5, title: '贵大农场' },
    'landmark-anshun': { x: 0.15, y: 0.13, z: 0.5, title: '安顺果蔬大棚' }
  }

  Object.entries(landmarkPositions).forEach(([id, position]) => {
    // 创建基座
    const baseGeometry = new THREE.CylinderGeometry(0.008, 0.012, 0.01, 16)
    const baseMaterial = new THREE.MeshPhongMaterial({ 
      color: 0xFFCB3F, // 将蓝色改为金黄色
      transparent: true,
      opacity: 0.7,
      emissive: 0x4FD8FF,
      emissiveIntensity: 0.5
    })
    const base = new THREE.Mesh(baseGeometry, baseMaterial)
    base.position.set(position.x, position.y, position.z)
    base.userData.landmarkId = id
    base.userData.title = position.title
    mapGroup.add(base)

    // 创建立柱
    const pillarGeometry = new THREE.CylinderGeometry(0.004, 0.004, 0.13, 16)
    const pillarMaterial = new THREE.MeshPhongMaterial({ 
      color: 0xFFCB3F, // 将蓝色改为金黄色
      transparent: true,
      opacity: 0.6,
      emissive: 0x4FD8FF,
      emissiveIntensity: 0.2
    })
    const pillar = new THREE.Mesh(pillarGeometry, pillarMaterial)
    pillar.position.set(position.x, position.y, position.z + 0.07)
    mapGroup.add(pillar)

    // 创建顶部光点
    const sphereGeometry = new THREE.SphereGeometry(0.01, 16, 16)
    const sphereMaterial = new THREE.MeshPhongMaterial({ 
      color: 0xFFCB3F, // 将蓝色改为金黄色
      emissive: 0x4FD8FF,
      emissiveIntensity: 1
    })
    const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial)
    sphere.position.set(position.x, position.y, position.z + 0.1)
    mapGroup.add(sphere)
  })
}

// 添加类型定义
interface LandmarkData {
  title: string
  info: string
}

interface LandmarkMap {
  [key: string]: LandmarkData
}

// 修改函数参数类型
const handleFeatureClick = (feature: Feature, coord: [number, number]) => {
  // ... existing code ...
}

const handleFeatureHover = (feature: Feature, coord: [number, number]) => {
  // ... existing code ...
}

const calculateCenter = (features: Feature[], coord: [number, number], sum: number) => {
  // ... existing code ...
}

// 新增：获取土壤和环境数据并更新soilStats
async function fetchSoilStats(orchardId) {
  try {
    const response = await getLatestMonitoring(orchardId)
    console.log('API Response:', response) // 添加调试日志
    
    if (response) {
      // 计算百分比辅助函数（可根据实际业务调整）
      const percent = (val, max = 100) => Math.min(100, Math.round((val / max) * 100))
      
      // 直接从response中获取数据，不需要.data
      const { latestFastSoil, latestSlowSoil, latestFastEnvironment } = response
      console.log('Extracted Data:', { latestFastSoil, latestSlowSoil, latestFastEnvironment }) // 添加调试日志
      
      // 更新土壤数据展示
      soilStats.value = [
        { label: '温度', value: latestFastSoil?.soil_temperature?.toFixed(1) || '', unit: '℃', percentage: percent(latestFastSoil?.soil_temperature || 0, 40), color: '#4FD8FF' },
        { label: '湿度', value: latestFastSoil?.soil_moisture?.toFixed(1) || '', unit: '%', percentage: percent(latestFastSoil?.soil_moisture || 0, 100), color: '#4FD8FF' },
        { label: 'PH', value: latestSlowSoil?.PH?.toFixed(2) || '', unit: '', percentage: percent(latestSlowSoil?.PH || 0, 14), color: '#4FD8FF' },
        { label: '土壤EC', value: latestFastSoil?.EC?.toFixed(2) || '', unit: 'mS/cm', percentage: percent(latestFastSoil?.EC || 0, 20000), color: '#4FD8FF' },
        { label: '总辐射', value: latestFastEnvironment?.total_solar_radiation?.toFixed(1) || '', unit: 'W/m²', percentage: percent(latestFastEnvironment?.total_solar_radiation || 0, 2000), color: '#4FD8FF' },
        { label: '氮含量', value: latestSlowSoil?.nitrogen_content?.toFixed(1) || '', unit: 'mg/kg', percentage: percent(latestSlowSoil?.nitrogen_content || 0, 100), color: '#4FD8FF' },
        { label: '磷含量', value: latestSlowSoil?.phosphorus_content?.toFixed(1) || '', unit: 'mg/kg', percentage: percent(latestSlowSoil?.phosphorus_content || 0, 100), color: '#4FD8FF' },
        { label: '钾含量', value: latestSlowSoil?.potassium_content?.toFixed(1) || '', unit: 'mg/kg', percentage: percent(latestSlowSoil?.potassium_content || 0, 100), color: '#4FD8FF' }
      ]
      console.log('Updated soilStats:', soilStats.value) // 添加调试日志
    }
  } catch (e) {
    console.error('获取土壤数据失败', e)
  }
}

// 页面挂载时拉取一次土壤数据
onMounted(() => {
  fetchSoilStats(orchardIdMap[currentGarden.value])
})

// 添加监听器
watch(soilStats, (newVal) => {
  console.log('soilStats changed:', newVal)
}, { deep: true })

// 添加currentGarden的监听器
watch(currentGarden, (newVal) => {
  console.log('currentGarden changed to:', newVal)
  console.log('Fetching data for orchardId:', orchardIdMap[newVal])
  fetchSoilStats(orchardIdMap[newVal])
})

// 添加产量预估数据的接口
interface YieldSummary {
  total_yield: number
  total_value: number
}

// 添加产量预估数据的响应式变量
const yieldSummary = ref<YieldSummary>({
  total_yield: 0,
  total_value: 0
})

// 获取产量预估数据的方法
const fetchYieldSummary = async (orchardId: number) => {
  try {
    console.log('调用fetchYieldSummary，orchardId:', orchardId)
    const response = await getYieldSummary(orchardId)
    console.log('获取到产量预估数据:', response)
    if (response) {
      yieldSummary.value = {
        total_yield: response.total_yield || 0,
        total_value: response.total_value || 0
      }
    }
  } catch (error) {
    console.error('获取产量预估数据失败:', error)
    // 添加用户提示
    ElMessage.error('获取产量预估数据失败')
  }
}

// 修改场景点击事件处理函数
const onSceneClick = (event: MouseEvent) => {
  if (!map3dRef.value) return

  const rect = map3dRef.value.getBoundingClientRect()
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  const y = -((event.clientY - rect.top) / rect.height) * 2 + 1

  raycaster.setFromCamera(new THREE.Vector2(x, y), camera)
  const intersects = raycaster.intersectObjects(mapGroup.children, true)
  
  for (const intersect of intersects) {
    let obj = intersect.object
    while (obj && !obj.userData.landmarkId) {
      obj = obj.parent
    }
    
    if (obj && obj.userData.landmarkId) {
      const info = landmarkInfo[obj.userData.landmarkId]
      if (info) {
        console.log('地标被点击，ID:', obj.userData.landmarkId, '标题:', info.title)
        handleLandmarkClick(obj.userData.landmarkId)
        break
      }
    }
  }
}

// 修改地标点击处理函数
const handleLandmarkClick = async (landmarkId: string) => {
  const info = landmarkInfo[landmarkId]
  if (!info) {
    console.error('未找到地标信息:', landmarkId)
    return
  }

  console.log('处理地标点击:', info.title)
  currentGarden.value = info.title
  const orchardId = orchardIdMap[info.title]
  console.log('果园ID映射:', orchardIdMap)
  console.log('果园名称:', info.title)
  console.log('果园ID:', orchardId)

  if (orchardId) {
    try {
      // 更新成熟度数据
      await updateMaturityData()
      // 更新产量数据
      await fetchYieldSummary(orchardId)
      // 更新土壤数据
      await fetchSoilStats(orchardId)
      // 更新监控数据
      await fetchLatestMonitoring(orchardId)
    } catch (error) {
      console.error('更新数据失败:', error)
      ElMessage.error('获取果园数据失败')
    }
  } else {
    console.error('未找到对应的果园ID:', info.title)
    ElMessage.warning('无法获取果园数据')
  }
}

// 在mounted时获取初始数据
onMounted(async () => {
  const initialOrchardId = orchardIdMap[currentGarden.value]
  if (initialOrchardId) {
    console.log('页面加载时获取初始数据，果园ID:', initialOrchardId)
    await fetchYieldSummary(initialOrchardId)
  }
  
  // 添加点击事件监听
  if (map3dRef.value) {
    map3dRef.value.addEventListener('click', onSceneClick)
  }
})

// 监听currentGarden的变化
watch(currentGarden, async (newGarden) => {
  const orchardId = orchardIdMap[newGarden]
  if (orchardId) {
    console.log('果园切换，新的果园ID:', orchardId)
    await fetchYieldSummary(orchardId)
  }
})

// 在组件卸载时移除事件监听
onUnmounted(() => {
  if (map3dRef.value) {
    map3dRef.value.removeEventListener('click', onSceneClick)
  }
})

// 更新成熟度数据
const updateMaturityData = async () => {
  const orchardId = orchardIdMap[currentGarden.value]
  console.log('🔍 开始获取成熟度数据，当前果园:', currentGarden.value, '果园ID:', orchardId)
  
  if (!orchardId) {
    console.warn('⚠️ 果园ID不存在，无法获取成熟度数据')
    return
  }
  
  try {
    console.log('📡 正在调用API: /maturity-predictions?orchard_id=' + orchardId)
    const predictions = await getMaturityPredictions(orchardId)
    console.log('✅ API调用成功，返回数据:', predictions)
    
    if (predictions && predictions.length > 0) {
      maturityData.value = predictions.map(item => ({
        name: item.area_name,
        maturity: item.maturity,
        days: item.days_to_maturity,
        maturityClass: getMaturityClass(item.maturity),
        progressColor: getProgressColor(item.maturity)
      }))
      console.log('✅ 成熟度数据更新成功:', maturityData.value)
    } else {
      console.warn('⚠️ API返回数据为空，保持使用默认数据')
      console.log('📋 当前显示的默认数据:', maturityData.value)
    }
  } catch (error) {
    console.error('❌ 获取成熟度预测数据失败:', error)
    console.error('❌ 错误详情:', error.message || error)
    // 发生错误时保持当前数据（通常是默认数据）
    console.log('🔄 保持当前数据不变:', maturityData.value)
    console.log('💡 提示：如果当前数据为空，请检查maturityData的初始化')
  }
}

// 监听果园变化时更新成熟度数据
watch(currentGarden, async () => {
  await updateMaturityData()
})

// 在组件挂载时获取初始数据并初始化视频防护
onMounted(async () => {
  try {
    console.log('🟢 可视化组件开始挂载...')
    console.log('🔍 当前果园设置:', currentGarden.value)
    console.log('🔍 果园ID映射:', orchardIdMap)
    
    // 严格检查页面类型
    if (isVisualizationPage()) {
      console.log('✅ 确认为可视化页面，初始化海康SDK...')
      await initVideoSDK()
      
      // 添加全面的页面监听器
      document.addEventListener('visibilitychange', handleVisibilityChange)
      window.addEventListener('hashchange', handleRouteChange)
      window.addEventListener('popstate', handleRouteChange)
      window.addEventListener('blur', handleWindowBlur)
      window.addEventListener('beforeunload', forceHideAllVideos)
      window.addEventListener('pagehide', forceHideAllVideos)
      window.addEventListener('unload', forceHideAllVideos)
      
      console.log('✅ 所有视频防护监听器已添加')
    } else {
      console.log('⚠️ 非可视化页面，跳过海康SDK初始化')
      // 如果不是可视化页面但有视频在显示，强制隐藏
      await forceHideAllVideos()
    }
    
    // 初始数据已在组件定义时获取，无需重复调用
    console.log('✅ 成熟度数据已在组件初始化时获取')
    
    console.log('✅ 可视化页面完全初始化完成')
  } catch (error) {
    console.error('❌ 组件挂载时出错:', error)
    console.error('❌ 错误堆栈:', error.stack)
  }
})

// 海康视频窗口将直接显示在地图区域作为覆盖层

// 添加获取ezAccessData的函数
const getEzAccessData = async () => {
  try {
    console.log('开始请求初始token...');
    // 首先获取 appAccessToken 和 userAccessToken
    const initialResponse = await getAccessToken('17885726450');
    console.log('初始token请求响应:', initialResponse);

    if (!initialResponse?.appAccessToken || !initialResponse?.userAccessToken) {
      throw new Error('获取初始token失败：缺少必要的token信息');
    }

    // 使用获取到的 token 请求海康 IoT 平台
    const hikResponse = await getHikIotToken(
      initialResponse.appAccessToken,
      initialResponse.userAccessToken
    );

    if (!hikResponse.data) {
      throw new Error('获取海康IoT平台token失败：响应数据为空');
    }

    const result = {
      ezAccessData: hikResponse.data, // hikResponse.data 已经是正确格式的 JSON 字符串
      appAccessToken: initialResponse.appAccessToken,
      userAccessToken: initialResponse.userAccessToken,
      ezvizAddr: 'https://open.ys7.com',
      authAddr: 'https://auth.ys7.com',
      openAddr: 'https://open.ys7.com'
    };

    console.log('完整返回结果:', result);
    console.log('ezAccessData 实际值:', result.ezAccessData);

    return result;
  } catch (error) {
    console.error('获取ezAccessData失败:', error);
    throw error;
  }
};



// 页面加载时完整初始化海康SDK并隐藏
const initVideoSDK = async (deviceSerial: string = 'FY2751236', shouldHide: boolean = true) => {
  try {
    // 严格检查是否在可视化页面
    if (!isVisualizationPage()) {
      console.log('当前不在可视化页面，跳过海康SDK初始化');
      return false;
    }
    
    console.log('开始完整初始化海康SDK（页面加载时），设备序列号:', deviceSerial);
    
    // 完整初始化海康SDK，传入设备序列号
    const result = await initHikSDK(deviceSerial);
    if (!result) {
      throw new Error('海康SDK初始化失败');
    }
    
    if (shouldHide) {
      // 初始化成功后立即隐藏视频窗口
      console.log('海康SDK初始化成功，立即隐藏视频窗口');
      await hideWindow();
      console.log('海康视频窗口已隐藏，等待地标点击显示');
    }
    
    return true;
  } catch (error: any) {
    console.error('初始化海康SDK失败:', error);
    ElMessage.error(error.message || '初始化海康SDK失败');
    return false;
  }
};





// 强制隐藏所有视频
const forceHideAllVideos = async () => {
  try {
    console.log('🔴 强制隐藏所有视频窗口...')
    
    // 隐藏Web视频层
    if (showVideo.value) {
      showVideo.value = false
      console.log('✅ Web视频层已隐藏')
    }
    
    // 强制隐藏海康视频窗口
    await hideWindow()
    console.log('✅ 海康视频窗口已强制隐藏')
    
  } catch (error) {
    console.error('❌ 强制隐藏视频失败:', error)
  }
}

// 页面类型检查
const isVisualizationPage = () => {
  const pathname = window.location.pathname
  const hash = window.location.hash
  const title = document.title
  
  return pathname.includes('visualization') || 
         hash.includes('visualization') ||
         title.includes('可视化') ||
         title.includes('大屏') ||
         pathname.includes('visualization.html')
}

// 增强的页面可见性变化处理
const handleVisibilityChange = async () => {
  if (!isVisualizationPage()) return;
  
  if (document.hidden) {
    console.log('页面隐藏，暂时隐藏视频窗口')
    try {
      await hideWindow()
      console.log('视频窗口已隐藏')
    } catch (error) {
      console.error('隐藏视频窗口失败:', error)
    }
  } else if (showVideo.value) {
    console.log('页面重新可见，恢复显示视频窗口')
    try {
      await showWindow()
      console.log('视频窗口已恢复显示')
    } catch (error) {
      console.error('恢复显示视频窗口失败:', error)
    }
  }
}

// 增强的路由变化处理
const handleRouteChange = async () => {
  if (!isVisualizationPage()) {
    console.log('🔴 离开可视化页面，强制隐藏并断开视频连接')
    await forceHideAllVideos()
    
    // 断开海康连接
    try {
      await disconnect()
      console.log('✅ 已断开海康连接')
    } catch (error) {
      console.error('❌ 断开连接失败:', error)
    }
  }
}

// 窗口失焦处理
const handleWindowBlur = async () => {
  if (!isVisualizationPage() || !showVideo.value) return;
  
  console.log('窗口失去焦点，更新父窗口绑定...')
  try {
    await updateParentWindow()
    console.log('父窗口绑定已更新')
  } catch (error) {
    console.error('更新父窗口绑定失败:', error)
  }
}

// 在组件卸载时清理所有资源
onUnmounted(async () => {
  try {
    console.log('🔴 组件卸载，开始彻底清理所有资源...')
    
    // 首先强制隐藏所有视频
    await forceHideAllVideos()
    
    // 清理地图相关监听器
    if (map3dRef.value) {
      map3dRef.value.removeEventListener('click', onSceneClick)
    }
    
    // 清理窗口resize监听器
    window.removeEventListener('resize', handleResize)
    
    // 清理视频相关的resize监听器
    if (window.currentVideoResizeHandler) {
      window.removeEventListener('resize', window.currentVideoResizeHandler)
      window.currentVideoResizeHandler = null
    }
    
    // 清理所有页面监听器
    document.removeEventListener('visibilitychange', handleVisibilityChange)
    window.removeEventListener('hashchange', handleRouteChange)
    window.removeEventListener('popstate', handleRouteChange)
    window.removeEventListener('blur', handleWindowBlur)
    window.removeEventListener('beforeunload', forceHideAllVideos)
    window.removeEventListener('pagehide', forceHideAllVideos)
    window.removeEventListener('unload', forceHideAllVideos)
    
    // 断开海康连接
    console.log('🔴 断开海康连接...')
    await disconnect()
    
    // 清理定时器
    if (timeInterval.value) {
      clearInterval(timeInterval.value)
    }
    if (pestInterval.value) {
      clearInterval(pestInterval.value)
    }
    
    console.log('✅ 所有资源清理完成')
  } catch (error) {
    console.error('❌ 清理资源时出错:', error)
  }
})

// ... existing code ...

// 视频相关的状态
const showVideo = ref(false)
const currentVideo = ref({
  title: '',
  channelId: '',
  resourceId: ''
})

</script>

<style scoped>
/* 修改根容器样式 */
.visualization-container {
  width: 100%;
  height: 100vh;
  background-color: #030409;
  color: #fff;
  overflow: hidden;
}

.header {
  position: relative;
  height: 97px;  /* 调整为指定高度 */
  width: 1920px;  /* 调整为指定宽度 */
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 20px;
  z-index: 10;
  max-width: 100%;  /* 确保在小屏幕上不会溢出 */
  margin: 0 auto;  /* 居中显示 */
}

.header-bg {
  position: absolute;
  top: 0;
  left: 0;
  width: 1920px;  /* 调整为指定宽度 */
  height: 97px;  /* 调整为指定高度 */
  background-image: url('@/assets/header-bg.png');
  background-size: cover;
  background-position: center;
  opacity: 0.8;
  z-index: -1;
}

.header-logo {
  height: 40px;
  margin-right: 15px;
}

.title-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  position: relative;  /* 添加相对定位 */
}

.title-image {
  width: 510px;
  height: 42px;
  margin-bottom: 3px;
  filter: drop-shadow(0 0 10px rgba(79, 216, 255, 0.5));
  margin-top: -2px;
  position: relative;
  left: -1%;
}

.decoration-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  position: absolute;
  top: 45px;
  width: 100%;
  padding: 0;
}

.decoration-left,
.decoration-right {
  flex: 1;
  min-width: 250px; /* 减小最小宽度 */
  height: auto;
  display: flex;
  flex-direction: column;
  gap: 5px; /* 减小间距 */
}

.title-decoration {
  margin: 0;
  flex-shrink: 0;
  width: 300px; /* 减小中间装饰宽度 */
}

.date-time {
  font-size: 14px;
  display: flex;
  gap: 15px;
  justify-content: flex-start;
  padding-left: 28px;
  position: relative;
  top: -50px;
  color: #C4FDFF;  /* 修改文字颜色 */
}

.weather-info {
  font-size: 14px;
  display: flex;
  gap: 15px;
  justify-content: flex-end;
  padding-right: 90px;
  position: relative;
  top: -50px;
  color: #C4FDFF;  /* 修改文字颜色 */
}

.dashboard {
  display: flex;
  gap: 20px;
  padding: 20px;
  height: calc(100vh - 110px);
  width: calc(100% - 40px);
  overflow: hidden;
  margin-top: -20px;  /* 添加负边距使其向上移动 */
  justify-content: space-between; /* 确保三个面板均匀分布 */
  align-items: stretch; /* 确保所有面板高度一致 */
}

.left-panel {
  width: 25%;
  height: calc(100% - 10px);  /* 减小高度减值 */
  position: relative;
  margin-bottom: 20px;  /* 增加底部边距 */
}

.custom-border-box {
  width: 100%;
  height: 100%;
  position: relative;
  background-image: url('@/assets/border-bg.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  padding: 20px;
  box-sizing: border-box;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 12px 0;
  position: relative;
  z-index: 2;  /* 提高标题的层级 */
  margin-top: 0px;
  transform: translateY(-25px);
}

.panel-title {
  font-size: 20px;
  font-weight: bold;
  color: #C4FDFF;
  margin: 0 25px;
  background: linear-gradient(to bottom, #fff, #19c5c5);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.header-decoration {
  position: relative;
  top: 2px;
  width: 120px; /* 增加装饰宽度 */
}

.header-decoration.right {
  transform: rotateY(180deg);
}

.indicators-grid {
  padding-top: 0;
  position: relative;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0;
  padding: 0;  /* 移除内边距 */
  height: calc(35% - 20px);
  overflow-y: auto;
  margin-bottom: 4px;
  transform: translateY(-35px);
}

.center-panel {
  flex: 1;
  height: calc(100% - 10px);  /* 减小高度减值 */
  display: flex;
  flex-direction: column;
  gap: 15px;
  margin-bottom: 20px;  /* 增加底部边距 */
  max-width: 50%; /* 限制最大宽度为50% */
  overflow: hidden; /* 防止内容溢出 */
}

.map-module {
  height: 65%;  /* 保持原有高度比例 */
  width: 100%;
  position: relative;
  margin-bottom: 15px;  /* 添加底部间距 */
  max-width: 100%; /* 确保不超过父容器宽度 */
  overflow: hidden; /* 防止内容溢出 */
}

.pest-module {
  height: calc(35% - 20px);  /* 相应调整下方模块高度 */
  position: relative;
  overflow: hidden;
}

.panel {
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.right-panel {
  width: 25%;
  height: calc(100% - 10px);  /* 减小高度减值 */
  display: flex;
  flex-direction: column;
  gap: 20px;
  position: relative;
  margin-bottom: 20px;  /* 增加底部边距 */
}

.right-panel .panel {
  height: calc(50% - 10px); /* 保持两个模块等高，并考虑间距 */
}

.right-panel .border-box {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
}

.map-container {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  padding: 20px;  /* 增加内边距 */
  max-width: 100%; /* 确保不超过父容器宽度 */
  overflow: hidden; /* 防止内容溢出 */
}

.map-3d {
  width: 100%;
  height: 100%;
  position: relative;  /* 添加相对定位 */
  max-width: 100%; /* 确保不超过父容器宽度 */
  overflow: hidden; /* 防止内容溢出 */
}

.device-grid {
  padding: 10px; /* 减小内边距 */
  gap: 8px; /* 减小间距 */
}

.device-item {
  padding: 8px; /* 减小内边距 */
  border-radius: 4px;
}

.warning-list {
  padding: 10px; /* 减小内边距 */
  gap: 8px; /* 减小间距 */
}

.warning-item {
  padding: 8px; /* 减小内边距 */
  gap: 8px;
  border-radius: 4px;
}

.warning-time {
  font-size: 12px; /* 减小时间文字大小 */
}

.warning-text {
  font-size: 12px; /* 减小文本文字大小 */
}

.indicator {
  display: flex;
  align-items: center;
  gap: 0;
  padding: 0px 4px;
  background: transparent;
  border-radius: 2px;
  transition: all 0.3s ease;
  padding-left: 6px;
  margin: -6px 0;  /* 增加负边距使指标之间更紧凑 */
}

.indicator:hover {
  background: transparent;  /* 移除悬停时的背景 */
  transform: translateY(-2px);
}

.indicator-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0;
  position: relative;
  padding-left: 25px;
  padding-right: 0;
  padding-left: 90px;  /* 增加左内边距,让文字更往右移 */
}

.indicator-icon {
  position: absolute;
  left: 5px;  /* 保持图标位置不变 */
  top: 50%;
  transform: translateY(-50%);
}

.indicator-label {
  font-size: 14px;
  color: #C4E0DE;
  display: block;
  margin: 0;
  line-height: 1.2;  /* 增加行高 */
  text-align: left;
}

.indicator-value {
  font-size: 16px;  /* 减小数值大小 */
  color: #03BE83;
  margin: -2px 0 0 0;
  font-weight: 500;
  line-height: 1.2;  /* 增加行高 */
  text-align: left;
}

.strategy .info-value {
  white-space: pre-line;
  -webkit-line-clamp: 4;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-all;
  width: 100%;
  max-width: 20em; /* 限制每行约20个字符 */
  display: block;
  margin-top: 2px;
}

/* 添加滚动条样式 */
::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
}

::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
}

/* 适配不同屏幕尺寸 */
@media screen and (max-width: 1600px) {
  .dashboard {
    gap: 15px;
    padding: 15px;
  }

  .indicators-grid {
    gap: 8px;
    padding: 10px;
  }

  .indicator h2 {
    font-size: 18px;
  }

  .indicator span {
    font-size: 12px;
  }
}

/* 调整统计图表容器 */
.statistics-chart {
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: calc(65% - 40px);
  position: relative;
  padding-top: 0;
  padding-left: 0;
  margin-top: -5px;
  background: transparent;  /* 确保背景透明 */
}

/* 添加标题样式 */
.statistics-chart .panel-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
  transform: translateY(-55px);  /* 相应调整标题位置 */
}

/* 添加标题样式 */
.statistics-chart .panel-title {
  font-size: 20px;
  font-weight: bold;
  color: #C4FDFF;
  margin: 0 25px;
  background: linear-gradient(to bottom, #fff, #19c5c5);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

/* 柱状图样式 */
.chart-items {
  display: flex;
  flex-direction: column;
  gap: 3px;  /* 增加柱状图项之间的间距 */
  height: 40%;
  overflow-y: auto;
  padding: 0 6px 6px 6px;
  background: transparent;
  border-radius: 6px;
  margin-top: 0;
  margin-left: 45px;
  margin-right: 40px;
  width: calc(100% - 70px);
}

.chart-item {
  display: flex;
  align-items: center;
  gap: 15px;
  min-height: 20px;
  padding: 2px 0;  /* 稍微增加每项的内边距 */
  border-radius: 3px;
  transition: background-color 0.3s;
}

.chart-item:hover {
  background: rgba(79, 216, 255, 0.05);
}

.progress-bar {
  flex: 1;
  height: 4px;
  width: 150px;  /* 稍微减小柱状图宽度 */
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
  margin-right: 15px;  /* 添加右边距,使其与右侧标签保持等距 */
}

.progress {
  height: 100%;
  border-radius: 3px;
  transition: all 0.3s ease;
  background: linear-gradient(to right, #03BE83, #51FF29);
  box-shadow: 0 0 8px rgba(3, 190, 131, 0.3);
}

.stat-info {
  width: 60px;
  margin-right: 35px;  /* 增加右边距以对齐右边的数值 */
}

.stat-label {
  font-size: 12px;
  color: #039CA8;  /* 调亮标签颜色 */
  width: 40px;
  margin-left: -5px;  /* 减小左移距离 */
}

.stat-value {
  font-size: 12px;
  color: #C4E0DE;  /* 调整数值颜色,与上方指标一致 */
  text-align: right;
  font-weight: 500;
  display: block;
  width: 100%;
}

/* 修改滚动条样式 */
.chart-items::-webkit-scrollbar {
  width: 4px;
}

.chart-items::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 2px;
}

.chart-items::-webkit-scrollbar-thumb {
  background: rgba(79, 216, 255, 0.2);
  border-radius: 2px;
}

.chart-items::-webkit-scrollbar-thumb:hover {
  background: rgba(79, 216, 255, 0.3);
}

/* 折线图容器样式 */
.line-chart-container {
  margin-top: 60px;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  position: relative;
  background-color: transparent;  /* 添加透明背景 */
}

/* 如果有其他地方设置了背景，也需要确保它们是透明的 */
.line-chart-container .line-chart {
  background-color: transparent;
}

/* 如果有嵌套的元素也需要透明背景 */
.line-chart-container > * {
  background-color: transparent;
}

/* 确保折线图标题样式与其他标题一致 */
.line-chart-container .panel-header {
  position: absolute;
  top: -17px;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 8px 0;
}

.chart-header {
  height: 1px;
  margin-bottom: 2px;
  display: flex;
  justify-content: flex-end;
  margin-top: 0px;  /* 添加上边距让选择器往下移 */
}

.chart-selects {
  display: flex;
  gap: 12px;
  position: relative;
  top: -13px;  /* 增加上移距离 */
}

.line-chart/* 关键：确保图表容器有足够的高度 */
 {
  flex: 1;
  min-height: 200px;
  width: 100%;
  background: rgba(0, 0, 0, 0.2);
  position: relative;
  z-index: 1;
}

/* 修改选择器样式 */
.chart-selects {
  display: flex;
  gap: 12px;
}

:deep(.el-select),
:deep(.el-date-editor) {
  background: rgba(0, 0, 0, 0.2);
}

:deep(.el-input__wrapper),
:deep(.el-range-editor.el-input__wrapper) {
  background: rgba(0, 0, 0, 0.2) !important;
  box-shadow: none !important;
  border: 1px solid rgba(79, 216, 255, 0.3) !important;
}

:deep(.el-input__inner),
:deep(.el-range-input) {
  color: #43e6d8 !important;
  font-size: 12px;
  background: transparent !important;
}

:deep(.el-range-separator),
:deep(.el-range__icon),
:deep(.el-range__close-icon) {
  color: #43e6d8!important;
}

/* 经验建议模块样式 */
.advice-scroll-container {
  width: calc(100% - 20px);
  height: calc(100% - 70px);
  overflow: hidden;
  position: relative;
  padding: 0;
  display: flex;
  align-items: center;
  margin: 0 10px;
  cursor: pointer;
}

.advice-cards {
  display: flex;
  flex-direction: column;
  transition: transform 0.5s linear; /* 使用linear过渡效果实现平滑滚动 */
  height: 100%;
  gap: 10px;
  width: 100%;
  padding: 5px;
}

.advice-card {
  padding: 15px;
  margin-bottom: 3px;
  background-image: url('@/assets/advice-card-bg.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  border-radius: 8px;
  transition: all 0.3s ease;
}

.advice-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.advice-title {
  font-size: 16px;
  color: #03BE83;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  position: relative;
  padding-left: 40px;
  background-image: url('@/assets/icons/advice.png');
  background-size: 16px 14px;
  background-repeat: no-repeat;
  background-position: 20px center;
  font-family: PingFangSC-Semibold, PingFang SC;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  filter: brightness(1.2);  /* 增加亮度 */
  text-shadow: 0 0 5px rgba(3, 190, 131, 0.3);  /* 添加发光效果 */
}

.advice-time {
  font-size: 15px;
  color: #a7a7a7;
  margin-right: 20px;  /* 增加右边距，让日期更往左移 */
}

.advice-content {
  font-size: 15px;
  color: #C4E0DE;
  line-height: 1.7;
  white-space: pre-line;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 5;
  -webkit-box-orient: vertical;
  font-weight: 500;
  font-family: PingFangSC-Regular, PingFang SC;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  padding: 0 15px;
  border-left: 2px solid transparent;  /* 完全透明的边框 */
  border-right: 2px solid transparent;  /* 完全透明的边框 */
  margin: 0 5px;
}

/* 产量预估模块样式优化 */
.yield-forecast {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: calc(100% - 40px);  /* 增加整体高度 */
  margin: -30px 5px 0;
}

.yield-stats {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  flex-shrink: 0;
  margin-bottom: 5px;
  transform: translateX(-15px);
  margin-top: -10px;  /* 添加负的上边距，让数值部分更往上移 */
}

.yield-total {
  padding: 10px;
  display: flex;
  align-items: center;
  gap: 10px;
}

.yield-info {
  flex: 1;
  background-image: url('@/assets/yield-info-bg.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  padding: 8px 15px;
  border-radius: 4px;
  position: relative;
  margin-left: 45px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding-bottom: 45px;  /* 稍微减少底部内边距 */
  padding-top: -10px;
}

.yield-label {
  font-size: 14px;
  color: #C0F9E7;
  margin-top: 60px;
  position: relative;
  z-index: 1;
  transform: translateY(0);
  order: 2;
  position: absolute;
  bottom: -20px;  /* 稍微往上移一点 */
  left: 0;
  width: 100%;
  text-align: center;
  font-weight: 500;
  text-shadow: 0 0 5px rgba(192, 249, 231, 0.3);
}

.yield-value {
  font-size: 24px;
  color: #7de9c0;
  font-weight: 700;
  text-shadow: 0 1px 0 #9e9b9a,
               0 2px 0 #87898a,
               0 3px 0 #42c49a,
               0 4px 0 #5c2139,
               0 5px 8px rgba(36, 54, 53, 0.4);
  transform: perspective(500px) rotateX(-10deg) rotateY(50deg);
  transform-origin: center;
  position: relative;
  z-index: 1;
  letter-spacing: 1px;
  font-family: 'Arial Black', Arial, sans-serif;
  transition: all 0.3s ease;
  transform: perspective(500px) rotateX(-10deg) rotateY(50deg) translateY(-5px);  /* 减少向上移动的距离 */
  display: flex;
  flex-direction: column;
  align-items: center;
  order: 1;
  margin-top: 0;  /* 移除负的上边距 */

  &:hover {
    text-shadow: 0 1px 0 #04d592,
                 0 2px 0 #04c286,
                 0 3px 0 #03a974,
                 0 4px 0 #039066,
                 0 6px 10px rgba(3, 190, 131, 0.6);
    transform: perspective(500px) rotateX(12deg) rotateY(7deg) translateY(-5px);  /* 保持悬停时也向上移动 */
  }
}

.yield-value .unit {
  font-size: 15px;
  margin-top: 4px;
  color: #6cc2b8;
  font-weight: 700;
  text-shadow: 0 1px 0 #b15a4f,
               0 2px 0 #709daf,
               0 3px 0 #03a974,
               0 4px 0 #5e243c,
               0 5px 8px rgba(36, 54, 53, 0.4);
  transform: perspective(500px) rotateX(-1deg) rotateY(2deg);
  letter-spacing: 1px;
  font-family: 'Arial Black', Arial, sans-serif;
}

.maturity-list {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  padding: 2px;
  max-height: 240px;
  overflow-y: auto;
  scrollbar-width: none;
  margin-bottom: 5px;
  justify-items: start;  /* 改为左对齐 */
  overflow-x: hidden;
  width: calc(100% - 4px);  /* 设置固定宽度 */
  margin: 0 auto;  /* 居中整个网格容器 */
}

.maturity-item {
  width: 130px;
  height: 108px;
  padding: 12px;
  background-image: url('@/assets/card-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
  position: relative;
  border: none;
  display: flex;
  flex-direction: column;
  justify-content: flex-start;
  box-sizing: border-box;
  margin: 0;
  margin-left: calc((100% - 130px) / 2);  /* 在每个网格单元格内居中 */
}

.area-info {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
  height: 20px;
  position: relative;  /* 添加相对定位 */
}

.area-info .el-icon {
  font-size: 15px;
  color: #03BE83;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 15px;
  position: absolute;  /* 使用绝对定位 */
  left: 0;
  top: 50%;
  transform: translateY(-50%);
}

.area-name {
  font-size: 15px;
  color: #03BE83;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100px;
  line-height: 20px;
  padding-left: 21px;  /* 为图标留出空间 */
}

.maturity-badge {
  display: inline-block;
  margin-top: 2px;
  padding: 3px 8px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1;
  align-self: center;  /* 水平居中 */
  width: fit-content;  /* 宽度适应内容 */
  position: relative;  /* 添加相对定位 */
  left: 50%;  /* 向右偏移50% */
  transform: translateX(-50%);  /* 向左回移自身宽度的一半 */
}

.maturity-badge.high {
  background: rgba(82, 196, 26, 0.1);
  color: #52c41a;
  border: 1px solid rgba(82, 196, 26, 0.2);
}

.maturity-badge.medium {
  background: rgba(0, 255, 242, 0.1);
  color: #00FFF2;
  border: 1px solid rgba(0, 255, 242, 0.2);
}

.maturity-badge.low {
  background: rgba(255, 203, 63, 0.1);
  color: #FFCB3F;
  border: 1px solid rgba(255, 203, 63, 0.2);
}

.progress-bar {
  margin: 10px 0 8px;
  background: rgba(3, 190, 131, 0.1);
  border-radius: 3px;
  height: 4px;
  width: 106px;
  align-self: center;
  overflow: hidden;  /* 确保渐变动画不会溢出 */
}

.progress {
  height: 4px;
  border-radius: 3px;
  transition: width 0.3s ease;
  box-shadow: 0 0 8px rgba(3, 190, 131, 0.4);
  max-width: 100%;
  background: linear-gradient(90deg, 
    #03BE83 0%, 
    #4FD8FF 50%, 
    #03BE83 100%
  );
  background-size: 200% 100%;
  animation: gradientMove 3s linear infinite;
}

@keyframes gradientMove {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

.estimate-info {
  display: flex;
  align-items: center;
  gap: 4px;
  justify-content: flex-end;
  margin-top: auto;
  height: 20px;
  position: relative;  /* 添加相对定位 */
}

.estimate-info .el-icon {
  font-size: 14px;
  color: #C0F9E7;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  width: 14px;
  position: absolute;  /* 使用绝对定位 */
  left: 0;
  top: 50%;
  transform: translateY(-50%);
}

.estimate-days {
  font-size: 12px;
  color: #C0F9E7;
  white-space: nowrap;
  padding-left: 18px;  /* 为图标留出空间 */
}

/* 确保边框组件能正确显示 */
:deep(.dv-border-box-1) {
  width: 100%;
  height: 100%;
  padding: 10px;  /* 添加内边距 */
  box-sizing: border-box;
}

/* 病虫害检测模块样式 */
.pest-scroll-container {
  width: calc(100% - 20px);
  height: calc(100% - 50px);
  overflow: hidden;
  position: relative;
  padding: 0 20px 20px;
  display: flex;
  align-items: center;
  margin: 0 10px;
  max-width: 100%; /* 确保不超过父容器宽度 */
}

.pest-cards {
  display: flex;
  transition: transform 0.5s linear; /* 使用linear过渡效果实现平滑滚动 */
  height: 100%;
  gap: 10px;
  width: 100%;
  padding: 5px;
  max-width: 100%; /* 确保不超过父容器宽度 */
  flex-wrap: nowrap; /* 防止卡片换行 */
}

.pest-cards.reset {
  transition: transform 0.1s linear; /* 重置时使用更快的过渡时间 */
}

.pest-card {
  min-width: 400px;
  /* 添加最大宽度限制 */
  max-width: 300px;
  padding: 12px;
  box-sizing: border-box;
  background: transparent;
  border: 1px solid rgba(127, 255, 212, 0.3);
  box-shadow: 0 0 10px rgba(127, 255, 212, 0.1),
              inset 0 0 5px rgba(127, 255, 212, 0.1);
  border-radius: 8px;
  height: 95%;
  overflow: hidden;
}

.pest-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  padding-bottom: 8px;
}

.pest-location {
  color: #03BE83;
  font-size: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  position: relative;
  width: 167px;
  height: 28px;
  background-image: url('@/assets/icons/smile.png');
  background-size: 167px 28px;
  background-repeat: no-repeat;
  background-position: bottom center;
  filter: brightness(1.2) contrast(1.1);
  -webkit-font-smoothing: antialiased;
  text-align: center;
  position: relative;
  margin-bottom: 5px;
}

/* 添加文字定位 */
.pest-location span {
  position: absolute;
  left: 40px;  /* 增加左偏移，让文字更往右移 */
  top: 50%;
  transform: translateY(-50%);
}

.pest-status {
  font-size: 15px;
  padding: 2px 12px;
  border-radius: 8px;
  background: rgba(255, 179, 60, 0.15);
  color: #FFB33C;
  border: 1px solid rgba(255, 179, 60, 0.3);
  box-shadow: 0 0 10px rgba(255, 179, 60, 0.2),
              inset 0 0 5px rgba(255, 179, 60, 0.1);
  font-weight: 500;
  text-shadow: 0 0 5px rgba(255, 179, 60, 0.3);
}

.pest-status.done {
  background: rgba(3, 186, 129, 0.15);
  color: #03BA81;
  border: 1px solid rgba(3, 186, 129, 0.3);
  box-shadow: 0 0 10px rgba(3, 186, 129, 0.2),
              inset 0 0 5px rgba(3, 186, 129, 0.1);
  text-shadow: 0 0 5px rgba(3, 186, 129, 0.3);
}

.pest-card-body {
  display: flex;
  gap: 12px;
  height: calc(100% - 40px);
  margin-top: -5px;  /* 添加小的负边距，让内容稍微往上移 */
  padding-left: 20px;
}

.pest-image-wrapper {
  width: 100px;
  display: flex;
  flex-direction: column;
}

.pest-image {
  width: 100px;
  height: 100px;
  border-radius: 8px;
  object-fit: cover;
  border: 1px solid rgba(127, 255, 212, 0.3);
  box-shadow: 0 0 5px rgba(127, 255, 212, 0.1);
}

.pest-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
  overflow: hidden;
  margin-top: -2px;  /* 信息内容也稍微往上移 */
  padding-left: 10px;
}

.pest-info-item {
  display: flex;
  gap: 8px;
  font-size: 14px;
}

.info-label {
  color: #03BE83;
  font-size: 15px;  /* 增加字体大小 */
  white-space: nowrap;
  font-weight: 500;
  font-family: PingFangSC-Semibold, PingFang SC;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  filter: brightness(1.2);
  text-shadow: 0 0 5px rgba(3, 190, 131, 0.3);
}

.info-value {
  color: #C4E0DE;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  line-height: 1.5;
  font-family: PingFangSC-Regular, PingFang SC;
  letter-spacing: 0;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.strategy .info-value {
  white-space: pre-line;
  -webkit-line-clamp: 4;
  font-size: 14px;
  line-height: 1.6;
}

/* 地标提示框样式 */
.landmark-tooltip {
  position: fixed;
  z-index: 1000;
  background: rgba(10, 42, 20, 0.9);
  border: 1px solid #33FF99;
  border-radius: 4px;
  padding: 10px;
  pointer-events: none;
  color: #fff;
  font-size: 14px;
  
  .tooltip-title {
    color: #03BE83;
    margin: 0 0 8px 0;
    font-size: 16px;
  }
  
  .tooltip-info {
    white-space: pre-line;
    line-height: 1.4;
  }
}

/* 修改视频容器样式，只显示标题区域，不遮挡视频内容 */
.map-video-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  background: transparent; /* 改为透明，不遮挡海康视频 */
  z-index: 5; /* 降低层级，确保不会遮挡海康视频窗口 */
  pointer-events: none; /* 禁用鼠标事件，避免阻挡海康视频交互 */
}

.video-header {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0px 15px 0px; /* 减少底部内边距 */
  background: rgba(0, 0, 0, 0.8); /* 增加背景透明度，确保标题可见 */
  position: relative;
  height: 50px; /* 固定标题高度，与JS中的videoHeaderHeight保持一致 */
  pointer-events: auto; /* 启用鼠标事件，允许标题区域交互 */
  backdrop-filter: blur(5px); /* 添加背景模糊效果，提升视觉效果 */
  border-bottom: 1px solid rgba(79, 216, 255, 0.3); /* 添加底部边框分隔 */
}

.video-header h3 {
  margin: 0;
  color: #C4FDFF;
  font-size: 24px; /* 增加文字大小 */
  font-weight: 600;
  letter-spacing: 1px;
  background: linear-gradient(to bottom, #fff, #19c5c5);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-align: center;
  transform: translateY(-7px); /* 更进一步往上移动标题文字 */
  margin-top: -4px; /* 增加负外边距进一步上移 */
  position: relative;
  padding: 0 25px;
}

/* 调整装饰线以适应更大的文字 */
.video-header h3::before,
.video-header h3::after {
  content: '';
  position: absolute;
  top: 50%;
  width: 15px;
  height: 3px;
  background: #19c5c5;
  transform: translateY(-50%);
}

.video-header h3::before {
  left: 0;
}

.video-header h3::after {
  right: 0;
}

.video-header .back-btn {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  cursor: pointer;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s;
}

.back-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 0 5px rgba(127, 255, 204, 0.7));
}

.video-header .back-btn:hover {
  transform: translateY(-50%);
  filter: brightness(1.2);
}

.video-header .back-btn:hover .back-icon {
  filter: drop-shadow(0 0 8px rgba(127, 255, 204, 0.9));
}

.video-header .back-btn:hover .back-icon {
  filter: drop-shadow(0 0 8px rgba(127, 255, 204, 0.9));
}

.video-header .back-btn:hover .back-icon {
  filter: drop-shadow(0 0 8px rgba(127, 255, 204, 0.9));
}

.monitor-video {
  flex: 1;
  width: 100%;
  height: calc(100% - 40px); /* 减小减去的高度值 */
  object-fit: contain;
  background: transparent;
  margin-top: -5px; /* 增加负上边距使视频更接近标题 */
}

.video-overlay-info {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.1); /* 很透明的背景，几乎不可见 */
  pointer-events: none; /* 不阻挡鼠标事件 */
}

.video-info-container {
  text-align: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 8px;
  border: 1px solid rgba(79, 216, 255, 0.3);
  backdrop-filter: blur(5px);
  max-width: 400px;
}

.video-loading-icon {
  font-size: 48px;
  margin-bottom: 16px;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.1); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}

.video-info-text {
  color: #4FD8FF;
  font-size: 16px;
  margin: 0 0 8px 0;
  font-weight: 500;
}

.video-tip-text {
  color: #999;
  font-size: 12px;
  margin: 0;
  opacity: 0.8;
}

.video-loading {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #4FD8FF;
  gap: 16px;
  background: rgba(0, 0, 0, 0.3);
}

.loading-icon {
  font-size: 32px;
  animation: rotate 1s linear infinite;
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 修改选择指标下拉框样式 */
.el-select .el-input {
  background-color: transparent;
}

:deep(.el-select .el-input__wrapper) {
  background-color: transparent;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1) inset;
}

:deep(.el-select .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2) inset;
}

:deep(.el-select .el-input__inner) {
  color: transparent;
}

/* 修改下拉选项的样式 */
:deep(.el-select-dropdown) {
  background-color: rgba(0, 21, 41, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

:deep(.el-select-dropdown__item) {
  color: transparent;
}

:deep(.el-select-dropdown__item.hover),
:deep(.el-select-dropdown__item:hover) {
  background-color: rgba(255, 255, 255, 0.1);
}

:deep(.el-select-dropdown__item.selected) {
  background-color: rgba(79, 216, 255, 0.2);
  color: #4FD8FF;
}

/* 修改选择指标下拉框和日期选择器的样式 */
:deep(.el-select .el-input__wrapper),
:deep(.el-date-picker .el-input__wrapper) {
  background-color: transparent !important;  /* 添加 !important 确保样式生效 */
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.1) inset !important;
}

:deep(.el-select .el-input__wrapper:hover),
:deep(.el-date-picker .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.2) inset !important;
}

:deep(.el-select .el-input__inner),
:deep(.el-date-picker .el-input__inner) {
  color: transparent !important;
}

/* 修改下拉选项和日期面板的样式 */
:deep(.el-select-dropdown),
:deep(.el-date-picker__popper) {
  background-color: transparent !important;
  border: 1px solid rgba(255, 255, 255, 0.1) !important;
}

/* 日期选择器特定样式 */
:deep(.el-date-picker) {
  --el-datepicker-text-color: #fff;
  --el-datepicker-off-text-color: #606266;
  --el-datepicker-header-text-color: #fff;
  --el-datepicker-icon-color: #fff;
  --el-datepicker-border-color: rgba(255, 255, 255, 0.1);
  --el-datepicker-inner-border-color: rgba(255, 255, 255, 0.1);
  --el-datepicker-cell-hover-color: rgba(255, 255, 255, 0.1);
  --el-datepicker-inrange-bg-color: rgba(0, 166, 124, 0.1);
  --el-datepicker-inrange-hover-bg-color: rgba(0, 166, 124, 0.2);
  --el-datepicker-active-color: #00a67c;
  color: #fff;
}

:deep(.el-date-range-picker__content.is-left),
:deep(.el-date-range-picker__content.is-right) {
  background-color: transparent;
}

:deep(.el-date-table td.in-range div) {
  background-color: rgba(0, 166, 124, 0.1);
}

:deep(.el-date-table td.in-range div:hover) {
  background-color: rgba(0, 166, 124, 0.2);
}

/* 下拉选项样式 */
:deep(.el-select-dropdown__item) {
  color: #fff !important;
}

:deep(.el-select-dropdown__item.hover),
:deep(.el-select-dropdown__item:hover) {
  background-color: rgba(255, 255, 255, 0.1) !important;
}

:deep(.el-select-dropdown__item.selected) {
  background-color: rgba(79, 216, 255, 0.2) !important;
  color: #4FD8FF !important;
}

/* 修改下拉框箭头颜色 */
:deep(.el-select .el-input .el-select__caret) {
  color: #fff !important;
}

/* 修改日期选择器图标颜色 */
:deep(.el-date-picker .el-input__icon) {
  color: #fff !important;
}

.custom-border {
  width: 100%;
  height: 100%;
  padding: 10px;
  box-sizing: border-box;
  position: relative;
}

.custom-border::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;  /* 降低边框的层级 */
}

/* 地图模块边框 */
.map-border::before {
  background-image: url('@/assets/map-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

/* 病虫害检测模块边框 */
.pest-border::before {
  background-image: url('@/assets/pest-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

/* 确保内容在边框内部正确显示 */
.map-container, .pest-scroll-container {
  position: relative;
  z-index: 2;
}

.custom-border.advice-border {
  border-color: #4FD8FF;
}

.custom-border.yield-border {
  border-color: #FF9800;
}

/* 右侧模块边框 */
.advice-border::before {
  background-image: url('@/assets/advice-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

.yield-border::before {
  background-image: url('@/assets/yield-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

/* 确保右侧模块内容在边框内部正确显示 */
.advice-scroll-container, .yield-forecast {
  position: relative;
  z-index: 2;
}

/* 自定义边框样式 */
.custom-border {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  position: relative;
}

.custom-border::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;  /* 降低边框的层级 */
}

/* 经验建议边框 */
.advice-border::before {
  background-image: url('@/assets/advice-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

/* 产量预估边框 */
.yield-border::before {
  background-image: url('@/assets/yield-border.png');
  background-size: 100% 100%;
  background-repeat: no-repeat;
}

/* 病虫害检测模块的标题特殊处理 */
.pest-module .panel-header {
  transform: translateY(-17px);  /* 微调为 -17px，让标题位置更精确 */
}

/* 处理策略单独一行显示 */
.pest-info-item.strategy {
  flex-direction: column;
  gap: 4px;
  width: 100%;
}

.strategy .info-label {
  margin-bottom: 4px;
}

.strategy .info-value {
  padding-left: 0;  /* 移除左边距，让文字顶格显示 */
  word-break: break-word; /* 确保长单词也能换行 */
  display: block;
  width: 100%;
}

/* 经验建议模块的标题特殊处理 */
.advice-border .panel-header {
  transform: translateY(-12px);  /* 再往下移 1px */
}

/* 产量预估模块的标题特殊处理 */
.yield-border .panel-header {
  transform: translateY(-21px);  /* 再往上移 2px */
}

/* 添加发光效果 */
.maturity-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(79, 216, 255, 0.05);
  filter: blur(8px);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.maturity-item:hover::before {
  opacity: 1;
}

/* 调整卡片内部布局 */
.maturity-item {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

/* 确保所有内容都在边框内部 */
.area-info,
.progress-bar,
.estimate-info {
  position: relative;
  z-index: 2;
}

.maturity-percent {
  white-space: nowrap;  /* 防止文字换行 */
  display: block;  /* 确保文字居中 */
  text-align: center;  /* 文字居中对齐 */
}

/* 为不同的进度条设置不同的渐变颜色 */
.maturity-item:nth-child(3n + 1) .progress {
  --progress-start: #03BE83;
  --progress-middle: #4FD8FF;
  --progress-end: #03BE83;
}

.maturity-item:nth-child(3n + 2) .progress {
  --progress-start: #00FFF2;
  --progress-middle: #4FD8FF;
  --progress-end: #00FFF2;
}

.maturity-item:nth-child(3n + 3) .progress {
  --progress-start: #FFCB3F;
  --progress-middle: #FFE7A3;
  --progress-end: #FFCB3F;
}

/* 修改标题图片的位置，使其向上移动 */
.title-image {
  transform: translateY(-10px); /* 向上移动10px */
  margin-top: -5px; /* 添加负上边距进一步上移 */
}

/* 或者如果上面的类已经存在，则直接修改已有的CSS */
.title-section .title-image {
  transform: translateY(-10px);
  margin-top: -5px;
}

/* 添加左侧装饰图片的样式 */
.decoration-image-left {
  width: 237px;
  height: 49px;
  position: absolute;
  left: 410px; /* 再次向右移动 */
  top: -20px; /* 再次向上移动 */
  z-index: 2;
  opacity: 0.8;
}

/* 添加右侧装饰图片的样式 */
.decoration-image-right {
  width: 213px;
  height: 46px;
  position: absolute;
  right: 450px; /* 向左移动50px */
  top: -20px; /* 与左侧相同的高度 */
  z-index: 2;
  opacity: 0.8;
}

.back-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 0 5px rgba(127, 255, 204, 0.7));
}

.video-header .back-btn:hover {
  transform: translateY(-50%);
  filter: brightness(1.2);
}

.video-header .back-btn:hover .back-icon {
  filter: drop-shadow(0 0 8px rgba(127, 255, 204, 0.9));
}

/* 添加设备视图切换的样式 */
.view-toggle {
  display: flex;
  gap: 10px;
  position: absolute;
  right: 20px;
  top: 50%;
  transform: translateY(-50%);
}

.toggle-btn {
  padding: 4px 8px;
  font-size: 12px;
  border-radius: 4px;
  cursor: pointer;
  color: #C4FDFF;
  transition: all 0.3s;
  border: 1px solid rgba(79, 216, 255, 0.3);
}

.toggle-btn.active {
  background: rgba(79, 216, 255, 0.15);
  border-color: rgba(79, 216, 255, 0.6);
  box-shadow: 0 0 5px rgba(79, 216, 255, 0.3);
}

.toggle-btn:hover {
  border-color: rgba(79, 216, 255, 0.8);
}

/* 设备图表样式 */
.device-charts {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
}

.chart-tabs {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 10px;
}

.chart-tab {
  padding: 5px 10px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
  border: 1px solid rgba(79, 216, 255, 0.3);
  color: #C4FDFF;
  transition: all 0.3s;
}

.chart-tab.active {
  background: rgba(79, 216, 255, 0.15);
  border-color: rgba(79, 216, 255, 0.6);
  box-shadow: 0 0 5px rgba(79, 216, 255, 0.3);
}

.chart-container {
  flex: 1;
  overflow: hidden;
}

.device-chart {
  width: 100%;
  height: 100%;
}

.video-overlay-info {
  flex: 1;
  width: 100%;
  height: calc(100% - 40px);
  background: rgba(0, 0, 0, 0.7);
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px dashed rgba(79, 216, 255, 0.3);
  border-radius: 8px;
}

.video-info-text {
  color: #4FD8FF;
  font-size: 16px;
  text-align: center;
  margin: 0;
  opacity: 0.8;
  font-weight: 500;
}
</style>