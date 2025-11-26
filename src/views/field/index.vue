<template>
  <div class="field-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="园区">
          <el-select 
            v-model="searchForm.orchard_id" 
            placeholder="请选择园区" 
            clearable
            style="width: 240px;"
            @change="handleSearchAreaChange"
          >
            <el-option
              v-for="area in areaOptions"
              :key="area.id"
              :label="area.name"
              :value="area.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="地块编号">
          <el-select 
            v-model="searchForm.plotId" 
            placeholder="请选择地块" 
            clearable
            style="width: 240px;"
            filterable
            :loading="searchLoadingPlots"
          >
            <el-option
              v-for="plot in searchPlotList"
              :key="plot.plot_id"
              :label="plot.plot_code + ' - ' + plot.plot_name"
              :value="plot.plot_id"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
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
    <div class="operation-area" v-if="isAdmin">
      <el-button type="success" @click="handleAddArea">
        <el-icon><Plus /></el-icon>新建园区
      </el-button>
      <el-button type="primary" @click="handleAddPlot">
        <el-icon><Plus /></el-icon>新建地块
      </el-button>
      <el-button type="danger" :disabled="!selectedRows.length" @click="handleBatchDelete">
        <el-icon><Delete /></el-icon>批量删除
      </el-button>
    </div>

    <!-- 园区列表 -->
    <el-collapse v-model="activeAreas" class="area-list">
      <el-collapse-item
        v-for="area in searchResults"
        :key="area.orchard_id"
        :title="`${area.orchard_name} (${getAreaPlots(area.orchard_id).length}块地)`"
        :name="area.orchard_id"
      >
        <template #title>
          <div class="area-header">
            <span>{{ area.orchard_name }} ({{ getAreaPlots(area.orchard_id).length }}块地)</span>
            <div class="area-actions" v-if="isAdmin">
              <el-button link type="primary" @click.stop="handleEditArea(area)">
                <el-icon><Edit /></el-icon>编辑
              </el-button>
              <el-button link type="danger" @click.stop="handleDeleteArea(area)">
                <el-icon><Delete /></el-icon>删除
              </el-button>
            </div>
          </div>
        </template>

        <!-- 地块表格 -->
        <el-table
          :data="getAreaPlots(area.orchard_id)"
          v-loading="loading"
          border
          stripe
          @selection-change="(rows) => handleSelectionChange(rows, area.orchard_id)"
          :ref="'plotTable' + area.orchard_id"
          style="width: 100%"
        >
          <el-table-column type="selection" v-if="isAdmin" width="50" align="center" />
          <el-table-column type="index" label="序号" width="80" align="center" />
          <el-table-column prop="plot_code" label="地块编号" min-width="120" align="center" />
          <el-table-column prop="plot_name" label="地块名称" min-width="120" align="center" />
          <el-table-column prop="area" label="面积(亩)" min-width="100" align="center" />
          <el-table-column prop="landform_type" label="地理信息" min-width="150" align="center" show-overflow-tooltip />
          <el-table-column prop="contacts" label="联系人" min-width="120" align="center" />
          <el-table-column prop="phone" label="联系方式" min-width="120" align="center" />
          <el-table-column prop="create_time" label="创建时间" min-width="160" align="center" sortable />
          <el-table-column label="图片" width="80" align="center">
            <template #default="scope">
              <el-button link type="primary" @click="handleViewImage(scope.row)">
                <el-icon><Picture /></el-icon>
              </el-button>
            </template>
          </el-table-column>
          <el-table-column label="设备" width="100" align="center">
            <template #default="scope">
              <el-button 
                link 
                type="primary" 
                @click="handleViewDevice(scope.row)"
              >
                <el-icon><Monitor /></el-icon>
                查看
              </el-button>
            </template>
          </el-table-column>
          <el-table-column v-if="isAdmin" label="操作" width="150" align="center" fixed="right">
            <template #default="scope">
              <el-button link type="primary" @click="handleEditPlot(scope.row)">
                <el-icon><Edit /></el-icon>编辑
              </el-button>
              <el-button link type="danger" @click="handleDeletePlot(scope.row)">
                <el-icon><Delete /></el-icon>删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>
    </el-collapse>

    <!-- 分页区域 -->
    <div class="pagination-area">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="totalPlots"
        :pager-count="5"
        prev-text="上一页"
        next-text="下一页"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
      >
        <template #total>
          共 {{ totalPlots }} 条记录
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

    <!-- 园区表单对话框 -->
    <el-dialog
      v-model="areaDialogVisible"
      :title="areaForm.orchard_id ? '编辑园区' : '新建园区'"
      width="500px"
    >
      <el-form :model="areaForm" label-width="100px" ref="areaFormRef" :rules="areaRules">
        <el-form-item label="园区名称" prop="orchard_name">
          <el-input v-model="areaForm.orchard_name" placeholder="请输入园区名称" />
        </el-form-item>
        <el-form-item label="所在省份" prop="province">
          <el-input v-model="areaForm.province" placeholder="请输入省份" />
        </el-form-item>
        <el-form-item label="所在城市" prop="city">
          <el-input v-model="areaForm.city" placeholder="请输入城市" />
        </el-form-item>
        <el-form-item label="所在区县" prop="district">
          <el-input v-model="areaForm.district" placeholder="请输入区县" />
        </el-form-item>
        <el-form-item label="详细地址" prop="address">
          <el-input v-model="areaForm.address" placeholder="请输入详细地址" />
        </el-form-item>
        <el-form-item label="联系人电话" prop="contact">
          <el-input v-model="areaForm.contact" placeholder="请输入联系人电话" />
        </el-form-item>
        <el-form-item label="面积">
          <el-input-number 
            v-model="areaForm.size" 
            :min="0.01"
            :precision="2"
            :step="0.5"
            placeholder="请输入面积（亩）"
            style="width: 180px"
          >
            <template #suffix>亩</template>
          </el-input-number>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="areaDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveArea">确定</el-button>
      </template>
    </el-dialog>

    <!-- 地块表单对话框 -->
    <el-dialog
      v-model="plotDialogVisible"
      :title="plotForm.plot_id ? '编辑地块' : '新建地块'"
      width="700px"
    >
      <el-form 
        :model="plotForm" 
        :rules="rules"
        ref="plotFormRef"
        label-width="100px"
        status-icon
      >
        <el-form-item label="所属园区" prop="orchard_id">
          <el-select v-model="plotForm.orchard_id" placeholder="请选择园区">
            <el-option
              v-for="area in areaOptions"
              :key="area.id"
              :label="area.name"
              :value="area.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="地块编号" prop="plot_code">
          <el-input v-model="plotForm.plot_code" placeholder="请输入地块编号" />
        </el-form-item>
        <el-form-item label="地块名称" prop="plot_name">
          <el-input v-model="plotForm.plot_name" placeholder="请输入地块名称" />
        </el-form-item>
        <el-form-item label="面积" prop="area">
          <el-input-number 
            v-model="plotForm.area" 
            :min="0.01"
            :precision="2"
            :step="0.5"
            placeholder="请输入面积（亩）"
            style="width: 180px"
          >
            <template #suffix>亩</template>
          </el-input-number>
        </el-form-item>
        <el-form-item label="地理信息" prop="landform_type">
          <el-input 
            v-model="plotForm.landform_type" 
            placeholder="请输入地理信息"
          />
        </el-form-item>
        <el-form-item label="联系人" prop="contacts">
          <el-input v-model="plotForm.contacts" placeholder="请输入联系人" />
        </el-form-item>
        <el-form-item label="联系方式" prop="phone">
          <el-input v-model="plotForm.phone" placeholder="请输入联系方式" />
        </el-form-item>
        <el-form-item label="地块图片">
          <el-upload
            class="plot-upload"
            action="#"
            list-type="picture-card"
            :limit="5"
            :file-list="plotForm.images"
            :before-upload="handleUploadChange"
            :auto-upload="false"
            multiple
            :on-change="handleUploadChange"
            :on-remove="handleUploadRemove"
          >
            <el-icon><Plus /></el-icon>
            <template #tip>
              <div class="upload-tip">支持 jpg/png 格式，仅支持上传一张图片（选填）</div>
            </template>
          </el-upload>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="plotDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePlot">确定</el-button>
      </template>
    </el-dialog>

    <!-- 图片预览对话框 -->
    <el-dialog
      v-model="imageDialogVisible"
      title="地块图片"
      width="800px"
      destroy-on-close
    >
      <el-carousel height="400px">
        <el-carousel-item v-for="url in currentImages" :key="url">
          <img :src="url" class="preview-image" />
        </el-carousel-item>
      </el-carousel>
    </el-dialog>

    <!-- 设备列表对话框 -->
    <el-dialog
      v-model="deviceDialogVisible"
      :title="`${currentPlot?.plot_name || ''} - 设备列表`"
      width="800px"
    >
      <el-table
        :data="currentDevices"
        border
        stripe
        v-loading="deviceLoading"
      >
        <el-table-column prop="device_code" label="设备编号" width="120" align="center" />
        <el-table-column prop="device_name" label="设备名称" min-width="150" align="center" />
        <el-table-column prop="device_type" label="设备类型" width="150" align="center">
          <template #default="scope">
            <el-tag
              :type="getDeviceTypeTag(scope.row.device_type)"
              size="small"
              effect="plain"
            >
              {{ scope.row.device_type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="operation_status" label="运行状态" width="120" align="center">
          <template #default="scope">
            <el-tag
              :type="scope.row.operation_status === '在线' ? 'success' : 'danger'"
              size="small"
              class="status-tag"
            >
              {{ scope.row.operation_status }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
// Vue导入
import { ref, reactive, computed, onMounted, nextTick, watch } from '@vue/runtime-core'
import type { Ref } from '@vue/runtime-core'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Plus,
  Delete,
  Edit,
  Picture,
  Monitor,
  DataLine
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import http from '@/api/http'
import {
  getAreaList,
  getAreaDetail,
  createArea,
  updateArea,
  deleteArea,
  getPlotList,
  getPlotDetail,
  createPlot,
  updatePlot,
  deletePlot,
  batchDeletePlots,
  uploadPlotImage,
  checkPlotCodeDuplicate,
  getPlotDevices,
  getAreaPlots as fetchAreaPlots,
  type Area,
  type Plot,
  type Device,
  getAreas
} from '@/api/area'
import {
  getDeviceData
} from '@/api/device'
import { nanoid } from 'nanoid'

// 自定义类型定义
declare module 'vue' {
  interface ComponentCustomProperties {
    $refs: {
      [key: string]: any
    }
  }
}

// 自定义图片类型接口
interface ImageFile {
  name: string;
  url: string;
  raw?: File;  // 添加可选的 raw 属性
}

// 使用用户 store
const userStore = useUserStore()

// 搜索表单
const searchForm = ref({
  orchard_id: undefined as number | string | undefined,
  plotId: undefined as number | string | undefined,
  dateRange: [] as string[]
})

// 园区选项数据
const areaOptions = ref([])

// 展开的园区
const activeAreas = ref([])

// 搜索结果
const searchResults = ref([])
const filteredPlots = ref([])

// 加载状态
const loading = ref(false)

// 搜索相关的地块列表
const searchPlotList = ref<Plot[]>([])
const searchLoadingPlots = ref(false)

// 计算过滤后的总地块数
const totalFilteredPlots = computed(() => {
  return filteredPlots.value.length
})

// 园区表单
const areaDialogVisible = ref(false)
const areaFormRef = ref()
const areaForm = reactive({
  orchard_id: '',
  orchard_name: '',
  size: 0,
  province: '',
  city: '',
  district: '',
  address: '',
  contact: ''
})

// 园区表单验证规则
const areaRules = {
  orchard_name: [
    { required: true, message: '请输入园区名称', trigger: 'blur' }
  ],
  province: [
    { required: true, message: '请输入省份', trigger: 'blur' }
  ],
  city: [
    { required: true, message: '请输入城市', trigger: 'blur' }
  ],
  district: [
    { required: true, message: '请输入区县', trigger: 'blur' }
  ],
  address: [
    { required: true, message: '请输入详细地址', trigger: 'blur' }
  ],
  contact: [
    { required: true, message: '请输入联系人电话', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
  ]
}

// 地块表单
const plotDialogVisible = ref(false)
const plotFormRef = ref()
const plotForm = reactive({
  plot_id: '',
  orchard_id: '',
  plot_code: '',
  plot_name: '',
  area: 0,
  landform_type: '',
  contacts: '',
  phone: '',
  images: [] as ImageFile[]
})

// 表单验证规则
const rules = {
  orchard_id: [
    { required: true, message: '请选择所属园区', trigger: 'change' }
  ],
  plot_code: [
    { required: true, message: '请输入地块编号', trigger: 'blur' }
  ],
  plot_name: [
    { required: true, message: '请输入地块名称', trigger: 'blur' }
  ],
  area: [
    { required: true, message: '请输入面积', trigger: 'blur' },
    { type: 'number', message: '面积必须为数字', trigger: 'blur' },
    { 
      validator: (rule: any, value: number, callback: any) => {
        if (value <= 0) {
          callback(new Error('面积必须大于0'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  landform_type: [
    { required: true, message: '请输入地理信息', trigger: 'blur' }
  ],
  contacts: [
    { required: true, message: '请输入联系人', trigger: 'blur' }
  ],
  phone: [
    { required: true, message: '请输入联系方式', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

// 加载园区列表
const loadAreaOptions = async () => {
  try {
    loading.value = true
    // 调用获取园区列表接口
    const result = await getAreas()
    console.log('加载园区列表响应:', result)
    
    if (result && result.list) {
      areaOptions.value = result.list.map((area: Area) => ({
        id: area.orchard_id,
        name: area.orchard_name
      }))
    } else {
      areaOptions.value = []
      console.warn('园区列表数据格式不符合预期')
    }
    loading.value = false
  } catch (error) {
    console.error('加载园区选项失败:', error)
    loading.value = false
    ElMessage.error('加载园区选项失败，请刷新页面重试')
  }
}

// 加载园区和地块数据
const loadData = async () => {
  try {
    loading.value = true
    
    // 构建查询参数
    const params: any = {}
    
    // 添加园区ID条件
    if (searchForm.value.orchard_id) {
      params.orchard_id = searchForm.value.orchard_id
    }
    
    // 添加地块ID条件
    if (searchForm.value.plotId) {
      params.plot_id = searchForm.value.plotId
    }
    
    console.log('查询参数:', params) // 添加日志
    
    // 获取地块列表
    let allPlots = [];
    try {
      const allPlotsResult = await getPlotList(params);
      console.log('GET /plots 响应数据:', allPlotsResult) // 添加日志
      
      if (Array.isArray(allPlotsResult)) {
        allPlots = allPlotsResult;
        console.log('地块列表是数组格式:', allPlots)
      } else if (allPlotsResult && typeof allPlotsResult === 'object' && 'list' in allPlotsResult) {
        allPlots = (allPlotsResult as any).list || [];
        console.log('地块列表是对象格式:', allPlots)
      }
      console.log('处理后的地块列表:', allPlots)
    } catch (err) {
      console.error('获取地块失败:', err);
    }
    
    // 获取园区列表
    const areaResult = await getAreaList();
    console.log('园区列表数据:', areaResult)
    searchResults.value = Array.isArray(areaResult) 
      ? areaResult 
      : (areaResult && areaResult.list ? areaResult.list : []);
    
    console.log('处理后的园区列表:', searchResults.value)
    
    // 更新地块列表
    filteredPlots.value = allPlots;
    
    // 设置分页总数
    total.value = filteredPlots.value.length;
    
    console.log('最终显示的地块数据:', {
      total: total.value,
      filteredPlots: filteredPlots.value
    })
    
    // 默认展开所有园区
    if (!activeAreas.value.length && searchResults.value.length > 0) {
      activeAreas.value = searchResults.value.map((area: any) => area.orchard_id);
      console.log('展开的园区:', activeAreas.value)
    }
    
    loading.value = false
  } catch (error) {
    console.error('加载数据失败:', error)
    loading.value = false
    ElMessage.error('加载数据失败，请重试')
  }
}

// 添加提交状态控制
const submitting = ref(false)

// 处理园区相关操作
const handleAddArea = () => {
  resetAreaForm()
  areaDialogVisible.value = true
}

const handleEditArea = async (area: Area) => {
  // 只保存园区ID，其他字段置空
  resetAreaForm()
  areaForm.orchard_id = area.orchard_id
  areaDialogVisible.value = true
}

// 重置表单方法
const resetAreaForm = () => {
  areaForm.orchard_id = ''
  areaForm.orchard_name = ''
  areaForm.size = 0
  areaForm.province = ''
  areaForm.city = ''
  areaForm.district = ''
  areaForm.address = ''
  areaForm.contact = ''
}

// 监听对话框关闭，重置表单
watch(areaDialogVisible, (visible: boolean) => {
  if (!visible) {
    resetAreaForm()
  }
})

const handleSaveArea = async () => {
  if (submitting.value) return;
  
  if (!areaFormRef.value) return
  
  areaFormRef.value.validate(async (valid: boolean) => {
    if (!valid) {
      return
    }

    try {
      submitting.value = true;
      loading.value = true
      
      // 构建保存数据，添加默认的经纬度值
      const saveData = {
        orchard_name: areaForm.orchard_name,
        location: '未知',  // 默认值
        size: areaForm.size,
        province: areaForm.province,
        city: areaForm.city,
        district: areaForm.district,
        address: areaForm.address,
        contact: areaForm.contact,
        latitude: 0,  // 默认纬度
        longitude: 0  // 默认经度
      }
    
      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';
      
      if (areaForm.orchard_id) {
        // 编辑园区
        await updateArea(areaForm.orchard_id, saveData, operator)
        ElMessage.success('修改成功')
      } else {
        // 新建园区
        await createArea(saveData, operator)
        ElMessage.success('添加成功')
      }
      
      // 刷新园区列表
      await loadAreaOptions()
      await loadData()
      areaDialogVisible.value = false
    } catch (error: any) {
      console.error('保存园区失败:', error)
      // 处理园区名称重复错误
      if (error.message && error.message.includes('园区名称已存在')) {
        ElMessage.error(error.message)
      } else {
        ElMessage.error('操作失败: ' + (error.message || '未知错误'))
      }
    } finally {
      loading.value = false
      submitting.value = false;
    }
  })
}

// 处理园区删除
const handleDeleteArea = async (area: Area) => {
  if (submitting.value) return;
  
  try {
    submitting.value = true;
    
    // 检查园区是否有地块
    const plots = getAreaPlots(area.orchard_id);
    if (plots.length > 0) {
      ElMessage.warning(`园区 ${area.orchard_name} 下有 ${plots.length} 个地块，无法删除`);
      return;
    }

    // 检查园区是否有农事记录
    const hasRecords = await checkAreaHasRecords(area.orchard_id);
    if (hasRecords) {
      ElMessage.warning(`园区 ${area.orchard_name} 存在农事记录，无法删除`);
      return;
    }

    await ElMessageBox.confirm(
      `确认删除园区 ${area.orchard_name} 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    loading.value = true
    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';
    await deleteArea(area.orchard_id, operator)
    // 重新加载数据
    await loadAreaOptions()
    await loadData()
    ElMessage.success('删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除园区失败:', error)
      ElMessage.error('删除失败，请重试')
    }
  } finally {
    loading.value = false
    submitting.value = false;
  }
}

// 处理地块相关操作
const handleAddPlot = () => {
  if (areaOptions.value.length === 0) {
    ElMessage.warning('请先创建园区')
    return
  }

  resetPlotForm()
  plotDialogVisible.value = true
}

const handleEditPlot = async (plot: Plot) => {
  loading.value = true
  try {
    // 获取地块详情
    const detail = await getPlotDetail(plot.plot_id)
    console.log('获取到的地块详情:', detail)
    
    // 填充表单数据
    plotForm.plot_id = detail.plot_id
    plotForm.orchard_id = detail.orchard_id
    plotForm.plot_code = detail.plot_code
    plotForm.plot_name = detail.plot_name
    plotForm.area = detail.area || 0
    plotForm.landform_type = detail.landform_type || '未知'
    plotForm.contacts = detail.contact || ''
    plotForm.phone = detail.phone || ''
    
    // 处理图片
    plotForm.images = detail.images ? detail.images.map((url: string, index: number) => ({
      name: `image-${index}`,
      url
    })) : []
    
    plotDialogVisible.value = true
  } catch (error) {
    console.error('获取地块详情失败:', error)
    ElMessage.error('获取地块详情失败，请重试')
  } finally {
    loading.value = false
  }
}

// 重置地块表单
const resetPlotForm = () => {
  plotForm.plot_id = ''
  plotForm.orchard_id = searchForm.value.orchard_id || ''
  plotForm.plot_code = ''
  plotForm.plot_name = ''
  plotForm.area = 0
  plotForm.landform_type = ''  // 重置为空字符串，让用户必须选择
  plotForm.contacts = ''
  plotForm.phone = ''
  plotForm.images = []
}

// 监听对话框关闭，重置表单
watch(plotDialogVisible, (visible: boolean) => {
  if (!visible) {
    resetPlotForm()
    selectedRowsMap.value.clear()
    selectedRows.value = []
  }
})

const handleSavePlot = () => {
  if (submitting.value) return;
  
  plotFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      try {
        submitting.value = true;
        loading.value = true
        console.log('开始保存地块，表单数据:', plotForm)
        
        const plotData = {
          orchard_id: plotForm.orchard_id,
          plot_code: plotForm.plot_code,
          plot_name: plotForm.plot_name,
          area: plotForm.area,
          landform_type: plotForm.landform_type,
          contacts: plotForm.contacts,
          phone: plotForm.phone,
          images: plotForm.images.filter((img: ImageFile) => !img.raw).map((img: ImageFile) => img.url),
          altitude: 0
        }
        console.log('准备发送的地块数据:', plotData)
        
        // 获取操作人信息
        const operator = userStore.userInfo?.name || '未知';
        
        let plotId = plotForm.plot_id
        if (plotId) {
          // 编辑模式
          console.log('进入编辑模式，地块ID:', plotId)
          await updatePlot(plotId, plotData, operator)
          console.log('地块更新成功')
          ElMessage.success('修改成功')
        } else {
          // 新建模式
          console.log('进入新建模式，准备创建地块')
          const newPlot = await createPlot(plotData, operator)
          console.log('地块创建成功，返回数据:', newPlot)
          plotId = newPlot.plot_id
          ElMessage.success('添加成功')
        }
        
        // 上传新图片
        if (plotId) {
          await handleUploadImages(plotId)
        }
        
        console.log('保存流程完成，准备关闭对话框')
        plotDialogVisible.value = false
        console.log('开始刷新数据')
        await loadData()
        console.log('数据刷新完成')
      } catch (error) {
        console.error('保存地块失败:', error)
        ElMessage.error('操作失败，请重试')
      } finally {
        loading.value = false
        submitting.value = false;
      }
    }
  })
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
    // 将待上传的图片添加到 plotForm.images 中
    plotForm.images = [{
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
  const index = plotForm.images.findIndex(img => img.url === file.url);
  if (index !== -1) {
    plotForm.images.splice(index, 1);
  }
}

// 处理上传图片
const handleUploadImages = async (plotId: string | number) => {
  const pendingImages = plotForm.images.filter((img: ImageFile) => img.raw)
  console.log('待上传的图片数量:', pendingImages.length)
  
  if (pendingImages.length > 0) {
    for (const image of pendingImages) {
      if (!image.raw) continue; // TypeScript 类型保护
      
      console.log('开始上传图片:', image.name)
      try {
        const response = await uploadPlotImage(image.raw, plotId)
        console.log('图片上传响应:', response)
        
        if (response && response.url) {
          image.url = response.url
          delete image.raw  // 上传成功后删除raw属性
          console.log('图片上传成功，更新URL:', image.url)
        } else {
          console.warn('图片上传响应格式不正确:', response)
          ElMessage.warning(`图片 ${image.name} 上传失败`)
        }
      } catch (error) {
        console.error('上传图片失败:', error)
        ElMessage.error(`图片 ${image.name} 上传失败`)
      }
    }
  } else {
    console.log('没有待上传的图片')
  }
}

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 选中的行（改为Map存储，key为园区ID）
const selectedRowsMap = ref(new Map<number | string, Plot[]>())
const selectedRows = ref<Plot[]>([])

// 对话框控制
const imageDialogVisible = ref(false)
const deviceDialogVisible = ref(false)
const currentImages = ref([])
const currentDevices = ref([])
const deviceLoading = ref(false)
const currentPlot = ref<any>(null)

// 处理表格选择
const handleSelectionChange = (rows: Plot[], orchardId: string) => {
  // 更新选中行Map
  if (rows.length > 0) {
    selectedRowsMap.value.set(orchardId, rows)
  } else {
    selectedRowsMap.value.delete(orchardId)
  }
  
  // 更新总选中行
  selectedRows.value = Array.from(selectedRowsMap.value.values()).flat()
  console.log('当前选中的地块:', selectedRows.value)
}

// 搜索方法
const handleSearch = () => {
  currentPage.value = 1
  loadData()
}

// 重置方法
const handleReset = () => {
  searchForm.value.orchard_id = undefined
  searchForm.value.plotId = undefined
  searchPlotList.value = []
  loadData()
}

// 获取园区下的地块
const getAreaPlots = (areaId: number | string) => {
  if (!areaId) return [];
  
  // 从所有地块中筛选出属于该园区的地块
  const plots = filteredPlots.value.filter((plot: Plot) => {
    return String(plot.orchard_id) === String(areaId);
  });
  
  console.log(`园区 ${areaId} 的地块数量: ${plots.length}`);
  return plots;
}

// 分页方法
const handleSizeChange = (val: number) => {
  pageSize.value = val
  loadData()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadData()
}

// 查看图片
const handleViewImage = async (plot: Plot) => {
  try {
    loading.value = true
    const response = await http.get<{ url: string }>(`/download?type=plot&id=${plot.plot_id}`)
    
    // 检查响应是否为空或无效
    if (!response || !response.url) {
      ElMessage.info('暂无图片记录')
    return
  }
  
    // 直接使用返回的URL
    currentImages.value = [response.url]
  imageDialogVisible.value = true
    
    // 在对话框关闭时清空图片列表
    const unwatch = watch(() => imageDialogVisible.value, (newVal: boolean) => {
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

// 查看设备
const handleViewDevice = async (plot: any) => {
  try {
    deviceLoading.value = true
    currentPlot.value = plot
    
    // 获取地块关联的设备列表
    const devices = await getPlotDevices(plot.plot_id)
    currentDevices.value = devices
    deviceDialogVisible.value = true
  } catch (error) {
    console.error('获取设备列表失败:', error)
    ElMessage.error('获取设备列表失败，请重试')
  } finally {
    deviceLoading.value = false
  }
}

// 获取设备类型对应的标签类型
const getDeviceTypeTag = (type: string) => {
  const typeMap: { [key: string]: string } = {
    '气象站': 'warning',
    '摄像头': 'info',
    '土壤传感器': 'success',
    '灌溉设备': 'primary'
  }
  return typeMap[type] || ''
}

// 批量删除
const handleBatchDelete = async () => {
  if (submitting.value) return;
  
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请选择要删除的记录')
    return
  }
  
  try {
    submitting.value = true;
    
    // 检查选中的地块是否有设备
    for (const plot of selectedRows.value) {
      const devices = await getPlotDevices(plot.plot_id);
      if (devices && devices.length > 0) {
        ElMessage.warning(`地块 ${plot.plot_name} 下有 ${devices.length} 个设备，无法删除`);
        return;
      }

      // 检查地块是否有农事记录
      const hasRecords = await checkPlotHasRecords(plot.plot_id);
      if (hasRecords) {
        ElMessage.warning(`地块 ${plot.plot_name} 存在农事记录，无法删除`);
        return;
      }
    }
    
    // 按园区分组显示要删除的地块
    const deleteInfo = Array.from(selectedRowsMap.value.entries()).map(([orchardId, plots]) => {
      const area = searchResults.value.find(a => a.orchard_id === orchardId)
      return {
        areaName: area?.orchard_name || '未知园区',
        plotCount: plots.length
      }
    })
    
    const message = deleteInfo.map(info => 
      `${info.areaName}：${info.plotCount}个地块`
    ).join('\n\n')
    
    await ElMessageBox.confirm(
      `确认删除以下地块吗？\n\n${message}`,
      '批量删除确认',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning',
        customClass: 'batch-delete-dialog'
      }
    )
    
    loading.value = true
    const selectedIds = selectedRows.value.map((row: Plot) => row.plot_id)
    console.log('要删除的地块IDs:', selectedIds)
    
    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';
    
    await batchDeletePlots(selectedIds, operator)
    
    // 清空所有选中状态
    selectedRowsMap.value.clear()
    selectedRows.value = []
    
    // 重新加载数据
    await loadData()
    
    ElMessage.success('批量删除成功')
  } catch (error) {
    if (error !== 'cancel') {
      console.error('批量删除失败:', error)
      ElMessage.error('批量删除失败，请重试')
    }
  } finally {
    loading.value = false
    submitting.value = false;
  }
}

// 检查地块是否有农事记录
const checkPlotHasRecords = async (plotId: number): Promise<boolean> => {
  try {
    const response = await http.get(`/farmwork/check-plot-records?plot_id=${plotId}`, undefined, {
      skipErrorMessage: true
    })
    return response.data?.has_records || false
  } catch (error: any) {
    // 404错误表示没有农事记录，这是正常情况
    if (error.response?.status === 404) {
      console.log(`地块 ${plotId} 没有农事记录`)
      return false
    }
    console.error('检查农事记录失败:', error)
    return false
  }
}

// 检查园区是否有农事记录
const checkAreaHasRecords = async (areaId: number): Promise<boolean> => {
  try {
    const response = await http.get(`/farmwork/check-area-records?area_id=${areaId}`, undefined, {
      skipErrorMessage: true
    })
    return response.data?.has_records || false
  } catch (error: any) {
    // 404错误表示没有农事记录，这是正常情况
    if (error.response?.status === 404) {
      console.log(`园区 ${areaId} 没有农事记录`)
      return false
    }
    console.error('检查农事记录失败:', error)
    return false
  }
}

// 计算过滤后的总地块数
const totalPlots = computed(() => {
  return total.value
})

// 修改用户角色判断
const isAdmin = computed(() => userStore.isAdmin())

// 搜索区域变更时加载地块
const handleSearchAreaChange = async () => {
  searchForm.value.plotId = undefined;
  if (!searchForm.value.orchard_id) {
    searchPlotList.value = [];
    return;
  }
  
  // 加载选中园区的地块列表
  searchLoadingPlots.value = true;
  try {
    const plots = await getAreaPlots(searchForm.value.orchard_id);
    console.log('获取到搜索园区地块:', plots);
    
    // 确保plots是一个数组，且每个元素有需要的字段
    if (Array.isArray(plots)) {
      searchPlotList.value = plots.map(plot => ({
        plot_id: plot.plot_id, // 确保使用原始plot_id
        plot_name: plot.plot_name || '未命名地块',
        plot_code: plot.plot_code || '无编码'
      }));
      
      // 打印地块数据，方便调试
      console.log('处理后的地块列表:', JSON.stringify(searchPlotList.value, null, 2));
    } else {
      // 如果返回值不是数组，初始化为空数组
      console.warn('地块数据格式异常:', plots);
      searchPlotList.value = [];
    }
  } catch (error) {
    console.error('获取搜索地块列表失败:', error);
    ElMessage.warning('获取地块列表失败');
    searchPlotList.value = [];
  } finally {
    searchLoadingPlots.value = false;
  }
};

// 处理地块删除
const handleDeletePlot = async (plot: Plot) => {
  if (submitting.value) return;
  
  try {
    submitting.value = true;
    
    // 检查地块是否有设备
    let devices = [];
    try {
      devices = await http.get(`/plots/${plot.plot_id}/devices`, undefined, {
        skipErrorMessage: true
      });
    } catch (error: any) {
      // 404错误表示没有设备，这是正常情况
      if (error.response?.status === 404) {
        console.log(`地块 ${plot.plot_id} 没有设备`);
        devices = [];
      } else {
        console.error('获取地块设备失败:', error);
        // 非404错误，重新抛出
        throw error;
      }
    }
    
    if (devices && devices.length > 0) {
      ElMessage.warning(`地块 ${plot.plot_name} 下有 ${devices.length} 个设备，无法删除`);
      return;
    }

    // 检查地块是否有农事记录
    const hasRecords = await checkPlotHasRecords(plot.plot_id);
    if (hasRecords) {
      ElMessage.warning(`地块 ${plot.plot_name} 存在农事记录，无法删除`);
      return;
    }

    await ElMessageBox.confirm(
      `确认删除地块 ${plot.plot_code} - ${plot.plot_name} 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    loading.value = true
    
    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';
    
    await deletePlot(plot.plot_id, operator)
    ElMessage.success('删除成功')
    await loadData()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除地块失败:', error)
      ElMessage.error('删除失败，请重试')
    }
  } finally {
    loading.value = false
    submitting.value = false;
  }
}

// 页面加载时初始化数据
onMounted(async () => {
  await loadAreaOptions()
  await loadData()
})
</script>

<style scoped>
.field-container {
  padding: 20px;
}

.search-area {
  background: #fff;
  padding: 20px;
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
  margin-bottom: 20px;
}

.operation-area {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

.pagination-area {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

:deep(.el-table) {
  border-radius: 4px;
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
}

:deep(.el-table__header) {
  background-color: #f8f9fa;
}

:deep(.el-table__row:hover) {
  background-color: #f8f9fa !important;
}

.preview-image {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

:deep(.el-carousel__item) {
  display: flex;
  justify-content: center;
  align-items: center;
  background: #f5f7f9;
}

:deep(.el-tag) {
  width: 60px;
}

.area-list {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

.area-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.area-actions {
  display: flex;
  gap: 8px;
  opacity: 0;
  transition: opacity 0.3s;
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

/* 优化表格样式 */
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

:deep(.el-table__row) {
  height: 50px;
}

:deep(.el-table__row:hover) td {
  background-color: #f0f9eb !important;
}

/* 优化按钮样式 */
:deep(.el-button--link) {
  padding: 6px 12px;
  border-radius: 4px;
  transition: all 0.3s;
}

:deep(.el-button--link:hover) {
  background: rgba(0, 133, 90, 0.1);
  transform: translateY(-1px);
}

/* 优化分页样式 */
.pagination-area {
  background: #fff;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

:deep(.el-pagination) {
  justify-content: flex-end;
  font-weight: normal;
  font-size: 14px;
  color: #606266;
}

:deep(.jump-input) {
  width: 50px;
  margin: 0 8px;
}

:deep(.el-input__inner) {
  text-align: center;
}

:deep(.el-pagination .el-select .el-input) {
  margin: 0;
}

:deep(.el-pagination button:not(:disabled)) {
  color: #606266;
  font-weight: normal;
}

:deep(.el-pagination .el-pager li) {
  font-weight: normal;
}

:deep(.el-select-dropdown__item) {
  justify-content: center;
}

/* 添加加载状态的样式 */
.el-table {
  position: relative;
}

:deep(.el-loading-mask) {
  background-color: rgba(255, 255, 255, 0.9);
}

:deep(.el-loading-spinner .path) {
  stroke: #00855a;
}

.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}

/* 上传组件样式 */
:deep(.el-upload--picture-card) {
  width: 100px;
  height: 100px;
  line-height: 100px;
  display: flex;
  justify-content: center;
  align-items: center;
}

:deep(.el-upload--picture-card .el-icon) {
  font-size: 28px;
  color: #8c939d;
  margin: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  width: 100px;
  height: 100px;
}

:deep(.el-upload-list--picture-card) {
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) {
  margin: 0;
}

:deep(.el-upload--picture-card) {
  display: flex;
  margin: 0;
}

:deep(.el-upload-list--picture-card .el-upload-list__item) ~ .el-upload--picture-card {
  display: none;
}

.plot-upload {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.plot-upload :deep(.el-upload--picture-card) {
  display: flex;
  justify-content: center;
  align-items: center;
  margin: 0;
}

.plot-upload :deep(.el-icon) {
  margin: 0;
  font-size: 28px;
  display: flex;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 100%;
}

.device-count {
  margin-left: 4px;
  font-size: 12px;
  color: #909399;
}

:deep(.el-tag) {
  border-radius: 12px;
  padding: 0 12px;
}

:deep(.el-tag--plain) {
  background: transparent;
}

.status-tag {
  min-width: 60px;
}

:deep(.el-dialog__body) {
  padding: 20px;
}

:deep(.el-table) {
  margin: 0;
}

.no-label .el-form-item__label {
  display: none;
}
</style> 