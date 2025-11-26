<template>
  <el-card shadow="hover" class="weather-card">
    <template #header>
      <div class="card-header">
        <el-icon class="card-icon"><Sunny /></el-icon>
        <span class="card-title">环境数据</span>
        <div class="selector-area" style="margin-left: auto;">
          <el-select 
            v-model="selectedGarden" 
            placeholder="选择果园"
            size="small"
            @change="handleGardenChange"
          >
            <el-option
              v-for="garden in gardenList"
              :key="garden.name"
              :label="garden.name"
              :value="garden.name"
            />
          </el-select>
        </div>
      </div>
    </template>
    
    <div class="weather-content">
      <!-- 左侧：风向和风速区域 -->
      <div class="weather-section wind-section">
        <div class="wind-compass">
          <div class="compass-container" ref="compassRef"></div>
          <div class="wind-info">
            <div class="wind-speed">
              <span class="value">{{ formatWindSpeed(weatherData.windSpeed) }}</span>
              <span class="unit">m/s</span>
            </div>
            <div class="wind-scale">
              风力{{ weatherData.windScale }}级
            </div>
            <div class="env-data">
              <div class="today-label">今日实时数据</div>
              <div class="temp-info">
                <el-icon><Sunny /></el-icon>
                <span class="value">{{ formatTemp(weatherData.airTemperature) }}°C</span>
              </div>
              <div class="humid-info">
                <el-icon><Bowl /></el-icon>
                <span class="value">{{ formatHumidity(weatherData.airHumidity) }}%</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右侧：温湿度月度趋势图 -->
      <div class="weather-section trend-section">
        <div class="trend-chart" ref="trendChartRef"></div>
      </div>
    </div>

    <!-- 土壤数据图表区域 -->
    <div class="soil-data-section">
      <!-- 主图表：双Y轴折线+柱状组合 -->
      <div class="main-chart" ref="mainChartRef" style="width: 100%; height: 420px;"></div>
      <!-- 副图表：散点气泡图 -->
      <div class="scatter-chart" ref="scatterChartRef"></div>
    </div>
  </el-card>
</template>

