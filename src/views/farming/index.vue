<template>
  <div class="farming-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item>
          <span style="margin-right: 8px;">园区</span>
          <el-select 
            v-model="searchForm.orchard_name" 
            placeholder="请选择园区" 
            clearable
            @change="handleSearchAreaChange"
          >
            <el-option
              v-for="area in areaOptions"
              :key="area.id"
              :label="area.name"
              :value="area.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <span style="margin-right: 8px;">地块编号</span>
          <el-select 
            v-model="searchForm.plot_name" 
            placeholder="请选择地块"
            clearable
            :loading="searchLoadingPlots"
            filterable
            style="width: 240px;"
          >
            <el-option
              v-for="plot in searchPlotList"
              :key="plot.plot_id"
              :label="`${plot.plot_code} - ${plot.plot_name}`"
              :value="plot.plot_name"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <span style="margin-right: 8px;">任务类型</span>
          <el-select 
            v-model="searchForm.task_type" 
            placeholder="请选择任务类型" 
            clearable
          >
            <el-option
              v-for="type in taskTypes"
              :key="type"
              :label="type"
              :value="type"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <span style="margin-right: 8px;">执行人员</span>
          <el-select 
            v-model="searchForm.worker_id" 
            placeholder="请选择执行人员" 
            clearable
          >
            <el-option
              v-for="worker in workerOptions"
              :key="worker.id"
              :label="worker.name"
              :value="worker.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <span style="margin-right: 8px;">执行日期</span>
          <el-date-picker
            v-model="searchForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>
            查询
          </el-button>
          <el-button @click="resetSearch">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮区域 -->
    <div class="operation-area">
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>新建记录
      </el-button>
      <el-button type="danger" :disabled="!selectedRows.length" @click="handleBatchDelete">
        <el-icon><Delete /></el-icon>批量删除
      </el-button>
    </div>

    <!-- 按果园分组的任务列表 -->
    <el-collapse v-model="activeAreas" class="area-list">
      <el-collapse-item
        v-for="area in displayedAreas"
        :key="area.id"
        :name="area.id"
      >
        <template #title>
          <div class="area-header">
            <span>{{ area.name }}</span>
          </div>
        </template>

        <!-- 每个果园的任务表格 -->
        <el-table
          v-loading="loading"
          :data="area.tasks"
          border
          stripe
          @selection-change="(rows: FarmingTask[]) => handleSelectionChange(rows, area.id)"
        >
          <el-table-column type="selection" width="55" align="center" />
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column 
            prop="execution_time" 
            label="执行日期" 
            width="160" 
            align="center" 
            sortable 
          />
          <el-table-column prop="task_type" label="任务类型" width="120" align="center">
            <template #default="scope">
              <el-tag
                :type="getTaskTypeTag(scope.row.task_type)"
                size="small"
                effect="plain"
              >
                {{ scope.row.task_type }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="plot_name" label="地块编号" min-width="120" show-overflow-tooltip />
          <el-table-column prop="executor" label="执行人员" width="120" align="center" />
          <el-table-column prop="remark" label="任务描述" min-width="200" show-overflow-tooltip>
            <template #default="scope">
              {{ scope.row.detailed_description || scope.row.remark || '暂无描述' }}
            </template>
          </el-table-column>
          <el-table-column label="图片记录" width="80" align="center">
            <template #default="scope">
              <el-button 
                link 
                type="primary" 
                @click="handleViewImages(scope.row)"
              >
                <el-icon><Picture /></el-icon>
              </el-button>
            </template>
          </el-table-column>
          <el-table-column fixed="right" label="操作" width="180" align="center">
            <template #default="scope">
              <span class="operation-link" @click="handleEdit(scope.row)">
                <span style="color: #409EFF">编辑</span>
              </span>
              <span class="operation-link" @click="handleDelete(scope.row)">
                <span style="color: #F56C6C">删除</span>
              </span>
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>
    </el-collapse>

    <!-- 分页 -->
    <div class="pagination-area">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        prev-text="上一页"
        next-text="下一页"
      >
        <template #total>
          共 {{ total }} 条记录
        </template>
        <template #sizes>
          每页显示
          <el-select v-model="pageSize" style="width: 110px; margin: 0 8px;">
            <el-option
              v-for="item in [10, 20, 50, 100]"
              :key="item"
              :label="`${item}条`"
              :value="item"
            />
          </el-select>
          条
        </template>
        <template #jumper>
          前往
          <el-input
            v-model="currentPage"
            class="jump-input"
          />
          页
        </template>
      </el-pagination>
    </div>

    <!-- 任务表单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="form.fm_id ? '编辑农事任务' : '新建农事任务'"
      width="700px"
      @closed="handleDialogClosed"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        status-icon
      >
        <el-form-item label="任务类型" prop="task_type">
          <el-select v-model="form.task_type" placeholder="请选择任务类型" style="width: 100%;">
            <el-option
              v-for="type in taskTypes"
              :key="type"
              :label="type"
              :value="type"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行日期" prop="execution_time">
          <el-date-picker
            v-model="form.execution_time"
            type="datetime"
            placeholder="选择日期"
            format="YYYY-MM-DD HH:mm"
            value-format="YYYY-MM-DD HH:mm"
            :disabledDate="(time: Date) => time.getTime() > Date.now()"
            :disabledTime="disabledTime"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="所属园区" prop="orchard_name">
          <el-select 
            v-model="form.orchard_name" 
            placeholder="请选择园区" 
            style="width: 100%;"
            @change="handleAreaChange"
          >
            <el-option
              v-for="area in areaOptions"
              :key="area.id"
              :label="area.name"
              :value="area.id"
            />
          </el-select>
        </el-form-item>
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
              :label="`${plot.plot_code} - ${plot.plot_name}`"
              :value="plot.plot_name"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="执行人员" prop="executor">
          <el-input
            v-model="form.executor"
            placeholder="请输入执行人员姓名"
          />
        </el-form-item>
        <el-form-item label="任务描述" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="3"
            placeholder="请输入任务描述"
          />
        </el-form-item>
        <el-form-item label="图片上传">
          <el-upload
            action="#"
            list-type="picture-card"
            :auto-upload="false"
            :on-change="handleUploadChange"
            :on-remove="handleUploadRemove"
            :limit="1"
            :file-list="fileList"
          >
            <el-icon><Plus /></el-icon>
            <template #tip>
              <div class="upload-tip">支持 jpg/png 格式，仅支持上传一张图片（选填）</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>

    <!-- 图片预览对话框 -->
    <el-dialog
      v-model="imagePreviewVisible"
      title="图片记录"
      width="800px"
      destroy-on-close
    >
      <el-carousel
        v-if="currentImages.length > 0"
        :interval="4000"
        type="card"
        height="400px"
      >
        <el-carousel-item v-for="(image, index) in currentImages" :key="index">
          <el-image
            :src="image"
            fit="contain"
            style="width: 100%; height: 100%"
            :preview-src-list="currentImages"
            :initial-index="index"
          />
        </el-carousel-item>
      </el-carousel>
      <div v-else class="no-images">
        <el-empty description="暂无图片记录" />
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
// 引入所需的数据类型
// 避免使用隐式any类型
declare module 'vue' {
  interface ComponentCustomProperties {
    $refs: {
      [key: string]: any
    }
  }
}

import { ref, onMounted, computed, watch } from 'vue'
import type { Ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Delete, Refresh, Picture, Search } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import axios, { AxiosError } from 'axios'
import {
  getFarmingTasks,
  getFarmingTaskDetail,
  createFarmingTask,
  updateFarmingTask,
  deleteFarmingTask,
  batchDeleteFarmingTasks,
  getAreas,
  getWorkersFromTasks,
  uploadTaskImage,
  getTaskTypes,
  downloadTaskImage,
  type FarmingTask,
  type Area as ApiArea,
  type Worker
} from '@/api/farming'
import { getAreaPlots, type Plot } from '@/api/area'

// 视图层接口定义
interface AreaOption {
  id: string | number
  name: string
}

// 扩展Area接口，包含可能存在的额外字段
interface Area extends Omit<ApiArea, 'tasks'> {
  orchard_id?: string
  orchard_name?: string
  tasks: FarmingTask[]
}

interface AreaWithTasks {
  id: string
  name: string
  tasks: FarmingTask[]
}

// 自定义Worker接口，确保包含必要的字段
interface WorkerOption {
  id: string
  worker_id?: string
  name: string
  executor?: string
}

// 添加地块列表状态
const plotList = ref<Plot[]>([])
const loadingPlots = ref(false)

// 添加搜索用的地块列表
const searchPlotList = ref<Plot[]>([])
const searchLoadingPlots = ref(false)

// 搜索表单数据
const searchForm = ref({
  orchard_name: '',
  plot_name: '',
  task_type: '',
  worker_id: '',
  dateRange: [] as Date[]
})

// 禁用未来时间
const disabledTime = (date: Date) => {
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();
  const selectedDate = new Date(date);

  // 如果是当天，禁用未来的小时和分钟
  if (selectedDate.toDateString() === now.toDateString()) {
    return {
      hours: () => Array.from({ length: 24 }, (_, i) => i).filter(h => h > currentHour),
      minutes: () => Array.from({ length: 60 }, (_, i) => i).filter(m => 
        selectedDate.getHours() === currentHour && m > currentMinute
      )
    };
  }
  return {
    hours: () => [],
    minutes: () => []
  };
};

// 表格数据
const loading = ref(false)
const taskList = ref<FarmingTask[]>([])
const allTasks = ref<FarmingTask[]>([])
const filteredTasks = ref<FarmingTask[]>([])

// 分页数据
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 自定义上传文件类型
interface FileItem {
  name: string
  url?: string
  uid: string
  raw?: File
}

// 表单数据
const dialogVisible = ref(false)
const formRef = ref()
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
  remark: '',
  images: [] as FileItem[]
})

