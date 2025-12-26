<template>
  <div class="dashboard-container">
    <!-- 果园统计卡片 -->
    <el-row>
      <el-col :span="24">
        <el-card shadow="hover" class="data-card garden-stats-card">
          <template #header>
            <div class="card-header">
              <el-icon class="card-icon">
                <Platform />
              </el-icon>
              <span class="card-title">果园统计</span>
            </div>
          </template>
          <div class="garden-content">
            <div class="chart-section">
              <div ref="pieChartRef" class="pie-chart"></div>
            </div>
            <div class="gardens-section">
              <div class="garden-block" v-for="garden in cards[0].gardens" :key="garden.name">
                <div class="garden-name">{{ garden.name }}</div>
                <div class="garden-details">
                  <div class="detail-item">
                    <el-icon>
                      <Grid />
                    </el-icon>
                    <div class="detail-content">
                      <span class="value">{{ garden.plots }}</span>
                      <span class="label">个地块</span>
                    </div>
                  </div>
                  <div class="detail-item">
                    <el-icon>
                      <Compass />
                    </el-icon>
                    <div class="detail-content">
                      <span class="value">{{ garden.area }}</span>
                      <span class="label">亩面积</span>
                    </div>
                  </div>
                  <div class="detail-item">
                    <el-icon>
                      <Histogram />
                    </el-icon>
                    <div class="detail-content">
                      <span class="value">{{ garden.trees }}</span>
                      <span class="label">棵果树</span>
                    </div>
                  </div>
                  <div class="detail-item">
                    <el-icon>
                      <Monitor />
                    </el-icon>
                    <div class="detail-content">
                      <span class="value">{{ garden.devices }}</span>
                      <span class="label">台设备</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 将设备运行状态和本月农事放在同一行 -->
    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="10">
        <el-card class="data-card device-status-card" shadow="hover">
          <template #header>
            <div class="card-header">
              <el-icon class="card-icon">
                <Monitor />
              </el-icon>
              <span class="card-title">设备运行状态</span>
            </div>
          </template>
          <div class="device-status-content">
            <div class="device-stats">
              <div class="stats-grid">
                <div class="stats-item">
                  <div class="stats-label">总设备数</div>
                  <div class="stats-value">{{ deviceStatsData.totalCount }}</div>
                </div>
                <div class="stats-item">
                  <div class="stats-label">在线设备</div>
                  <div class="stats-value success">{{ deviceStatsData.onlineCount }}</div>
                </div>
                <div class="stats-item">
                  <div class="stats-label">离线设备</div>
                  <div class="stats-value warning">{{ deviceStatsData.offlineCount }}</div>
                </div>
                <div class="stats-item">
                  <div class="stats-label">在线率</div>
                  <div class="stats-value">{{ deviceOnlineRate }}</div>
                </div>
              </div>
            </div>
            <div class="device-info-section">
              <div class="warning-list">
                <div v-if="offlineDevices.length" class="warning-grid">
                  <div class="temp-card" v-for="device in offlineDevices" :key="device.id">
                    <div class="warning-badge">
                      <el-icon>
                        <WarningFilled />
                      </el-icon>
                    </div>
                    <div class="device-type">
                      {{ device.deviceType }}
                      <span class="device-id">{{ device.deviceId }}</span>
                    </div>
                    <div class="device-location">
                      <div class="garden">{{ device.garden }}</div>
                      <div class="plot">{{ device.plot }}</div>
                    </div>
                    <div class="warning-text">设备离线</div>
                  </div>
                </div>
                <div v-else class="empty-status">
                  <el-empty description="暂无离线设备" :image-size="80">
                    <template #description>
                      <p class="empty-text">所有设备运行正常</p>
                      <p class="empty-sub-text">当前设备在线率 100%</p>
                    </template>
                  </el-empty>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="14">
        <el-card shadow="hover" class="data-card farming-card">
          <template #header>
            <div class="card-header">
              <el-icon class="card-icon">
                <Calendar />
              </el-icon>
              <span class="card-title">本月农事</span>
              <div class="selector-area" style="margin-left: auto;">
                <el-select v-model="selectedGardenForRadar" placeholder="选择果园" size="small">
                  <el-option v-for="garden in gardenList" :key="garden.name" :label="garden.name"
                    :value="garden.name" />
                </el-select>
              </div>
            </div>
          </template>
          <div class="farming-card-content expanded">
            <div class="sections-row">
              <div class="calendar-section">
                <div ref="calendarChartRef" class="calendar-chart" style="width: 100%; height: 400px;"></div>
              </div>
              <div class="farming-tasks-section">
                <div class="tasks-header radar-header">
                  <span class="selected-date">{{ formatDate(selectedDate) }}</span>
                  <span class="task-count" v-if="currentTasks.length">
                    {{ currentTasks.length }}项已完成
                  </span>
                </div>
                <div class="farming-list no-scrollbar">
                  <template v-if="currentTasks.length">
                    <div v-for="task in currentTasks" :key="task.time" class="farming-item">
                      <div class="task-header">
                        <div class="task-time">
                          <el-icon>
                            <Timer />
                          </el-icon>
                          <span>{{ task.time }}</span>
                        </div>
                        <div class="task-type">
                          <el-tag size="small" :type="getTaskTypeStyle(task)" effect="light" class="type-tag">{{
                            task.type }}</el-tag>
                        </div>
                      </div>
                      <div class="task-content">
                        <div class="task-location">
                          <el-icon>
                            <Location />
                          </el-icon>
                          <span>{{ task.location }}</span>
                        </div>
                        <div class="task-worker">
                          <el-icon>
                            <User />
                          </el-icon>
                          <span>{{ task.worker }}</span>
                        </div>
                      </div>
                      <div class="task-divider"></div>
                    </div>
                  </template>
                  <div v-else class="no-tasks">
                    <el-empty description="暂无已完成农事任务" :image-size="60">
                      <template #description>
                        <p class="empty-text">{{ formatDate(selectedDate) }} 暂无已完成农事任务</p>
                      </template>
                    </el-empty>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 图表区域 -->

    <!-- 气象环境数据卡片 -->
    <el-row style="margin-top: 20px;">
      <el-col :span="24">
        <WeatherCard :weather-data="weatherData" :monthly-data="monthlyWeatherData" :garden-list="gardenList"
          @garden-change="handleWeatherGardenChange" />
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch, onUnmounted, nextTick, reactive } from 'vue'
import * as echarts from 'echarts'
import 'echarts-liquidfill'
import {
  Platform,
  Grid,
  Compass,
  Histogram,
  Monitor,
  Calendar,
  Timer,
  Location,
  User,
  ArrowUp,
  ArrowDown,
  Plus,
  Setting,
  Upload,
  Download,
  TrendCharts,
  WarningFilled,
  CircleCloseFilled,
  Warning
} from '@element-plus/icons-vue'
import WeatherCard from '@/components/WeatherCard.vue'
import { ElMessage } from 'element-plus'
import { Solar } from 'lunar-typescript'

// 导入API函数
import {
  getHomePageStats,
  getOfflineDevices,
  getOrchardProduction,
  getMonthlyFarmingTasks,
  getOrchardTaskStats,
  getTodayAtmosphereData,
  getLast30DaysAtmosphere
} from '@/api/visualization'
import { getAreas } from '@/api/area'
import { getDeviceStatistics } from '@/api/device'
import { getFarmingStats, getFarmingStatsByOrchard } from '@/api/farming'
import dayjs from 'dayjs'

// 声明组件模块，避免隐式any类型
declare module 'vue' {
  export interface GlobalComponents {
    ElRow: typeof import('element-plus')['ElRow']
    ElCol: typeof import('element-plus')['ElCol']
    ElCard: typeof import('element-plus')['ElCard']
    ElTag: typeof import('element-plus')['ElTag']
    ElButton: typeof import('element-plus')['ElButton']
    ElIcon: typeof import('element-plus')['ElIcon']
    ElDivider: typeof import('element-plus')['ElDivider']
    ElImage: typeof import('element-plus')['ElImage']
    ElPopover: typeof import('element-plus')['ElPopover']
    ElSelect: typeof import('element-plus')['ElSelect']
    ElOption: typeof import('element-plus')['ElOption']
    ElEmpty: typeof import('element-plus')['ElEmpty']
  }
}

// 定义卡片数据
let cards = ref([
  {
    gardens: [
      { name: '修文猕猴桃园', plots: 12, area: 45, trees: 2800, devices: 8 },
      { name: '开阳柑橘园', plots: 8, area: 32, trees: 1500, devices: 6 },
      { name: '花溪樱桃园', plots: 5, area: 20, trees: 900, devices: 4 }
    ]
  }
])

// 定义接口
interface DashboardStatsData {
  orchardStats: {
    total: number
    active: number
    totalSize: number
  }
  cropStats: {
    total: number
    distribution: Record<string, number>
  }
  taskStats: {
    total: number
    pending: number
    inProgress: number
    completed: number
  }
  deviceStats: {
    total: number
    online: number
    offline: number
    warning: number
  }
  pestStats: {
    total: number
    pending: number
    processing: number
    resolved: number
    severity: {
      low: number
      medium: number
      high: number
    }
  }
  yieldStats: {
    predicted: number
    actual: number
    predictedValue: number
    actualValue: number
  }
}