<script setup>
import { ref, onMounted, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import { Sunny, Bowl } from '@element-plus/icons-vue'
import { getTodayAtmosphereData, getLast7DaysSoilData, getMonthlySoilNPK } from '@/api/visualization'
import { ElMessage } from 'element-plus'
import dayjs from 'dayjs'

const props = defineProps({
  weatherData: {
    type: Object,
    required: true
  },
  // 添加月度数据属性
  monthlyData: {
    type: Array,
    default: () => []
  },
  gardenList: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['garden-change'])

const compassRef = ref(null)
const tempGaugeRef = ref(null)
const humidGaugeRef = ref(null)

let compassChart = null
let tempGaugeChart = null
let humidGaugeChart = null
let trendChart = null
const trendChartRef = ref(null)

const selectedGarden = ref('')

// 格式化风速数据
const formatWindSpeed = (speed) => {
  return speed.toFixed(1)
}

// 格式化温度数据
const formatTemp = (temp) => {
  return temp.toFixed(1)
}

// 格式化湿度数据
const formatHumidity = (humidity) => {
  return humidity.toFixed(1)
}

// 初始化风向罗盘图
const initCompassChart = () => {
  if (!compassRef.value) return
  
  compassChart = echarts.init(compassRef.value)
  const option = {
    series: [{
      type: 'gauge',
      radius: '100%',
      startAngle: 90,
      endAngle: -270,
      min: 0,
      max: 360,
      splitNumber: 8,
      axisLine: {
        lineStyle: {
          width: 8,
          color: [[1, '#E3F2FD']]
        }
      },
      axisTick: {
        show: true,
        splitNumber: 8
      },
      splitLine: {
        show: true,
        length: 15,
        lineStyle: {
          width: 2,
          color: '#999'
        }
      },
      axisLabel: {
        distance: 20,
        fontSize: 14,
        color: '#303133',
        formatter: function(value) {
          const labels = {
            0: '北',
            45: '东北',
            90: '东',
            135: '东南',
            180: '南',
            225: '西南',
            270: '西',
            315: '西北'
          }
          return labels[value] || ''
        }
      },
      pointer: {
        show: true,
        length: '60%',
        itemStyle: {
          color: '#303133'
        }
      },
      detail: {
        show: false
      },
      title: {
        show: false
      },
      data: [{
        // 将0-7的风向值转换为角度：0=北(0°), 1=东北(45°), 2=东(90°)...
        value: props.weatherData.windDirection * 45
      }]
    }]
  }
  compassChart.setOption(option)
}

// 初始化温度仪表盘
const initTempGauge = () => {
  if (!tempGaugeRef.value) return
  
  tempGaugeChart = echarts.init(tempGaugeRef.value)
  const option = {
    series: [{
      type: 'gauge',
      min: -40,
      max: 120,
      axisLine: {
        lineStyle: {
          width: 8,
          color: [
            [0.2, '#91CC75'],  // 低温
            [0.8, '#5470C6'],  // 适中
            [1, '#EE6666']     // 高温
          ]
        }
      },
      pointer: {
        itemStyle: {
          color: '#303133'
        }
      },
      axisTick: {
        distance: -8,
        length: 6,
        lineStyle: {
          color: '#fff',
          width: 2
        }
      },
      splitLine: {
        distance: -8,
        length: 12,
        lineStyle: {
          color: '#fff',
          width: 3
        }
      },
      axisLabel: {
        color: '#464646',
        fontSize: 12,
        distance: 15
      },
      detail: {
        valueAnimation: true,
        fontSize: 16,
        offsetCenter: [0, '70%'],
        formatter: '{value}°C',
        color: '#303133'
      },
      title: {
        offsetCenter: [0, '95%'],
        fontSize: 14,
        color: '#464646'
      },
      data: [{
        value: props.weatherData.airTemperature < 0 
          ? -props.weatherData.airTemperature / 10 
          : props.weatherData.airTemperature / 10,
        name: '温度'
      }]
    }]
  }
  tempGaugeChart.setOption(option)
}

// 初始化湿度仪表盘
const initHumidGauge = () => {
  if (!humidGaugeRef.value) return
  
  humidGaugeChart = echarts.init(humidGaugeRef.value)
  const option = {
    series: [{
      type: 'gauge',
      min: 0,
      max: 100,
      axisLine: {
        lineStyle: {
          width: 8,
          color: [
            [0.2, '#EE6666'],  // 干燥
            [0.8, '#5470C6'],  // 适中
            [1, '#91CC75']     // 潮湿
          ]
        }
      },
      pointer: {
        itemStyle: {
          color: '#303133'
        }
      },
      axisTick: {
        distance: -8,
        length: 6,
        lineStyle: {
          color: '#fff',
          width: 2
        }
      },
      splitLine: {
        distance: -8,
        length: 12,
        lineStyle: {
          color: '#fff',
          width: 3
        }
      },
      axisLabel: {
        color: '#464646',
        fontSize: 12,
        distance: 15
      },
      detail: {
        valueAnimation: true,
        fontSize: 16,
        offsetCenter: [0, '70%'],
        formatter: '{value}%',
        color: '#303133'
      },
      title: {
        offsetCenter: [0, '95%'],
        fontSize: 14,
        color: '#464646'
      },
      data: [{
        value: props.weatherData.airHumidity / 10,
        name: '湿度'
      }]
    }]
  }
  humidGaugeChart.setOption(option)
}

// 初始化趋势图
const initTrendChart = () => {
  if (!trendChartRef.value) return
  
  trendChart = echarts.init(trendChartRef.value)
  const option = {
    legend: {
      data: ['空气温度', '空气湿度'],
      top: 10,
      itemGap: 30,
      textStyle: {
        color: '#606266',
        fontSize: 12
      }
    },
    grid: {
      top: 50,
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.9)',
      borderColor: '#eee',
      borderWidth: 1,
      textStyle: {
        color: '#666'
      },
      axisPointer: {
        type: 'line',
        lineStyle: {
          color: '#ddd'
        }
      },
      formatter: function(params) {
        let result = `${params[0].axisValue}<br/>`
        params.forEach(param => {
          const marker = param.marker
          const value = param.value
          const displayValue = value !== null && value !== undefined ? value.toFixed(1) : '-'
          
          if (param.seriesName === '空气温度') {
            result += `${marker}空气温度: ${displayValue}°C<br/>`
          } else if (param.seriesName === '空气湿度') {
            result += `${marker}空气湿度: ${displayValue}%<br/>`
          }
        })
        return result
      }
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.monthlyData.map(item => item.date),
      axisLine: {
        lineStyle: {
          color: '#ddd'
        }
      },
      axisTick: {
        show: false
      },
      axisLabel: {
        color: '#909399',
        fontSize: 11
      }
    },
    yAxis: [
      {
        type: 'value',
        name: '温度(°C)',
        position: 'left',
        min: -20,
        max: 45,
        nameTextStyle: {
          color: '#EE6666',
          fontSize: 11,
          padding: [0, 0, 0, -10]
        },
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        splitLine: {
          lineStyle: {
            color: '#eee',
            type: 'dashed'
          }
        },
        axisLabel: {
          color: '#909399',
          fontSize: 11
        }
      },
      {
        type: 'value',
        name: '湿度(%)',
        position: 'right',
        min: 0,
        max: 100,
        nameTextStyle: {
          color: '#5470C6',
          fontSize: 11,
          padding: [0, -10, 0, 0]
        },
        axisLine: {
          show: false
        },
        axisTick: {
          show: false
        },
        splitLine: {
          show: false
        },
        axisLabel: {
          color: '#909399',
          fontSize: 11
        }
      }
    ],
    series: [
      {
        name: '空气温度',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: true,
        emphasis: {
          scale: true,
          focus: 'series'
        },
        itemStyle: {
          color: '#EE6666'
        },
        lineStyle: {
          width: 2
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(238, 102, 102, 0.3)' },
            { offset: 1, color: 'rgba(238, 102, 102, 0.1)' }
          ])
        },
        data: props.monthlyData.map(item => item.temperature ?? null)
      },
      {
        name: '空气湿度',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showSymbol: true,
        emphasis: {
          scale: true,
          focus: 'series'
        },
        itemStyle: {
          color: '#5470C6'
        },
        lineStyle: {
          width: 2
        },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(84, 112, 198, 0.3)' },
            { offset: 1, color: 'rgba(84, 112, 198, 0.1)' }
          ])
        },
        yAxisIndex: 1,
        data: props.monthlyData.map(item => item.humidity ?? null)
      }
    ]
  }
  
  trendChart.setOption(option)
}

// 更新图表数据
const updateCharts = () => {
  if (compassChart) {
    compassChart.setOption({
      series: [{
        data: [{
          value: props.weatherData.windDirection * 45
        }]
      }]
    })
  }
  
  if (tempGaugeChart) {
    tempGaugeChart.setOption({
      series: [{
        data: [{
          value: props.weatherData.airTemperature < 0 
            ? -props.weatherData.airTemperature / 10 
            : props.weatherData.airTemperature / 10
        }]
      }]
    })
  }
  
  if (humidGaugeChart) {
    humidGaugeChart.setOption({
      series: [{
        data: [{
          value: props.weatherData.airHumidity / 10
        }]
      }]
    })
  }
}

// 更新趋势图数据
const updateTrendChart = () => {
  if (!trendChart) return
  
  trendChart.setOption({
    xAxis: {
      data: props.monthlyData.map(item => item.date)
    },
    series: [
      {
        data: props.monthlyData.map(item => item.temperature ?? null)
      },
      {
        data: props.monthlyData.map(item => item.humidity ?? null)
      }
    ]
  })
}