// 文件上传
const fileList = ref<FileItem[]>([])

// 表单验证规则
const rules = {
  task_type: [
    { required: true, message: '请选择任务类型', trigger: 'change' }
  ],
  execution_time: [
    { required: true, message: '请选择执行日期', trigger: 'change' },
    {
      validator: (rule: any, value: string) => {
        if (!value) return Promise.resolve();
        const selectedTime = new Date(value).getTime();
        const currentTime = new Date().getTime();
        return selectedTime <= currentTime ? 
          Promise.resolve() : 
          Promise.reject('执行时间不能超过当前时间');
      },
      trigger: 'change'
    }
  ],
  orchard_name: [
    { required: true, message: '请选择园区', trigger: 'change' }
  ],
  plot_name: [
    { required: true, message: '请输入地块编号', trigger: 'blur' }
  ],
  executor: [
    { required: true, message: '请输入执行人员', trigger: 'blur' }
  ]
}

// 获取任务类型标签样式
const getTaskTypeTag = (type: string) => {
  const tagMap: { [key: string]: string } = {
    '灌溉': 'primary',
    '施肥': 'success',
    '修剪': 'warning',
    '病虫害防治': 'danger',
    '采收': 'info',
    '采摘': 'info' // 添加采摘类型
  }
  return tagMap[type] || 'info'
}