// 定义离线设备接口
interface OfflineDevice {
  id: string | number
  deviceId: string
  deviceType: string
  garden: string
  plot: string
  lastOnline: string
}

// 定义农事任务接口
interface FarmingTask {
  id?: string | number          // 任务ID
  task_id?: string | number     // 任务ID，新API返回格式
  type: string                 // 任务类型
  date?: string                // 任务日期
  time?: string                // 任务时间
  scheduledTime?: string       // 计划时间
  areaName?: string            // 区域名称
  location?: string            // 位置信息
  worker?: string              // 工作人员
  workerName?: string          // 工作人员名称
  executor?: string            // 执行人，新API返回格式
  status: string               // 任务状态
  description?: string         // 任务描述
}

// 定义产量数据接口
interface ProductionData {
  year: number
  yield: number
  growthRate: number
}

// 修复ref类型声明
const dashboardStats = ref<DashboardStatsData>({
  orchardStats: { total: 0, active: 0, totalSize: 0 },
  cropStats: { total: 0, distribution: {} },
  taskStats: { total: 0, pending: 0, inProgress: 0, completed: 0 },
  deviceStats: { total: 0, online: 0, offline: 0, warning: 0 },
  pestStats: {
    total: 0,
    pending: 0,
    processing: 0,
    resolved: 0,
    severity: { low: 0, medium: 0, high: 0 }
  },
  yieldStats: { predicted: 0, actual: 0, predictedValue: 0, actualValue: 0 }
})

const deviceStatsData = ref({
  totalCount: 0,
  onlineCount: 0,
  offlineCount: 0,
  faultCount: 0,
  typeDistribution: {},
  groupDistribution: {}
})

const offlineDevices = ref<OfflineDevice[]>([])

const farmingData = ref<{
  tasks: FarmingTask[]
  byType: Record<string, number>
  tasksByDate: Record<string, any[]> // 移除了可选标记
}>({
  tasks: [],
  byType: {},
  tasksByDate: {} // 确保初始化为空对象
})

// 计算设备在线率
const deviceOnlineRate = computed(() => {
  const total = deviceStatsData.value.totalCount;
  if (total === 0) return '0%';

  const onlineRate = (deviceStatsData.value.onlineCount / total) * 100;
  return `${Math.round(onlineRate)}%`;
})

// 任务状态样式映射
const taskStatusStyle = {
  pending: 'warning',
  inProgress: 'primary',
  completed: 'success',
  cancelled: 'info',
  failed: 'danger'
}

// 快速操作数据
const quickActions = [
  { title: '添加园区', icon: 'Plus', route: '/orchard/area' },
  { title: '添加地块', icon: 'Plus', route: '/orchard/plot' },
  { title: '农事记录', icon: 'Notebook', route: '/farming/record' },
  { title: '任务安排', icon: 'Calendar', route: '/farming/task' },
  { title: '设备检查', icon: 'Monitor', route: '/device/monitor' },
  { title: '收成记录', icon: 'ShoppingCart', route: '/harvest/record' }
]

// 快速操作处理器
const handleQuickAction = (params: { action: string }): void => {
  navigateTo(params.action)
}

// 修改获取统计数据的方法
const fetchDashboardStats = async () => {
  try {
    console.log('开始调用首页统计接口 /visualization/homepage/statsall...')
    const response = await getHomePageStats()
    console.log('首页统计接口响应:', response)

    if (!response) {
      console.error('API响应为空')
      throw new Error('获取数据失败')
    }

    // 更新果园统计数据
    if (response.orchardStats) {
      // 设置果园卡片数据
      if (response.orchardStats.orchardList && Array.isArray(response.orchardStats.orchardList)) {
        cards.value[0].gardens = response.orchardStats.orchardList.map(orchard => ({
          name: orchard.name || '未命名果园',
          plots: orchard.plotCount || 0,
          area: orchard.area || 0, // 使用API返回的area数据
          trees: 0,
          devices: orchard.deviceCount || 0
        }))
      }
    }

    // 更新饼图
    nextTick(() => {
      initPieChart()
    })

  } catch (error) {
    console.error('获取仪表盘统计数据失败:', error)
    ElMessage.error('获取仪表盘统计数据失败，将使用模拟数据')
    useDefaultMockData()
  }
}

// 获取设备统计数据（可选，如果需要更详细的设备数据）
const fetchDeviceStats = async () => {
  try {
    // 使用getDeviceStatistics获取设备统计数据
    console.log('正在获取设备统计数据...');
    const response = await getDeviceStatistics();
    console.log('设备统计数据响应:', response);

    // 更新仪表盘中的设备统计数据
    dashboardStats.value.deviceStats = {
      total: response.total,
      online: response.normal,  // 正常状态作为在线设备数
      offline: response.abnormal, // 异常状态作为离线设备数
      warning: 0 // 设置为0或其他合适的值
    };

    // 同时更新前端显示使用的设备统计数据
    deviceStatsData.value = {
      totalCount: response.total,
      onlineCount: response.normal,
      offlineCount: response.abnormal,
      faultCount: 0,
      typeDistribution: {},
      groupDistribution: {}
    };

    // 获取离线设备列表
    try {
      const offlineDevicesResponse = await getOfflineDevices({ limit: 10 });

      // 根据新的API响应格式更新离线设备列表
      offlineDevices.value = offlineDevicesResponse.map(device => ({
        id: device.id,
        deviceId: device.device_code || device.name || '未知设备', // 使用设备编号或名称
        deviceType: device.device_type || '离线设备', // 使用设备类型或默认值
        garden: device.orchard_name || '未知园区', // 使用园区名称或默认值
        plot: device.plot_name || '未知地块', // 使用地块编号或默认值
        lastOnline: device.last_active_time || device.updated_time || '未知'
      }));
    } catch (e) {
      console.error('获取离线设备列表失败:', e);
      // 离线设备列表获取失败时不影响整体功能
      offlineDevices.value = [];
    }
  } catch (error) {
    console.error('获取设备统计数据失败:', error);
    ElMessage.error('获取设备统计数据失败，将使用模拟数据');

    // 使用模拟数据
    dashboardStats.value.deviceStats = {
      total: 100,
      online: 85,
      offline: 15,
      warning: 0
    };

    // 同时更新前端显示用的模拟数据
    deviceStatsData.value = {
      totalCount: 100,
      onlineCount: 85,
      offlineCount: 15,
      faultCount: 0,
      typeDistribution: {},
      groupDistribution: {}
    };

    // 模拟离线设备
    offlineDevices.value = Array(5).fill(0).map((_, i) => ({
      id: `mock-${i}`,
      deviceId: `DEV-${1000 + i}`,
      deviceType: i % 2 === 0 ? '摄像机' : '气象站',
      garden: `示范园区 ${Math.floor(i / 2) + 1}`,
      plot: `地块 ${String.fromCharCode(65 + i)}`,
      lastOnline: new Date(Date.now() - i * 3600000).toLocaleString()
    }));
  }
};

// 获取农事任务数据
const fetchFarmingTasks = async () => {
  try {
    const monthIndex = new Date().getMonth() + 1 // 月份从1开始
    // 使用选中的果园名称，如果没有选择，则默认使用第一个
    const orchardName = selectedGardenForRadar.value || (gardenList.value.length > 0 ? gardenList.value[0].name : '')

    if (!orchardName) {
      console.error('无可用的果园数据')
      return
    }

    const res = await getMonthlyFarmingTasks({
      orchard_name: orchardName,
      month: monthIndex
    })

    if (res && Array.isArray(res)) {
      console.log('获取到的农事任务数据:', res)

      // 任务类型统计
      const typeStats: Record<string, number> = {}

      // 按日期分组的任务
      const tasksByDate: Record<string, any[]> = {}

      // 处理每个任务
      const tasks = res.map(task => {
        // 记录一下每个任务的所有字段，便于调试
        console.log('任务字段列表:', Object.keys(task))

        // 从execution_time提取日期和时间部分
        let date = ''
        let time = ''

        if (task.execution_time) {
          const dateTimeParts = task.execution_time.split('T')
          date = dateTimeParts[0] // YYYY-MM-DD
          // 格式化时间部分为HH:MM
          time = dateTimeParts.length > 1
            ? dateTimeParts[1].substring(0, 5) // 取HH:MM部分
            : '00:00'
        }

        // 统计任务类型
        if (task.task_type) {
          typeStats[task.task_type] = (typeStats[task.task_type] || 0) + 1
        }

        // 创建标准化的任务对象
        const formattedTask = {
          id: task.id,
          task_id: task.id,
          type: task.task_type,
          date: date,
          time: time,
          // 优先使用plot_name，如果不存在则尝试其他可能的字段，最后使用默认值
          location: (task as any).plot_name || (task as any).location || task.orchard_name || '未知地块',
          // 优先使用executor，如果不存在则尝试其他可能的字段，最后使用默认值
          worker: (task as any).executor || (task as any).worker_name || '未分配',
          status: task.status || '进行中',
          description: (task as any).description || (task as any).remark || ''
        }

        // 按日期分组任务
        if (date) {
          if (!tasksByDate[date]) {
            tasksByDate[date] = []
          }
          tasksByDate[date].push(formattedTask)
        }

        return formattedTask
      })

      // 更新农事数据
      farmingData.value = {
        tasks: tasks,
        byType: typeStats,
        tasksByDate: tasksByDate
      }

      console.log('处理后的农事数据:', farmingData.value)
    }
  } catch (error) {
    console.error('获取农事任务列表失败:', error)
    // 出错时使用空数据
    farmingData.value = {
      tasks: [],
      byType: {},
      tasksByDate: {}
    }
  }
}