// 根据容器尺寸调整趋势图
const adjustTrendChart = () => {
  if (!trendChart || !trendChartRef.value) return
  
  const containerWidth = trendChartRef.value.clientWidth
  const containerHeight = trendChartRef.value.clientHeight
  
  // 根据容器尺寸计算字体大小和间距
  let fontSize = 11
  let titleFontSize = 12
  let itemGap = 30
  let symbolSize = 6
  let lineWidth = 2
  
  if (containerWidth < 400) {
    fontSize = 10
    titleFontSize = 11
    itemGap = 20
    symbolSize = 4
    lineWidth = 1.5
  } else if (containerWidth < 600) {
    fontSize = 10
    titleFontSize = 11
    itemGap = 25
    symbolSize = 5
    lineWidth = 1.8
  } else if (containerWidth > 800) {
    fontSize = 12
    titleFontSize = 13
    itemGap = 35
    symbolSize = 7
    lineWidth = 2.5
  }
  
  trendChart.setOption({
    legend: {
      itemGap: itemGap,
      textStyle: {
        fontSize: titleFontSize
      }
    },
    xAxis: {
      axisLabel: {
        fontSize: fontSize
      }
    },
    yAxis: [
      {
        nameTextStyle: {
          fontSize: fontSize
        },
        axisLabel: {
          fontSize: fontSize
        }
      },
      {
        nameTextStyle: {
          fontSize: fontSize
        },
        axisLabel: {
          fontSize: fontSize
        }
      }
    ],
    series: [
      {
        symbolSize: symbolSize,
        lineStyle: {
          width: lineWidth
        }
      },
      {
        symbolSize: symbolSize,
        lineStyle: {
          width: lineWidth
        }
      }
    ]
  })
}

// 获取近7天的日期
const getLast7Days = () => {
  const dates = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date()
    date.setDate(date.getDate() - i)
    const month = date.getMonth() + 1  // getMonth() 返回 0-11
    const day = date.getDate()
    dates.push(`${month}/${day}`)  // 格式化为 "月/日"
  }
  return dates
}

// 土壤数据
const soilData = ref([])

// 获取近7天土壤数据
const fetchSoilData = async (gardenName) => {
  if (!gardenName) {
    console.warn('未提供果园名称，无法获取土壤数据')
    return
  }

  // 根据果园名称获取对应的plot_code
  let plotCode = ''
  const gardenNameLower = gardenName.toLowerCase()
  console.log('获取土壤数据 - 当前果园名称:', gardenName)
  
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
    console.log('开始获取近7天土壤数据, 请求参数:', {
      url: '/api/soil/last-7-days',
      method: 'get',
      params: { plot_code: plotCode }
    })
    
    const response = await getLast7DaysSoilData(plotCode)
    console.log('土壤数据API响应:', response)
    
    if (Array.isArray(response) && response.length > 0) {
      // 处理返回的数据，转换为组件需要的格式
      soilData.value = response.map(item => ({
        time: dayjs(item.date).format('M/D'),
        soilTemperature: item.avg_soil_temperature ?? null,
        soilHumidity: item.avg_soil_humidity !== null ? item.avg_soil_humidity : null, // Remove multiplication by 100
        conductivity: item.avg_ec ?? null,
        ph: item.avg_ph ?? null
      }))
      console.log('处理后的土壤数据:', soilData.value)
    } else {
      console.warn('土壤数据为空')
      soilData.value = []
    }
  } catch (error) {
    console.error('获取近7天土壤数据失败:', error)
    console.error('错误详情:', error.response?.data || error.message)
    ElMessage.error('获取土壤数据失败')
    
    // 出错时不使用任何数据，保持空白
    soilData.value = []
  }
}

// 从soilData中提取pH数据
const phData = ref(soilData.value.map(item => ({
  date: item.time,
  ph: item.ph
})))

