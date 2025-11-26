<template>
  <div class="page-container">
    <!-- 统计卡片区域 -->
    <div class="statistics-cards">
      <div class="statistics-card">
        <div class="card-content">
          <div class="statistics-info">
            <div class="statistics-label">待处理</div>
            <div class="statistics-number">{{ pendingCount }}</div>
          </div>
          <el-icon class="statistics-icon warning"><Warning /></el-icon>
        </div>
      </div>

      <div class="statistics-card">
        <div class="card-content">
          <div class="statistics-info">
            <div class="statistics-label">已完成</div>
            <div class="statistics-number">{{ completedCount }}</div>
          </div>
          <el-icon class="statistics-icon success"><CircleCheckFilled /></el-icon>
        </div>
      </div>

      <div class="statistics-card">
        <div class="card-content">
          <div class="statistics-info">
            <div class="statistics-label">全部</div>
            <div class="statistics-number">{{ totalCount }}</div>
          </div>
          <el-icon class="statistics-icon info"><DataBoard /></el-icon>
        </div>
      </div>
    </div>

    <!-- 搜索区域 -->
    <div class="search-card">
      <el-form :inline="true" :model="searchForm" class="search-form">
        <el-form-item label="上报类型">
          <el-select v-model="searchForm.type" placeholder="请选择上报类型" clearable style="width: 180px;">
            <el-option label="病害" value="disease" />
            <el-option label="虫害" value="pest" />
            <el-option label="草害" value="weed" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="处理状态">
          <el-select v-model="searchForm.status" placeholder="请选择处理状态" clearable style="width: 180px;">
            <el-option label="待处理" value="pending" />
            <el-option label="已完成" value="completed" />
          </el-select>
        </el-form-item>
        <el-form-item label="发生位置">
          <el-cascader
            v-model="searchForm.location"
            :options="locationOptions"
            :props="{
              expandTrigger: 'hover',
              value: 'value',
              label: 'label',
              children: 'children'
            }"
            placeholder="请选择发生位置"
            clearable
            style="width: 220px;"
          />
        </el-form-item>
        <el-form-item label="上报时间">
          <el-date-picker
            v-model="searchForm.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            style="width: 380px;"
          />
        </el-form-item>
        <el-form-item class="search-buttons">
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>查询
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮区域 -->
    <div class="operation-card">
      <el-button type="primary" @click="handleCreate">
        <el-icon><Plus /></el-icon>新建填报
      </el-button>
      <el-button type="danger" :disabled="!selectedRows.length" @click="handleBatchDelete">
        <el-icon><Delete /></el-icon>批量删除
      </el-button>
      <el-button 
        v-if="isAdmin"
        type="success" 
        :disabled="!selectedRows.length" 
        @click="handleBatchProcess"
      >
        <el-icon><Check /></el-icon>批量处理
      </el-button>
    </div>

    <!-- 列表区域 -->
    <div class="table-card">
      <el-table 
        :data="feedbackList" 
        border 
        stripe 
        v-loading="loading"
        @selection-change="handleSelectionChange"
        ref="tableRef"
        row-key="id"
      >
        <el-table-column 
          type="selection" 
          width="55" 
          align="center"
        />
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="type" label="上报类型" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)">
              {{ getTypeText(scope.row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="150" show-overflow-tooltip />
        <el-table-column prop="location" label="发生位置" width="200" align="center">
          <template #default="scope">
            <div>
              <div>园区: {{ scope.row.orchard_name }}</div>
              <div>地块: {{ scope.row.plot_name }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="images" label="图片" width="80" align="center">
          <template #default="scope">
            <el-button
              link
              type="primary"
              @click="handlePreviewImage(scope.row)"
            >
              <el-icon><Picture /></el-icon>
            </el-button>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="处理状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="getStatusTag(scope.row.status)">
              {{ getStatusText(scope.row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="reporter" label="上报人" width="120" align="center" />
        <el-table-column prop="createTime" label="上报时间" width="180" align="center" sortable />
        <el-table-column fixed="right" label="操作" width="180" align="center">
          <template #default="scope">
            <el-button link type="primary" @click="handleViewDetail(scope.row)">
              查看详情
            </el-button>
            <el-button 
              v-if="isAdmin && scope.row.status !== 'completed' && scope.row.status !== '已处理' && scope.row.status !== '已完成'" 
              link 
              type="success" 
              @click="handleProcess(scope.row)"
            >
              处理
            </el-button>
            <el-button link type="danger" @click="handleDelete(scope.row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 分页 -->
    <div class="pagination-card">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      />
    </div>

    <!-- 新建/编辑对话框 -->
    <el-dialog
      v-model="formVisible"
      :title="formType === 'create' ? '新建填报' : '编辑填报'"
      width="800px"
    >
      <el-form :model="feedbackForm" :rules="formRules" ref="feedbackFormRef" label-width="100px">
        <el-form-item label="上报类型" prop="type">
          <el-select v-model="feedbackForm.type" placeholder="请选择上报类型" style="width: 180px;">
            <el-option label="病害" value="disease" />
            <el-option label="虫害" value="pest" />
            <el-option label="草害" value="weed" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="feedbackForm.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="发生位置" prop="location">
          <el-cascader
            v-model="feedbackForm.location"
            :options="locationOptions"
            :props="{
              expandTrigger: 'hover',
              value: 'value',
              label: 'label',
              children: 'children'
            }"
            placeholder="请选择发生位置"
          />
        </el-form-item>
        <el-form-item label="详细描述" prop="content">
          <el-input
            v-model="feedbackForm.content"
            type="textarea"
            :rows="4"
            placeholder="请输入详细描述"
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
            class="single-upload"
          >
            <el-icon><Plus /></el-icon>
            <template #tip>
              <div class="upload-tip">支持 jpg/png 格式，仅支持上传一张图片（选填）</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="formVisible = false">取消</el-button>
          <el-button type="primary" @click="submitForm">
            确认
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="详情信息"
      width="800px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="上报类型">
          <el-tag :type="getTypeTag(currentItem.type)">
            {{ getTypeText(currentItem.type) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="处理状态">
          <el-tag :type="getStatusTag(currentItem.status)">
            {{ getStatusText(currentItem.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="标题">{{ currentItem.title }}</el-descriptions-item>
        <el-descriptions-item label="发生位置">{{ currentItem.location }}</el-descriptions-item>
        <el-descriptions-item label="上报人">{{ currentItem.reporter }}</el-descriptions-item>
        <el-descriptions-item label="上报时间">{{ currentItem.createTime }}</el-descriptions-item>
        <el-descriptions-item label="详细描述" :span="2">{{ currentItem.content }}</el-descriptions-item>
        <el-descriptions-item label="图片信息" :span="2">
          <div v-if="currentItem.images && currentItem.images.length > 0">
          <el-image
            v-for="(url, index) in currentItem.images"
            :key="index"
            style="width: 100px; height: 100px; margin-right: 10px"
            :src="url"
            :preview-src-list="currentItem.images"
            fit="cover"
          />
          </div>
          <span v-else>暂无图片</span>
        </el-descriptions-item>
        <el-descriptions-item 
          v-if="currentItem.status === 'completed' || currentItem.status === '已处理' || currentItem.status === '已完成'" 
          label="处理回复" 
          :span="2"
        >
          {{ currentItem.feedback_reply }}
        </el-descriptions-item>
      </el-descriptions>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="detailVisible = false">关闭</el-button>
          <el-button 
            v-if="isAdmin && currentItem.status !== 'completed' && currentItem.status !== '已处理' && currentItem.status !== '已完成'" 
            type="primary" 
            @click="handleProcess(currentItem)"
          >
            处理
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 处理对话框 -->
    <el-dialog
      v-model="processVisible"
      title="处理反馈"
      width="500px"
    >
      <el-form :model="processForm" label-width="80px">
        <el-form-item label="处理回复" required>
          <el-input
            v-model="processForm.reply"
            type="textarea"
            :rows="4"
            placeholder="请输入处理回复内容"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="processVisible = false">取消</el-button>
          <el-button type="primary" @click="submitProcess">
            确认
          </el-button>
        </span>
      </template>
    </el-dialog>

    <!-- 图片预览对话框 -->
    <el-dialog
      v-model="previewVisible"
      title="图片预览"
      width="800px"
      destroy-on-close
    >
      <el-carousel
        v-if="previewImages.length > 0"
        :interval="4000"
        type="card"
        height="400px"
      >
        <el-carousel-item v-for="(image, index) in previewImages" :key="index">
          <el-image
            :src="image"
            fit="contain"
            style="width: 100%; height: 100%"
            :preview-src-list="previewImages"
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
import { ref, reactive, onMounted, nextTick, computed, watch } from 'vue'
import type { Ref } from 'vue'
import { useRoute, type RouteLocationNormalizedLoaded } from 'vue-router'
import { Search, Refresh, Plus, Delete, Check, Warning, CircleCheckFilled, DataBoard, Picture, PictureFilled } from '@element-plus/icons-vue'
import { ElMessageBox, ElMessage, type FormInstance } from 'element-plus'
import http from '@/api/http'
import {
  getFeedbackList,
  submitFeedback,
  processFeedback,
  batchProcessFeedback,
  deleteFeedback,
  batchDeleteFeedback,
  getFeedbackDetail,
  getLocationOptions,
  uploadFeedbackImage,
  type Feedback
} from '@/api/feedback'
import { getAreas } from '@/api/area'
import { getAreaPlots } from '@/api/area'
import { getUserInfo } from '@/api/user'
import { useUserStore } from '@/stores/user';

// 位置选项接口
interface LocationOption {
  value: string
  label: string
  children?: LocationOption[]
}

// 位置选项数据
const locationOptions = ref<LocationOption[]>([])

// 加载位置选项 - 修改为使用园区和地块接口
const loadLocationOptions = async () => {
  try {
    // 获取所有园区
    const areasResult = await getAreas()
    const areas = areasResult.list || []
    
    // 转换为级联选择器需要的格式
    const options: LocationOption[] = []
    
    // 处理每个园区
    for (const area of areas) {
      const areaOption = {
        value: area.orchard_name, // 使用园区名称作为值
        label: area.orchard_name,
        children: [] as LocationOption[]
      } as LocationOption;
      
      // 获取该园区下的所有地块
      try {
        const plots = await getAreaPlots(area.orchard_id)
        
        // 添加地块作为子选项
        if (plots && plots.length) {
          areaOption.children = plots.map(plot => ({
            value: plot.plot_name, // 使用地块名称作为值
            label: plot.plot_name
          })) as LocationOption[];
        }
      } catch (error) {
        console.error(`获取园区 ${area.orchard_name} 的地块失败:`, error)
      }
      
      options.push(areaOption)
    }
    
    console.log('构建好的位置选项:', options)
    locationOptions.value = options
  } catch (error) {
    console.error('加载位置选项失败:', error)
    ElMessage.error('加载位置选项失败')
  }
}

// 类型定义
interface SearchForm {
  type: string
  status: string
  location: string[]
  timeRange: string[]
}

interface ImageFile {
  name: string
  url: string
  raw?: File
}

interface FeedbackItem extends Feedback {
  id: number
}

// 搜索表单
const searchForm = reactive<SearchForm>({
  type: '',
  status: '',
  location: [],
  timeRange: []
})

// 修改表单数据类型
const feedbackForm = reactive({
  title: '',
  type: '',
  location: [] as string[],
  content: '',
  images: [] as ImageFile[]
})

// 加载状态
const loading = ref(false)

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 统计数据
const pendingCount = ref(0)
const completedCount = ref(0)
const totalCount = computed(() => total.value)

// 列表数据
const feedbackList = ref<FeedbackItem[]>([])

// 详情对话框
const detailVisible = ref(false)
const currentItem = ref<FeedbackItem>({} as FeedbackItem)

// 处理对话框
const processVisible = ref(false)
const processForm = reactive({
  reply: ''
})

// 表单类型
type FormType = 'create' | 'edit'

// 表单校验规则
const formRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择反馈类型', trigger: 'change' }],
  location: [{ required: true, message: '请选择地块位置', trigger: 'change' }],
  content: [{ required: true, message: '请输入反馈内容', trigger: 'blur' }]
}

// 新建/编辑表单
const formVisible = ref(false)
const formType = ref<FormType>('create')
const feedbackFormRef = ref<FormInstance | null>(null)

// 添加表格引用
const tableRef = ref()

// 选中的行
const selectedRows = ref<FeedbackItem[]>([])

// 获取类型标签样式
const getTypeTag = (type: string) => {
  const tagMap: { [key: string]: string } = {
    disease: 'danger',
    pest: 'warning',
    weed: 'info',
    other: 'default',
    // 添加中文类型映射
    '病害': 'danger',
    '虫害': 'warning',
    '草害': 'info',
    '其他': 'default'
  }
  return tagMap[type] || ''
}

// 获取类型文本
const getTypeText = (type: string) => {
  const textMap: { [key: string]: string } = {
    disease: '病害',
    pest: '虫害',
    weed: '草害',
    other: '其他',
    // 如果直接返回中文，原样返回
    '病害': '病害',
    '虫害': '虫害',
    '草害': '草害',
    '其他': '其他'
  }
  return textMap[type] || type
}

// 获取状态标签样式
const getStatusTag = (status: string) => {
  const tagMap: { [key: string]: string } = {
    pending: 'warning',
    completed: 'success',
    '待处理': 'warning',
    '已处理': 'success',
    '已完成': 'success'  // 添加'已完成'状态
  }
  return tagMap[status] || ''
}

// 获取状态文本
const getStatusText = (status: string) => {
  const textMap: { [key: string]: string } = {
    pending: '待处理',
    completed: '已完成',
    '待处理': '待处理',
    '已处理': '已完成',  // 统一显示为"已完成"
    '已完成': '已完成'
  }
  return textMap[status] || status
}

// 获取位置显示文本
const getLocationText = (location: string[]) => {
  if (!location || location.length === 0) return ''
  
  const orchard = locationOptions.value.find((o: any) => o.value === location[0])
  if (!orchard) return ''
  
  let text = orchard.label
  if (location.length > 1) {
    const plot = orchard.children?.find((p: any) => p.value === location[1])
    if (plot) {
      text += ` - ${plot.label}`
    }
  }
  return text
}

// 转换后端返回的数据结构
const convertApiData = (apiData: any): any => {
  return {
    id: apiData.id,
    title: apiData.title,
    type: apiData.type,
    status: apiData.status || 'pending', // 默认为待处理
    content: apiData.feedback_content || apiData.content,
    location: apiData.plot_name ? [apiData.orchard_name, apiData.plot_name] : [],
    reporter: apiData.reporter || apiData.report_user,
    createTime: apiData.report_time,
    images: apiData.image_path ? [apiData.image_path] : (apiData.images || []),
    feedback_reply: apiData.feedback_reply || apiData.reply || apiData.handle_opinion,
    orchard_name: apiData.orchard_name, // 保留原始园区名称
    plot_name: apiData.plot_name     // 保留原始地块名称
  }
}

// 加载反馈数据
const loadData = async () => {
  try {
    loading.value = true
    
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      type: searchForm.type || undefined,
      status: searchForm.status || undefined,
      plot_name: searchForm.location.length > 0 ? searchForm.location[searchForm.location.length - 1] : undefined,
      start_time: searchForm.timeRange && searchForm.timeRange.length > 0 ? searchForm.timeRange[0] : undefined,
      end_time: searchForm.timeRange && searchForm.timeRange.length > 0 ? searchForm.timeRange[1] : undefined
    }
    
    console.log('请求 /feedback/list 接口参数:', params)
    const result = await getFeedbackList(params)
    console.log('获取反馈列表数据成功:', result)
    console.log('原始返回数据:', JSON.stringify(result, null, 2))
    
    // 适配后端返回的数据结构
    if (result && result.data) {
      // 打印原始数据的第一条记录用于调试
      if (Array.isArray(result.data) && result.data.length > 0) {
        console.log('第一条记录原始数据:', result.data[0]);
      }
      
      // 转换后端返回的数据结构
      feedbackList.value = Array.isArray(result.data) 
        ? result.data.map(item => convertApiData(item))
        : []
      
      total.value = result.total || 0
      
      // 检查转换后的第一条数据
      if (feedbackList.value.length > 0) {
        console.log('转换后的第一条数据:', feedbackList.value[0]);
      }
    } else {
      feedbackList.value = []
      total.value = 0
      console.warn('后端返回的数据结构不符合预期:', result)
    }
    
    // 计算统计数据
    pendingCount.value = feedbackList.value.filter(item => item.status === 'pending' || item.status === '待处理').length
    completedCount.value = feedbackList.value.filter(item => item.status === 'completed' || item.status === '已处理').length
    
    // 恢复选中状态
    nextTick(() => {
      feedbackList.value.forEach(row => {
        if (selectedRows.value.some(selected => selected.id === row.id)) {
          tableRef.value?.toggleRowSelection(row, true)
        }
      })
    })
    
    loading.value = false
  } catch (error) {
    console.error('加载反馈数据失败:', error)
    console.error('错误详情:', error.response ? error.response.data : error.message)
    ElMessage.error('加载反馈数据失败，请重试')
    loading.value = false
  }
}

// 查看详情
const handleViewDetail = async (row: FeedbackItem) => {
  try {
    loading.value = true
    // 获取详细信息
    if (row.id) {
      const detail = await getFeedbackDetail(row.id)
      console.log('获取详情成功:', detail)
      currentItem.value = convertApiData(detail)
      // 获取图片
      try {
        const response = await http.get<{ url: string }>(`/download?type=feedback&id=${row.id}`);
        if (response && response.url) {
          currentItem.value.images = [response.url];
        } else {
          currentItem.value.images = [];
        }
      } catch (error) {
        console.error('获取图片失败:', error);
        currentItem.value.images = [];
      }
      detailVisible.value = true
    }
    loading.value = false
  } catch (error) {
    console.error('获取详情失败:', error)
    ElMessage.error('获取详情失败，请重试')
    loading.value = false
  }
}

// 处理反馈
const handleProcess = (row: FeedbackItem) => {
  currentItem.value = row
  processForm.reply = ''
  processVisible.value = true
}

// 提交处理
const submitProcess = async () => {
  if (!processForm.reply.trim()) {
    ElMessage.warning('请输入处理回复内容')
    return
  }

  try {
    loading.value = true
    
    if (!currentItem.value.id) {
      throw new Error('反馈ID不存在')
    }
    
    const userStore = useUserStore();
    const operator = userStore.userInfo?.name || '未知';
    const phone = userStore.userInfo?.phone || '';

    await processFeedback(
      currentItem.value.id, 
      {
        status: 'completed',
        feedback_reply: processForm.reply,
        phone: phone,
        feedback_content: processForm.reply
      },
      operator
    );
    
    processVisible.value = false
    await loadData()
    ElMessage.success('处理成功')
  } catch (error) {
    console.error('处理反馈失败:', error)
    ElMessage.error('处理失败，请重试')
  } finally {
    loading.value = false
  }
}

// 修改搜索方法
const handleSearch = () => {
  currentPage.value = 1
  loadData()
  
  // 如果有搜索结果，显示提示
  if (searchForm.type || searchForm.status || searchForm.location.length > 0 || searchForm.timeRange?.length) {
    ElMessage.success('搜索完成')
  }
}

// 修改重置方法
const handleReset = () => {
  searchForm.type = ''
  searchForm.status = ''
  searchForm.location = []
  searchForm.timeRange = []
  currentPage.value = 1
  // 清空选择
  selectedRows.value = []
  tableRef.value?.clearSelection()
  handleSearch()
}

// 修改分页方法
const handleSizeChange = (val: number) => {
  pageSize.value = val
  currentPage.value = 1
  loadData()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadData()
}

// 处理选择变化
const handleSelectionChange = (rows: FeedbackItem[]) => {
  selectedRows.value = rows
}

// 新建填报
const handleCreate = () => {
  formType.value = 'create'
  Object.assign(feedbackForm, {
    title: '',
    type: '',
    location: [],
    content: '',
    images: []
  })
  formVisible.value = true
}

// 用户信息
const userInfo = ref<{ name: string } | null>(null)

// 获取用户信息
const loadUserInfo = async () => {
  try {
    const result = await getUserInfo()
    userInfo.value = result
  } catch (error) {
    console.error('获取用户信息失败:', error)
  }
}

// 处理上传图片变化
const handleUploadChange = async (uploadFile: { raw: File }) => {
  const file = uploadFile.raw;
  if (!file) return;

  // 验证文件类型
  const isImage = ['image/jpeg', 'image/png'].includes(file.type);

  if (!isImage) {
    ElMessage.error('支持 jpg/png 格式，仅支持上传一张图片（选填）');
    return;
  }

  try {
    // 将待上传的图片添加到 feedbackForm.images 中
    feedbackForm.images = [{
      name: file.name,
      raw: file,  // 保存原始文件对象
      url: URL.createObjectURL(file)  // 创建预览URL
    }];
    console.log('添加待上传图片:', file.name);
  } catch (error) {
    console.error('处理图片失败:', error);
    ElMessage.error('支持 jpg/png 格式，仅支持上传一张图片（选填）');
  }
}

// 处理删除上传的图片
const handleUploadRemove = (file: { url: string }) => {
  const index = feedbackForm.images.findIndex(img => img.url === file.url);
  if (index !== -1) {
    feedbackForm.images.splice(index, 1);
  }
}

// 处理上传图片
const handleUploadImages = async (feedbackId: string | number) => {
  const pendingImages = feedbackForm.images.filter(img => img.raw);
  console.log('待上传的图片数量:', pendingImages.length);
  console.log('反馈ID:', feedbackId);
  
  if (pendingImages.length > 0) {
    let uploadSuccess = true;
    
    for (const image of pendingImages) {
      if (!image.raw) {
        console.warn('图片缺少raw属性，跳过上传:', image.name);
        continue;
      }
      
      console.log('开始上传图片:', {
        name: image.name,
        size: image.raw.size,
        type: image.raw.type,
        feedbackId: feedbackId
      });
      
      try {
        const response = await uploadFeedbackImage(image.raw, feedbackId);
        console.log('图片上传响应:', response);
        
        if (response && response.url) {
          // 保存原始文件信息（以防后续需要重试）
          const originalRaw = image.raw;
          image.url = response.url;
          delete image.raw;  // 上传成功后删除raw属性
          console.log('图片上传成功，更新URL:', image.url);
        } else {
          console.warn('图片上传响应格式不正确:', response);
          ElMessage.warning(`图片 ${image.name} 上传失败：响应格式错误`);
          uploadSuccess = false;
        }
      } catch (error) {
        console.error('上传图片失败:', {
          imageName: image.name,
          feedbackId: feedbackId,
          error: error
        });
        
        // 根据错误类型提供具体的错误信息
        let errorMessage = `图片 ${image.name} 上传失败`;
        if (error.response?.status === 404) {
          errorMessage += '：反馈记录不存在';
        } else if (error.response?.status === 413) {
          errorMessage += '：文件过大';
        } else if (error.response?.status === 415) {
          errorMessage += '：文件格式不支持';
        } else {
          errorMessage += '：网络错误或服务器异常';
        }
        
        ElMessage.error(errorMessage);
        uploadSuccess = false;
      }
    }
    
    if (!uploadSuccess) {
      throw new Error('部分或全部图片上传失败');
    }
  } else {
    console.log('没有待上传的图片');
  }
}

// 修改提交表单数据部分
const submitForm = async () => {
  if (!feedbackFormRef.value) return;
  
  await feedbackFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      // 保存原始图片状态，以便失败时恢复
      const originalImages = feedbackForm.images.map(img => ({
        ...img,
        raw: img.raw // 确保保留原始文件对象
      }));
      
      try {
        loading.value = true;
        
        const userStore = useUserStore();
        const operator = userStore.userInfo?.name || '未知';
        const phone = userStore.userInfo?.phone || '';

        // 检查location是否有效
        if (!Array.isArray(feedbackForm.location) || feedbackForm.location.length < 2) {
          throw new Error('请选择完整的地块位置（需要选择园区和地块）');
        }

        const feedbackData = {
          type: feedbackForm.type,
          title: feedbackForm.title,
          feedback_content: feedbackForm.content,
          orchard_name: feedbackForm.location[0],
          plot_name: feedbackForm.location[feedbackForm.location.length - 1],
          phone: phone,
          reporter: operator,
          status: 'pending' // 添加状态字段
        };
        
        // 打印完整的请求数据
        console.log('提交的表单数据:', {
          data: feedbackData,
          params: { operator },
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        // 提交反馈信息，operator作为query参数
        const result = await submitFeedback(feedbackData, operator);
        console.log('反馈提交成功，返回结果:', result);
        
        // 如果有新图片需要上传
        if (result && result.id) {
          try {
            await handleUploadImages(result.id);
            console.log('图片上传完成');
          } catch (uploadError) {
            console.error('图片上传失败:', uploadError);
            // 图片上传失败不影响反馈创建成功的提示
            ElMessage.warning('反馈创建成功，但图片上传失败，请稍后重试');
          }
        }
        
        formVisible.value = false;
        await loadData();
        ElMessage.success(`${formType.value === 'create' ? '新建' : '编辑'}成功`);
      } catch (error: any) {
        console.error('提交反馈失败:', error);
        
        // 恢复图片状态，确保重试时图片文件还在
        feedbackForm.images = originalImages;
        
        // 根据错误类型提供不同的提示
        if (error.response?.status === 429 || error.message?.includes('rate limit') || error.message?.includes('频率限制')) {
          ElMessage.error('提交过于频繁，请稍后再试（建议等待1分钟）');
        } else if (error.response?.status === 500) {
          ElMessage.error('服务器内部错误，请稍后重试');
        } else {
          ElMessage.error('提交失败，请重试');
        }
      } finally {
        loading.value = false;
      }
    }
  });
}

// 删除单条记录
const handleDelete = (row: FeedbackItem) => {
  ElMessageBox.confirm(
    '确认删除该记录吗？',
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      loading.value = true
      if (row.id) {
        const userStore = useUserStore();
        const operator = userStore.userInfo?.name || '未知';
        const phone = userStore.userInfo?.phone || '';

        await deleteFeedback(
          row.id, 
          {},
          { operator, phone }  // 将 operator 和 phone 作为 query 参数
        );
        await loadData()
        ElMessage.success('删除成功')
      } else {
        ElMessage.error('记录ID不存在')
      }
    } catch (error: any) {
      console.error('删除反馈失败:', error)
      ElMessage.error('删除失败，请重试')
    } finally {
      loading.value = false
    }
  })
}

// 批量删除
const handleBatchDelete = () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请选择要删除的记录')
    return
  }

  ElMessageBox.confirm(
    `确认删除选中的 ${selectedRows.value.length} 条记录吗？`,
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      loading.value = true
      const ids = selectedRows.value.map(row => row.id).filter(Boolean)
      if (ids.length) {
        const userStore = useUserStore();
        const operator = userStore.userInfo?.name || '未知';
        const phone = userStore.userInfo?.phone || '';

        await batchDeleteFeedback(
          ids,
          phone,
          operator
        );
        selectedRows.value = []
        await loadData()
        ElMessage.success('批量删除成功')
      }
    } catch (error: any) {
      console.error('批量删除失败:', error)
      ElMessage.error('批量删除失败，请重试')
    } finally {
      loading.value = false
    }
  })
}

// 批量处理
const handleBatchProcess = () => {
  if (!selectedRows.value.length) {
    ElMessage.warning('请选择需要处理的记录')
    return
  }
  
  // 检查是否包含已完成的记录
  const completedRows = selectedRows.value.filter((row: FeedbackItem) => row.status === 'completed' || row.status === '已处理')
  if (completedRows.length > 0) {
    ElMessage.warning('已完成的记录不能被处理，请重新选择')
    selectedRows.value = selectedRows.value.filter((row: FeedbackItem) => row.status !== 'completed' && row.status !== '已处理')
    return
  }

  ElMessageBox.prompt(
    '请输入处理回复内容',
    '批量处理',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputType: 'textarea',
      inputValidator: (value: string) => {
        if (!value.trim()) {
          return '处理回复不能为空'
        }
        return true
      }
    }
  ).then(async ({ value }: { value: string }) => {
    try {
      loading.value = true
      const ids = selectedRows.value.map((row: FeedbackItem) => {
        if (!row.id) throw new Error('记录ID不存在')
        return Number(row.id) // 确保转换为数字类型
      })
      
      const userStore = useUserStore();
      const operator = userStore.userInfo?.name || '未知';
      const phone = userStore.userInfo?.phone || '';

      // 根据新的API接口定义更新请求参数
      await batchProcessFeedback({
        ids: ids,
        status: '已处理',
        feedback_reply: value,
        phone: phone
      }, operator);

      await loadData()
      selectedRows.value = []
      tableRef.value?.clearSelection()
      ElMessage.success(`已成功处理 ${ids.length} 条记录`)
    } catch (error: any) {
      console.error('批量处理失败:', error)
      ElMessage.error('批量处理失败，请重试')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 用户取消操作
  })
}

// 图片预览
const previewVisible = ref(false)
const previewImages = ref<string[]>([])

// 处理图片预览
const handlePreviewImage = async (item: FeedbackItem) => {
  try {
    const response = await http.get<{ url: string }>(`/download?type=feedback&id=${item.id}`);
    
    if (!response || !response.url) {
      ElMessage.info('暂无图片记录');
      return;
    }

    previewImages.value = [response.url];
    previewVisible.value = true;
  } catch (error) {
    ElMessage.info('暂无图片记录');
  }
};

// 在对话框关闭时清理预览状态
watch(previewVisible, (newVal) => {
  if (!newVal) {
    previewImages.value = [];
  }
});

// 判断是否是管理员页面
const route = useRoute()
const isAdminPage = computed(() => route.path.startsWith('/admin/'))

// 添加 isAdmin 计算属性
const userStore = useUserStore()
const isAdmin = computed(() => userStore.isAdmin())

// 页面加载时初始化数据
onMounted(async () => {
  await loadUserInfo()
  await loadLocationOptions()
  await loadData()
})
</script>

<style scoped>
.page-container {
  padding: var(--card-padding);
  background: var(--page-background);
  min-height: calc(100vh - 60px);
}

.operation-card {
  background: var(--card-background);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  padding: 16px;
  margin-bottom: 16px;
  display: flex;
  gap: 12px;
}

/* 使用全局样式变量 */
.search-card,
.table-card,
.pagination-card {
  background: var(--card-background);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  margin-bottom: 16px;
}

.search-card {
  padding: 16px;
}

.table-card {
  padding: 0;
  overflow: hidden;
}

.pagination-card {
  padding: 12px var(--card-padding);
  display: flex;
  justify-content: flex-end;
}

/* 添加统计卡片样式 */
.statistics-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.statistics-card {
  background: var(--card-background);
  border-radius: var(--card-radius);
  box-shadow: var(--card-shadow);
  transition: all 0.3s ease;
  overflow: hidden;
  position: relative;
}

.statistics-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.1);
}

.card-content {
  padding: 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.statistics-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.statistics-label {
  font-size: 14px;
  color: var(--el-text-color-secondary);
}

.statistics-number {
  font-size: 28px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  line-height: 1;
}

.statistics-icon {
  font-size: 36px;
  opacity: 0.8;
  
  &.warning {
    color: var(--el-color-warning);
  }
  
  &.success {
    color: var(--el-color-success);
  }
  
  &.info {
    color: var(--el-color-primary);
  }
}

/* 修改图片列样式 */
.no-image {
  font-size: 20px;
  color: var(--el-text-color-secondary);
  opacity: 0.5;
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

/* 上传组件样式 */
.single-upload :deep(.el-upload--picture-card) {
  width: 100px;
  height: 100px;
  line-height: 100px;
}

.single-upload :deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 100px;
  height: 100px;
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