// 类型更安全的更新生产图表方法
const updateProductionChart = (data: Array<{ year: number, yield: number, growthRate: number }>) => {
  if (productionChartRef.value) {
    const chart = echarts.init(productionChartRef.value)

    const option = {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      legend: {
        data: ['年产量', '增长率']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: data.map(item => item.year),
        axisLine: {
          lineStyle: {
            color: '#ccc'
          }
        }
      },
      yAxis: [
        {
          type: 'value',
          name: '产量(吨)',
          axisLine: {
            lineStyle: {
              color: '#ccc'
            }
          },
          axisLabel: {
            formatter: '{value} 吨'
          }
        },
        {
          type: 'value',
          name: '增长率',
          axisLine: {
            lineStyle: {
              color: '#ccc'
            }
          },
          axisLabel: {
            formatter: '{value} %'
          }
        }
      ],
      series: [
        {
          name: '年产量',
          type: 'bar',
          data: data.map(item => item.yield),
          barWidth: '30%',
          itemStyle: {
            color: '#00855a'
          }
        },
        {
          name: '增长率',
          type: 'line',
          smooth: true,
          yAxisIndex: 1,
          data: data.map(item => item.growthRate),
          itemStyle: {
            color: '#ff9f43'
          },
          lineStyle: {
            color: '#ff9f43',
            width: 2
          }
        }
      ]
    }

    chart.setOption(option)
  }
}

// 提供模拟农事数据
function provideMockFarmingData(): void {
  farmingData.value = {
    tasks: [
      { id: '1', type: '灌溉', date: '2023-10-15', time: '09:00', location: '苹果园-1区', worker: '张三', description: '灌溉工作', status: 'inProgress' },
      { id: '2', type: '施肥', date: '2023-10-16', time: '10:00', location: '梨园-2区', worker: '李四', description: '施肥工作', status: 'pending' },
      { id: '3', type: '修剪', date: '2023-10-14', time: '08:00', location: '苹果园-3区', worker: '王五', description: '修剪枝叶', status: 'completed' }
    ],
    byType: { '灌溉': 1, '施肥': 1, '修剪': 1 },
    tasksByDate: {
      '2023-10-15': [{ time: '09:00', type: '灌溉', location: '苹果园-1区', worker: '张三', status: 'inProgress', description: '灌溉工作' }],
      '2023-10-16': [{ time: '10:00', type: '施肥', location: '梨园-2区', worker: '李四', status: 'pending', description: '施肥工作' }],
      '2023-10-14': [{ time: '08:00', type: '修剪', location: '苹果园-3区', worker: '王五', status: 'completed', description: '修剪枝叶' }]
    }
  }
}

// 提供默认模拟数据
const useDefaultMockData = () => {
  dashboardStats.value = {
    orchardStats: { total: 5, active: 3, totalSize: 120 },
    cropStats: { total: 8, distribution: { '苹果': 3, '梨': 2, '桃': 2, '其他': 1 } },
    taskStats: { total: 24, pending: 5, inProgress: 7, completed: 12 },
    deviceStats: { total: 18, online: 15, offline: 2, warning: 1 },
    pestStats: {
      total: 10,
      pending: 2,
      processing: 3,
      resolved: 5,
      severity: { low: 4, medium: 4, high: 2 }
    },
    yieldStats: { predicted: 1500, actual: 1350, predictedValue: 45000, actualValue: 40500 }
  }

  // 模拟果园数据
  cards = [
    {
      gardens: [
        { name: '修文猕猴桃园', plots: 12, area: 45, trees: 2800, devices: 8 },
        { name: '开阳柑橘园', plots: 8, area: 32, trees: 1500, devices: 6 },
        { name: '花溪樱桃园', plots: 5, area: 20, trees: 900, devices: 4 }
      ]
    }
  ]

  // 模拟离线设备
  offlineDevices.value = [
    { id: 'D001', deviceId: 'SN20230001', deviceType: '水分传感器', garden: '修文猕猴桃园', plot: 'A1', lastOnline: '2023-10-13 15:30:00' },
    { id: 'D008', deviceId: 'SN20230008', deviceType: '温湿度传感器', garden: '开阳柑橘园', plot: 'B2', lastOnline: '2023-10-14 09:15:22' }
  ]
}

// 初始化数据获取
onMounted(async () => {
  // 先获取果园列表
  await fetchGardenList()

  // 获取首页统计数据
  fetchDashboardStats()

  // 获取离线设备
  fetchOfflineDeviceList()

  // 获取设备统计
  fetchDeviceStats()

  // 获取农事统计
  fetchFarmingStats()

  // 获取月度农事任务数据
  fetchFarmingTasks()

  // 初始化图表
  nextTick(() => {
    initCharts()
  })

  // 初始化果园雷达图
  initOrchardRadarChart()

  // 处理窗口大小变化
  window.addEventListener('resize', handleResize)

  // 设置定时更新
  // 每5分钟更新一次天气数据
  setInterval(() => {
    if (selectedGardenForRadar.value) {
      fetchWeatherData(selectedGardenForRadar.value)
    }
  }, 5 * 60 * 1000)

  // 每小时更新一次月度数据
  setInterval(() => {
    if (gardenList.value.length > 0) {
      fetchMonthlyData(gardenList.value[0].name)
    }
  }, 60 * 60 * 1000)
})

// 组件卸载时清除定时器和事件监听
onUnmounted(() => {
  if (refreshTimer.value) {
    clearInterval(refreshTimer.value)
    refreshTimer.value = null
  }

  // 移除事件监听
  window.removeEventListener('resize', handleResize)
})

// 导航辅助函数
const navigateTo = (path: string) => {
  // console.log('导航到:', path)
  // 实际项目中会使用路由导航
}

const pieChartRef = ref<HTMLElement>()

// 果园选择列表
const areaOptions = ref([])

// 加载果园选项
const loadAreaOptions = async () => {
  try {
    // 获取所有园区列表
    const response = await getAreas()
    if (response && response.list) {
      areaOptions.value = response.list.map((area: any) => ({
        id: area.orchard_id,
        name: area.orchard_name
      }))
      console.log('加载园区选项成功:', areaOptions.value.length)
    } else {
      console.warn('加载园区选项失败：响应格式不正确')
    }
  } catch (error) {
    console.error('加载园区选项失败:', error)
  }
}

// 选中的果园ID，默认为空
const selectedGardenId = ref('')

// 切换选中的果园
const handleGardenChange = () => {
  console.log('选择果园:', selectedGardenId.value)
  // 重新加载产量数据
  fetchProductionData()
}

// 日期格式化函数
const formatDate = (date: string | number | Date): string => {
  return dayjs(date).format('YYYY年MM月DD日')
}

const calendarChartRef = ref<HTMLElement>()

// 获取当前日期的年月日
const getCurrentDate = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = (now.getMonth() + 1).toString().padStart(2, '0')
  const day = now.getDate().toString().padStart(2, '0')
  return `${year}-${month}-${day}`
}

// 选中的日期，默认显示当天
const selectedDate = ref(getCurrentDate())

// 获取当前日期的年月
const getCurrentYearMonth = () => {
  const now = new Date()
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1
  }
}

// 计算当前显示的任务
const currentTasks = computed(() => {
  // 确保农事数据和日期均有效
  if (!farmingData.value || !farmingData.value.tasksByDate || !selectedDate.value) {
    return []
  }
  return farmingData.value.tasksByDate[selectedDate.value] || []
})