// 初始化主图表（双Y轴折线+柱状）
const mainChartRef = ref(null)
let mainChart = null
const initMainChart = () => {
  if (!mainChartRef.value) return
  
  mainChart = echarts.init(mainChartRef.value)
  const option = {
    title: {
      text: '近七日土壤理化数据图',
      textStyle: {
        fontSize: 14,
        color: '#303133'
      },
      top: 10,
      left: 'center'
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      },
      formatter: function(params) {
        const date = params[0].axisValue
        const phValue = soilData.value.find(item => item.time === date)?.ph
        const phDisplay = phValue !== null && phValue !== undefined ? phValue.toFixed(1) : '-'
        const ecValue = soilData.value.find(item => item.time === date)?.conductivity
        
        let result = `${date}<br/>`
        params.forEach(param => {
          const marker = param.marker
          const value = param.value
          
          // 只显示土壤温度和土壤湿度，跳过电导率系列
          if (param.seriesName === '土壤温度') {
            const displayValue = value !== null && value !== undefined ? value.toFixed(1) : '-'
            result += `${marker}土壤温度: ${displayValue}°C<br/>`
          } else if (param.seriesName === '土壤湿度') {
            const displayValue = value !== null && value !== undefined ? value.toFixed(1) : '-'
            result += `${marker}土壤湿度: ${displayValue}%<br/>`
          }
        })
        
        // 单独显示电导率（只显示一次）
        const ecDisplay = ecValue !== null && ecValue !== undefined ? ecValue.toFixed(1) : '-'
        result += `<span style="display:inline-block;margin-right:5px;border-radius:10px;width:10px;height:10px;background-color:#67C23A;"></span>电导率: ${ecDisplay} μS/cm<br/>`
        
        result += `pH值: ${phDisplay}`
        return result
      }
    },
    legend: {
      data: ['土壤温度', '土壤湿度', '电导率(酸性)', '电导率(中性)', '电导率(碱性)'],
      top: 40,
      textStyle: {
        color: '#909399',
        fontSize: 12
      }
    },
    grid: {
      top: 70,
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      boundaryGap: true,
      data: soilData.value.map(item => item.time),
      axisLine: { 
        show: true,
        lineStyle: { color: '#ddd' }
      },
      axisTick: { show: false },
      axisLabel: { 
        color: '#909399',
        fontSize: 11,
        interval: 0
      }
    },
    yAxis: [
      {
        type: 'value',
        name: '土壤温度(°C)',
        position: 'left',
        min: -40,
        max: 80,
        nameTextStyle: {
          color: '#EE6666',
          fontSize: 11,
          padding: [0, 0, 0, -10]
        },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: {
          lineStyle: {
            color: '#eee',
            type: 'dashed'
          }
        },
        axisLabel: { 
          color: '#909399',
          fontSize: 11,
          formatter: '{value}°C'
        }
      },
      {
        type: 'value',
        name: '土壤湿度(%)',
        position: 'right',
        min: 0,
        max: 100,
        nameTextStyle: {
          color: '#5470C6',
          fontSize: 11,
          padding: [0, -10, 0, 0]
        },
        axisLine: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { 
          color: '#909399',
          fontSize: 11,
          formatter: '{value}%'
        }
      },
      {
        type: 'value',
        show: false,
        min: 0,
        max: 20000,
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '土壤温度',
        type: 'line',
        symbol: 'triangle',
        symbolSize: 6,
        itemStyle: { color: '#EE6666' },
        lineStyle: { width: 2 },
        data: soilData.value.map(item => Number(item.soilTemperature))
      },
      {
        name: '土壤湿度',
        type: 'line',
        yAxisIndex: 1,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: { color: '#5470C6' },
        lineStyle: { width: 2 },
        data: soilData.value.map(item => Number(item.soilHumidity))
      },
      {
        name: '电导率(酸性)',
        type: 'bar',
        yAxisIndex: 2,
        barWidth: '40%',
        barGap: '-100%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#ff9999' },
            { offset: 1, color: '#F56C6C' }
          ])
        },
        data: soilData.value.map(item => ({
          value: item.ph < 6.5 ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#ff9999' },
              { offset: 1, color: '#F56C6C' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: item.ph < 6.5 ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#DD6F70'
          }
        }))
      },
      {
        name: '电导率(中性)',
        type: 'bar',
        yAxisIndex: 2,
        barWidth: '40%',
        barGap: '-100%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#95eb7d' },
            { offset: 1, color: '#67C23A' }
          ])
        },
        data: soilData.value.map(item => ({
          value: (item.ph >= 6.5 && item.ph <= 7.5) ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#95eb7d' },
              { offset: 1, color: '#67C23A' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: (item.ph >= 6.5 && item.ph <= 7.5) ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#ff7875'
          }
        }))
      },
      {
        name: '电导率(碱性)',
        type: 'bar',
        yAxisIndex: 2,
        barWidth: '40%',
        barGap: '-100%',
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#8cc5ff' },
            { offset: 1, color: '#409EFF' }
          ])
        },
        data: soilData.value.map(item => ({
          value: item.ph > 7.5 ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#8cc5ff' },
              { offset: 1, color: '#409EFF' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: item.ph > 7.5 ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#ff7875'
          }
        }))
      }
    ]
  }
  
  mainChart.setOption(option)
}

// 更新主图表数据
const updateMainChart = () => {
  if (!mainChart) return
  
  mainChart.setOption({
    xAxis: {
      data: soilData.value.map(item => item.time)
    },
    series: [
      {
        data: soilData.value.map(item => item.soilTemperature)
      },
      {
        data: soilData.value.map(item => item.soilHumidity)
      },
      {
        data: soilData.value.map(item => ({
          value: (item.ph !== null && item.ph < 6.5 && item.conductivity !== null) ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#ff9999' },
              { offset: 1, color: '#F56C6C' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: (item.ph !== null && item.ph < 6.5 && item.conductivity !== null) ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#DD6F70'
          }
        }))
      },
      {
        data: soilData.value.map(item => ({
          value: (item.ph !== null && item.ph >= 6.5 && item.ph <= 7.5 && item.conductivity !== null) ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#95eb7d' },
              { offset: 1, color: '#67C23A' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: (item.ph !== null && item.ph >= 6.5 && item.ph <= 7.5 && item.conductivity !== null) ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#ff7875'
          }
        }))
      },
      {
        data: soilData.value.map(item => ({
          value: (item.ph !== null && item.ph > 7.5 && item.conductivity !== null) ? item.conductivity : null,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: '#8cc5ff' },
              { offset: 1, color: '#409EFF' }
            ])
          },
          label: {
            show: true,
            position: 'top',
            formatter: (item.ph !== null && item.ph > 7.5 && item.conductivity !== null) ? '{c} μS/cm' : '',
            fontSize: 11,
            color: '#ff7875'
          }
        }))
      }
    ]
  })
}

// 土壤养分数据
const nutrientData = ref([])

// 获取月度土壤NPK数据
const fetchNutrientData = async (gardenName) => {
  if (!gardenName) {
    console.warn('未提供果园名称，无法获取土壤养分数据')
    return
  }

  // 根据果园名称获取对应的plot_code
  let plotCode = ''
  const gardenNameLower = gardenName.toLowerCase()
  console.log('获取土壤养分数据 - 当前果园名称:', gardenName)
  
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
    console.log('开始获取月度土壤NPK数据, 请求参数:', {
      url: '/api/soil/npk/monthly',
      method: 'get',
      params: { plot_code: plotCode }
    })
    
    const response = await getMonthlySoilNPK(plotCode)
    console.log('土壤NPK数据API响应:', response)
    
    const dataArray = response.data || response
    if (Array.isArray(dataArray) && dataArray.length > 0) {
      // 处理返回的数据，转换为组件需要的格式，确保数据为数字类型
      nutrientData.value = dataArray.map(item => {
        // 从'2025-07'格式中提取月份数字
        console.log('处理单个月份数据:', item)
        const monthMatch = item.month.match(/(\d{4})-(\d{2})/)
        const monthNumber = monthMatch ? parseInt(monthMatch[2]) : null
        console.log('月份匹配结果:', { monthMatch, monthNumber })
        
        const processedData = {
          date: `${monthNumber}月`,
          month: monthNumber,
          nitrogen: item.avg_nitrogen !== null && item.avg_nitrogen !== undefined ? Number(item.avg_nitrogen) : null,
          phosphorus: item.avg_phosphorus !== null && item.avg_phosphorus !== undefined ? Number(item.avg_phosphorus) : null,
          potassium: item.avg_potassium !== null && item.avg_potassium !== undefined ? Number(item.avg_potassium) : null,
          ammonium: item.avg_ammonium_nitrogen !== null && item.avg_ammonium_nitrogen !== undefined ? Number(item.avg_ammonium_nitrogen) : null,
          nitrate: item.avg_nitrate_nitrogen !== null && item.avg_nitrate_nitrogen !== undefined ? Number(item.avg_nitrate_nitrogen) : null
        }
        console.log('处理后的数据:', processedData)
        return processedData
      })
      console.log('处理后的土壤养分数据:', nutrientData.value)
    } else {
      console.warn('土壤养分数据为空')
      nutrientData.value = []
    }
  } catch (error) {
    console.error('获取月度土壤NPK数据失败:', error)
    console.error('错误详情:', error.response?.data || error.message)
    ElMessage.error('获取土壤养分数据失败')
    
    // 出错时不使用任何数据，保持空白
    nutrientData.value = []
  }
}