// 当前展开的果园区域
const activeAreas = ref<string[]>([])

// 园区数据
const areaOptions = ref<Area[]>([])
const workerOptions = ref<Worker[]>([])
const taskTypes = ref<string[]>([])

// 根据园区名称查找园区ID
const findAreaId = (areaName: string): string => {
  const area = areaOptions.value.find((a: Area) => a.name === areaName)
  return area ? area.id : ''
}

// 果园数据
const displayedAreas = computed<AreaWithTasks[]>(() => {
  // 确保areaOptions.value是一个数组
  if (!Array.isArray(areaOptions.value)) {
    console.error('areaOptions.value 不是数组:', areaOptions.value);
    return [];
  }

  // 如果有搜索条件，只显示有任务的园区
  if (hasSearchConditions()) {
    return areaOptions.value.map((area: Area) => ({
      id: area.id,
      name: area.name,
      tasks: filteredTasks.value.filter((task: FarmingTask) => 
        // 使用新字段名称，需要在这里建立园区id和农事任务中orchard_name之间的映射
        task.orchard_name === area.name
      )
    })).filter((area: AreaWithTasks) => area.tasks.length > 0)
  }
  
  // 否则显示所有园区（即使没有任务）
  return areaOptions.value.map((area: Area) => ({
    id: area.id,
    name: area.name,
    tasks: filteredTasks.value.filter((task: FarmingTask) => 
      task.orchard_name === area.name
    )
  }))
})

// 使用 Map 存储每个果园的选中行
const selectedRowsMap = ref(new Map<string, FarmingTask[]>())
// 计算所有选中的行
const selectedRows = computed(() => {
  const allSelected: FarmingTask[] = []
  selectedRowsMap.value.forEach(rows => {
    allSelected.push(...rows)
  })
  return allSelected
})

// 修改选择行变化的处理方法，显式指定参数类型
const handleSelectionChange = (rows: FarmingTask[], areaId: string) => {
  selectedRowsMap.value.set(areaId, rows)
}

// 分页大小变化
const handleSizeChange = (val: number) => {
  pageSize.value = val
  loadData()
}

// 当前页变化
const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadData()
}

// 新建任务
const handleAdd = () => {
  resetForm()
  dialogVisible.value = true
}

// 编辑任务
const handleEdit = (row: FarmingTask) => {
  dialogVisible.value = true
  
  // 获取详细任务数据
  getFarmingTaskDetail(row.fm_id).then(response => {
    // 清空之前的表单数据
    resetForm()
    
    // 填充表单数据
    form.value = {
      fm_id: response.fm_id,
      orchard_name: findAreaId(response.orchard_name) || '',
      plot_name: response.plot_name || '', // 使用plot_name作为地块编号
      location: response.location || '',
      task_type: response.task_type || '',
      task_name: response.task_name || '',
      executor: response.executor || '',
      worker_id: response.worker_id || '',
      execution_time: response.execution_time || '',
      task_statuses: response.task_statuses || '进行中',
      remark: response.remark || response.detailed_description || '',
      images: [] // 初始化为空数组
    }
    
    // 如果有图片，加载图片
    if (response.images && Array.isArray(response.images)) {
      // 创建文件列表项
      const imageItems = response.images.map((url, index) => ({
        name: `图片${index + 1}`,
        url,
        uid: `existing_${index}`
      }));
      
      // 更新文件列表，用于上传组件显示
      fileList.value = imageItems;
      
      // 同时更新表单中的图片数组
      form.value.images = imageItems;
    }
  }).catch(error => {
    console.error('获取任务详情失败', error)
    ElMessage.error('获取任务详情失败')
    dialogVisible.value = false
  })
}