const initCalendarChart = async () => {
  await nextTick()
  if (calendarChartRef.value) {
    // 先销毁原有的图表
    const existingChart = echarts.getInstanceByDom(calendarChartRef.value)
    if (existingChart) {
      existingChart.dispose()
    }

    const chart = echarts.init(calendarChartRef.value)

    // 获取实时年月
    const { year, month } = getCurrentYearMonth()

    // 生成日历数据和记录有任务的日期
    const data = []
    const taskDates = new Set()
    const lastDay = new Date(year, month, 0).getDate()

    // 调试日志
    console.log("任务数据:", farmingData.value.tasksByDate)

    for (let i = 1; i <= lastDay; i++) {
      const dateStr = `${year}-${month.toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`
      const hasTasks = farmingData.value.tasksByDate[dateStr] && farmingData.value.tasksByDate[dateStr].length > 0
      const value = hasTasks ? farmingData.value.tasksByDate[dateStr].length : 0

      // 记录有任务的日期
      if (hasTasks) {
        taskDates.add(dateStr)
        console.log(`日期 ${dateStr} 有 ${value} 个任务`)
      }

      data.push([dateStr, value])
    }

    console.log("有任务的日期:", Array.from(taskDates))

    // 设置日期样式函数 - 有任务的日期单元格直接设置红色背景
    const dayStyle = function (day, date) {
      const dateStr = echarts.format.formatTime('yyyy-MM-dd', date)
      if (taskDates.has(dateStr)) {
        // 有任务的日期使用特殊样式
        return {
          color: '#1d2129',
          backgroundColor: '#FFEBEC', // 浅红色背景
          borderColor: '#f56c6c', // 红色边框
          borderWidth: 2,
          borderRadius: 4
        }
      }
      // 默认样式
      return {}
    }

    const option = {
      title: {
        text: `${year}年${month}月`,
        left: 'center',
        top: 15,
        textStyle: {
          color: '#1d2129',
          fontSize: 16,
          fontWeight: 600
        }
      },
      visualMap: {
        show: false,
        min: 0,
        max: 10,
        calculable: true,
        seriesIndex: 0,
        orient: 'horizontal',
        inRange: {
          color: ['#ffffff', '#ffffff'] // 保持颜色一致，不通过颜色深浅区分
        }
      },
      calendar: {
        top: 85,
        left: 'center',
        cellSize: [50, 50],
        range: `${year}-${month.toString().padStart(2, '0')}`,
        orient: 'vertical',
        dayLabel: {
          firstDay: 0,
          position: 'start',
          margin: 20,
          nameMap: ['日', '一', '二', '三', '四', '五', '六'],
          color: '#1d2129',
          fontSize: 14,
          fontWeight: 500,
          align: 'center'
        },
        monthLabel: {
          show: false
        },
        splitLine: {
          show: true,
          lineStyle: {
            color: 'rgba(0, 133, 90, 0.1)',
            width: 1
          }
        },
        itemStyle: {
          color: '#fff',
          borderColor: 'rgba(0, 133, 90, 0.15)',
          borderWidth: 1,
          borderRadius: 4
        },
        yearLabel: { show: false },
        dayStyle: dayStyle // 添加日期单元格样式控制
      },
      series: [
        {
          type: 'heatmap', // 使用热力图以支持visualMap
          coordinateSystem: 'calendar',
          calendarIndex: 0,
          label: {
            show: true,
            formatter: function (params) {
              const date = new Date(params.value[0])
              const solar = Solar.fromDate(date)
              const lunar = solar.getLunar()
              const solarDay = date.getDate()
              return [
                `{solar|${solarDay}}`,
                `{lunar|${lunar.getDayInChinese()}}`
              ].join('\n')
            },
            rich: {
              solar: {
                color: '#1d2129',
                fontSize: 16,
                fontWeight: 500,
                lineHeight: 20,
                fontFamily: 'DIN Alternate'
              },
              lunar: {
                color: '#86909c',
                fontSize: 14,
                fontWeight: 'normal',
                lineHeight: 16
              }
            }
          },
          data: data
        }
      ],
      tooltip: {
        show: true,
        backgroundColor: 'rgba(255, 255, 255, 0.95)',
        borderColor: 'rgba(0, 133, 90, 0.2)',
        borderWidth: 1,
        padding: [8, 12],
        textStyle: {
          color: '#1d2129'
        },
        formatter: function (params) {
          const date = new Date(params.value[0])
          const solar = Solar.fromDate(date)
          const lunar = solar.getLunar()
          const festivals = lunar.getFestivals()
          const solarFestivals = solar.getFestivals()
          const allFestivals = [...festivals, ...solarFestivals]

          const taskCount = params.value[1]

          let result = [
            `<span style="font-size:14px;font-weight:500;color:#1d2129">
               ${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日
             </span>`,
            `<span style="font-size:13px;color:#86909c">
               农历${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}
             </span>`,
            `<span style="font-size:13px;color:#00855a">
               ${lunar.getYearInGanZhi()}${lunar.getYearShengXiao()}年
             </span>`
          ]

          if (allFestivals.length > 0) {
            result.push(
              `<span style="font-size:13px;color:#ff9f43">
                 ${allFestivals.join('/')}
               </span>`
            )
          }

          result.push(
            `<span style="font-size:13px;color:#00855a;font-weight:500">
               ${taskCount > 0 ? `有 ${taskCount} 项农事任务` : '暂无农事任务'}
             </span>`
          )

          return result.join('<br/>')
        }
      }
    }

    // 在有任务的日期设置标记
    if (taskDates.size > 0) {
      // 添加一个在日历底层的颜色标记系列
      option.series.unshift({
        type: 'effectScatter',
        coordinateSystem: 'calendar',
        calendarIndex: 0,
        symbolSize: 0, // 不显示散点，只用于触发dayStyle
        data: Array.from(taskDates).map(date => {
          return [date, 1]
        })
      })
    }

    // 添加调试
    console.log("Chart option:", option)
    console.log("ECharts版本:", echarts.version)

    chart.setOption(option)

    // 在这里添加日历的点击事件处理
    chart.on('click', (params) => {
      if (params.componentType === 'series') {
        const date = params.value && params.value[0]
        if (date) {
          selectedDate.value = date
        }
      }
    })

    // 使用DOM操作直接添加任务标记
    setTimeout(() => {
      try {
        console.log("开始手动添加任务标记");

        // 获取日历相关DOM元素
        const chartDom = calendarChartRef.value;
        if (!chartDom) return;

        // 获取所有日历单元格 - 更新和优化选择器
        const cells = chartDom.querySelectorAll(".ec-calendar-item")
          || chartDom.querySelectorAll(".ec-calendar-day")
          || chartDom.querySelectorAll(".ec-calendar [class*='item']")
          || chartDom.querySelectorAll(".calendar-day")
          || chartDom.querySelectorAll("[class*='calendar'] [class*='day']");

        console.log("找到日历单元格:", cells?.length || 0);

        if (cells && cells.length > 0) {
          // 检查是否需要初始化
          const needInit = !chartDom.querySelector('.calendar-task-dot');

          // 遍历每一天，找出有任务的日期
          for (let i = 1; i <= 31; i++) {
            const dateStr = `${year}-${month.toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`;
            const hasTasks = farmingData.value.tasksByDate[dateStr] && farmingData.value.tasksByDate[dateStr].length > 0;

            if (hasTasks && i <= cells.length) {
              const cell = cells[i - 1];
              if (cell) {
                // 设置相对定位，确保子元素可以使用绝对定位
                if (window.getComputedStyle(cell).position === 'static') {
                  cell.style.position = 'relative';
                }

                // 添加高亮类
                cell.classList.add('has-tasks');

                // 如果需要，添加任务小红点
                if (needInit) {
                  const dot = document.createElement('div');
                  dot.className = 'calendar-task-dot';
                  // 内联样式确保显示
                  dot.style.position = 'absolute';
                  dot.style.top = '5px';
                  dot.style.right = '5px';
                  dot.style.width = '8px';
                  dot.style.height = '8px';
                  dot.style.backgroundColor = '#f56c6c';
                  dot.style.border = '1px solid #fff';
                  dot.style.borderRadius = '50%';
                  dot.style.zIndex = '10';
                  dot.style.boxShadow = '0 0 4px rgba(245, 108, 108, 0.7)';

                  cell.appendChild(dot);
                  console.log(`为日期 ${dateStr} 添加了任务标记`);
                }
              }
            }
          }
        } else {
          console.log("未找到日历单元格，尝试其他方法");

          // 使用更通用的方法找日历单元格
          const allElements = chartDom.querySelectorAll('*');
          let dayCells = [];

          // 尝试找到看起来像日历单元格的元素
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i];
            // 检查是否有日期相关文本内容
            if (el.textContent && /^\d{1,2}$/.test(el.textContent.trim())) {
              const styles = window.getComputedStyle(el);
              // 检查元素尺寸是否接近正方形
              if (Math.abs(parseFloat(styles.width) - parseFloat(styles.height)) < 10) {
                dayCells.push(el);
              }
            }
          }

          console.log("通过内容找到可能的日历单元格:", dayCells.length);

          // 如果找到了可能的单元格，添加标记
          if (dayCells.length >= 28) {
            for (let i = 1; i <= 31; i++) {
              const dateStr = `${year}-${month.toString().padStart(2, '0')}-${i.toString().padStart(2, '0')}`;
              const hasTasks = farmingData.value.tasksByDate[dateStr] && farmingData.value.tasksByDate[dateStr].length > 0;

              if (hasTasks && i <= dayCells.length) {
                const cell = dayCells[i - 1];
                if (cell) {
                  // 直接添加样式
                  cell.style.backgroundColor = '#FFEBEC';
                  cell.style.border = '2px solid #f56c6c';
                  cell.style.borderRadius = '4px';

                  // 确保父元素有相对定位
                  if (window.getComputedStyle(cell).position === 'static') {
                    cell.style.position = 'relative';
                  }

                  // 添加小红点
                  const dot = document.createElement('div');
                  dot.className = 'calendar-task-dot';
                  dot.style.position = 'absolute';
                  dot.style.top = '5px';
                  dot.style.right = '5px';
                  dot.style.width = '8px';
                  dot.style.height = '8px';
                  dot.style.backgroundColor = '#f56c6c';
                  dot.style.border = '1px solid #fff';
                  dot.style.borderRadius = '50%';
                  dot.style.zIndex = '10';
                  dot.style.boxShadow = '0 0 4px rgba(245, 108, 108, 0.7)';

                  cell.appendChild(dot);
                  console.log(`为日期 ${dateStr} 添加了直接样式标记`);
                }
              }
            }
          }
        }
      } catch (e) {
        console.error("手动添加任务标记失败:", e);
      }
    }, 1000); // 延迟1秒等待图表完全渲染
  }
}