// 初始化散点图（改为土壤养分热力图）
const scatterChartRef = ref(null)
let scatterChart = null
const initScatterChart = () => {
  if (!scatterChartRef.value) return
  
  console.log('初始化热力图，当前nutrientData:', nutrientData.value)
  scatterChart = echarts.init(scatterChartRef.value)
  
  // 获取当前月份，只显示到当前月
  const currentMonth = new Date().getMonth() + 1 // 1-12
  
  // 生成月份列表（只到当前月）
  const monthNames = []
  for (let i = 1; i <= currentMonth; i++) {
    monthNames.push(`${i}月`)
  }
  
  // 过滤nutrientData，只保留到当前月的数据
  const currentYearData = nutrientData.value.slice(0, currentMonth)
  
  // 主要养分指标（氮磷钾）
  const nutrientTypes = ['氮含量', '磷含量', '钾含量']
  
  // 准备热力图数据，包括null值
  const heatmapData = []
  
  // 创建完整的12个月数据结构，先全部填充null
  for (let monthIndex = 0; monthIndex < currentMonth; monthIndex++) {
    nutrientTypes.forEach((_, nutrientIndex) => {
      heatmapData.push([monthIndex, nutrientIndex, null])
    })
  }
  
  // 如果有数据，根据实际月份来更新对应位置的数据
  if (currentYearData.length > 0) {
    // 构建月份到数据的映射
    const monthDataMap = {}
    currentYearData.forEach(monthData => {
      // 直接使用month字段
      const monthNumber = monthData.month
      if (monthNumber) {
        monthDataMap[monthNumber] = monthData
      }
    })
    
    console.log('初始化-月份数据映射:', monthDataMap)
    
    // 根据实际月份更新热力图数据
    for (let monthIndex = 0; monthIndex < currentMonth; monthIndex++) {
      const monthNumber = monthIndex + 1 // 转换为1-based月份
      const monthData = monthDataMap[monthNumber]
      
      if (monthData) {
        const nutrients = [
          monthData.nitrogen,   // 氮含量
          monthData.phosphorus, // 磷含量
          monthData.potassium   // 钾含量
        ]
        
        nutrients.forEach((value, nutrientIndex) => {
          // 确保数据为数字类型
          const numericValue = value !== null && value !== undefined ? Number(value) : null
          // 计算在heatmapData中的索引位置
          const dataIndex = monthIndex * nutrientTypes.length + nutrientIndex
          heatmapData[dataIndex] = [monthIndex, nutrientIndex, numericValue]
          console.log(`更新数据: ${monthNumber}月 ${nutrientTypes[nutrientIndex]} = ${numericValue}`)
        })
      }
    }
  }
  
  // 固定范围为0-1000
  const minValue = 0
  const maxValue = 1000
  
  const option = {
    title: {
      text: '年度土壤养分热力图',
      textStyle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#303133'
      },
      top: 10,
      left: 'center'
    },
    tooltip: {
      position: 'top',
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: 'rgba(255, 255, 255, 0.2)',
      borderWidth: 1,
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      padding: [10, 15],
      formatter: function(params) {
        const [monthIndex, nutrientIndex, value] = params.value
        const month = monthNames[monthIndex]
        const nutrient = nutrientTypes[nutrientIndex]
        const displayValue = value !== null && value !== undefined ? `${value.toFixed(1)} <span style="color: #909399; font-size: 11px;">mg/kg</span>` : '<span style="color: #ff9999;">null</span>'
        return `
          <div style="font-weight: 600; margin-bottom: 4px;">${month}</div>
          <div style="color: #67C23A;">${nutrient}</div>
          <div style="margin-top: 4px; font-size: 14px; font-weight: 600;">
            ${displayValue}
          </div>
        `
      }
    },
    grid: {
      top: 60,
      left: '15%',
      right: '15%',
      bottom: '22%'
    },
    xAxis: {
      type: 'category',
      data: monthNames,
      splitArea: {
        show: true,
        areaStyle: {
          color: ['rgba(250, 250, 250, 0.1)', 'rgba(200, 200, 200, 0.1)']
        }
      },
      axisLabel: {
        color: '#606266',
        fontSize: 12,
        fontWeight: '500',
        interval: 0,
        rotate: 0,
        margin: 15
      },
      axisLine: {
        show: false
      },
      axisTick: { 
        show: false 
      }
    },
    yAxis: {
      type: 'category',
      data: nutrientTypes,
      splitArea: {
        show: true,
        areaStyle: {
          color: ['rgba(250, 250, 250, 0.1)', 'rgba(200, 200, 200, 0.1)']
        }
      },
      axisLabel: {
        color: '#606266',
        fontSize: 13,
        fontWeight: '500',
        margin: 15
      },
      axisLine: {
        show: false
      },
      axisTick: { 
        show: false 
      }
    },
    visualMap: {
      min: minValue,
      max: maxValue,
      calculable: true,
      realtime: false,
      orient: 'vertical',
      right: '2%',
      top: 'center',
      itemWidth: 20,
      itemHeight: 140,
      inRange: {
        color: [
          '#f8f9fa',  // 最浅色，用于接近最小值的数据
          '#e6f4ff', 
          '#d4edff',
          '#b3d8ff',
          '#91caff',
          '#69b1ff',
          '#4096ff',
          '#1677ff'
        ]
      },
      outOfRange: {
        color: '#f8f9fa'  // null值使用最浅颜色
      },
      text: ['高含量', '低含量'],
      textStyle: {
        color: '#606266',
        fontSize: 12,
        fontWeight: '500'
      },
      formatter: function(value) {
        return value.toFixed(0)
      }
    },
    series: [{
      name: '土壤养分含量',
      type: 'heatmap',
      data: heatmapData,
      label: {
        show: true,
        formatter: function(params) {
          const value = params.value[2]
          if (value !== null && value !== undefined && value > 0) {
            return value.toFixed(0)
          }
          return ''
        },
        fontSize: function() {
          const currentMonth = new Date().getMonth() + 1
          if (currentMonth <= 3) {
            return 16
          } else if (currentMonth <= 6) {
            return 14
          } else if (currentMonth <= 9) {
            return 12
          } else {
            return 10
          }
        }(),
        fontWeight: '600',
        color: '#333333'
      },
      itemStyle: {
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#fff'
      },
      emphasis: {
        itemStyle: {
          borderColor: '#69b1ff',
          borderWidth: 3,
          shadowBlur: 15,
          shadowColor: 'rgba(105, 177, 255, 0.3)',
          shadowOffsetX: 0,
          shadowOffsetY: 0
        },
        label: {
          fontSize: 12,
          fontWeight: '700'
        }
      },
      progressive: 1000,
      animation: true,
      animationDuration: 1000,
      animationEasing: 'cubicOut'
    }]
  }
  
  scatterChart.setOption(option)
}

