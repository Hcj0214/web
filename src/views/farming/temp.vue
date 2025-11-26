<script setup lang="ts">
import { ref, onMounted, computed } from '@vue/runtime-core'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getFarmingTasks,
  getFarmingTaskDetail,
  createFarmingTask,
  updateFarmingTask,
  deleteFarmingTask,
  batchDeleteFarmingTasks,
  getWorkersFromTasks,
  uploadTaskImage,
  getTaskTypes,
  type FarmingTask,
  type Worker
} from '@/api/farming'
import { getAreas, getAreaPlots, type Area, type Plot } from '@/api/area'

// 视图层接口定义
interface AreaOption {
  id: string | number
  name: string
}

// 添加地块列表状态
const plotList = ref<Plot[]>([])
const loadingPlots = ref(false)

// 修改园区选项加载方法
const loadAreaOptions = async () => {
  try {
    loading.value = true
    // 调用获取园区列表接口
    const result = await getAreas()
    console.log('加载园区列表响应:', result)
    
    if (result && result.list) {
      areaOptions.value = result.list.map((area) => ({
        id: area.orchard_id,
        name: area.orchard_name
      }))
    } else {
      areaOptions.value = []
      console.warn('园区列表数据格式不符合预期')
    }
  } catch (error) {
    console.error('加载园区选项失败:', error)
    ElMessage.error('加载园区选项失败')
  } finally {
    loading.value = false
  }
}

// 添加园区变更处理方法
const handleAreaChange = async () => {
  // 清空地块选择
  form.value.plot_name = ''
  plotList.value = []
  
  if (!form.value.orchard_name) {
    return
  }
  
  // 加载选中园区的地块列表
  loadingPlots.value = true
  try {
    const plots = await getAreaPlots(form.value.orchard_name)
    console.log('获取到园区地块:', plots)
    plotList.value = plots || []
  } catch (error) {
    console.error('获取地块列表失败:', error)
    ElMessage.warning('获取地块列表失败')
    plotList.value = []
  } finally {
    loadingPlots.value = false
  }
}

// 修改表单中的地块选择为下拉选择
const form = ref({
  fm_id: '',
  orchard_name: '',
  plot_name: '',
  location: '',
  task_type: '',
  task_name: '',
  executor: '',
  worker_id: '',
  execution_time: '',
  task_statuses: '进行中',
  remark: ''
})
</script>

<template>
  <el-form-item label="地块编号" prop="plot_name">
    <el-select 
      v-model="form.plot_name" 
      placeholder="请选择地块" 
      style="width: 100%;"
      :loading="loadingPlots"
      filterable
    >
      <el-option
        v-for="plot in plotList"
        :key="plot.plot_id"
        :label="plot.plot_code + ' - ' + plot.plot_name"
        :value="plot.plot_code"
      />
    </el-select>
  </el-form-item>
</template> 