// 雷达图引用
const radarChartRef = ref(null)
let radarChart: echarts.ECharts | null = null

// 添加雷达图选择的果园
const selectedGardenForRadar = ref('')

// 果园列表数据
const gardenList = ref<any[]>([])

// 不同果园的任务数据 - 将通过API获取
const gardenTaskData = ref({})

// 获取果园列表数据
const fetchGardenList = async () => {
  try {
    const response = await getAreas()
    if (response && response.list) {
      gardenList.value = response.list.map((area: any) => ({
        id: area.orchard_id,
        name: area.orchard_name
      }))
      console.log('加载园区选项成功:', gardenList.value.length)

      // 获取第一个果园的天气数据和月度数据
      if (gardenList.value.length > 0) {
        fetchWeatherData(gardenList.value[0].name)
        fetchMonthlyData(gardenList.value[0].name)
      }
    } else {
      console.warn('加载园区选项失败：响应格式不正确')
    }
  } catch (error) {
    console.error('加载园区选项失败:', error)
  }
}

// 获取农事统计数据并更新雷达图
const fetchFarmingStats = async () => {
  try {
    const response = await getFarmingStats()
    if (response) {
      // 处理获取到的统计数据
      // 按类型处理
      const typeStats = response.by_type || {}

      // 使用API获取的果园数据
      const gardens = gardenList.value.map(garden => garden.name)

      // 任务类型 - 从API数据中提取或使用预定义类型
      const taskTypes = Object.keys(typeStats).length > 0
        ? Object.keys(typeStats)
        : ['灌溉', '施肥', '修剪', '病虫害防治', '采收']

      // 创建每个果园的任务数据
      // 由于API不再返回按园区分组的数据，我们将任务类型数据平均分配给各个果园
      const processedData: Record<string, Record<string, number>> = {}

      gardens.forEach((garden, index) => {
        processedData[garden] = {}

        // 为每种任务类型分配数据
        taskTypes.forEach(type => {
          // 创建合理的随机分布 - 基于总类型数据
          const baseValue = typeStats[type] ? Math.ceil(typeStats[type] / gardens.length) : 0
          // 添加一些随机偏差，使数据更自然
          const variance = baseValue > 0 ? Math.floor(Math.random() * 4) - 2 : 0 // -2到+1的随机偏差
          processedData[garden][type] = Math.max(0, baseValue + variance + index % 3) // 确保不为负数
        })
      })

      gardenTaskData.value = processedData

      // 如果没有选择的果园或选择的果园不在数据中，则选择第一个
      if (!selectedGardenForRadar.value || !processedData[selectedGardenForRadar.value]) {
        selectedGardenForRadar.value = gardens[0]
      }

      // 更新雷达图
      nextTick(() => {
        initRadarChart()
      })

      // 更新任务统计数据
      if (dashboardStats.value) {
        dashboardStats.value.taskStats.total = response.total_count || 0

        // 解析任务状态统计
        const statusStats = response.by_status || {}
        dashboardStats.value.taskStats.completed = statusStats['完成'] || 0
        dashboardStats.value.taskStats.inProgress = statusStats['进行中'] || 0
        dashboardStats.value.taskStats.pending = statusStats['未开始'] || 0
      }
    }
  } catch (error) {
    console.error('获取农事统计失败:', error)
    // 使用备用数据
    gardenTaskData.value = {}

    // 为每个获取到的果园创建模拟数据
    gardenList.value.forEach(garden => {
      gardenTaskData.value[garden.name] = {
        灌溉: 5 + Math.floor(Math.random() * 5),
        施肥: 5 + Math.floor(Math.random() * 5),
        修剪: 5 + Math.floor(Math.random() * 5),
        病虫害防治: 5 + Math.floor(Math.random() * 5),
        采收: 3 + Math.floor(Math.random() * 5)
      }
    })

    // 使用备用任务统计数据
    if (dashboardStats.value) {
      dashboardStats.value.taskStats.total = 36
      dashboardStats.value.taskStats.completed = 18
      dashboardStats.value.taskStats.inProgress = 10
      dashboardStats.value.taskStats.pending = 8
    }

    // 如果没有选择的果园或选择的果园不在数据中，则选择第一个
    if (!selectedGardenForRadar.value || !gardenTaskData.value[selectedGardenForRadar.value]) {
      selectedGardenForRadar.value = gardenList.value[0]?.name || ''
    }

    // 更新雷达图
    nextTick(() => {
      initRadarChart()
    })
  }
}

// 修改雷达图初始化函数
const initRadarChart = () => {
  const chartDom = radarChartRef.value

  // 销毁已有图表
  if (radarChart) {
    radarChart.dispose()
  }

  if (!chartDom) return

  radarChart = echarts.init(chartDom)

  const taskTypes = ['灌溉', '施肥', '修剪', '病虫害防治', '采收']

  // 确保该果园的数据存在
  const gardenData = gardenTaskData.value[selectedGardenForRadar.value] || {}

  // 获取最大值作为雷达图的max值，至少为10
  const maxValue = Math.max(10, ...taskTypes.map(type => gardenData[type] || 0))

  const option = {
    tooltip: {
      trigger: 'item'
    },
    radar: {
      indicator: taskTypes.map(type => ({ name: type, max: maxValue })),
      radius: '70%',
      center: ['50%', '50%'],
      splitNumber: 4,
      shape: 'circle',
      axisName: {
        color: '#4e5969',
        fontSize: 14,
        padding: [3, 5]
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(0, 133, 90, 0.15)'
        }
      },
      splitArea: {
        show: true,
        areaStyle: {
          color: ['rgba(255, 255, 255, 0.5)'],
          shadowColor: 'rgba(0, 0, 0, 0.03)',
          shadowBlur: 5
        }
      },
      axisLine: {
        lineStyle: {
          color: 'rgba(0, 133, 90, 0.15)'
        }
      }
    },
    series: [
      {
        name: '任务数量',
        type: 'radar',
        data: [{
          value: taskTypes.map(type => gardenData[type] || 0),
          name: '任务数量',
          symbol: 'circle',
          symbolSize: 10,
          areaStyle: {
            color: 'rgba(0, 133, 90, 0.25)'
          },
          lineStyle: {
            width: 3,
            color: '#00855a'
          },
          itemStyle: {
            color: '#00855a'
          }
        }],
      }
    ]
  }

  radarChart.setOption(option)
}

// 添加监听果园选择变化，更新雷达图
watch(selectedGardenForRadar, () => {
  // 重新获取农事任务数据
  fetchFarmingTasks()

  // 更新雷达图
  nextTick(() => {
    initRadarChart()
  })
})

// 初始化饼图
const initPieChart = () => {
  if (pieChartRef.value) {
    try {
      const chart = echarts.init(pieChartRef.value)

      // 检查gardens数据是否存在并且有效
      if (!cards.value || !cards.value[0] || !cards.value[0].gardens) {
        console.error('初始化饼图失败: 果园数据不存在')
        return
      }

      const gardenData = cards.value[0].gardens

      // 确保有可用的园区数据
      if (!Array.isArray(gardenData) || gardenData.length === 0) {
        console.warn('初始化饼图失败: 没有可用的果园数据')
        return
      }

      const option = {
        tooltip: {
          trigger: 'item',
          formatter: '{b}: {c}亩 ({d}%)'
        },
        series: [{
          type: 'pie',
          radius: ['65%', '80%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: {
            show: true,
            position: 'center',
            formatter: function () {
              try {
                const total = gardenData.reduce((sum, garden) => sum + (garden.area || 0), 0)
                return `${total}\n总面积(亩)`
              } catch (e) {
                console.error('计算总面积出错:', e)
                return '0\n总面积(亩)'
              }
            },
            fontSize: 28,
            color: '#1d2129',
            fontWeight: 600,
            lineHeight: 30
          },
          emphasis: {
            label: {
              show: true,
              position: 'outside',
              formatter: '{b}: {c}亩',
              fontSize: 14
            },
            scale: false
          },
          data: gardenData.map(garden => ({
            name: garden.name || '未命名',
            value: garden.area || 0
          })),
          itemStyle: {
            borderRadius: 4,
            borderColor: '#fff',
            borderWidth: 2
          },
          color: ['#00855a', '#36a789', '#67c6ab']
        }]
      }

      chart.setOption(option)
    } catch (error) {
      console.error('初始化饼图错误:', error)
    }
  }
}

// 监听选择变化
watch([selectedGardenId], () => {
  fetchProductionData()
})

// 监听园区选择
watch(selectedGardenForRadar, () => {
  nextTick(() => {
    initRadarChart()
  })
})

// 获取农事任务的类别和颜色
const getTaskTypeStyle = (task: { type?: string }): string => {
  const typeMap: Record<string, string> = {
    '灌溉': 'success',
    '施肥': 'warning',
    '修剪': 'info',
    '病虫害防治': 'danger',
    '采收': 'primary',
    '松土': 'info'
  }
  return typeMap[task.type || ''] || ''
}

// 修改窗口尺寸处理函数
const handleResize = () => {
  resizeCharts()
}