// 更新散点图数据
const updateScatterChart = () => {
  if (!scatterChart) {
    console.warn('scatterChart实例不存在，无法更新')
    return
  }
  
  console.log('开始更新土壤养分热力图，当前数据:', nutrientData.value)
  
  // 获取当前月份，只显示到当前月
  const currentMonth = new Date().getMonth() + 1 // 1-12
  
  // 生成月份列表（只到当前月）
  const monthNames = []
  for (let i = 1; i <= currentMonth; i++) {
    monthNames.push(`${i}月`)
  }
  
  // 过滤nutrientData，只保留到当前月的数据
  const currentYearData = nutrientData.value.slice(0, currentMonth)
  
  // 主要养分指标（氮磷钾）
  const nutrientTypes = ['氮含量', '磷含量', '钾含量']
  
  // 准备热力图数据，包括null值
  const heatmapData = []
  
  // 创建完整的12个月数据结构，先全部填充null
  for (let monthIndex = 0; monthIndex < currentMonth; monthIndex++) {
    nutrientTypes.forEach((_, nutrientIndex) => {
      heatmapData.push([monthIndex, nutrientIndex, null])
    })
  }
  
  // 如果有数据，根据实际月份来更新对应位置的数据
  if (currentYearData.length > 0) {
    // 构建月份到数据的映射
    const monthDataMap = {}
    currentYearData.forEach(monthData => {
      // 直接使用month字段
      const monthNumber = monthData.month
      if (monthNumber) {
        monthDataMap[monthNumber] = monthData
      }
    })
    
    console.log('更新-月份数据映射:', monthDataMap)
    
    // 根据实际月份更新热力图数据
    for (let monthIndex = 0; monthIndex < currentMonth; monthIndex++) {
      const monthNumber = monthIndex + 1 // 转换为1-based月份
      const monthData = monthDataMap[monthNumber]
      
      if (monthData) {
        const nutrients = [
          monthData.nitrogen,   // 氮含量
          monthData.phosphorus, // 磷含量
          monthData.potassium   // 钾含量
        ]
        
        nutrients.forEach((value, nutrientIndex) => {
          // 确保数据为数字类型
          const numericValue = value !== null && value !== undefined ? Number(value) : null
          // 计算在heatmapData中的索引位置
          const dataIndex = monthIndex * nutrientTypes.length + nutrientIndex
          heatmapData[dataIndex] = [monthIndex, nutrientIndex, numericValue]
          console.log(`更新数据: ${monthNumber}月 ${nutrientTypes[nutrientIndex]} = ${numericValue}`)
        })
      }
    }
  }
  
  // 固定范围为0-1000
  const minValue = 0
  const maxValue = 1000
  
  console.log('热力图数据准备完成:', {
    monthNames,
    nutrientTypes, 
    heatmapData,
    dataLength: heatmapData.length
  })
  
    // 完全重新设置图表配置，确保label能正确显示
  const option = {
    title: {
      text: '年度土壤养分热力图',
      textStyle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#303133'
      },
      top: 10,
      left: 'center'
    },
    tooltip: {
      position: 'top',
      backgroundColor: 'rgba(50, 50, 50, 0.9)',
      borderColor: 'rgba(255, 255, 255, 0.2)',
      borderWidth: 1,
      textStyle: {
        color: '#fff',
        fontSize: 12
      },
      padding: [10, 15],
      formatter: function(params) {
        const [monthIndex, nutrientIndex, value] = params.value
        const month = monthNames[monthIndex]
        const nutrient = nutrientTypes[nutrientIndex]
        const displayValue = value !== null && value !== undefined ? `${value.toFixed(1)} <span style="color: #909399; font-size: 11px;">mg/kg</span>` : '<span style="color: #ff9999;">null</span>'
        return `
          <div style="font-weight: 600; margin-bottom: 4px;">${month}</div>
          <div style="color: #67C23A;">${nutrient}</div>
          <div style="margin-top: 4px; font-size: 14px; font-weight: 600;">
            ${displayValue}
          </div>
        `
      }
    },
    grid: {
      top: 60,
      left: '15%',
      right: '15%',
      bottom: '22%'
    },
    xAxis: {
      type: 'category',
      data: monthNames,
      splitArea: {
        show: true,
        areaStyle: {
          color: ['rgba(250, 250, 250, 0.1)', 'rgba(200, 200, 200, 0.1)']
        }
      },
      axisLabel: {
        color: '#606266',
        fontSize: 12,
        fontWeight: '500',
        interval: 0,
        rotate: 0,
        margin: 15
      },
      axisLine: {
        show: false
      },
      axisTick: { 
        show: false 
      }
    },
    yAxis: {
      type: 'category',
      data: nutrientTypes,
      splitArea: {
        show: true,
        areaStyle: {
          color: ['rgba(250, 250, 250, 0.1)', 'rgba(200, 200, 200, 0.1)']
        }
      },
      axisLabel: {
        color: '#606266',
        fontSize: 13,
        fontWeight: '500',
        margin: 15
      },
      axisLine: {
        show: false
      },
      axisTick: { 
        show: false 
      }
    },
    visualMap: {
      min: minValue,
      max: maxValue,
      calculable: true,
      realtime: false,
      orient: 'vertical',
      right: '2%',
      top: 'center',
      itemWidth: 20,
      itemHeight: 140,
      inRange: {
        color: [
          '#f8f9fa',  // 最浅色，用于接近最小值的数据
          '#e6f4ff', 
          '#d4edff',
          '#b3d8ff',
          '#91caff',
          '#69b1ff',
          '#4096ff',
          '#1677ff'
        ]
      },
      outOfRange: {
        color: '#f8f9fa'  // null值使用最浅颜色
      },
      text: ['高含量', '低含量'],
      textStyle: {
        color: '#606266',
        fontSize: 12,
        fontWeight: '500'
      },
      formatter: function(value) {
        return value.toFixed(0)
      }
    },
    series: [{
      name: '土壤养分含量',
      type: 'heatmap',
      data: heatmapData,
      label: {
        show: true,
        fontSize: function() {
          // 根据月份数量自动调整字体大小
          const currentMonth = new Date().getMonth() + 1
          if (currentMonth <= 3) {
            return 16  // 1-3月，字体较大
          } else if (currentMonth <= 6) {
            return 14  // 4-6月，字体中等
          } else if (currentMonth <= 9) {
            return 12  // 7-9月，字体较小
          } else {
            return 10  // 10-12月，字体最小
          }
        }(),
        fontWeight: '600',
        color: '#333333',
        formatter: function(params) {
          const value = params.value[2]
          if (value !== null && value !== undefined && value > 0) {
            return value.toFixed(0)
          }
          return ''
        }
      },
      itemStyle: {
        borderRadius: 4,
        borderWidth: 2,
        borderColor: '#fff'
      },
      emphasis: {
        itemStyle: {
          borderColor: '#69b1ff',
          borderWidth: 3,
          shadowBlur: 15,
          shadowColor: 'rgba(105, 177, 255, 0.3)',
          shadowOffsetX: 0,
          shadowOffsetY: 0
        },
        label: {
          fontSize: 18,
          fontWeight: '900'
        }
      }
    }]
  }
  
  scatterChart.setOption(option, true)  // 第二个参数true表示不合并配置，完全替换
  
  // 强制重新渲染并调试
  setTimeout(() => {
    scatterChart.resize()
    console.log('强制重新渲染图表')
    
    // 检查图表容器尺寸
    const containerWidth = scatterChartRef.value?.clientWidth || 0
    const containerHeight = scatterChartRef.value?.clientHeight || 0
    console.log('图表容器尺寸:', containerWidth, 'x', containerHeight)
    
    // 尝试手动触发标签重绘
    const currentMonth = new Date().getMonth() + 1
    let fontSize = 12
    if (currentMonth <= 3) {
      fontSize = 16
    } else if (currentMonth <= 6) {
      fontSize = 14
    } else if (currentMonth <= 9) {
      fontSize = 12
    } else {
      fontSize = 10
    }
    
    scatterChart.setOption({
      series: [{
        label: {
          show: true,
          fontSize: fontSize,
          fontWeight: '600',
          color: '#333333'
        }
      }]
    }, false)
  }, 100)
  
  console.log('热力图已更新完成')
}