// 重置表单
const resetForm = () => {
  if (formRef.value) {
    formRef.value.resetFields()
  }
  
  form.value = {
    fm_id: '',
    orchard_name: '',
    plot_name: '', // 重置为空字符串
    location: '',
    task_type: '',
    task_name: '',
    executor: '',
    worker_id: '',
    execution_time: '',
    task_statuses: '进行中',
    remark: '',
    images: []
  }
  
  // 清空文件列表
  fileList.value = []
}

// 删除任务
const handleDelete = (row: FarmingTask) => {
  ElMessageBox.confirm('确认删除该任务？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(() => {
    loading.value = true
    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';
    const phone = userStore.userInfo?.phone || '';
    deleteFarmingTask(row.fm_id, operator, phone).then(() => {
    ElMessage.success('删除成功')
      loadData() // 重新加载数据
    }).finally(() => {
      loading.value = false
    })
  }).catch(() => {
    // 用户取消删除操作
    ElMessage.info('已取消删除')
  })
}

// 批量删除
const handleBatchDelete = () => {
  const selectedCount = selectedRows.value.length
  if (!selectedCount) {
    ElMessage.warning('请选择要删除的任务')
    return
  }
  
  ElMessageBox.confirm(
    `确认删除选中的 ${selectedCount} 个任务？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    // 收集所有选中任务的ID
    const selectedIds = selectedRows.value.map((row: FarmingTask) => Number(row.fm_id))
    console.log('准备删除的任务IDs:', selectedIds);
    
    // 调用批量删除API
    loading.value = true
    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';
    const phone = userStore.userInfo?.phone || '';
    batchDeleteFarmingTasks(selectedIds, operator, phone).then(() => {
    // 清空选中状态
    selectedRowsMap.value.clear()
    ElMessage.success(`已成功删除 ${selectedCount} 个任务`)
      loadData() // 重新加载数据
    }).finally(() => {
      loading.value = false
    })
  }).catch(() => {
    // 用户取消操作
    ElMessage.info('已取消删除操作')
  })
}

// 处理上传图片变化
const handleUploadChange = async (uploadFile: any) => {
  const file = uploadFile.raw;
  if (!file) return;

  // 验证文件类型
  const isImage = ['image/jpeg', 'image/png'].includes(file.type);

  if (!isImage) {
    ElMessage.error('支持 jpg/png 格式，仅支持上传一张图片（选填）');
    return;
  }

  try {
    // 创建文件对象
    const fileItem = {
      name: file.name,
      raw: file,  // 保存原始文件对象
      url: URL.createObjectURL(file),  // 创建预览URL
      uid: uploadFile.uid || Date.now().toString() // 确保有唯一ID
    };
    
    // 更新表单中的图片数组
    form.value.images = [fileItem];
    
    // 同时更新文件列表，确保上传组件显示正确
    fileList.value = [fileItem];
    
    console.log('添加待上传图片:', file.name);
  } catch (error) {
    console.error('处理图片失败:', error);
    ElMessage.error('支持 jpg/png 格式，仅支持上传一张图片（选填）');
  }
}

// 对话框关闭后的处理函数
const handleDialogClosed = () => {
  // 确保清空表单和文件列表
  resetForm();
  // 释放已创建的对象URL，避免内存泄漏
  if (form.value.images && form.value.images.length > 0) {
    form.value.images.forEach(img => {
      if (img.url && img.url.startsWith('blob:')) {
        URL.revokeObjectURL(img.url);
      }
    });
  }
}

// 处理删除上传的图片
const handleUploadRemove = (file: { url: string }) => {
  // 释放对象URL，避免内存泄漏
  if (file.url && file.url.startsWith('blob:')) {
    URL.revokeObjectURL(file.url);
  }
  
  // 从表单中移除图片
  const index = form.value.images.findIndex(img => img.url === file.url);
  if (index !== -1) {
    form.value.images.splice(index, 1);
  }
  
  // 同时清空文件列表，确保上传组件显示正确
  fileList.value = [];
}

// 保存任务
const handleSave = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate();
    
    loading.value = true;
    
    // 使用表单中直接输入的执行人员姓名
    const workerName = form.value.executor || '';
    // 生成一个临时的worker_id，如果不存在的话
    const workerId = form.value.worker_id || `worker_${Date.now()}`;
    
    // 查找选中园区的名称，同时使用园区ID
    const selectedArea = areaOptions.value.find(area => area.id === form.value.orchard_name);
    const orchardName = selectedArea ? selectedArea.name : '';
    const orchardId = form.value.orchard_name;
    
    if (!orchardName) {
      throw new Error('无法找到所选园区的名称，请重新选择园区');
    }
    
    // 获取选中的地块信息
    const plotName = form.value.plot_name;
    
    // 获取操作用户手机号
    const phone = userStore.userInfo?.phone || '';
    
    // 准备任务数据 - 确保与CreateFarmingTaskParams接口一致
    const taskData = {
      orchard_id: orchardId, // 使用园区ID
      orchard_name: orchardName, // 保留园区名称
      plot_name: plotName, // 直接使用选择的地块名称
      location: form.value.location || '',
      task_type: form.value.task_type,
      task_name: form.value.task_name || form.value.task_type,
      executor: workerName,
      worker_id: workerId,
      execution_time: form.value.execution_time,
      task_statuses: form.value.task_statuses,
      remark: form.value.remark || '',  // 确保备注为空字符串而不是undefined
      detailed_description: form.value.remark || '无详细描述', // 使用remark作为detailed_description
      images: form.value.images?.map(item => item.url) || [], // 将图片URL数组转换为images字段，如果images为undefined则使用空数组
      phone: phone // 添加操作用户手机号到data中
    };
    
    // 添加调试信息，检查数据格式
    console.log('准备提交的任务数据:', JSON.stringify(taskData, null, 2));
    
    if (form.value.fm_id) {
      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';
      const phone = userStore.userInfo?.phone || '';
      
      // 更新任务
      await updateFarmingTask(form.value.fm_id, taskData, operator, phone);
      
      // 如果有上传文件，处理文件上传
      if (form.value.images?.length > 0) {
        await uploadFiles(form.value.fm_id);
      }
      
      ElMessage.success('修改成功');
    } else {
      // 创建任务
      try {
        console.log('开始调用创建任务API');
        // 获取操作人信息
        const operator = userStore.userInfo?.name || '未知';
        const result = await createFarmingTask(taskData, operator);
        console.log('创建任务API返回结果:', result);
        
        // 如果有上传文件，处理文件上传
        if (form.value.images?.length > 0 && result && result.fm_id) {
          await uploadFiles(result.fm_id);
        }
        
        ElMessage.success('创建成功');
      } catch (error) {
        console.error('API调用失败详情:', error);
        // 显示更详细的错误信息
        const apiError = error as AxiosError<{message: string}>;
        
        if (apiError.response) {
          console.log('错误响应状态:', apiError.response.status);
          console.log('错误响应数据:', apiError.response.data);
        }
        
        if (apiError.response && apiError.response.data && 'message' in apiError.response.data) {
          ElMessage.error(`创建失败: ${apiError.response.data.message}`);
      } else {
          ElMessage.error('创建失败，请检查输入数据格式');
        }
        throw error; // 继续抛出错误，让外部catch捕获
      }
    }
    
    dialogVisible.value = false;
    loadData(); // 重新加载数据
  } catch (error) {
    console.error('保存失败:', error);
    if (error instanceof Error) {
      ElMessage.error(`保存失败: ${error.message}`);
      } else {
      ElMessage.error('保存失败，请检查表单');
    }
  } finally {
    loading.value = false;
  }
}

// 修改文件上传函数
const uploadFiles = async (taskId: string | number) => {
  const uploadPromises = form.value.images
    .filter(item => item.raw) // 只处理有原始文件的项
    .map(async (item) => {
      try {
        console.log('准备上传文件:', {
          fileName: item.name,
          taskId: taskId,
          fileSize: item.raw?.size
        });
        
        if (!item.raw) {
          throw new Error('文件数据不存在');
        }
        
        // 直接传递原始文件对象
        const response = await uploadTaskImage(item.raw, taskId);
        if (response && response.url) {
          console.log(`文件 ${item.name} 上传成功，URL:`, response.url);
        } else {
          throw new Error('上传响应格式不正确');
        }
      } catch (error) {
        console.error('上传文件失败:', error);
        ElMessage.warning(`文件 ${item.name} 上传失败`);
        throw error;
      }
    });

  try {
    await Promise.all(uploadPromises);
    ElMessage.success('所有文件上传完成');
  } catch (error) {
    console.error('部分文件上传失败:', error);
    ElMessage.error('部分文件上传失败，请重试');
  }
}

// 添加用户权限判断
const userStore = useUserStore()
const isAdmin = computed(() => userStore.isAdmin)

// 图片预览相关
const imagePreviewVisible = ref(false)
const currentImages = ref<string[]>([])

// 查看图片
const handleViewImages = async (row: FarmingTask) => {
  try {
    loading.value = true
    const response = await downloadTaskImage(row.fm_id)
    
    // 检查响应是否为空或无效
    if (!response || !response.url) {
      ElMessage.info('暂无图片记录')
      return
    }
    
    // 直接使用返回的URL
    currentImages.value = [response.url]
    imagePreviewVisible.value = true
    
    // 在对话框关闭时清空图片列表
    const unwatch = watch(() => imagePreviewVisible.value, (newVal: boolean) => {
      if (!newVal) {
        currentImages.value = []
        unwatch() // 移除监听
      }
    })
  } catch (error) {
    console.error('获取图片失败:', error)
    ElMessage.info('暂无图片记录')
  } finally {
    loading.value = false
  }
}

// 搜索方法
const handleSearch = () => {
  console.log('执行搜索操作，当前搜索条件:', JSON.stringify(searchForm.value, null, 2))
  currentPage.value = 1
  loadData()
}

// 重置搜索条件
const resetSearch = () => {
  searchForm.value = {
    orchard_name: '',
    plot_name: '',
    task_type: '',
    worker_id: '',
    dateRange: []
  }
  
  // 清空地块列表
  searchPlotList.value = []
  
  // 重置后执行搜索
  handleSearch()
  
  // 重置后展开所有园区
  activeAreas.value = areaOptions.value.map((area: Area) => area.id)
  
  ElMessage.success('已重置搜索条件')
}

// 修改园区选择变化处理
const handleSearchAreaChange = async () => {
  // 清空地块选择
  searchForm.value.plot_name = ''
  searchPlotList.value = []
  
  console.log('园区选择变更，当前选择的园区:', searchForm.value.orchard_name)
  if (!searchForm.value.orchard_name) {
    return
  }
  
  // 立即执行搜索，确保每次选择园区后都会触发查询
  handleSearch()
  
  // 加载选中园区的地块列表用于搜索
  searchLoadingPlots.value = true
  try {
    // 使用园区名称获取地块列表
    const selectedArea = areaOptions.value.find(area => area.name === searchForm.value.orchard_name)
    if (!selectedArea) {
      throw new Error('未找到选中的园区')
    }
    
    const plots = await getAreaPlots(selectedArea.id)
    console.log('搜索区域获取到园区地块:', plots)
    
    // 确保plots是一个数组，且每个元素有需要的字段
    if (Array.isArray(plots)) {
      searchPlotList.value = plots.map(plot => ({
        plot_id: plot.plot_id,
        plot_name: plot.plot_name || '未命名地块',
        plot_code: plot.plot_code || '无编码'
      }))
      
      console.log('处理后的地块列表:', JSON.stringify(searchPlotList.value, null, 2))
    } else {
      console.warn('地块数据格式异常:', plots)
      searchPlotList.value = []
    }
  } catch (error) {
    console.error('搜索区域获取地块列表失败:', error)
    ElMessage.warning('获取地块列表失败')
    searchPlotList.value = []
  } finally {
    searchLoadingPlots.value = false
  }
}

// 地块编码格式化函数
const formatPlotCode = (code: string, name?: string): string => {
  // 如果编码已经是英文格式（如xiuwen1），直接返回
  if (/^[a-zA-Z0-9_]+$/.test(code)) {
    return code
  }
  
  // 如果是中文格式（如修文1），转换为拼音格式
  const codeMap: Record<string, string> = {
    '修文': 'xiuwen',
    '贵大': 'guida',
    '六盘水': 'liupanshui'
  }
  
  // 匹配中文前缀和数字
  const match = code.match(/([\u4e00-\u9fa5]+)(\d+)/)
  if (match && match.length >= 3) {
    const prefix = match[1]
    const number = match[2]
    
    // 转换为拼音格式
    if (codeMap[prefix]) {
      return `${codeMap[prefix]}${number}`
    }
  }
  
  // 如果无法转换，生成基于名称的代码
  if (name) {
    // 简单处理：取名称的第一个字符转换为拼音，加上一个随机数
    const firstChar = name.charAt(0)
    const pinyin = {
      '修': 'x',
      '贵': 'g',
      '六': 'l'
    }[firstChar] || 'p'
    
    return `${pinyin}${Math.floor(Math.random() * 1000)}`
  }
  
  // 如果都失败了，返回原编码
  return code
}

// 检查是否有搜索条件
const hasSearchConditions = () => {
  return searchForm.value.orchard_name || 
         searchForm.value.plot_name || 
         searchForm.value.task_type || 
         searchForm.value.worker_id || 
         (searchForm.value.dateRange && searchForm.value.dateRange.length === 2)
}

// 更新活动的园区（展开有结果的园区）
const updateActiveAreas = () => {
  if (hasSearchConditions()) {
    // 如果有搜索条件，只展开有任务的园区
    const areasWithTasks = displayedAreas.value
      .filter((area: AreaWithTasks) => area.tasks.length > 0)
      .map((area: AreaWithTasks) => area.id)
    
    if (areasWithTasks.length > 0) {
      activeAreas.value = areasWithTasks
    }
  }
}

// 数据初始化
const initData = async () => {
  try {
    loading.value = true;
    
    // 获取园区数据
    let areas: Partial<Area>[] = [];
    
    try {
      const response = await getAreas();
      console.log('园区API响应:', response);
      
      // 正确处理响应数据，确认是{total, list}格式
      if (response && typeof response === 'object' && 'list' in response) {
        areas = response.list;
        console.log('从响应中提取的园区列表:', areas);
  } else {
        areas = Array.isArray(response) ? response : [];
      }
    } catch (error) {
      console.error('获取园区数据失败:', error);
      // 使用模拟数据代替
      areas = [
        { id: '1', name: '修文猕猴桃园' },
        { id: '2', name: '贵大农场' },
        { id: '3', name: '六盘水农场' }
      ];
    }
    
    // 确保areas是数组并且包含正确的id和name字段
    if (Array.isArray(areas) && areas.length > 0) {
      // 检查数据结构，如果areas中的项没有id或name，进行数据转换
      areaOptions.value = areas.map((area: Partial<Area>) => {
        // 确保每个area都有id和name属性
        return {
          id: area.id || area.orchard_id || String(area.orchard_name) || String(Math.random()),
          name: area.name || area.orchard_name || '未命名园区',
          tasks: [] // 添加空的tasks数组以符合Area接口
        };
      });
      console.log('处理后的园区数据:', areaOptions.value);
    } else {
      console.warn('园区数据无效或为空，使用空数组');
      areaOptions.value = [];
    }
    
    if (areaOptions.value.length > 0) {
      activeAreas.value = areaOptions.value.map((area: any) => area.id);
      console.log('设置活动园区:', activeAreas.value);
    } else {
      console.warn('园区数据为空');
      activeAreas.value = [];
    }
    
    // 获取工作人员选项 - 从任务列表中提取
    try {
      const workers = await getWorkersFromTasks();
      console.log('从任务中提取的执行人员:', workers);
      
      if (Array.isArray(workers) && workers.length > 0) {
        // 转换为WorkerOption格式
        workerOptions.value = workers.map((worker: Worker) => ({
          ...worker,
          worker_id: worker.id, // 添加worker_id映射
          executor: worker.name // 添加executor映射
        })) as Worker[];
        console.log('处理后的工作人员数据:', workerOptions.value);
      } else {
        console.warn('从API获取的执行人员为空，使用默认数据');
        workerOptions.value = [
          { id: '1', name: '张三' },
          { id: '2', name: '李四' },
          { id: '3', name: '王五' }
        ];
      }
    } catch (error) {
      console.error('获取工作人员数据失败:', error);
      workerOptions.value = [
        { id: '1', name: '张三' },
        { id: '2', name: '李四' },
        { id: '3', name: '王五' }
      ];
    }
    
    // 获取任务类型选项 - 使用新的API获取任务类型
    try {
      const response = await getTaskTypes();
      console.log('从API获取的任务类型:', response);
      
      if (response && typeof response === 'object' && 'task_types' in response && Array.isArray(response.task_types)) {
        taskTypes.value = response.task_types;
        console.log('使用API获取的任务类型:', taskTypes.value);
      } else {
        console.warn('从API获取的任务类型格式不正确，使用默认数据');
        taskTypes.value = ['灌溉', '施肥', '修剪', '病虫害防治', '采收','其他'];
      }
    } catch (error) {
      console.error('获取任务类型数据失败:', error);
      taskTypes.value = ['灌溉', '施肥', '修剪', '病虫害防治', '采收','其他'];
    }
    
    // 加载任务数据
    await loadData();
  } catch (error) {
    console.error('初始化数据失败:', error);
    ElMessage.error('加载数据失败，请刷新页面重试');
  } finally {
    loading.value = false;
  }
}

// 加载任务数据
const loadData = async () => {
  try {
    loading.value = true
    
    // 构建API参数
    const params: any = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    // 添加搜索条件
    if (searchForm.value.orchard_name) {
      params.orchard_name = searchForm.value.orchard_name
      console.log('使用园区名称查询:', searchForm.value.orchard_name)
    }
    
    if (searchForm.value.task_type) {
      params.task_type = searchForm.value.task_type
    }
    
    if (searchForm.value.plot_name) {
      params.plot_name = searchForm.value.plot_name
      console.log('使用地块名称查询:', searchForm.value.plot_name)
    }
    
    if (searchForm.value.worker_id) {
      params.worker_id = searchForm.value.worker_id
    }
    
    // 处理日期范围
    if (searchForm.value.dateRange && searchForm.value.dateRange.length === 2) {
      // 格式化日期为接口所需的格式：yyyy-MM-ddTHH:mm:ss
      const formatDate = (date: Date) => {
        return date.toISOString().slice(0, 19);
      }
      params.start_date = formatDate(searchForm.value.dateRange[0]);
      params.end_date = formatDate(searchForm.value.dateRange[1]);
    }
    
    console.log('发送到/farming/tasks的参数:', params);
    
    // 调用API获取数据，添加错误处理
    let taskData: FarmingTask[] = [];
    let totalCount = 0;
    
    try {
      const response = await getFarmingTasks(params);
      console.log('农事任务API响应:', response);
      
      // 处理响应数据，可能是{total, list}格式
      if (response && typeof response === 'object') {
        if ('list' in response && Array.isArray(response.list)) {
          taskData = response.list;
          totalCount = response.total || taskData.length;
        } else if (Array.isArray(response)) {
          taskData = response;
          totalCount = taskData.length;
        }
      }
      
      // 确保每个任务对象都有必要的字段
      taskData = taskData.map((task: any) => {
        // 打印任务对象，查看字段名称
        console.log('任务对象字段:', Object.keys(task));
        return {
          ...task,
          // 确保以下字段存在，如果不存在则提供默认值
          plot_name: task.plot_name || task.location || '未知地块',
          remark: task.remark || task.description || '',
          executor: task.executor || task.worker_name || '',
        };
      });
      console.log('处理后的任务数据:', taskData);
    } catch (error) {
      console.warn('获取农事任务失败:', error);
    }
    
    // 更新数据
    allTasks.value = taskData;
    filteredTasks.value = taskData;
    total.value = totalCount;
    
    // 更新选择
    selectedRowsMap.value.clear();
    
    // 更新展开状态
    updateActiveAreas();
  } catch (error) {
    console.error('加载数据失败', error);
    ElMessage.error('数据加载失败，请重试');
  } finally {
    loading.value = false;
  }
}

// 处理表单中的园区变更
const handleAreaChange = async () => {
  form.value.plot_name = '' // 清空选择的地块
  plotList.value = []
  
  if (!form.value.orchard_name) {
    return
  }
  
  // 使用园区ID加载选中园区的地块列表
  loadingPlots.value = true
  try {
    const plots = await getAreaPlots(form.value.orchard_name)
    console.log('获取到园区地块:', plots)
    
    // 处理地块数据，确保编码格式正确
    if (plots && Array.isArray(plots)) {
      plotList.value = plots.map(plot => ({
        ...plot,
        plot_code: plot.plot_code || '无编码',
        plot_name: plot.plot_name || '未命名地块'
      }))
    } else {
      plotList.value = []
    }
  } catch (error) {
    console.error('获取地块列表失败:', error)
    ElMessage.warning('获取地块列表失败')
    plotList.value = []
  } finally {
    loadingPlots.value = false
  }
}

onMounted(() => {
  // 初始化数据
  initData()
})
</script>

<style scoped>
.farming-container {
  padding: 20px;
}

.search-area {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.operation-area {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

:deep(.el-table) {
  border-radius: 4px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  margin-bottom: 20px;
}

.pagination-area {
  background: #fff;
  padding: 15px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: flex-end;
}

.area-list {
  margin-bottom: 20px;
}

.area-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  gap: 16px;
}

.area-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
}

.area-info {
  display: flex;
  gap: 12px;
  margin-left: auto;
}

.task-count {
  min-width: 80px;
  text-align: center;
}

:deep(.el-collapse-item__header:hover) .area-actions {
  opacity: 1;
}

:deep(.el-collapse-item__header) {
  font-size: 16px;
  font-weight: bold;
  background: linear-gradient(to right, #f8f9fa, #fff);
  border-left: 4px solid #00855a;
  padding-left: 16px;
  height: 50px;
  line-height: 50px;
}

:deep(.el-collapse-item__content) {
  padding: 20px;
  background-color: #fff;
}

.el-dialog :deep(.el-select) {
  width: 100%;
}

/* 表格样式优化 */
:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

:deep(.el-table__header-wrapper) {
  background-color: #f8f9fa;
}

:deep(.el-table__header) th {
  background-color: #f8f9fa;
  color: #606266;
  font-weight: bold;
  height: 50px;
}

/* 修改表头背景色 */
:deep(.el-table__header) th {
  background-color: #f8f9fa !important;
}

/* 操作列标题背景色 */
:deep(.el-table__header) th.is-right {
  background-color: #f8f9fa !important;
}

:deep(.el-table__row) {
  height: 50px;
}

:deep(.el-table__row:hover) td {
  background-color: #f0f9eb !important;
}

.operation-link {
  cursor: pointer;
  margin: 0 5px;
}

.operation-link:hover span {
  text-decoration: underline;
}

/* 上传组件样式 */
:deep(.el-upload--picture-card) {
  width: 100px;
  height: 100px;
  line-height: 100px;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 100px;
  height: 100px;
}

.el-upload__tip {
  color: #909399;
  font-size: 12px;
  margin-top: 8px;
}

:deep(.el-select),
:deep(.el-input),
:deep(.el-date-picker) {
  width: 240px;
}

/* 标签样式 */
.el-form-item span {
  color: #606266;
  font-size: 14px;
}

/* 图片预览相关样式 */
.no-images {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 400px;
}

:deep(.el-carousel__item) {
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: #f5f7fa;
}

:deep(.el-carousel__arrow) {
  background-color: rgba(0, 0, 0, 0.3);
  
  &:hover {
    background-color: rgba(0, 0, 0, 0.5);
  }
}

:deep(.el-carousel__indicators) {
  bottom: 20px;
}

:deep(.el-carousel__button) {
  width: 8px;
  height: 8px;
  border-radius: 4px;
}

.single-upload :deep(.el-upload-list--picture-card) {
  margin: 0;
}

.single-upload :deep(.el-upload-list--picture-card .el-upload-list__item) {
  margin: 0;
}

.single-upload :deep(.el-upload--picture-card) {
  display: block;
}

.single-upload :deep(.el-upload-list--picture-card .el-upload-list__item) ~ .el-upload--picture-card {
  display: none;
}

.upload-area {
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

.upload-icon {
  font-size: 28px;
  color: #8c939d;
}

.single-upload :deep(.el-upload--picture-card) {
  width: 100px;
  height: 100px;
  line-height: 100px;
  text-align: center;
}

.single-upload :deep(.el-upload-list--picture-card) {
  margin: 0;
}

.single-upload :deep(.el-upload-list--picture-card .el-upload-list__item) {
  margin: 0;
}

.single-upload :deep(.el-upload-list--picture-card .el-upload-list__item) ~ .el-upload--picture-card {
  display: none;
}
</style>