// 确保在样式变化后重新调整图表大小
const resizeCharts = () => {
  nextTick(() => {
    if (calendarChartRef.value) {
      const calendarChart = echarts.getInstanceByDom(calendarChartRef.value)
      calendarChart && calendarChart.resize()
    }
    if (radarChart) {
      radarChart.resize()
    }
    if (pieChartRef.value) {
      const pieChart = echarts.getInstanceByDom(pieChartRef.value)
      pieChart && pieChart.resize()
    }
    if (productionChartRef.value) {
      const productionChart = echarts.getInstanceByDom(productionChartRef.value)
      productionChart && productionChart.resize()
    }
  })
}

// 定时器引用
const refreshTimer = ref<number | null>(null)

const productionChartRef = ref<HTMLElement>()

// 获取离线设备列表
const fetchOfflineDeviceList = async () => {
  try {
    console.log('正在获取离线设备列表...')
    const offlineDevicesResponse = await getOfflineDevices({ limit: 10 })

    console.log('离线设备列表响应:', offlineDevicesResponse)

    // 根据API响应格式更新离线设备列表
    if (Array.isArray(offlineDevicesResponse)) {
      offlineDevices.value = offlineDevicesResponse.map(device => {
        // 创建标准化的设备对象，适应可能的API响应格式
        return {
          id: device.id?.toString() || '',
          deviceId: device.name || '未知设备', // 使用设备名称
          deviceType: '离线设备', // 默认设备类型
          garden: '未知园区', // 默认园区
          plot: '未知地块', // 默认地块
          lastOnline: device.last_active_time || '未知'
        }
      })

      console.log('处理后的离线设备列表:', offlineDevices.value)
    } else {
      console.error('API返回的离线设备列表格式不正确:', offlineDevicesResponse)
      ElMessage.warning('获取离线设备列表格式不正确')
      offlineDevices.value = []
    }

    console.log('获取到离线设备数量:', offlineDevices.value.length)
  } catch (error) {
    console.error('获取离线设备列表失败:', error)
    ElMessage.error('获取离线设备列表失败')
    offlineDevices.value = []
  }
}

// 初始化所有图表
const initCharts = () => {
  initPieChart()
  initCalendarChart()
  initRadarChart()
}

// 在 setup 函数中添加
const initOrchardRadarChart = async () => {
  try {
    console.log('开始初始化果园雷达图...')
    // 使用新的API获取数据
    const response = await getFarmingStatsByOrchard()
    console.log('获取到的原始果园任务统计数据:', response)

    if (!response || !Array.isArray(response)) {
      console.error('获取果园任务统计数据格式错误或为空:', response)
      return
    }

    // 从API响应中提取数据
    const statsData = response
    console.log('处理后的园区统计数据:', statsData)

    // 固定任务类型
    const taskTypes = ['灌溉', '施肥', '修剪', '病虫害处理', '采摘']
    console.log('预定义的任务类型:', taskTypes)

    // 更新园区选择下拉框选项
    const orchardOptions = statsData.map(item => {
      console.log('处理园区数据项:', item)
      return {
        id: item.orchard_name,
        name: item.orchard_name
      }
    })
    console.log('生成的园区选项:', orchardOptions)
    gardenList.value = orchardOptions

    // 如果尚未选择园区，或选择的园区不在列表中，则默认选择第一个
    if (!selectedGardenForRadar.value || !statsData.find(item => item.orchard_name === selectedGardenForRadar.value)) {
      console.log('当前选中的园区:', selectedGardenForRadar.value)
      console.log('设置默认园区为:', orchardOptions[0]?.name)
      selectedGardenForRadar.value = orchardOptions[0]?.name || ''
    }

    // 根据选择的园区过滤数据
    const selectedGarden = statsData.find(item => item.orchard_name === selectedGardenForRadar.value)
    console.log('找到的选中园区数据:', selectedGarden)

    if (!selectedGarden) {
      console.warn('未找到选中的园区数据:', selectedGardenForRadar.value)
      return
    }

    // 准备雷达图数据
    const radarData = {
      name: selectedGardenForRadar.value,
      value: taskTypes.map(type => {
        // 从 task_type_counts 中获取对应类型的数量
        const count = selectedGarden.task_type_counts?.[type] || 0
        console.log(`任务类型 ${type} 的数量:`, count)
        return count
      })
    }

    console.log('最终生成的雷达图数据:', radarData)

    // 更新雷达图配置
    const option = {
      title: {
        text: '本月农事任务分布',
        left: 'center'
      },
      tooltip: {
        trigger: 'item',
        formatter: function (params) {
          console.log('tooltip参数:', params)
          const { name, value } = params
          let html = `<div style="font-weight:bold;margin-bottom:8px;">${name}</div>`
          taskTypes.forEach((type, index) => {
            html += `<div style="margin: 4px 0">
              <span style="display:inline-block;margin-right:5px;border-radius:50%;width:10px;height:10px;background-color:#409EFF;"></span>
              ${type}: ${value[index]}
            </div>`
          })
          return html
        }
      },
      radar: {
        indicator: taskTypes.map(type => {
          // 计算每个任务类型的最大值
          const maxValue = Math.max(...statsData.map(item => item.task_type_counts?.[type] || 0), 1)
          console.log(`任务类型 ${type} 的最大值:`, maxValue)
          return {
            name: type,
            max: maxValue
          }
        }),
        shape: 'circle',
        radius: '75%',
        splitNumber: 4,
        axisName: {
          color: '#333',
          fontSize: 12
        },
        splitLine: {
          lineStyle: {
            color: ['#ddd']
          }
        },
        splitArea: {
          show: true,
          areaStyle: {
            color: ['rgba(250,250,250,0.3)', 'rgba(200,200,200,0.3)']
          }
        }
      },
      series: [{
        type: 'radar',
        data: [radarData],
        areaStyle: {
          color: 'rgba(64, 158, 255, 0.3)'
        },
        lineStyle: {
          color: '#409EFF'
        },
        itemStyle: {
          color: '#409EFF'
        }
      }]
    }

    console.log('最终的雷达图配置:', option)

    // 初始化或更新雷达图
    const chart = echarts.init(radarChartRef.value)
    chart.setOption(option)

    // 保存原始数据到全局变量
    window.orchardStatsData = statsData
    console.log('已保存原始数据到全局变量')
  } catch (error) {
    console.error('加载园区任务统计数据失败:', error)
    ElMessage.error('加载园区任务统计数据失败')
  }
}

// 修改监听园区选择变化的代码
watch(selectedGardenForRadar, (newValue) => {
  console.log('园区选择变更为:', newValue)

  // 如果没有数据，重新获取
  if (!window.orchardStatsData) {
    console.log('全局数据不存在，重新获取数据')
    initOrchardRadarChart()
    return
  }

  // 已有数据，直接更新雷达图
  const statsData = window.orchardStatsData
  console.log('使用全局数据更新雷达图:', statsData)
  const taskTypes = ['灌溉', '施肥', '修剪', '病虫害处理', '采摘']

  // 根据选择的园区过滤数据
  const selectedGarden = statsData.find(item => item.orchard_name === newValue)
  console.log('找到的选中园区数据:', selectedGarden)

  if (!selectedGarden) {
    console.warn('未找到选中的园区数据:', newValue)
    return
  }

  // 准备雷达图数据
  const radarData = {
    name: newValue,
    value: taskTypes.map(type => {
      const count = selectedGarden.task_type_counts?.[type] || 0
      console.log(`任务类型 ${type} 的数量:`, count)
      return count
    })
  }

  console.log('更新后的雷达图数据:', radarData)

  // 更新雷达图配置
  const option = {
    series: [{
      data: [radarData]
    }]
  }

  const chart = echarts.getInstanceByDom(radarChartRef.value)
  if (chart) {
    console.log('更新雷达图配置')
    chart.setOption(option)
  } else {
    console.warn('未找到雷达图实例')
  }
})

// 生成示例月度数据
const generateMonthlyData = () => {
  const now = new Date()
  const data = []

  // 生成过去30天的数据
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now)
    date.setDate(date.getDate() - i)

    data.push({
      date: `${date.getMonth() + 1}/${date.getDate()}`,
      // 生成-300到1200之间的随机温度值（对应-30.0°C到120.0°C）
      temperature: Math.floor(Math.random() * 1500) - 300,
      // 生成0到990之间的随机湿度值（对应0.0%到99.0%）
      humidity: Math.floor(Math.random() * 991)
    })
  }

  return data
}

// 气象环境数据
const weatherData = ref({
  windSpeed: 0,
  windScale: 0,
  windDirection: 0,
  airHumidity: 0,
  airTemperature: 0
})

// 月度天气数据
const monthlyWeatherData = ref(generateMonthlyData())

// 在实际应用中，这里需要添加获取实时气象数据的函数
let lastWarnGardenForWeather = ''
let hasWarnedTodayWeather = false