// 监听数据变化
watch(() => props.weatherData, () => {
  updateCharts()
}, { deep: true })

// 监听月度数据变化
watch(() => props.monthlyData, () => {
  updateTrendChart()
}, { deep: true })

// 监听土壤数据变化
watch(() => soilData.value, () => {
  updateMainChart()
}, { deep: true })

// 监听养分数据变化
watch(() => nutrientData.value, (newData) => {
  console.log('检测到养分数据变化:', newData)
  updateScatterChart()
}, { deep: true })

// 监听组件挂载
onMounted(() => {
  nextTick(() => {
    initCompassChart()
    initTempGauge()
    initHumidGauge()
    initTrendChart()
    initMainChart()
    initScatterChart()
    
    // 延迟调用 resize 确保图表使用新的容器尺寸
    setTimeout(() => {
      if (mainChartRef.value) {
        const mainChart = echarts.getInstanceByDom(mainChartRef.value)
        mainChart?.resize()
      }
      if (scatterChartRef.value) {
        const scatterChart = echarts.getInstanceByDom(scatterChartRef.value)
        scatterChart?.resize()
      }
      // 初始化时调用趋势图自适应调整
      adjustTrendChart()
    }, 100)
    
    // 监听窗口大小变化
    window.addEventListener('resize', () => {
      compassChart?.resize()
      tempGaugeChart?.resize()
      humidGaugeChart?.resize()
      trendChart?.resize()
      adjustTrendChart() // 添加趋势图自适应调整
      mainChart?.resize()
      scatterChart?.resize()
    })
    
    // 监听容器尺寸变化（侧边栏收缩/展开）
    const resizeObserver = new ResizeObserver(() => {
      // 延迟执行以确保DOM更新完成
      setTimeout(() => {
        compassChart?.resize()
        tempGaugeChart?.resize()
        humidGaugeChart?.resize()
        trendChart?.resize()
        adjustTrendChart() // 添加趋势图自适应调整
        mainChart?.resize()
        scatterChart?.resize()
      }, 300)
    })
    
    // 观察weather-card容器的尺寸变化
    const weatherCard = document.querySelector('.weather-card')
    if (weatherCard) {
      resizeObserver.observe(weatherCard)
    }
  })

  if (props.gardenList.length > 0) {
    selectedGarden.value = props.gardenList[0].name
    emit('garden-change', selectedGarden.value)
    fetchSoilData(selectedGarden.value)
    fetchNutrientData(selectedGarden.value)
  }
})

// 监听果园列表变化
watch(() => props.gardenList, (newList) => {
  if (newList.length > 0 && !selectedGarden.value) {
    selectedGarden.value = newList[0].name
    emit('garden-change', selectedGarden.value)
    fetchSoilData(selectedGarden.value)
    fetchNutrientData(selectedGarden.value)
  }
}, { immediate: true })

// 处理果园选择变化
const handleGardenChange = () => {
  if (!selectedGarden.value) return
  emit('garden-change', selectedGarden.value)
  fetchSoilData(selectedGarden.value)
  fetchNutrientData(selectedGarden.value)
}
</script>

<style scoped lang="scss">
.weather-card {
  height: 100%;
  
  :deep(.el-card__body) {
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .weather-content {
    display: flex;
    gap: 15px;
    height: 300px;
    
    // 超宽屏幕优化
    @media (min-width: 1400px) {
      gap: 30px;
      height: 320px;
    }
    
    @media (min-width: 1600px) {
      gap: 40px;
      height: 350px;
    }
    
    @media (max-width: 992px) {
      height: 280px;
      gap: 15px;
    }
    
    @media (max-width: 768px) {
      flex-direction: column;
      height: auto;
      gap: 20px;
    }
  }
  
  .weather-section {
    height: 100%;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
  }
  
  .wind-section {
    flex: 0 0 250px;
    
    // 超宽屏幕优化
    @media (min-width: 1400px) {
      flex: 0 0 280px;
    }
    
    @media (min-width: 1600px) {
      flex: 0 0 320px;
    }
    
    @media (max-width: 992px) {
      flex: 0 0 220px;
    }
    
    @media (max-width: 768px) {
      flex: none;
      height: 200px;
    }
  }
  
  .trend-section {
    flex: 1;
    
    .trend-chart {
      width: 100%;
      height: 100%;
    }
  }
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

.selector-area {
  margin-left: auto;
  width: 160px;
}

:deep(.el-select) {
  width: 100%;
}

:deep(.el-input__wrapper) {
  background-color: #f5f7fa;
  border: 1px solid #e4e7ed;
  box-shadow: none !important;
}

:deep(.el-select:hover .el-input__wrapper) {
  border-color: #c0c4cc;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: #00855a !important;
  box-shadow: 0 0 0 1px #00855a !important;
}

:deep(.el-select-dropdown__item.selected) {
  color: #00855a;
  font-weight: 600;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: rgba(0, 133, 90, 0.1);
}

.weather-section {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
}

.wind-section {
  .wind-compass {
    width: 100%;
    height: 100%;
    position: relative;
    
    .compass-container {
      width: 100%;
      height: 100%;
    }
    
    .wind-info {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
      z-index: 1;
      background: rgba(255, 255, 255, 0.9);
      padding: 4px 8px;
      border-radius: 6px;
      min-width: 100px;
      
      .wind-speed {
        font-size: 20px;
        font-weight: 500;
        color: #303133;
        
        .unit {
          font-size: 12px;
          margin-left: 2px;
        }
      }
      
      .wind-scale {
        font-size: 12px;
        color: #606266;
        margin: 2px 0 4px;
      }

      .env-data {
        border-top: 1px solid rgba(0, 0, 0, 0.1);
        padding-top: 4px;
        display: flex;
        flex-direction: column;
        gap: 6px;

        .today-label {
          font-size: 12px;
          color: #909399;
          margin-bottom: -2px;
        }

        .temp-info, .humid-info {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 4px;
          
          .el-icon {
            font-size: 12px;
          }

          .value {
            font-size: 12px;
            font-weight: 500;
          }
        }

        .temp-info {
          color: #EE6666;
          
          .el-icon, .value {
            color: #EE6666;
          }
        }

        .humid-info {
          color: #5470C6;
          
          .el-icon, .value {
            color: #5470C6;
          }
        }
      }
    }
  }
}

.bottom-section, .temp-humid-section {
  display: none;
}

.soil-data-section {
  margin-top: 20px;
  display: grid;
  grid-template-columns: 2.2fr 1fr;
  gap: 10px;
  height: 420px;
  
  .main-chart, .scatter-chart {
    width: 100%;
    height: 100%;
    background: #fff;
    border-radius: 4px;
  }
  
  // 超宽屏幕优化（侧边栏收缩后）
  @media (min-width: 1400px) {
    grid-template-columns: 2.5fr 1.2fr;
    gap: 15px;
    height: 450px;
  }
  
  @media (min-width: 1600px) {
    grid-template-columns: 2.8fr 1.4fr;
    gap: 20px;
    height: 480px;
  }
  
  // 响应式设计
  @media (max-width: 1200px) {
    grid-template-columns: 2fr 1fr;
    gap: 8px;
    height: 380px;
  }
  
  @media (max-width: 992px) {
    grid-template-columns: 1.8fr 1fr;
    gap: 6px;
    height: 350px;
  }
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 0.8fr;
    gap: 15px;
    height: auto;
    min-height: 600px;
  }
}
</style> 