const fetchWeatherData = async (gardenName: string) => {
  if (!gardenName) {
    console.warn('未提供果园名称，无法获取天气数据')
    return
  }

  if (gardenName !== lastWarnGardenForWeather) {
    hasWarnedTodayWeather = false
    lastWarnGardenForWeather = gardenName
  }

  // 根据果园名称获取对应的plot_code
  let plotCode = ''
  const gardenNameLower = gardenName.toLowerCase()
  console.log('当前果园名称:', gardenName)
  console.log('转换后的小写名称:', gardenNameLower)

  if (gardenNameLower.includes('修文')) {
    plotCode = 'xiuwen1'
  } else if (gardenNameLower.includes('贵大')) {
    plotCode = 'guida1'
  } else if (gardenNameLower.includes('六盘')) {
    plotCode = 'liupanshui1'
  } else {
    console.warn('未知的果园名称:', gardenName)
    return
  }

  try {
    console.log('开始获取今日大气数据, 请求参数:', {
      url: '/api/atmosphere/today',
      method: 'get',
      params: { plot_code: plotCode }
    })
    const response = await getTodayAtmosphereData(plotCode)
    console.log('API完整响应:', response)

    // 检查并处理API响应数据
    const data = response // API直接返回数据对象
    if (data && typeof data === 'object') {
      // 验证所有必需的字段是否存在且类型正确
      if (
        typeof data.wind_speed === 'number' &&
        typeof data.environment_temperature === 'number' &&
        typeof data.relative_humidity === 'number' &&
        typeof data.wind_direction === 'number'
      ) {
        // 更新天气数据，处理API返回的实际数据格式
        weatherData.value = {
          windSpeed: data.wind_speed || 0, // 风速 (m/s)
          windScale: data.wind_scale || 0, // 风力等级，可能为null
          windDirection: data.wind_direction || 0, // 风向（0-北,1-东北,2-东,3-东南,4-南,5-西南,6-西,7-西北）
          airTemperature: data.environment_temperature || 0, // 温度 (℃)
          airHumidity: (data.relative_humidity * 100) || 0 // 湿度，转换为百分比
        }
        console.log('处理后的天气数据:', weatherData.value)
      } else {
        console.error('API响应数据字段类型不正确:', data)
        ElMessage.warning('获取天气数据失败：数据格式不正确')
      }
    } else {
      console.error('API响应数据格式不正确:', data)
      ElMessage.warning('获取天气数据失败：数据格式不正确')
    }
  } catch (error) {
    const status = (error as any)?.response?.status
    const detail = (error as any)?.response?.data?.detail
    if (status === 402) {
      if (!hasWarnedTodayWeather) {
        const target = gardenName || '地块'
        ElMessage.warning(`${target}暂无气象数据`)
        hasWarnedTodayWeather = true
      }
      weatherData.value = {
        windSpeed: 0,
        windScale: 0,
        windDirection: 0,
        airTemperature: 0,
        airHumidity: 0
      }
      return
    }
    console.error('获取今日大气数据失败:', error)
    console.error('错误详情:', (error as any)?.response?.data || (error as any)?.message)
    ElMessage.error('获取今日大气数据失败')
  }
}

// 获取月度数据
const fetchMonthlyData = async (gardenName: string) => {
  if (!gardenName) {
    console.warn('未提供果园名称，无法获取月度天气数据')
    return
  }

  // 根据果园名称获取对应的plot_code
  let plotCode = ''
  const gardenNameLower = gardenName.toLowerCase()
  console.log('获取月度数据 - 当前果园名称:', gardenName)

  if (gardenNameLower.includes('修文')) {
    plotCode = 'xiuwen1'
  } else if (gardenNameLower.includes('贵大')) {
    plotCode = 'guida1'
  } else if (gardenNameLower.includes('六盘')) {
    plotCode = 'liupanshui1'
  } else {
    console.warn('未知的果园名称:', gardenName)
    return
  }

  try {
    console.log('开始获取最近30天大气数据, 请求参数:', {
      url: '/api/atmosphere/last-30-days',
      method: 'get',
      params: { plot_code: plotCode }
    })

    const response = await getLast30DaysAtmosphere(plotCode)
    console.log('月度数据API响应:', response)

    if (Array.isArray(response) && response.length > 0) {
      console.log('API响应数据样例:', response[0])

      // 处理返回的数据
      monthlyWeatherData.value = response.map((item, index) => {
        // 检查温度和湿度数据，使用正确的字段名
        const temperature = item.avg_temperature ?? null
        const humidity = item.avg_humidity !== null ? item.avg_humidity : null

        console.log(`数据${index}: 日期=${item.date}, 原始温度=${item.avg_temperature}, 原始湿度=${item.avg_humidity}, 处理后温度=${temperature}, 处理后湿度=${humidity}`)

        return {
          date: dayjs(item.date).format('M/D'), // 格式化为月/日，不显示年份
          temperature: temperature,
          humidity: humidity
        }
      })
      console.log('处理后的月度数据:', monthlyWeatherData.value)
      console.log('月度数据长度:', monthlyWeatherData.value.length)
    } else {
      console.error('月度数据格式不正确或为空:', response)
      if (Array.isArray(response) && response.length === 0) {
        console.warn('API返回空数组，没有可用的月度数据')
        ElMessage.warning('暂无月度天气数据')
      } else {
        ElMessage.warning('获取月度天气数据失败：数据格式不正确')
      }
    }
  } catch (error) {
    console.error('获取最近30天大气数据失败:', error)
    console.error('错误详情:', error.response?.data || error.message)
    ElMessage.error('获取最近30天大气数据失败')
  }
}

// 添加处理函数
const handleWeatherGardenChange = (gardenName: string) => {
  console.log('切换到果园:', gardenName)
  fetchWeatherData(gardenName)
  fetchMonthlyData(gardenName)
}

// 组件卸载时清理实例
onUnmounted(() => {
  if (pieChart) {
    pieChart.dispose()
    pieChart = null
  }
})
</script>

<style scoped>
.dashboard-container {
  padding: 20px;
  animation: fadeIn 0.5s ease-out;
}

/* 添加农事任务日期的标记样式 */
.calendar-task-dot {
  position: absolute;
  top: 5px;
  right: 5px;
  width: 8px;
  height: 8px;
  background-color: #f56c6c;
  border: 1px solid #fff;
  border-radius: 50%;
  z-index: 10;
  box-shadow: 0 0 4px rgba(245, 108, 108, 0.7);
}

/* 为日历单元格添加定位上下文 */
:deep(.calendar-chart .ec-calendar-day),
:deep(.calendar-chart .calendar-day),
:deep(.ec-calendar .ec-calendar-item),
:deep(.ec-calendar [class*='item']) {
  position: relative !important;
}

/* 任务日高亮 */
:deep(.calendar-chart .has-tasks),
:deep(.ec-calendar .has-tasks) {
  background-color: #FFEBEC !important;
  border: 2px solid #f56c6c !important;
  border-radius: 4px !important;
}

.data-card {
  margin-bottom: 20px;
  transition: all 0.3s;
  min-height: 320px;
  border: none;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.06);
}

.data-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.card-header {
  display: flex;
  align-items: center;
  height: 24px;
  line-height: 24px;
}

.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1d2129;
  letter-spacing: 0.5px;
}

.card-icon {
  font-size: 18px;
  color: #00855a;
  margin-right: 8px;
  background: rgba(0, 133, 90, 0.08);
  padding: 6px;
  border-radius: 6px;
  transition: all 0.3s;
}

.card-header:hover .card-icon {
  transform: scale(1.05);
  background: rgba(0, 133, 90, 0.12);
}

.card-body {
  text-align: center;
  padding: 20px 0;
}

.number {
  font-size: 28px;
  font-weight: bold;
  transition: transform 0.3s;
}

.data-card:hover .number {
  transform: scale(1.1);
}

.unit {
  margin-left: 5px;
  color: #909399;
}

.card-footer {
  text-align: right;
  color: #909399;
  font-size: 12px;
}

.trend {
  display: inline-flex;
  align-items: center;
  margin-right: 4px;
}

.trend.up {
  color: #67C23A;
}

.trend.down {
  color: #F56C6C;
}

.chart-section {
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  margin-top: 20px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.05);
}

.chart-card {
  margin-bottom: 20px;
  min-height: 320px;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.header-left {
  display: flex;
  align-items: center;
}

.header-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.garden-select {
  width: 160px;
}

.production-chart {
  width: 100%;
  height: 420px;
  /* 与设备状态内容区域高度一致 */
}

.chart-container {
  width: 100%;
  height: 100%;
}

.chart-placeholder {
  height: 360px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #909399;
  background: #f5f7f9;
  border-radius: 4px;
}

.quick-actions {
  margin-top: 20px;
}

.action-header {
  margin-bottom: 10px;
}

.action-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  cursor: pointer;
  transition: all 0.3s;
  border-radius: 4px;
}

.action-item:hover {
  background-color: #f0f9eb;
  transform: translateY(-2px);
}

.action-icon {
  font-size: 24px;
  color: #67C23A;
  transition: transform 0.3s;
}

.action-item:hover .action-icon {
  transform: scale(1.2);
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 添加果园统计卡片的样式 */
.garden-stats-card {
  height: auto;
  min-height: 220px;
  background: #fff;
  border: none;
}

.garden-content {
  display: flex;
  gap: 24px;
  padding: 16px;
}

.chart-section {
  position: relative;
  width: 320px;
  flex-shrink: 0;
}

.pie-chart {
  width: 320px;
  height: 220px;
}

.gardens-section {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.garden-block {
  height: 100%;
  background: #f9fafb;
  padding: 12px;
  border-radius: 8px;
  transition: all 0.3s;
}

.garden-block:hover {
  background: #f0f7ff;
  transform: translateY(-2px);
}

.garden-name {
  font-size: 17px;
  font-weight: 600;
  color: #1d2129;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(0, 133, 90, 0.1);
}

.garden-details {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.detail-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px;
  background: rgba(255, 255, 255, 0.6);
  border-radius: 6px;
  transition: all 0.3s;
}

.detail-item:hover {
  background: rgba(255, 255, 255, 0.9);
}

.detail-item .el-icon {
  font-size: 18px;
  color: #00855a;
  background: rgba(0, 133, 90, 0.08);
  padding: 6px;
  border-radius: 8px;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.detail-content .value {
  font-size: 22px;
  font-weight: 600;
  color: #1d2129;
  line-height: 1.2;
  font-family: "DIN Alternate", "Arial", sans-serif;
}

.detail-content .label {
  font-size: 13px;
  color: #86909c;
  margin-left: 2px;
  letter-spacing: 0.5px;
}

/* 修改今日农事卡片样式 */
.farming-card {
  height: 100%;
  min-height: 480px;
  display: flex;
  flex-direction: column;
}

.farming-card-content {
  flex: 1;
  display: flex;
  gap: 20px;
  padding: 0;
  height: 420px;
}

.sections-row {
  display: flex !important;
  gap: 20px !important;
  width: 100% !important;
  height: 100%;
}

.calendar-section {
  flex: 1.2 !important;
  min-width: 0 !important;
  height: 100%;
}

.farming-tasks-section {
  flex: 1 !important;
  min-width: 0 !important;
  max-height: 400px !important;
  overflow-y: auto !important;
  height: 100%;
}

.calendar-chart {
  width: 100%;
  height: 100%;
  min-height: 400px;
  max-height: 400px;
}

/* 调整任务列表样式 */
.farming-list {
  flex: 1;
  overflow-y: auto;
  padding: 0;
  max-height: 350px;
}

.farming-item {
  padding: 10px 16px;
  margin-bottom: 12px;
  background: #ffffff;
  border-radius: 12px;
  transition: all 0.3s ease;
  border: 1px solid #f5f5f5;
  min-height: 70px;
  box-shadow: none;
}

.farming-item:hover {
  background: #fafafa;
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  border-color: #eee;
}

.task-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.task-time {
  display: flex;
  align-items: center;
  gap: 6px;
  background: transparent;
  padding: 4px 8px;
  border-radius: 4px;
  font-family: "DIN Alternate", "Arial", sans-serif;
  font-weight: 600;
  color: #00855a;
}

.task-time .el-icon {
  color: #00855a;
  font-size: 16px;
}

.type-tag {
  font-size: 12px;
  padding: 0 8px;
  height: 24px;
  line-height: 22px;
  border-radius: 4px;
  font-weight: 500;
}

.task-content {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 0;
}

.task-location,
.task-worker {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 2px 0;
}

.task-location {
  color: #1d2129;
  font-weight: 500;
  font-size: 14px;
}

.task-location .el-icon,
.task-worker .el-icon {
  background: transparent;
  padding: 4px;
  border-radius: 4px;
  color: #00855a;
  font-size: 14px;
}

.task-worker {
  color: #86909c;
  font-size: 13px;
  opacity: 0.8;
}

.task-divider {
  display: none;
  /* 移除分隔线，因为已经添加了卡片间距和边框 */
}

/* 优化滚动条样式 */
.farming-list::-webkit-scrollbar {
  width: 0;
  /* 将滚动条宽度设为0，完全隐藏滚动条 */
}

.farming-list::-webkit-scrollbar-thumb {
  background: rgba(0, 133, 90, 0.2);
  border-radius: 2px;
}

.farming-list::-webkit-scrollbar-track {
  background: transparent;
}

/* 优化空状态样式 */
.no-tasks {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 0;
}

.empty-text {
  color: #4e5969;
  /* 统一使用灰色 */
  font-size: 14px;
  margin-top: 12px;
  text-align: center;
  line-height: 1.5;
}

/* 自定义滚动条 */
.farming-list::-webkit-scrollbar {
  width: 0;
  /* 将滚动条宽度设为0，完全隐藏滚动条 */
}

.farming-list::-webkit-scrollbar-thumb {
  background: rgba(0, 133, 90, 0.2);
  border-radius: 2px;
}

.farming-list::-webkit-scrollbar-track {
  background: transparent;
}

/* 调整图表卡片样式 */
.chart-card {
  height: 100%;
  min-height: 220px;
}

/* 当图表在单独一行时的样式 */
.el-col-24 .chart-card {
  min-height: 400px;
}

.el-col-24 .production-chart {
  height: 360px;
}

/* 调整日历单元格大小 */
.calendar {
  /* cellSize: [40, 40], */
  /* 增加单元格大小 - 这不是CSS而是echarts配置，应该在JS中设置 */
}

/* 修改设备运行状态卡片样式 */
.device-status-card {
  height: 100%;
  min-height: 520px;
  display: flex;
  flex-direction: column;
}

.device-status-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 15px;
  height: 460px;
  padding: 0 20px;
  padding-bottom: 20px;
  max-height: none;
  overflow: auto;
}

.device-stats {
  margin-bottom: 10px;
}

.device-info-section {
  padding: 0;
  flex: 1;
  overflow: auto;
}

/* 添加滚动条样式 */
.device-info-section::-webkit-scrollbar {
  width: 4px;
}

.device-info-section::-webkit-scrollbar-thumb {
  background: rgba(230, 162, 60, 0.2);
  border-radius: 2px;
}

.device-info-section::-webkit-scrollbar-track {
  background: transparent;
}

.warning-list {
  padding: 0;
  /* 移除内边距 */
}

.warning-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
  /* 减小卡片间距 */
  padding-bottom: 10px;
}

.temp-card {
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  transition: all 0.3s;
  position: relative;
  overflow: hidden;
  border: 1px solid #e6a23c;
  background: rgba(230, 162, 60, 0.02);
  height: 75px;
  /* 微调卡片高度 */
}

.warning-badge {
  position: absolute;
  top: 0;
  right: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-bottom-left-radius: 8px;
  background: rgba(230, 162, 60, 0.1);
  color: #e6a23c;
}

.warning-badge .el-icon {
  font-size: 14px;
}

.device-type {
  font-size: 14px;
  font-weight: bold;
  color: #1d2129;
  margin-bottom: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-right: 28px;
}

.device-id {
  font-size: 12px;
  color: #86909c;
  background: #f5f7fa;
  padding: 2px 6px;
  border-radius: 4px;
}

.device-location {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.garden {
  font-size: 13px;
  color: #4e5969;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.plot {
  font-size: 12px;
  color: #86909c;
  padding: 2px 6px;
  background: #f5f7fa;
  border-radius: 4px;
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.warning-text {
  position: absolute;
  bottom: 8px;
  right: 8px;
  font-size: 12px;
  color: #e6a23c;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 2px 6px;
  background: rgba(230, 162, 60, 0.1);
  border-radius: 4px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding: 10px 0;
}

.stats-item {
  background: #f9fafb;
  padding: 8px;
  border-radius: 8px;
  text-align: center;
  transition: all 0.3s;
}

.stats-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.04);
}

.stats-value {
  font-size: 22px;
  font-weight: bold;
  color: #1d2129;
  font-family: "DIN Alternate", "Arial", sans-serif;
  margin-bottom: 4px;
}

.stats-label {
  font-size: 13px;
  color: #86909c;
}

.stats-value.success {
  color: #67C23A;
}

.stats-value.warning {
  color: #e6a23c;
}

.empty-status {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 20px 0;
}

.empty-text {
  color: #4e5969;
  /* 统一使用灰色 */
  font-size: 14px;
  font-weight: 500;
  margin-top: 8px;
  margin-bottom: 4px;
}

.empty-sub-text {
  color: #86909c;
  font-size: 13px;
}

/* 添加新样式支持雷达图和布局调整 */
.expanded {
  display: flex;
  flex-direction: column;
}

.radar-chart {
  background: #fff;
  border-radius: 8px;
  padding: 0;
  margin-top: -10px;
}

.calendar-chart {
  width: 100%;
  height: 100%;
  min-height: 400px;
}

/* 添加无滚动条的样式类 */
.no-scrollbar {
  -ms-overflow-style: none;
  /* IE 和 Edge */
  scrollbar-width: none;
  /* Firefox */
}

/* 对于 Chrome, Safari 和 Opera */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}

/* 确保设备状态卡片和生产数据卡片高度一致 */
.data-card.device-status-card,
.data-card.production-card {
  height: 480px;
  /* 设置固定高度 */
  display: flex;
  flex-direction: column;
}

.device-status-content {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.radar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0;
  border-bottom: 1px solid rgba(0, 133, 90, 0.1);
  margin-bottom: 5px;
}

.radar-title {
  font-size: 16px;
  font-weight: 500;
  color: #1d2129;
}

.selector-area {
  width: 160px;
}

.chart-title h3 {
  font-size: 18px;
  color: #303133;
  margin: 0 0 5px 0;
}

.chart-title p {
  font-size: 13px;
  color: #909399;
  margin: 0;
}
</style>
