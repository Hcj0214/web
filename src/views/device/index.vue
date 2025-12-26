<template>
  <div class="device-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="园区">
          <el-select v-model="searchForm.areaId" placeholder="请选择园区" clearable style="width: 240px;"
            @change="handleSearchAreaChange">
            <el-option v-for="area in areaOptions" :key="area.id" :label="area.name" :value="area.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="地块名称">
          <el-select v-model="searchForm.plotId" placeholder="请选择地块" clearable style="width: 240px;" filterable
            :loading="searchLoadingPlots">
            <el-option v-for="plot in searchPlotList" :key="plot.plot_id"
              :label="plot.plot_code + ' - ' + plot.plot_name" :value="plot.plot_id" />
          </el-select>
        </el-form-item>
        <el-form-item label="设备编号">
          <el-input v-model="searchForm.deviceCode" placeholder="请输入设备编号" clearable style="width: 240px;" />
        </el-form-item>
        <el-form-item label="设备类型">
          <el-select v-model="searchForm.type" placeholder="请选择设备类型" clearable style="width: 240px;">
            <el-option v-for="type in deviceTypeOptions" :key="type" :label="type" :value="type" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon>
              <Search />
            </el-icon>查询
          </el-button>
          <el-button @click="handleReset">
            <el-icon>
              <Refresh />
            </el-icon>重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮区域 - 根据角色显示 -->
    <div class="operation-area" v-if="isAdmin">
      <el-button type="primary" @click="handleAdd">
        <el-icon>
          <Plus />
        </el-icon>新建设备
      </el-button>
      <!-- 添加跨园区批量删除按钮 -->
      <el-button type="danger" :disabled="!selectedDevices.length" @click="handleBatchDelete">
        <el-icon>
          <Delete />
        </el-icon>批量删除({{ selectedDevices.length }})
      </el-button>
    </div>

    <!-- 修改设备列表展示方式，按园区分组 -->
    <el-collapse v-model="activeAreas" class="area-list">
      <el-collapse-item v-for="area in displayedAreas" :key="area.id"
        :title="`${area.name} (${area.devices.length}台设备)`" :name="area.id">
        <template #title>
          <div class="area-header">
            <span>{{ area.name }} ({{ area.devices.length }}台设备)</span>
            <div class="area-info">
              <el-tag size="small" type="success" class="device-count">
                正常: {{ getDeviceCount(area.devices, '正常') }}
              </el-tag>
              <el-tag size="small" type="danger" class="device-count">
                异常: {{ getDeviceCount(area.devices, '异常') }}
              </el-tag>
            </div>
          </div>
        </template>

        <!-- 设备表格 -->
        <el-table v-loading="loading" :data="area.devices" border stripe
          @selection-change="(selection) => handleSelectionChange(selection, area.id)" :ref="setTableRef">
          <!-- 只有管理员可以看到选择列 -->
          <el-table-column v-if="isAdmin" type="selection" width="55" align="center" />
          <el-table-column type="index" label="序号" width="60" align="center" />
          <el-table-column prop="device_name" label="设备名称" min-width="150" show-overflow-tooltip />
          <el-table-column prop="device_code" label="设备编号" min-width="120" show-overflow-tooltip />
          <el-table-column prop="device_type" label="设备类型" width="120" align="center">
            <template #default="scope">
              <el-tag :type="getDeviceTypeTag(scope.row.device_type)" size="small" effect="plain">
                {{ scope.row.device_type }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="plot_id" label="所属地块" align="center">
            <template #default="scope">
              {{ getPlotName(scope.row.plot_id) }}
            </template>
          </el-table-column>
          <el-table-column prop="status" label="运行状态" width="100" align="center">
            <template #default="scope">
              <el-tag :type="scope.row.status === '正常' ? 'success' : 'danger'" class="status-tag">
                {{ scope.row.status }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="created_time" label="创建时间" width="180" align="center" sortable />
          <el-table-column label="数据采集" width="100" align="center">
            <template #default="scope">
              <el-button link type="primary" @click="handleViewData(scope.row)">
                <el-icon>
                  <DataLine />
                </el-icon>查看
              </el-button>
            </template>
          </el-table-column>
          <el-table-column v-if="area.devices.some(device => device.device_type === '传感器集群')" label="传感器列表"
            min-width="80" align="center">
            <template #default="scope">
              <div v-if="scope.row.device_type === '传感器集群'">
                <span v-if="scope.row.sensors">{{ scope.row.sensors.join(', ') }}</span>
                <el-button link type="primary" @click="handleViewSensors(scope.row)" style="margin-left: 8px;">
                  查看
                </el-button>
              </div>
              <span v-else>--</span>
            </template>
          </el-table-column>
          <!-- 操作列根据角色显示不同按钮 -->
          <el-table-column v-if="isAdmin" fixed="right" label="操作" width="240" align="center">
            <template #default="scope">
              <el-button link type="primary" @click="handleEdit(scope.row)">
                编辑
              </el-button>
              <el-button v-if="scope.row.device_type === '传感器集群'" link type="success" @click="handleControl(scope.row)">
                控制
              </el-button>
              <el-button link type="danger" @click="handleDelete(scope.row)">
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-collapse-item>
    </el-collapse>

    <!-- 分页 -->
    <div class="pagination-area">
      <el-pagination v-model:current-page="currentPage" v-model:page-size="pageSize" :page-sizes="[10, 20, 50, 100]"
        :total="total" prev-text="上一页" next-text="下一页" layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange" @current-change="handleCurrentChange">
        <template #total>
          共 {{ total }} 条记录
        </template>
        <template #sizes>
          每页显示
          <el-select v-model="pageSize" style="width: 110px; margin: 0 8px;">
            <el-option v-for="item in [10, 20, 50, 100]" :key="item" :label="`${item}条`" :value="item" />
          </el-select>
          条
        </template>
        <template #jumper>
          前往
          <el-input v-model="currentPage" class="jump-input" />
          页
        </template>
      </el-pagination>
    </div>

    <!-- 设备表单对话框 -->
    <el-dialog v-model="dialogVisible" :title="form.device_id ? '编辑设备' : '新建设备'" width="700px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" status-icon>
        <el-form-item label="设备名称" prop="device_name">
          <el-input v-model="form.device_name" placeholder="请输入设备名称" />
        </el-form-item>
        <el-form-item label="设备编号" prop="device_code">
          <el-input v-model="form.device_code" placeholder="请输入设备编号" />
        </el-form-item>
        <el-form-item label="设备类型" prop="device_type">
          <el-select v-model="form.device_type" placeholder="请选择设备类型" style="width: 100%;">
            <el-option v-for="type in deviceTypeOptions" :key="type" :label="type" :value="type" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属园区" prop="areaId">
          <el-select v-model="form.areaId" placeholder="请选择园区" style="width: 100%;" @change="handleAreaChange">
            <el-option v-for="area in areaOptions" :key="area.id" :label="area.name" :value="area.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="地块编号" prop="plotId">
          <el-select v-model="form.plotId" placeholder="请选择地块" style="width: 100%;" :loading="loadingPlots" filterable>
            <el-option v-for="plot in plotList" :key="plot.plot_id" :label="plot.plot_code + ' - ' + plot.plot_name"
              :value="plot.plot_id" />
          </el-select>
          <div class="form-tip">请选择地块</div>
        </el-form-item>
        <el-form-item label="运行状态" prop="operation_status">
          <el-select v-model="form.operation_status" placeholder="请选择状态" style="width: 100%;">
            <el-option label="正常" value="正常" />
            <el-option label="异常" value="异常" />
          </el-select>
          <div class="form-tip">设备的当前运行状态，默认为"正常"</div>
        </el-form-item>
        <el-form-item label="设备描述">
          <el-input v-model="form.last_collection_info" type="textarea" rows="3" placeholder="请输入设备描述（选填）" />
          <div class="form-tip">设备的描述信息，可选填写</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>

    <!-- 数据查看对话框 -->
    <el-dialog v-model="dataVisible" :title="`${currentDevice.device_name} - 数据采集`" width="85%" :top="'50px'"
      class="data-dialog" :close-on-click-modal="false">
      <div class="data-view">
        <!-- 根据设备类型显示不同的内容 -->
        <!-- 摄像机的数据采集界面 -->
        <template v-if="currentDevice.device_type === '摄像机'">
          <div class="data-header">
            <div class="date-range">
              <el-date-picker v-model="dateRange" type="datetimerange" range-separator="至" start-placeholder="开始日期"
                end-placeholder="结束日期" size="small" />
              <el-button type="primary" size="small" @click="handleDataSearch">查询</el-button>
              <el-button size="small" @click="handleDataReset">重置</el-button>
            </div>

          </div>

          <!-- 视频记录 -->
          <div class="media-grid video-grid">
            <div v-for="item in deviceData" :key="item.id" class="media-item">
              <div class="video-container">
                <video :src="item.url" controls preload="metadata"
                  style="width: 100%; max-width: 320px; height: 200px; border-radius: 8px; background: #000;"
                  @error="(e) => handleVideoError(item, e)" @loadstart="() => console.log('开始加载视频:', item.url)">
                  您的浏览器不支持视频播放
                </video>
                <div class="media-info">
                  <div class="video-time">{{ item.time }}</div>
                  <div class="video-url">{{ getDisplayUrl(item.url) }}</div>
                  <el-button size="small" type="primary" @click="downloadVideo(item)" class="download-btn">
                    <el-icon>
                      <Download />
                    </el-icon>下载
                  </el-button>
                </div>
              </div>
            </div>
          </div>

          <!-- 如果没有视频数据 -->
          <div v-if="deviceData.length === 0" class="empty-video">
            <el-empty description="暂无视频数据">
              <el-button type="primary" @click="loadDeviceDataDetails">重新加载</el-button>
            </el-empty>
          </div>

          <div class="pagination">
            <el-pagination v-model:current-page="dataCurrentPage" v-model:page-size="dataPageSize"
              :total="dataTotalCount" layout="total, prev, pager, next, jumper"
              @current-change="handleDataCurrentChange" />
          </div>
        </template>

        <!-- 气象设备的数据采集界面 -->
        <template v-else-if="currentDevice.device_type === '气象'">
          <div class="data-header">
            <div class="date-range">
              <el-date-picker v-model="dateRange" type="datetimerange" range-separator="至" start-placeholder="开始日期"
                end-placeholder="结束日期" size="small" value-format="YYYY-MM-DD HH:mm:ss" :default-time="[
                  new Date(2000, 1, 1, 0, 0, 0),
                  new Date(2000, 1, 1, 23, 59, 59),
                ]" />
              <el-button type="primary" size="small" @click="handleDataSearch">查询</el-button>
              <el-button size="small" @click="handleDataReset">重置</el-button>
            </div>
            <div class="view-toggle">
              <el-radio-group v-model="viewMode" size="small">
                <el-radio-button label="table">表格视图</el-radio-button>
                <el-radio-button label="chart">图表视图</el-radio-button>
              </el-radio-group>
            </div>
          </div>

          <!-- 表格视图 -->
          <div v-show="viewMode === 'table'" class="table-view">
            <el-table :data="deviceData" border stripe v-loading="dataLoading" style="width: 100%"
              :header-cell-style="{ background: '#f5f7fa', color: '#606266' }">
              <el-table-column prop="time" label="时间" min-width="180" sortable />
              <el-table-column prop="temperature" label="温度(°C)" min-width="100" align="center" />
              <el-table-column prop="humidity" label="湿度(%)" min-width="100" align="center" />
              <el-table-column prop="pressure" label="气压(hPa)" min-width="110" align="center" />
              <el-table-column prop="windSpeed" label="风速(m/s)" min-width="110" align="center" />
              <el-table-column prop="rainfall" label="降雨量(mm)" min-width="110" align="center" />
              <el-table-column prop="illumination" label="光照(lux)" min-width="110" align="center" />
            </el-table>
          </div>

          <!-- 图表视图 -->
          <div v-show="viewMode === 'chart'" class="chart-view">
            <div class="metric-selector">
              <span class="selector-label">选择指标：</span>
              <el-select v-model="selectedWeatherMetric" @change="updateWeatherSingleChart">
                <el-option label="温度(°C)" value="temperature" />
                <el-option label="湿度(%)" value="humidity" />
                <el-option label="气压(hPa)" value="pressure" />
                <el-option label="风速(m/s)" value="windSpeed" />
                <el-option label="降雨量(mm)" value="rainfall" />
                <el-option label="光照(lux)" value="illumination" />
              </el-select>
            </div>
            <div class="chart-container">
              <div ref="weatherSingleChartRef" class="data-chart"></div>
            </div>
          </div>

          <div class="pagination">
            <el-pagination v-model:current-page="dataCurrentPage" v-model:page-size="dataPageSize"
              :total="dataTotalCount" layout="total, prev, pager, next, jumper"
              @current-change="handleDataCurrentChange" />
          </div>
        </template>

        <!-- 提灌机的数据采集界面 -->
        <template v-else-if="currentDevice.device_type === '提灌机'">
          <div class="data-header">
            <div class="date-range">
              <el-date-picker v-model="dateRange" type="datetimerange" range-separator="至" start-placeholder="开始日期"
                end-placeholder="结束日期" size="small" value-format="YYYY-MM-DD HH:mm:ss" :default-time="[
                  new Date(2000, 1, 1, 0, 0, 0),
                  new Date(2000, 1, 1, 23, 59, 59),
                ]" />
              <el-button type="primary" size="small" @click="handleDataSearch">查询</el-button>
              <el-button size="small" @click="handleDataReset">重置</el-button>
            </div>
            <div class="view-toggle">
              <el-radio-group v-model="viewMode" size="small">
                <el-radio-button label="table">表格视图</el-radio-button>
                <el-radio-button label="chart">图表视图</el-radio-button>
              </el-radio-group>
            </div>
          </div>

          <!-- 表格视图 -->
          <div v-show="viewMode === 'table'" class="table-view">
            <el-table :data="deviceData" border stripe v-loading="dataLoading" style="width: 100%"
              :header-cell-style="{ background: '#f5f7fa', color: '#606266' }">
              <el-table-column prop="time" label="时间" min-width="180" sortable />
              <el-table-column prop="waterFlow" label="流量(m³/h)" min-width="110" align="center" />
              <el-table-column prop="pressure" label="压力(MPa)" min-width="110" align="center" />
              <el-table-column prop="pumpSpeed" label="转速(rpm)" min-width="110" align="center" />
              <el-table-column prop="power" label="功率(kW)" min-width="110" align="center" />
              <el-table-column prop="voltage" label="电压(V)" min-width="110" align="center" />
              <el-table-column prop="current" label="电流(A)" min-width="100" align="center" />
              <el-table-column prop="frequency" label="频率(Hz)" min-width="110" align="center" />
            </el-table>
          </div>

          <!-- 图表视图 -->
          <div v-show="viewMode === 'chart'" class="chart-view">
            <div class="metric-selector">
              <span class="selector-label">选择指标：</span>
              <el-select v-model="selectedPumpMetric" @change="updatePumpSingleChart">
                <el-option label="流量(m³/h)" value="waterFlow" />
                <el-option label="压力(MPa)" value="pressure" />
                <el-option label="功率(kW)" value="power" />
                <el-option label="转速(rpm)" value="pumpSpeed" />
                <el-option label="电流(A)" value="current" />
              </el-select>
            </div>
            <div class="chart-container">
              <div ref="pumpSingleChartRef" class="data-chart"></div>
            </div>
          </div>

          <div class="pagination">
            <el-pagination v-model:current-page="dataCurrentPage" v-model:page-size="dataPageSize"
              :total="dataTotalCount" layout="total, prev, pager, next, jumper"
              @current-change="handleDataCurrentChange" />
          </div>
        </template>

        <!-- 传感器数据展示 -->
        <template v-if="currentDevice.device_type === '传感器集群' || currentDevice.device_type === '传感器'">
          <div class="sensor-data-section">
            <div class="data-header">
              <div class="date-range">
                <el-date-picker v-model="dateRange" type="datetimerange" range-separator="至" start-placeholder="开始日期"
                  end-placeholder="结束日期" size="small" value-format="YYYY-MM-DD HH:mm:ss" :default-time="[
                    new Date(2000, 1, 1, 0, 0, 0),
                    new Date(2000, 1, 1, 23, 59, 59),
                  ]" />
                <el-button type="primary" size="small" @click="handleDataSearch">查询</el-button>
                <el-button size="small" @click="handleDataReset">重置</el-button>
              </div>
              <div class="view-toggle">
                <el-radio-group v-model="viewMode" size="small">
                  <el-radio-button label="table">表格视图</el-radio-button>
                  <el-radio-button label="chart">图表视图</el-radio-button>
                </el-radio-group>
              </div>
            </div>
            <!-- 表格视图 -->
            <div v-show="viewMode === 'table'" class="sensor-table-view">
              <el-table :data="sensorData" border stripe v-loading="dataLoading" style="width: 100%" max-height="550"
                :header-cell-style="{ background: '#f5f7fa', color: '#606266' }">
                <el-table-column prop="time" label="采集时间" min-width="180" sortable fixed="left" />
                <el-table-column prop="airTemperature" label="空气温度(°C)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.airTemperature) }}
                  </template>
                </el-table-column>
                <el-table-column prop="airHumidity" label="空气湿度(%)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.airHumidity) }}
                  </template>
                </el-table-column>
                <el-table-column prop="windSpeed" label="风速(m/s)" min-width="100" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.windSpeed) }}
                  </template>
                </el-table-column>
                <el-table-column prop="windScale" label="风级" min-width="80" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.windScale) }}
                  </template>
                </el-table-column>
                <el-table-column prop="windDirection" label="风向" min-width="100" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.windDirection) }}
                  </template>
                </el-table-column>
                <el-table-column prop="windAngle" label="风角(°)" min-width="100" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.windAngle) }}
                  </template>
                </el-table-column>
                <el-table-column prop="soilMoisture" label="土壤湿度(%)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.soilMoisture) }}
                  </template>
                </el-table-column>
                <el-table-column prop="soilTemperature" label="土壤温度(°C)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.soilTemperature) }}
                  </template>
                </el-table-column>
                <el-table-column prop="ec" label="电导率(μS/cm)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.ec) }}
                  </template>
                </el-table-column>
                <el-table-column prop="ph" label="酸碱度(pH)" min-width="100" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.ph) }}
                  </template>
                </el-table-column>
                <el-table-column prop="nitrogen" label="氮含量(mg/kg)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.nitrogen) }}
                  </template>
                </el-table-column>
                <el-table-column prop="phosphorus" label="磷含量(mg/kg)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.phosphorus) }}
                  </template>
                </el-table-column>
                <el-table-column prop="potassium" label="钾含量(mg/kg)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.potassium) }}
                  </template>
                </el-table-column>
                <el-table-column prop="ammoniumNitrogen" label="铵态氮(mg/kg)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.ammoniumNitrogen) }}
                  </template>
                </el-table-column>
                <el-table-column prop="nitrateNitrogen" label="硝态氮(mg/kg)" min-width="120" align="center">
                  <template #default="scope">
                    {{ formatSensorValue(scope.row.nitrateNitrogen) }}
                  </template>
                </el-table-column>
              </el-table>
            </div>

            <!-- 图表视图 -->
            <div v-show="viewMode === 'chart'" class="chart-view">
              <div class="metric-selector">
                <span class="selector-label">选择指标：</span>
                <el-select v-model="selectedSensorMetric" @change="updateSensorSingleChart">
                  <el-option label="空气温度(°C)" value="airTemperature" />
                  <el-option label="空气湿度(%)" value="airHumidity" />
                  <el-option label="风速(m/s)" value="windSpeed" />
                  <el-option label="土壤湿度(%)" value="soilMoisture" />
                  <el-option label="土壤温度(°C)" value="soilTemperature" />
                  <el-option label="电导率(μS/cm)" value="ec" />
                  <el-option label="酸碱度(pH)" value="ph" />
                  <el-option label="氮含量(mg/kg)" value="nitrogen" />
                  <el-option label="磷含量(mg/kg)" value="phosphorus" />
                  <el-option label="钾含量(mg/kg)" value="potassium" />
                </el-select>
              </div>
              <div class="chart-container">
                <div ref="sensorSingleChartRef" class="data-chart"></div>
              </div>
            </div>

            <div class="pagination">
              <el-pagination v-model:current-page="sensorCurrentPage" v-model:page-size="sensorPageSize"
                :total="sensorTotalCount" layout="total, prev, pager, next, jumper"
                @current-change="handleSensorCurrentChange" />
            </div>
          </div>
        </template>
      </div>
    </el-dialog>

    <!-- 硬件采集频率设置对话框 -->
    <el-dialog v-model="controlDialogVisible" title="硬件采集频率设置" width="800px" :close-on-click-modal="false">
      <el-form ref="controlFormRef" :model="controlForm" :rules="controlRules" label-width="140px" class="control-form">
        <div class="form-section">
          <h4 class="section-title">风力数据</h4>
          <div class="form-row">
            <el-form-item label="风速" prop="wind_speed" class="form-item-half">
              <el-input v-model.number="controlForm.wind_speed" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="风级" prop="wind_scale" class="form-item-half">
              <el-input v-model.number="controlForm.wind_scale" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="风向" prop="wind_direction" class="form-item-half">
              <el-input v-model.number="controlForm.wind_direction" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="风角" prop="wind_angle" class="form-item-half">
              <el-input v-model.number="controlForm.wind_angle" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
        </div>

        <div class="form-section">
          <h4 class="section-title">环境数据</h4>
          <div class="form-row">
            <el-form-item label="相对湿度" prop="relative_humidity" class="form-item-half">
              <el-input v-model.number="controlForm.relative_humidity" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="环境温度" prop="environment_temperature" class="form-item-half">
              <el-input v-model.number="controlForm.environment_temperature" type="number" placeholder="请输入采集频率（分钟）"
                :min="1" :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
        </div>

        <div class="form-section">
          <h4 class="section-title">土壤数据</h4>
          <div class="form-row">
            <el-form-item label="土壤湿度" prop="soil_moisture" class="form-item-half">
              <el-input v-model.number="controlForm.soil_moisture" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="土壤温度" prop="soil_temperature" class="form-item-half">
              <el-input v-model.number="controlForm.soil_temperature" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="电导率" prop="ec" class="form-item-half">
              <el-input v-model.number="controlForm.ec" type="number" placeholder="请输入采集频率（分钟）" :min="1" :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="酸碱度" prop="ph" class="form-item-half">
              <el-input v-model.number="controlForm.ph" type="number" placeholder="请输入采集频率（分钟）" :min="1" :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
        </div>

        <div class="form-section">
          <h4 class="section-title">养分数据</h4>
          <div class="form-row">
            <el-form-item label="氮含量" prop="nitrogen_content" class="form-item-half">
              <el-input v-model.number="controlForm.nitrogen_content" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="磷含量" prop="phosphorus_content" class="form-item-half">
              <el-input v-model.number="controlForm.phosphorus_content" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="钾含量" prop="potassium_content" class="form-item-half">
              <el-input v-model.number="controlForm.potassium_content" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
            <el-form-item label="铵态氮" prop="ammonium_nitrogen" class="form-item-half">
              <el-input v-model.number="controlForm.ammonium_nitrogen" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
          <div class="form-row">
            <el-form-item label="硝态氮" prop="nitrate_nitrogen" class="form-item-half">
              <el-input v-model.number="controlForm.nitrate_nitrogen" type="number" placeholder="请输入采集频率（分钟）" :min="1"
                :max="1440">
                <template #append>分钟</template>
              </el-input>
            </el-form-item>
          </div>
        </div>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="controlDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveControlSettings">保存设置</el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 传感器列表对话框 -->
    <el-dialog v-model="sensorListVisible" :title="`${currentSensorDevice?.device_name} - 传感器列表`" width="900px"
      :close-on-click-modal="false" class="sensor-list-dialog">
      <el-table :data="sensorListData" border stripe v-loading="sensorListLoading" style="width: 100%"
        :header-cell-style="{ background: '#f5f7fa', color: '#606266' }">
        <el-table-column type="index" label="序号" width="60" align="center" />
        <el-table-column prop="sensor_name" label="传感器名称" min-width="150" show-overflow-tooltip />
        <el-table-column prop="sensor_code" label="传感器编号" min-width="120" show-overflow-tooltip />
        <el-table-column prop="status" label="运行状态" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.status === '正常' ? 'success' : 'danger'" size="small">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>


    </el-dialog>

    <!-- 添加视频播放对话框 -->
    <el-dialog v-model="videoVisible" title="监控视频" width="800px" :close-on-click-modal="false" class="video-dialog"
      destroy-on-close>
      <div class="video-player">
        <video ref="videoRef" :src="currentVideo.url" controls autoplay />
      </div>
      <div class="video-info">
        <span>{{ currentVideo.time }}</span>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onMounted, onBeforeUnmount, onUnmounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Plus,
  Delete,
  Edit,
  DataLine,
  Picture,
  ZoomIn,
  VideoPlay,
  Loading,
  Download
} from '@element-plus/icons-vue'
import { useAreaStore } from '@/stores/area'
import * as echarts from 'echarts'
import { useUserStore } from '@/stores/user'
import {
  Device,
  DeviceStatistics,
  DeviceCollectionInfo,
  DeviceDataParams,
  CreateDeviceParams,
  UpdateDeviceParams,
  getDeviceList,
  createDevice,
  updateDevice,
  deleteDevice,
  getDeviceData,
  getDeviceFullData,
  checkDeviceCode,
  updateDeviceStatus,
  getDeviceStatistics,
  batchDeleteDevices,
  getPlotDevices,
  getDeviceTypes,
  createHardwareCollectionInterval,
  HardwareControlCreate,
  getSensorsByCluster,
  getLatestHardwareSettings
} from '@/api/device'
import { getAreas, Area as AreaType, getPlotDetail, getPlotList, getAreaPlots, Plot as PlotType } from '@/api/area'

// 添加必要的类型定义
interface WeatherDeviceData {
  temperature: number;
  humidity: number;
  pressure: number;
  windSpeed: number;
  rainfall: number;
  illumination: number;
  time?: string;
}

interface PumpDeviceData {
  waterFlow: number;
  pressure: number;
  power: number;
  pumpSpeed: number;
  current: number;
  time?: string;
}

interface SensorData {
  time: string;
  airTemperature: number | null;
  airHumidity: number | null;
  windSpeed: number | null;
  windScale: number | null;
  windDirection: string | null;
  windAngle: number | null;
  soilMoisture: number | null;
  soilTemperature: number | null;
  ec: number | null;
  ph: number | null;
  nitrogen: number | null;
  phosphorus: number | null;
  potassium: number | null;
  ammoniumNitrogen: number | null;
  nitrateNitrogen: number | null;
}

// 使用园区 store
const areaStore = useAreaStore()

// 添加API获取的园区数据
const areasFromApi = ref<AreaType[]>([])

// 创建选中设备的多选状态
const multipleSelection = ref<ExtendedDevice[]>([]);
// 存储每个园区的表格引用
const areaTableRefs = ref<any[]>([]);
// 存储所有选中的设备
const selectedDevices = ref<ExtendedDevice[]>([]);

// 设置表格引用
const setTableRef = (el: any) => {
  if (el) {
    areaTableRefs.value.push(el);
  }
};

// 检查设备数据类型的辅助函数
const isWeatherData = (item: ApiDeviceData): item is (ApiDeviceData & WeatherDeviceData) => {
  return item.deviceType === '气象';
};

const isPumpData = (item: ApiDeviceData): item is (ApiDeviceData & PumpDeviceData) => {
  return item.deviceType === '提灌机';
};

// 搜索表单
const searchForm = ref({
  areaId: undefined as number | undefined,
  plotId: undefined as number | undefined,
  deviceCode: '', // 修改为更明确的字段名称
  type: ''
})

// 搜索相关的地块列表
const searchPlotList = ref<PlotType[]>([])
const searchLoadingPlots = ref(false)

// 加载状态
const loading = ref(false)
// 定义表单加载状态
const formLoading = ref(false)

// 展开的园区
const activeAreas = ref(['1'])

// 定义设备列表和设备统计数据
const deviceList = ref<Device[]>([])
const deviceStats = ref<DeviceStatistics>({
  total: 0,
  normal: 0,
  abnormal: 0
})

// 前端使用的设备统计数据格式
const deviceStatsData = ref({
  totalCount: 0,
  onlineCount: 0,
  offlineCount: 0,
  faultCount: 0, // 可以根据需要计算
  typeDistribution: {}, // 需要单独获取或计算
  groupDistribution: {} // 需要单独获取或计算
})

// 添加视频相关的状态
const videoVisible = ref(false)
const videoRef = ref(null)
const currentVideo = ref({})

// 添加图表相关的状态
const viewMode = ref('table')
const weatherSingleChartRef = ref()
const pumpSingleChartRef = ref()
const sensorSingleChartRef = ref()
const selectedWeatherMetric = ref('temperature')
const selectedPumpMetric = ref('waterFlow')
const selectedSensorMetric = ref('airTemperature')
let weatherSingleChart: any = null
let pumpSingleChart: any = null
let sensorSingleChart: any = null

// 监听视图模式变化，切换到图表视图时初始化图表
watch(viewMode, (newMode) => {
  if (newMode === 'chart') {
    // 使用nextTick确保DOM已更新
    nextTick(() => {
      // 根据当前选择的设备类型初始化相应的图表
      if (dataType.value === 'weather') {
        updateWeatherSingleChart();
      } else if (dataType.value === 'pump') {
        updatePumpSingleChart();
      } else if (dataType.value === 'sensor') {
        updateSensorSingleChart();
      }
    });
  }
}, { immediate: false })

// 添加窗口大小变化监听器，自动调整所有图表大小
onMounted(() => {
  window.addEventListener('resize', handleWindowResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleWindowResize);
});

// 处理窗口大小变化，调整所有图表大小
const handleWindowResize = () => {
  if (weatherSingleChart) {
    weatherSingleChart.resize();
  }
  if (pumpSingleChart) {
    pumpSingleChart.resize();
  }
  if (sensorSingleChart) {
    sensorSingleChart.resize();
  }
};

// 添加数据类型切换
const dataType = ref('video')
const dateRange = ref([])

// 监听数据类型变化，在图表视图模式下初始化相应图表
watch(dataType, (newType) => {
  if (viewMode.value === 'chart') {
    // 使用nextTick确保DOM已更新
    nextTick(() => {
      // 根据当前选择的设备类型初始化相应的图表
      if (newType === 'weather') {
        updateWeatherSingleChart();
      } else if (newType === 'pump') {
        updatePumpSingleChart();
      } else if (newType === 'sensor') {
        updateSensorSingleChart();
      }
    });
  }
}, { immediate: false })

// 传感器数据相关变量
const sensorData = ref<SensorData[]>([])
const sensorCurrentPage = ref(1)
const sensorPageSize = ref(11)
const sensorTotalCount = ref(0)

// 设备类型列表
const deviceTypeOptions = ref<string[]>(['摄像机', '气象', '提灌机']) // 默认值，避免接口未响应时下拉框为空

// 定义API设备数据的接口类型
interface ApiDeviceData {
  device_id: number | string;
  time?: string;
  deviceType?: string;
  collection_data?: any;
}

// 为创建设备时添加plotCode的获取
const getPlotCodeFromId = (plotId: string): string => {
  if (!plotId) return '';
  for (const area of areaStore.areaList) {
    for (const plot of area.plots) {
      if (plot.id === plotId) {
        return plot.code;
      }
    }
  }
  return '';
}

// 修改园区选项，优先使用API获取的数据
const areaOptions = computed(() => {
  // 如果有API获取的数据，则使用API数据
  if (areasFromApi.value && areasFromApi.value.length > 0) {
    return areasFromApi.value.map((area: AreaType) => ({
      id: area.orchard_id,
      name: area.orchard_name
    }));
  }

  // 否则回退到使用store中的数据
  return areaStore.areaList.map((area: any) => ({
    id: area.id,
    name: area.name
  }));
})

// 表格数据接口扩展
interface ExtendedDevice extends Device {
  device_id: string;
  used: boolean;
  online: boolean;
  areaId?: string;  // 所属园区ID
  plotCode?: string; // 所属地块编号
  status?: string; // 前端显示的状态
  // 添加其他可能的扩展属性
  [key: string]: any;
}

// 获取所有设备并按园区分组
const areaDevices = computed(() => {
  // 获取所有设备
  const devices: ExtendedDevice[] = []
  areasFromApi.value.forEach((area: AreaType) => {
    area.plots?.forEach((plot: any) => {
      plot.devices?.forEach((device: any) => {
        devices.push({
          ...device,
          areaId: area.orchard_id,
          plotCode: plot.plot_code,
          key: `${area.orchard_id}-${device.device_id}` // 添加唯一标识
        })
      })
    })
  })

  // 根据查询条件过滤
  const filteredDevices = devices.filter((device: ExtendedDevice) => {
    const areaMatch = !searchForm.value.areaId || device.areaId === searchForm.value.areaId
    const codeMatch = !searchForm.value.deviceCode || device.device_code.toLowerCase().includes(searchForm.value.deviceCode.toLowerCase())
    const typeMatch = !searchForm.value.type || device.device_type === searchForm.value.type
    const plotMatch = !searchForm.value.plotId ||
      device.plot_id === searchForm.value.plotId || // 直接比较plot_id
      String(device.plot_id) === String(searchForm.value.plotId) // 确保字符串比较
    return areaMatch && codeMatch && typeMatch && plotMatch && device.device_type !== '传感器'
  })

  console.log('所有设备数据:', devices)
  console.log('过滤后的设备数据:', filteredDevices)
  console.log('传感器设备数量:', devices.filter(d => d.device_type === '传感器').length)

  // 按园区分组
  return areasFromApi.value.map((area: AreaType) => ({
    id: area.orchard_id,
    name: area.orchard_name,
    devices: filteredDevices.filter(device => device.areaId === area.orchard_id)
  }))
})

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)

// 选中的行
const selectedRows = ref([])

// 表单相关
const dialogVisible = ref(false)
const formRef = ref()
const form = reactive({
  device_id: undefined as string | number | undefined,
  device_name: '',
  device_code: '',
  device_type: '',
  areaId: undefined as string | number | undefined, // 园区ID
  plotId: undefined as string | number | undefined, // 地块ID
  operation_status: '正常',
  last_collection_info: '',
  create_time: '',
})

// 表单验证规则
const rules = {
  device_name: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  device_code: [{ required: true, message: '请输入设备编号', trigger: 'blur' }],
  device_type: [{ required: true, message: '请选择设备类型', trigger: 'change' }],
  areaId: [{ required: true, message: '请选择所属园区', trigger: 'change' }],
  plotId: [{ required: true, message: '请选择地块', trigger: 'change' }],
  operation_status: [{ required: true, message: '请选择运行状态', trigger: 'change' }]
}

// 地块选项
const plotOptions = computed(() => {
  if (!form.areaId) return []
  const area = areaStore.areaList.find((a: any) => a.id === form.areaId)
  return area ? area.plots.map((plot: any) => ({
    id: plot.id,
    name: `${plot.code}（${plot.name}）`,
    code: plot.code
  })) : []
})

// 计算设备状态数量
const getDeviceCount = (devices: any[], status: string) => {
  if (status === '异常') {
    // 异常包括离线设备
    return devices.filter(device => device.status === '异常' || device.status === '离线').length
  }
  return devices.filter(device => device.status === status).length
}

// 搜索方法
const handleSearch = () => {
  // 直接使用API查询，不再使用前端过滤
  loadDeviceData();
}

// 搜索区域变更时加载地块
const handleSearchAreaChange = async () => {
  searchForm.value.plotId = undefined;
  if (!searchForm.value.areaId) {
    searchPlotList.value = [];
    return;
  }

  // 加载选中园区的地块列表
  searchLoadingPlots.value = true;
  try {
    const plots = await getAreaPlots(searchForm.value.areaId);
    console.log('获取到搜索园区地块:', plots);

    // 确保plots是一个数组，且每个元素有需要的字段
    if (Array.isArray(plots)) {
      searchPlotList.value = plots.map(plot => ({
        plot_id: plot.plot_id,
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

// 修改重置方法
const handleReset = () => {
  searchForm.value = {
    areaId: undefined,
    plotId: undefined,
    deviceCode: '', // 重置设备编号字段
    type: ''
  }
  searchPlotList.value = [];
  handleSearch() // 触发搜索以更新显示
}

// 修改用户角色判断
const userStore = useUserStore()
const isAdmin = computed(() => userStore.userInfo?.role === 'admin')

// 处理选中设备变更事件
const handleSelectionChange = (selection: ExtendedDevice[], areaId: string): void => {
  // 更新当前园区的选中设备
  multipleSelection.value = selection;

  // 从总选中设备中移除此园区之前选中的设备
  // 需要确保areaId的比较类型一致（统一转换为字符串进行比较）
  selectedDevices.value = selectedDevices.value.filter(device =>
    String(device.areaId) !== String(areaId)
  );

  // 为新选中的设备添加正确的areaId
  const devicesWithAreaId = selection.map(device => ({
    ...device,
    areaId: areaId // 确保areaId正确设置
  }));

  // 添加新选中的设备
  selectedDevices.value = [...selectedDevices.value, ...devicesWithAreaId];

  console.log('已选择设备:', selectedDevices.value.length);
  console.log('选中设备详情:', selectedDevices.value.map(d => ({ id: d.device_id, areaId: d.areaId })));
};

// 清除所有选中
const clearAllSelections = () => {
  selectedDevices.value = [];
  areaTableRefs.value.forEach(table => {
    table?.clearSelection();
  });
};

// 添加园区变更处理方法
const handleAreaChange = async () => {
  if (!form.areaId) {
    form.plotId = '';
    plotList.value = [];
    return;
  }

  // 加载选中园区的地块列表
  loadingPlots.value = true;
  try {
    const plots = await getAreaPlots(form.areaId);
    console.log('获取到园区地块:', plots);

    // 确保plots是一个数组，且每个元素有需要的字段
    if (Array.isArray(plots)) {
      plotList.value = plots.map(plot => ({
        plot_id: plot.plot_id,
        plot_name: plot.plot_name || '未命名地块',
        plot_code: plot.plot_code || '无编码'
      }));
    } else {
      // 如果返回值不是数组，初始化为空数组
      console.warn('地块数据格式异常:', plots);
      plotList.value = [];
    }
  } catch (error) {
    console.error('获取地块列表失败:', error);
    ElMessage.warning('获取地块列表失败');
    plotList.value = [];
  } finally {
    loadingPlots.value = false;
  }
};

// 新增方法
const handleAdd = async () => {
  if (!isAdmin.value) {
    ElMessage.warning('您没有权限执行此操作')
    return
  }

  // 完整重置表单，确保所有字段都有默认值
  form.device_id = undefined
  form.device_name = ''
  form.device_code = ''
  form.device_type = '摄像机' // 默认选择摄像机
  form.areaId = undefined
  form.plotId = ''
  form.operation_status = '正常' // 默认状态为正常
  form.last_collection_info = ''
  dialogVisible.value = true
}

// 编辑设备
const handleEdit = (row: ExtendedDevice) => {
  // 获取设备详情
  console.log('编辑设备:', row.device_id);

  // 复制设备数据到表单
  form.device_id = row.device_id
  form.device_name = row.device_name
  form.device_code = row.device_code
  form.device_type = row.device_type || '摄像机'
  form.areaId = row.orchard_id // 设置园区ID
  form.operation_status = row.operation_status || row.status || '正常'
  form.last_collection_info = row.last_collection_info || ''

  // 加载该园区的地块列表
  if (form.areaId) {
    handleAreaChange()
    // 设置一个延迟，确保地块列表加载完成后设置地块ID
    setTimeout(() => {
      form.plotId = row.plot_id // 设置地块ID
    }, 500)
  }

  dialogVisible.value = true;
};

// 保存设备
const handleSave = async () => {
  if (!formRef.value) return;

  try {
    await formRef.value.validate();

    // 设置加载状态
    formLoading.value = true;

    // 查找当前选择的地块详细信息
    const selectedPlot = plotList.value.find(plot => plot.plot_id === form.plotId);

    // 准备提交的数据 - 按照新的接口文档要求
    const submitData: UpdateDeviceParams = {
      device_name: form.device_name,
      device_code: form.device_code,
      device_type: form.device_type || '摄像机',
      operation_status: form.operation_status || '正常',
      plot_id: form.plotId, // 使用正确的地块ID
      last_collection_info: form.last_collection_info || '无详细描述'
    };

    // 添加调试信息
    console.log('选中的地块ID:', form.plotId);
    console.log('选中的园区ID:', form.areaId);
    console.log('提交的设备数据:', JSON.stringify(submitData, null, 2));

    let result;

    // 获取操作人信息
    const operator = userStore.userInfo?.name || '未知';

    if (form.device_id) {
      // 编辑现有设备
      console.log('更新设备:', form.device_id, submitData);
      result = await updateDevice(form.device_id, submitData, operator);
    } else {
      // 创建新设备
      // 对于创建设备，仍需要提供额外信息
      const createData: any = {
        ...submitData
      };

      // 添加地块名称
      if (selectedPlot) {
        createData.plot_name = selectedPlot.plot_name;
      }

      // 添加园区ID和名称
      const selectedArea = areaOptions.value.find(area => area.id === form.areaId);
      if (selectedArea) {
        createData.orchard_id = form.areaId; // 使用园区ID
        createData.orchard_name = selectedArea.name;
      }

      console.log('创建设备(详细数据):', createData);
      result = await createDevice(createData, operator);
    }

    // 检查API返回
    if (result) {
      ElMessage.success(form.device_id ? '设备更新成功' : '设备创建成功');
      dialogVisible.value = false;

      // 重新加载设备列表
      loadDeviceData();
    } else {
      ElMessage.error(form.device_id ? '设备更新失败' : '设备创建失败');
    }
  } catch (error: any) {
    console.error('保存设备失败:', error);

    // 根据错误类型显示不同的错误信息
    if (error.response && error.response.status === 404) {
      if (error.response.data && error.response.data.detail === '所属地块不存在') {
        ElMessage.error('保存失败：所选地块不存在，请重新选择地块');
      } else {
        ElMessage.error('保存失败：资源不存在');
      }
    } else if (error.response && error.response.status === 422) {
      const detail = error.response.data?.detail;
      if (Array.isArray(detail) && detail.length > 0) {
        // 显示第一个验证错误
        const firstError = detail[0];
        const fieldName = firstError.loc && firstError.loc.length > 1 ? firstError.loc[1] : '';
        ElMessage.error(`保存失败：${firstError.msg}，缺少字段：${fieldName}`);
      } else if (typeof detail === 'string') {
        ElMessage.error(`保存失败：${detail}`);
      } else if (detail && typeof detail === 'object') {
        // 如果detail是对象格式
        const errorMessage = Object.values(detail).flat().join(', ');
        ElMessage.error(`保存失败：${errorMessage || '请求数据格式不正确'}`);
      } else {
        ElMessage.error('保存失败：请求数据格式不正确');
      }
    } else {
      ElMessage.error('保存失败，请检查表单');
    }
  } finally {
    formLoading.value = false;
  }
};

// 删除方法
const handleDelete = async (row: ExtendedDevice) => {
  if (!isAdmin.value) {
    ElMessage.warning('您没有权限执行此操作')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确认删除设备 ${row.device_name} 吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    loading.value = true
    const operator = userStore.userInfo?.name || '未知';
    await deleteDevice(row.device_id, operator)

    console.log('单个删除成功:', {
      设备名称: row.device_name,
      设备ID: row.device_id,
      设备编号: row.device_code,
      操作人: operator,
      删除时间: new Date().toLocaleString()
    });

    ElMessage.success('删除成功')

    // 重新加载设备数据（保留日志）
    await loadDeviceData()
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除设备失败:', error)

      // 根据错误类型提供更友好的提示
      if (error.code === 'ERR_NETWORK') {
        ElMessage.error('网络连接错误，请检查网络连接后重试')
      } else if (error.response && error.response.status === 404) {
        ElMessage.error('删除失败：设备不存在或已被删除')
      } else if (error.response && error.response.status === 403) {
        ElMessage.error('删除失败：没有操作权限')
      } else {
        ElMessage.error('删除失败，请稍后重试')
      }
    }
  } finally {
    loading.value = false
  }
}

// 批量删除设备
const handleBatchDelete = () => {
  if (!selectedDevices.value.length) {
    ElMessage.warning('请选择要删除的设备');
    return;
  }

  ElMessageBox.confirm(`确定要删除选中的${selectedDevices.value.length}个设备吗?`, '确认', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  }).then(async () => {
    try {
      loading.value = true;

      // 获取选中设备的ID列表
      const deviceIds = selectedDevices.value.map((item: ExtendedDevice) => item.device_id);
      console.log('批量删除设备:', deviceIds);

      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';

      // 调用批量删除API
      const result = await batchDeleteDevices(deviceIds, operator);

      if (result && result.message) {
        console.log('批量删除成功:', {
          删除数量: selectedDevices.value.length,
          删除的设备IDs: deviceIds,
          操作人: operator,
          删除时间: new Date().toLocaleString(),
          API响应: result
        });
        ElMessage.success(`成功删除${selectedDevices.value.length}个设备`);
        // 清空选中状态
        clearAllSelections();
        // 重新加载设备数据（保留日志）
        await loadDeviceData();
      } else {
        console.error('批量删除失败 - API返回空结果:', result);
        ElMessage.error('批量删除失败');
      }
    } catch (error: any) {
      console.error('批量删除设备失败:', error);

      // 根据错误类型提供更友好的提示
      if (error.code === 'ERR_NETWORK') {
        ElMessage.error('网络连接错误，请检查网络连接后重试');
      } else if (error.response && error.response.status === 422) {
        // 处理422错误 - Unprocessable Entity
        const detail = error.response.data?.detail;
        if (Array.isArray(detail) && detail.length > 0) {
          // 显示第一个验证错误
          const firstError = detail[0];
          ElMessage.error(`批量删除失败：${firstError.msg || '请求参数验证失败'}`);
        } else if (typeof detail === 'string') {
          ElMessage.error(`批量删除失败：${detail}`);
        } else {
          ElMessage.error('批量删除失败：参数格式错误');
        }
      } else if (error.response && error.response.status === 404) {
        ElMessage.error('批量删除失败：资源不存在');
      } else if (error.response && error.response.status === 403) {
        ElMessage.error('批量删除失败：没有操作权限');
      } else {
        ElMessage.error('批量删除设备失败，请稍后重试');
      }
    } finally {
      loading.value = false;
    }
  }).catch(() => {
    // 用户取消删除
  });
};

// 查看设备数据
const handleViewData = (device: ExtendedDevice) => {
  console.log('查看设备数据:', device);
  currentDevice.value = device;

  // 初始化显示设置
  viewMode.value = 'table';

  // 根据设备类型设置数据类型
  if (device.device_type === '摄像机') {
    dataType.value = 'video';
  } else if (device.device_type === '气象') {
    dataType.value = 'weather';
  } else if (device.device_type === '提灌机') {
    dataType.value = 'pump';
  } else {
    dataType.value = 'sensor';
  }

  dateRange.value = [];
  dataCurrentPage.value = 1;

  // 设置默认的传感器指标为空气温度
  if (device.device_type === '传感器') {
    selectedSensorMetric.value = 'airTemperature';
  }

  // 清空现有数据
  deviceData.value = [];

  // 打开对话框
  dataVisible.value = true;

  // 加载设备数据
  loadDeviceDataDetails();

  // 确保图表容器在DOM更新后初始化
  nextTick(() => {
    // 如果用户切换到图表视图，确保图表能正确初始化
    if (viewMode.value === 'chart') {
      if (dataType.value === 'weather') {
        updateWeatherSingleChart();
      } else if (dataType.value === 'pump') {
        updatePumpSingleChart();
      } else if (dataType.value === 'sensor') {
        updateSensorSingleChart();
      }
    }
  });
};

// 计算总数 - 基于displayedAreas中实际显示的设备数量
const total = computed(() => {
  // 计算displayedAreas中所有区域的设备总数
  const totalDevices = displayedAreas.value.reduce((sum: number, area: any) => {
    return sum + (area.devices ? area.devices.length : 0)
  }, 0)

  console.log('计算总数 - displayedAreas区域数量:', displayedAreas.value.length)
  console.log('计算总数 - 各区域设备数量:', displayedAreas.value.map(area => ({ name: area.name, count: area.devices.length })))
  console.log('计算总数 - 总设备数量:', totalDevices)

  return totalDevices
})

// 分页后的数据
const displayedAreas = computed(() => {
  // 使用API返回的园区数据
  const standardAreas = areasFromApi.value.map(area => ({
    id: area.orchard_id,
    name: area.orchard_name,
    devices: [] as any[]
  }));

  // 检查设备列表是否有数据
  if (deviceList.value && deviceList.value.length > 0) {
    // 使用Map存储每个设备ID，确保不会重复添加
    const addedDevices = new Map();

    // 将设备分配到正确的园区
    deviceList.value.forEach(device => {
      // 跳过已添加的设备
      if (addedDevices.has(device.device_id)) {
        return;
      }

      // 过滤掉传感器设备
      if (device.device_type === '传感器') {
        console.log('过滤掉传感器设备:', device.device_name, device.device_type);
        return;
      }

      // 记录此设备已被添加
      addedDevices.set(device.device_id, true);

      // 根据orchard_name确定设备所属园区
      const orchardName = device.orchard_name;

      // 找到对应的园区并添加设备
      const areaIndex = standardAreas.findIndex(a => a.name === orchardName);
      if (areaIndex >= 0) {
        standardAreas[areaIndex].devices.push(device);
      } else {
        console.warn(`设备 ${device.device_name} (ID: ${device.device_id}) 无法确定所属园区，orchard_name: ${orchardName}`);
      }
    });
  }

  // 根据搜索条件过滤
  let filteredAreas = standardAreas;
  if (searchForm.value.areaId) {
    filteredAreas = standardAreas.filter(area => String(area.id) === String(searchForm.value.areaId));
  }

  // 如果有其他搜索条件，只显示有设备的园区
  if (searchForm.value.deviceCode || searchForm.value.type || searchForm.value.plotId) {
    filteredAreas = filteredAreas.filter(area => area.devices.length > 0);
  }

  console.log('最终显示的园区列表:', filteredAreas);
  return filteredAreas;
})

// 获取园区名称
const getAreaName = (areaId: string | number): string => {
  const area = areasFromApi.value.find(a => a.orchard_id === areaId)
  return area ? area.orchard_name : '未知园区'
}

// 修改分页方法
const handleSizeChange = (val: number) => {
  pageSize.value = val
  currentPage.value = 1 // 切换每页条数时重置到第一页
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
}

// 获取设备类型标签
const getDeviceTypeTag = (type: string) => {
  return 'info'  // 所有设备类型统一使用info标签样式
}

// 不再需要类型文本映射，直接使用原值

// 数据查看相关
const dataVisible = ref(false)
const dataLoading = ref(false)
const currentDevice = ref({} as ExtendedDevice)
const deviceData = ref<ApiDeviceData[]>([])
const dataCurrentPage = ref(1)
const dataPageSize = ref(10)
const dataTotalCount = ref(0)

// 处理数据查询
const handleDataSearch = async () => {
  if (!dateRange.value || dateRange.value.length !== 2) {
    ElMessage.warning('请选择有效的日期范围')
    return
  }

  // 不重新加载数据，只进行本地筛选
  filterVideosByDate()
}

const handleDataReset = async () => {
  dateRange.value = []
  // 重置时显示所有数据
  if (currentDevice.value.device_type === '摄像机') {
    if (allVideoData.value.length > 0) {
      deviceData.value = allVideoData.value
      dataTotalCount.value = allVideoData.value.length
    } else {
      await loadDeviceDataDetails()
    }
  } else {
    // 传感器等其他类型设备
    if (allSensorData.value.length > 0) {
      sensorData.value = allSensorData.value
      sensorTotalCount.value = allSensorData.value.length
    } else {
      await loadDeviceDataDetails()
    }
  }
}

// 添加全部视频数据的缓存
const allVideoData = ref<any[]>([])
// 添加全部传感器数据的缓存
const allSensorData = ref<any[]>([])

// 按日期筛选视频
const filterVideosByDate = () => {
  if (!dateRange.value || dateRange.value.length !== 2) {
    return
  }

  const startDate = new Date(dateRange.value[0])
  const endDate = new Date(dateRange.value[1])

  // 设置时间范围（开始时间为00:00:00，结束时间为23:59:59）
  startDate.setHours(0, 0, 0, 0)
  endDate.setHours(23, 59, 59, 999)

  console.log('筛选日期范围:', startDate, '至', endDate)

  // 根据设备类型选择不同的筛选逻辑
  if (currentDevice.value.device_type === '摄像机') {
    filterCameraData(startDate, endDate)
  } else {
    filterSensorData(startDate, endDate)
  }
}

// 筛选摄像机数据
const filterCameraData = (startDate: Date, endDate: Date) => {
  if (allVideoData.value.length === 0) return

  const filteredData = allVideoData.value.filter(item => {
    // 从文件名中提取日期，文件名格式: FY2751236_20250611T200000Z_20250611T200020Z.mp4
    const dateMatch = item.url.match(/(\d{8})T\d{6}Z/)
    if (!dateMatch) return false

    const dateStr = dateMatch[1] // 例如: 20250611
    const fileDate = new Date(
      parseInt(dateStr.substr(0, 4)), // 年
      parseInt(dateStr.substr(4, 2)) - 1, // 月（0-11）
      parseInt(dateStr.substr(6, 2)) // 日
    )

    console.log(`文件 ${item.url} 的日期:`, fileDate)

    return fileDate >= startDate && fileDate <= endDate
  })

  console.log(`筛选结果: ${filteredData.length}个视频`)

  deviceData.value = filteredData
  dataTotalCount.value = filteredData.length

  if (filteredData.length === 0) {
    ElMessage.info('选择的日期范围内暂无视频数据')
  } else {
    ElMessage.success(`找到 ${filteredData.length} 个视频`)
  }
}

// 筛选传感器数据
const filterSensorData = (startDate: Date, endDate: Date) => {
  if (allSensorData.value.length === 0) return

  const filteredData = allSensorData.value.filter(item => {
    if (!item.time) return false

    // 解析传感器数据的时间字段
    const itemDate = new Date(item.time)

    console.log(`传感器数据时间: ${item.time}, 解析后:`, itemDate)

    return itemDate >= startDate && itemDate <= endDate
  })

  console.log(`筛选结果: ${filteredData.length}条传感器数据`)

  // 更新筛选后的数据用于分页
  allSensorData.value = filteredData
  sensorTotalCount.value = filteredData.length
  sensorCurrentPage.value = 1 // 重置到第一页

  // 应用分页
  applySensorPagination()

  // 更新图表显示
  updateSensorSingleChart()

  if (filteredData.length === 0) {
    ElMessage.info('选择的日期范围内暂无传感器数据')
  } else {
    ElMessage.success(`找到 ${filteredData.length} 条传感器数据`)
  }
}

// 加载设备数据
const loadDeviceDataDetails = async (): Promise<void> => {
  dataLoading.value = true;

  try {
    console.log('加载设备数据详情:', currentDevice.value.device_code);

    // 调用新的API接口获取设备完整数据
    const response = await getDeviceFullData(currentDevice.value.device_code);

    console.log('设备完整数据响应:', response);
    console.log('传感器数据检查:', response?.sensor_data);

    if (response) {
      let processedData: any[] = [];

      // 根据设备类型和数据类型处理数据
      if (currentDevice.value.device_type === '摄像机') {
        if (dataType.value === 'image') {
          // 处理图片数据
          if (response.images && Array.isArray(response.images)) {
            processedData = response.images.map((img: any) => ({
              id: img.id || Date.now() + Math.random(),
              url: img.url,
              thumbnail: img.thumbnail || img.url,
              time: img.time || new Date().toLocaleString()
            }));
          } else if (response.image_url) {
            processedData = [{
              id: Date.now(),
              url: response.image_url,
              thumbnail: response.thumbnail_url || response.image_url,
              time: response.time || new Date().toLocaleString()
            }];
          }
        } else if (dataType.value === 'video') {
          // 处理视频数据，优先展示 video_streams
          console.log('处理视频数据, response.video_streams:', response.video_streams);
          if (response.video_streams && Array.isArray(response.video_streams)) {
            console.log('video_streams 数组长度:', response.video_streams.length);
            console.log('video_streams 第一项:', response.video_streams[0]);
            processedData = response.video_streams.map((video: any, idx: number) => {
              // 处理视频URL，解决CORS问题
              let videoUrl = video.stream_url;
              if (videoUrl && videoUrl.includes('cropagent-1302037000.cos.ap-chengdu.myqcloud.com')) {
                // 将腾讯云COS URL转换为代理URL
                videoUrl = videoUrl.replace(
                  'https://cropagent-1302037000.cos.ap-chengdu.myqcloud.com',
                  '/video-proxy'
                );
              }

              return {
                id: video.device_id ? video.device_id + '_' + idx : Date.now() + Math.random(),
                url: videoUrl,
                originalUrl: video.stream_url, // 保留原始URL用于调试
                time: video.time || '',
                // 可扩展更多字段
              };
            });
            console.log('处理后的视频数据:', processedData);
          } else if (response.videos && Array.isArray(response.videos)) {
            console.log('使用 response.videos 数据');
            processedData = response.videos.map((video: any) => {
              // 处理视频URL，解决CORS问题
              let videoUrl = video.url;
              if (videoUrl && videoUrl.includes('cropagent-1302037000.cos.ap-chengdu.myqcloud.com')) {
                videoUrl = videoUrl.replace(
                  'https://cropagent-1302037000.cos.ap-chengdu.myqcloud.com',
                  '/video-proxy'
                );
              }

              return {
                id: video.id || Date.now() + Math.random(),
                url: videoUrl,
                originalUrl: video.url,
                thumbnail: video.thumbnail || '',
                time: video.time || new Date().toLocaleString()
              };
            });
          } else {
            console.log('没有找到视频数据, response:', response);
          }
        }
      } else if (currentDevice.value.device_type === '气象') {
        // 处理气象数据
        if (response.weather_data && Array.isArray(response.weather_data)) {
          processedData = response.weather_data.map((data: any) => ({
            ...data,
            time: data.time || new Date().toLocaleString()
          }));
        }
      } else if (currentDevice.value.device_type === '提灌机') {
        // 处理提灌机数据
        if (response.pump_data && Array.isArray(response.pump_data)) {
          processedData = response.pump_data.map((data: any) => ({
            ...data,
            time: data.time || new Date().toLocaleString()
          }));
        }
      }

      deviceData.value = processedData;
      dataTotalCount.value = processedData.length;

      // 如果是摄像机视频数据，缓存到allVideoData用于日期筛选
      if (currentDevice.value.device_type === '摄像机' && dataType.value === 'video') {
        allVideoData.value = processedData;
        console.log('缓存视频数据用于日期筛选，总数:', processedData.length);
      }

      // 处理传感器数据
      if (response.sensor_data && Array.isArray(response.sensor_data)) {
        console.log('开始处理传感器数据，数量:', response.sensor_data.length);
        console.log('传感器数据样例:', response.sensor_data[0]);

        // 处理每条传感器数据记录，每条都要展示
        const processedSensorData = response.sensor_data.map((sensorItem: any) => {
          // 创建传感器数据记录
          const sensorRecord = {
            time: sensorItem.storage_time || new Date().toLocaleString(),
            airTemperature: 0,
            airHumidity: 0,
            windSpeed: 0,
            windScale: 0,
            windDirection: 0,
            windAngle: 0,
            soilMoisture: 0,
            soilTemperature: 0,
            ec: 0,
            ph: 0,
            nitrogen: 0,
            phosphorus: 0,
            potassium: 0,
            ammoniumNitrogen: 0,
            nitrateNitrogen: 0
          };

          // 获取所有传感器数据对象，不区分传感器类型
          const allSensorData = [
            sensorItem.fast_atmosphere || {},
            sensorItem.fast_soil || {},
            sensorItem.slow_atmosphere || {},
            sensorItem.slow_soil || {}
          ];

          // 从所有传感器数据中查找对应字段，优先使用非空值
          allSensorData.forEach(sensorData => {
            sensorRecord.airTemperature = sensorRecord.airTemperature || sensorData.environment_temperature || 0;
            sensorRecord.airHumidity = sensorRecord.airHumidity || sensorData.relative_humidity || sensorData.air_humidity || 0;
            sensorRecord.windSpeed = sensorRecord.windSpeed || sensorData.wind_speed || 0;
            sensorRecord.windScale = sensorRecord.windScale || sensorData.wind_scale || 0;
            sensorRecord.windDirection = sensorRecord.windDirection || sensorData.wind_direction || 0;
            sensorRecord.windAngle = sensorRecord.windAngle || sensorData.wind_angle || 0;
            sensorRecord.soilMoisture = sensorRecord.soilMoisture || sensorData.soil_moisture || 0;
            sensorRecord.soilTemperature = sensorRecord.soilTemperature || sensorData.soil_temperature || 0;
            sensorRecord.ec = sensorRecord.ec || sensorData.EC || 0;
            sensorRecord.ph = sensorRecord.ph || sensorData.PH || 0;
            sensorRecord.nitrogen = sensorRecord.nitrogen || sensorData.nitrogen_content || 0;
            sensorRecord.phosphorus = sensorRecord.phosphorus || sensorData.phosphorus_content || 0;
            sensorRecord.potassium = sensorRecord.potassium || sensorData.potassium_content || 0;
            sensorRecord.ammoniumNitrogen = sensorRecord.ammoniumNitrogen || sensorData.ammonium_nitrogen || 0;
            sensorRecord.nitrateNitrogen = sensorRecord.nitrateNitrogen || sensorData.nitrate_nitrogen || 0;
          });

          return sensorRecord;
        });

        console.log('处理后的传感器数据:', processedSensorData);

        // 缓存所有传感器数据用于分页和筛选
        allSensorData.value = processedSensorData;
        sensorTotalCount.value = processedSensorData.length;

        // 应用分页逻辑
        applySensorPagination();

        // 更新图表显示
        // 确保在图表视图模式下立即更新图表
        nextTick(() => {
          updateSensorSingleChart();
        });

        console.log('传感器数据处理完成，总数:', processedSensorData.length);
        console.log('当前页显示数据:', sensorData.value);
      } else {
        console.log('没有传感器数据或数据格式不正确');
        console.log('response.sensor_data:', response.sensor_data);
        sensorData.value = [];
        sensorTotalCount.value = 0;
      }

      // 根据设备类型判断是否有数据
      let hasData = false;
      if (currentDevice.value.device_type === '传感器' || currentDevice.value.device_type === '传感器集群') {
        hasData = allSensorData.value.length > 0;
      } else {
        hasData = processedData.length > 0;
      }

      if (!hasData) {
        ElMessage.info('暂无数据记录');
      }
    } else {
      deviceData.value = [];
      dataTotalCount.value = 0;
      sensorData.value = [];
      sensorTotalCount.value = 0;
      ElMessage.info('暂无数据记录');
    }
  } catch (error) {
    console.error('加载设备数据失败:', error);
    deviceData.value = [];
    dataTotalCount.value = 0;
    sensorData.value = [];
    sensorTotalCount.value = 0;
    ElMessage.info('暂无数据记录');
  } finally {
    dataLoading.value = false;
  }
};

// 更新天气图表
const updateWeatherSingleChart = () => {
  if (!weatherSingleChartRef.value) return;

  // 如果图表已经存在，销毁它
  if (weatherSingleChart) {
    weatherSingleChart.dispose();
  }

  // 初始化新图表
  weatherSingleChart = echarts.init(weatherSingleChartRef.value);

  // 准备数据
  const timeData = deviceData.value.map((item: ApiDeviceData) => item.time);
  const metricData = deviceData.value.map((item: ApiDeviceData) => {
    if (isWeatherData(item)) {
      return item[selectedWeatherMetric.value as keyof WeatherDeviceData] as number;
    }
    return 0;
  });

  // 设置图表选项
  const option = {
    title: {
      text: '气象数据趋势',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: timeData
    },
    yAxis: {
      type: 'value',
      name: getWeatherMetricUnit()
    },
    series: [{
      data: metricData,
      type: 'line',
      smooth: true
    }]
  };

  // 应用配置
  weatherSingleChart.setOption(option);
}

// 获取天气指标单位
const getWeatherMetricUnit = () => {
  switch (selectedWeatherMetric.value) {
    case 'temperature': return '温度(°C)';
    case 'humidity': return '湿度(%)';
    case 'pressure': return '气压(hPa)';
    case 'windSpeed': return '风速(m/s)';
    case 'rainfall': return '降雨量(mm)';
    case 'illumination': return '光照(lux)';
    default: return '';
  }
}

// 更新提灌机图表
const updatePumpSingleChart = () => {
  if (!pumpSingleChartRef.value) return;

  // 如果图表已经存在，销毁它
  if (pumpSingleChart) {
    pumpSingleChart.dispose();
  }

  // 初始化新图表
  pumpSingleChart = echarts.init(pumpSingleChartRef.value);

  // 准备数据
  const timeData = deviceData.value.map((item: ApiDeviceData) => item.time);
  const metricData = deviceData.value.map((item: ApiDeviceData) => {
    if (isPumpData(item)) {
      return item[selectedPumpMetric.value as keyof PumpDeviceData] as number;
    }
    return 0;
  });

  // 设置图表选项
  const option = {
    title: {
      text: '提灌机数据趋势',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis'
    },
    xAxis: {
      type: 'category',
      data: timeData
    },
    yAxis: {
      type: 'value',
      name: getPumpMetricUnit()
    },
    series: [{
      data: metricData,
      type: 'line',
      smooth: true
    }]
  };

  // 应用配置
  pumpSingleChart.setOption(option);
}

// 获取提灌机指标单位
const getPumpMetricUnit = () => {
  switch (selectedPumpMetric.value) {
    case 'waterFlow': return '流量(m³/h)';
    case 'pressure': return '压力(MPa)';
    case 'power': return '功率(kW)';
    case 'pumpSpeed': return '转速(rpm)';
    case 'current': return '电流(A)';
    default: return '';
  }
}

// 更新传感器图表
const updateSensorSingleChart = () => {
  if (!sensorSingleChartRef.value) {
    console.error('图表容器引用不存在');
    return;
  }

  // 如果图表已经存在，销毁它
  if (sensorSingleChart) {
    sensorSingleChart.dispose();
    sensorSingleChart = null;
  }

  // 确保容器有合适的尺寸
  const container = sensorSingleChartRef.value;
  if (container.offsetWidth === 0 || container.offsetHeight === 0) {
    console.warn('图表容器尺寸为0，尝试设置默认尺寸');
    container.style.width = '100%';
    container.style.height = '400px';
    container.style.minWidth = '300px';
    container.style.minHeight = '400px';
  }

  // 初始化新图表
  nextTick(() => {
    try {
      sensorSingleChart = echarts.init(container);
      console.log('图表初始化成功，容器尺寸:', container.offsetWidth, 'x', container.offsetHeight);
    } catch (e) {
      console.error('图表初始化失败:', e);
    }
  });

  // 准备数据 - 使用最近三页的数据并按时间排序，最新的时间在最右边
  const pageSize = sensorPageSize.value;
  const recentDataCount = pageSize * 3; // 最近三页的数据量

  // 从所有数据中获取最近的数据（按时间排序后取最新的三页数据）
  const allSortedData = [...allSensorData.value].sort((a, b) => {
    const timeA = new Date(a.time).getTime();
    const timeB = new Date(b.time).getTime();
    return timeA - timeB; // 升序排列，最早的在左边，最新的在右边
  });

  // 取最近三页的数据
  const sortedData = allSortedData.slice(-recentDataCount);

  const timeData = sortedData.map((item: SensorData) => item.time);
  const metricData = sortedData.map((item: SensorData) => {
    const value = item[selectedSensorMetric.value as keyof SensorData];
    return typeof value === 'number' ? value : 0;
  });

  // 设置图表选项
  const option = {
    title: {
      text: '传感器数据趋势',
      left: 'center'
    },
    tooltip: {
      trigger: 'axis'
    },
    grid: {
      top: 60,
      right: 40,
      bottom: 60,
      left: 60,
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: timeData,
      axisLabel: {
        rotate: 30,
        margin: 15
      }
    },
    yAxis: {
      type: 'value',
      name: getSensorMetricUnit(),
      nameLocation: 'middle',
      nameGap: 40
    },
    series: [{
      data: metricData,
      type: 'line',
      smooth: true,
      lineStyle: {
        width: 2
      },
      symbolSize: 6
    }]
  };

  // 在nextTick中应用配置
  nextTick(() => {
    if (sensorSingleChart) {
      try {
        sensorSingleChart.setOption(option);
        console.log('图表配置已应用');

        // 添加窗口大小变化时自动调整图表大小的事件监听
        window.addEventListener('resize', () => {
          if (sensorSingleChart) {
            sensorSingleChart.resize();
          }
        });
      } catch (e) {
        console.error('应用图表配置失败:', e);
      }
    }
  });
}

// 获取传感器指标单位
const getSensorMetricUnit = () => {
  switch (selectedSensorMetric.value) {
    case 'airTemperature': return '空气温度(°C)';
    case 'airHumidity': return '空气湿度(%)';
    case 'windSpeed': return '风速(m/s)';
    case 'soilMoisture': return '土壤湿度(%)';
    case 'soilTemperature': return '土壤温度(°C)';
    case 'ec': return '电导率(μS/cm)';
    case 'ph': return '酸碱度(pH)';
    case 'nitrogen': return '氮含量(mg/kg)';
    case 'phosphorus': return '磷含量(mg/kg)';
    case 'potassium': return '钾含量(mg/kg)';
    default: return '';
  }
}

const updateAreaDevices = () => {
  // 按园区分组处理数据
  const devicesByArea = new Map();

  // 先检查设备是否有areaId
  deviceList.value.forEach(device => {
    const areaId = device.areaId || (areaStore.areaList.length > 0 ? areaStore.areaList[0].id : '1');

    if (!devicesByArea.has(areaId)) {
      devicesByArea.set(areaId, []);
    }
    devicesByArea.get(areaId).push(device);
  });

  // 更新显示数据
  const areasWithDevices = Array.from(devicesByArea.entries()).map(([areaId, devices]) => ({
    id: areaId,
    name: getAreaName(Number(areaId)) || '未知园区',
    devices
  }));

  console.log('按园区分组的设备:', areasWithDevices);
}

// 重置表单
const resetForm = () => {
  form.device_id = ''
  form.device_name = ''
  form.device_code = ''
  form.device_type = ''
  form.areaId = undefined
  form.plotId = ''
  form.operation_status = '正常'
  form.last_collection_info = ''
}

// 更新设备统计信息
const updateDeviceStats = async (): Promise<void> => {
  try {
    console.log('正在获取设备统计数据...')
    // 从设备列表API获取数据
    const devices = await getDeviceList()
    console.log('设备列表响应:', devices)
    console.log('设备状态字段检查:', devices.map(d => ({ name: d.device_name, operation_status: d.operation_status, status: d.status })))

    // 计算统计数据
    const total = devices.length
    const normal = devices.filter(device => (device.operation_status || device.status) === '正常').length
    const abnormal = devices.filter(device => {
      const status = device.operation_status || device.status
      return status === '异常' || status === '离线'
    }).length

    // 更新API接口返回的数据
    deviceStats.value = {
      total,
      normal,
      abnormal
    }

    // 同时更新前端使用的数据格式
    deviceStatsData.value = {
      totalCount: total,
      onlineCount: normal,
      offlineCount: abnormal,
      faultCount: 0, // 可以根据需要计算
      typeDistribution: {}, // 需要单独获取或计算
      groupDistribution: {} // 需要单独获取或计算
    }
  } catch (error) {
    console.error('获取设备统计信息失败:', error)
    ElMessage.error('获取设备统计信息失败')
  }
}

// 加载设备统计数据
const loadDeviceStatistics = async () => {
  try {
    // 从设备列表API获取数据
    const devices = await getDeviceList()
    console.log('设备列表响应:', devices)

    // 计算统计数据
    const total = devices.length
    const normal = devices.filter(device => (device.operation_status || device.status) === '正常').length
    const abnormal = devices.filter(device => {
      const status = device.operation_status || device.status
      return status === '异常' || status === '离线'
    }).length

    // 更新API接口返回的数据
    deviceStats.value = {
      total,
      normal,
      abnormal
    }

    // 同时更新前端使用的统计数据
    deviceStatsData.value = {
      totalCount: total,
      onlineCount: normal,
      offlineCount: 0,
      faultCount: abnormal,
      typeDistribution: {},
      groupDistribution: {}
    }
  } catch (error) {
    console.error('加载设备统计数据失败:', error)
  }
}

// 获取设备位置文本
const getLocationText = (location: string): string => {
  // 这里可以根据实际需求实现位置文本的获取逻辑
  return location || '未知位置'
}

// 获取园区名称 - 根据地块ID查找园区名称
const findOrchardName = (plotId?: number | string): string => {
  if (!plotId) return '未知园区';

  // 遍历园区和地块查找
  for (const area of areaStore.areaList) {
    for (const plot of area.plots) {
      if (plot.id === plotId) {
        return area.name;
      }
    }
  }

  return '未知园区';
};

// 根据地块编号查找地块ID
const findPlotIdByCode = (plotCode: string): string | undefined => {
  if (!plotCode) return undefined;

  // 遍历园区和地块查找
  for (const area of areaStore.areaList) {
    for (const plot of area.plots) {
      if (plot.code === plotCode) {
        return plot.id;
      }
    }
  }

  return undefined;
};

// 初始化数据函数
const initData = async () => {
  try {
    // 加载园区数据
    const areasResponse = await getAreas();
    console.log('园区API响应:', areasResponse);

    if (areasResponse && areasResponse.list) {
      areasFromApi.value = areasResponse.list;
      console.log('从API获取的园区数据:', areasFromApi.value);

      // 确保园区数据正确加载
      if (areasFromApi.value.length === 0) {
        console.warn('API返回的园区列表为空');
        ElMessage.warning('未能获取园区数据，请稍后重试');
      }
    } else {
      console.warn('未能获取园区数据');
      ElMessage.warning('未能获取园区数据，请稍后重试');
      areasFromApi.value = [];
    }

    // 加载设备数据
    await loadDeviceData();
  } catch (error) {
    console.error('初始化数据失败:', error);
    ElMessage.error('加载数据失败');
  }
};

// 获取设备类型列表
const loadDeviceTypes = async () => {
  try {
    const response = await getDeviceTypes()
    if (Array.isArray(response) && response.length > 0) {
      deviceTypeOptions.value = response
    }
  } catch (error) {
    console.error('获取设备类型失败:', error)
    // 使用默认值，不显示错误信息给用户
  }
}

// 添加onBeforeUnmount钩子清理引用
onBeforeUnmount(() => {
  areaTableRefs.value = [];
  selectedDevices.value = [];
})

// 添加地块列表状态
const plotList = ref<PlotType[]>([])
const loadingPlots = ref(false)

// 添加地块映射
const plotMap = ref<Map<number | string, string>>(new Map())

// 加载所有地块信息
const loadPlotList = async () => {
  try {
    // 获取所有园区的地块信息
    const areas = areaOptions.value;
    const allPlots: PlotType[] = [];

    // 遍历每个园区获取地块信息
    for (const area of areas) {
      if (area.id) {
        try {
          const plots = await getAreaPlots(area.id);
          if (Array.isArray(plots)) {
            allPlots.push(...plots);
          }
        } catch (error) {
          console.error(`获取园区 ${area.name} 的地块信息失败:`, error);
        }
      }
    }

    // 更新地块列表和映射
    if (allPlots.length > 0) {
      plotList.value = allPlots;
      allPlots.forEach((plot: PlotType) => {
        if (plot.plot_id !== undefined && plot.plot_name) {
          plotMap.value.set(plot.plot_id, plot.plot_name);
        }
      });
    }

    console.log('地块映射加载成功:', plotMap.value);
  } catch (error) {
    console.error('加载地块列表失败:', error);
    ElMessage.error('加载地块信息失败');
  }
};

// 获取地块名称
const getPlotName = (plotId: number | string) => {
  const plot = plotList.value.find(p => p.plot_id === plotId);
  return plot ? plot.plot_name : plotId;
}

// 监听viewMode变化，当切换到图表视图时自动更新图表
watch(viewMode, (newValue) => {
  if (newValue === 'chart' && currentDevice.value && currentDevice.value.device_type === '传感器') {
    // 当切换到图表视图时，自动更新传感器图表
    nextTick(() => {
      updateSensorSingleChart();
    });
  }
});

// 在组件挂载时加载各种数据
onMounted(async () => {
  console.log('设备管理页面已加载，正在初始化数据...')
  areaTableRefs.value = []; // 初始化表格引用数组

  // 并行加载设备类型和地块信息
  await Promise.all([
    loadDeviceTypes(), // 获取设备类型列表
    loadPlotList()  // 加载地块信息
  ])

  await loadDeviceData()  // 再加载设备列表
  await updateDeviceStats() // 更新设备统计数据
  initData() // 初始化其他数据
})

// 修改加载设备数据的方法
const loadDeviceData = async (): Promise<void> => {
  loading.value = true
  try {
    // 构建查询参数
    const params: any = {};

    if (searchForm.value.areaId) {
      params.orchard_id = searchForm.value.areaId;
    }

    if (searchForm.value.plotId) {
      params.plot_id = searchForm.value.plotId;
    }

    if (searchForm.value.deviceCode) {
      params.device_code = searchForm.value.deviceCode.trim();
    }

    if (searchForm.value.type) {
      params.device_type = searchForm.value.type;
    }

    console.log('加载设备数据，请求参数:', JSON.stringify(params, null, 2));

    // 调用API获取设备列表
    const response = await getDeviceList(params);
    console.log('获取到的设备列表:', response);

    if (Array.isArray(response)) {
      // 处理API返回的设备列表
      deviceList.value = response.map(device => ({
        ...device,
        device_id: device.device_id,
        device_name: device.device_name || '未命名设备',
        device_code: device.device_code || '',
        device_type: device.device_type || '未知',
        orchard_name: device.orchard_name || '未知园区',
        plot_id: device.plot_id,
        status: device.operation_status || '正常'
      }));

      // 重新加载地块信息
      await loadPlotList();

      console.log('处理后的设备列表:', deviceList.value);
      total.value = deviceList.value.length;

      // 如果没有找到匹配的设备，显示提示信息
      if (deviceList.value.length === 0) {
        let message = '未找到匹配的设备';
        if (searchForm.value.deviceCode) {
          message += `，设备编号: ${searchForm.value.deviceCode}`;
        }
        if (searchForm.value.type) {
          message += `，设备类型: ${searchForm.value.type}`;
        }
        ElMessage.info(message);
      }
    } else {
      console.warn('API返回的不是数组格式:', response);
      deviceList.value = [];
      total.value = 0;
      ElMessage.warning('获取设备列表失败：返回数据格式错误');
    }
  } catch (error: any) {
    console.error('加载设备数据失败:', error);
    ElMessage.error('加载设备数据失败');
    deviceList.value = [];
    total.value = 0;
  } finally {
    loading.value = false;
  }
};

// 添加图片预览处理函数
const handlePreviewImage = (item: any) => {
  if (item.url || item.thumbnail) {
    const image = new Image();
    image.src = item.url || item.thumbnail;
    image.onload = () => {
      // 图片加载成功，可以预览
      const previewSrcList = [item.url || item.thumbnail];
    };
    image.onerror = () => {
      // 静默处理错误，不显示提示
      return false;
    };
  }
};

// 添加图片错误处理函数
const handleImageError = (e: Event) => {
  // 阻止默认错误行为
  e.preventDefault();
  // 静默处理错误，不显示提示
  return false;
};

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

// 传感器数据格式化函数
const formatSensorValue = (value: any): string => {
  // 为null的数据直接为空
  if (value === null || value === undefined || value === '') {
    return '';
  }

  // 如果是数字，保留2位小数
  if (typeof value === 'number') {
    return value.toFixed(2);
  }

  // 其他情况直接返回字符串
  return String(value);
}

// 传感器数据分页处理函数
const handleSensorSizeChange = (val: number) => {
  sensorPageSize.value = val;
  sensorCurrentPage.value = 1;
  applySensorPagination();
}

const handleSensorCurrentChange = (val: number) => {
  sensorCurrentPage.value = val;
  applySensorPagination();
  // 分页变化时更新图表
  updateSensorSingleChart();
}

// 应用传感器数据分页
const applySensorPagination = () => {
  const start = (sensorCurrentPage.value - 1) * sensorPageSize.value;
  const end = start + sensorPageSize.value;
  sensorData.value = allSensorData.value.slice(start, end);
  console.log('分页应用完成:', {
    currentPage: sensorCurrentPage.value,
    pageSize: sensorPageSize.value,
    total: sensorTotalCount.value,
    start,
    end,
    displayCount: sensorData.value.length
  });
}

// 数据采集分页处理函数
const handleDataSizeChange = (val: number) => {
  dataPageSize.value = val;
  dataCurrentPage.value = 1;
  loadDeviceDataDetails();
}

const handleDataCurrentChange = (val: number) => {
  dataCurrentPage.value = val;
  loadDeviceDataDetails();
}

// 处理视频错误（按弹窗生命周期去重，同一批只提示一次）
let hasWarnedVideoError = false
const handleVideoError = (item: any, e: Event) => {
  console.error('视频加载失败:', item.url, e)

  const video = e.target as HTMLVideoElement
  if (video) {
    video.pause()
  }

  if (hasWarnedVideoError) return
  hasWarnedVideoError = true

  const errorCode = video?.error?.code
  let errorMessage = '视频加载失败'

  // 根据错误码判断问题类型
  switch (errorCode) {
    case MediaError.MEDIA_ERR_DECODE:
      errorMessage = '当前浏览器不支持HEVC编码，建议使用Chrome浏览器'
      break
    case MediaError.MEDIA_ERR_NETWORK:
      errorMessage = '网络错误，请检查网络连接'
      break
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      errorMessage = '视频格式不支持，建议使用Chrome浏览器'
      break
    default:
      errorMessage = '视频播放错误，建议使用Chrome浏览器'
  }

  ElMessage.warning(errorMessage)
}

// 下载视频
const downloadVideo = async (item: any) => {
  try {
    console.log('开始下载视频:', item.url);

    // 创建一个临时的a标签来触发下载
    const link = document.createElement('a');
    link.href = item.url;

    // 从URL中提取文件名
    const urlParts = item.url.split('/');
    const filename = urlParts[urlParts.length - 1] || `video_${Date.now()}.mp4`;
    link.download = filename;

    // 添加到DOM并触发点击
    document.body.appendChild(link);
    link.click();

    // 清理
    document.body.removeChild(link);

    ElMessage.success('视频下载已开始');
  } catch (error) {
    console.error('下载视频失败:', error);
    ElMessage.error('视频下载失败，请稍后重试');
  }
}

// 获取显示URL
const getDisplayUrl = (url: string): string => {
  if (!url) return '';

  // 删除 /video-proxy/haikang_video/ 前缀
  return url.replace('/video-proxy/haikang_video/', '');
}

// 控制传感器集群设备
const handleControl = async (row: ExtendedDevice) => {
  console.log('控制传感器集群设备:', row.device_name);
  currentControlDevice.value = row;
  controlDialogVisible.value = true;

  // 加载设备的当前硬件采集频率设置
  await loadHardwareSettings(row.device_code);
}

// 加载硬件采集频率设置
const loadHardwareSettings = async (device_code: string) => {
  try {
    console.log('正在加载硬件设置，设备编号:', device_code);

    const response = await getLatestHardwareSettings(device_code);
    console.log('硬件设置API响应:', response);

    if (response) {
      // API直接返回设置数据，不是嵌套在hardware_settings中

      // 将API返回的设置填充到表单中（单位固定为分钟，范围1-1440）
      controlForm.wind_speed = Math.min(Math.max(response.wind_speed || 5, 1), 1440);
      controlForm.wind_scale = Math.min(Math.max(response.wind_scale || 5, 1), 1440);
      controlForm.wind_direction = Math.min(Math.max(response.wind_direction || 5, 1), 1440);
      controlForm.wind_angle = Math.min(Math.max(response.wind_angle || 5, 1), 1440);
      controlForm.relative_humidity = Math.min(Math.max(response.relative_humidity || 5, 1), 1440);
      controlForm.environment_temperature = Math.min(Math.max(response.environment_temperature || 5, 1), 1440);
      controlForm.soil_moisture = Math.min(Math.max(response.soil_moisture || 5, 1), 1440);
      controlForm.soil_temperature = Math.min(Math.max(response.soil_temperature || 5, 1), 1440);
      controlForm.ec = Math.min(Math.max(response.ec || 5, 1), 1440);
      controlForm.ph = Math.min(Math.max(response.ph || 5, 1), 1440);
      controlForm.nitrogen_content = Math.min(Math.max(response.nitrogen_content || 5, 1), 1440);
      controlForm.phosphorus_content = Math.min(Math.max(response.phosphorus_content || 5, 1), 1440);
      controlForm.potassium_content = Math.min(Math.max(response.potassium_content || 5, 1), 1440);
      controlForm.ammonium_nitrogen = Math.min(Math.max(response.ammonium_nitrogen || 5, 1), 1440);
      controlForm.nitrate_nitrogen = Math.min(Math.max(response.nitrate_nitrogen || 5, 1), 1440);

      console.log('硬件设置加载完成:', controlForm);
    } else {
      console.log('未找到硬件设置，使用默认值');
    }
  } catch (error) {
    console.error('加载硬件设置失败:', error);
    // 如果加载失败，使用默认值（表单已经有默认值了）
    console.log('使用默认设置值');
  }
}

// 编辑设备
// 传感器列表相关变量
const sensorListVisible = ref(false)
const sensorListLoading = ref(false)
const sensorListData = ref<any[]>([])
const currentSensorDevice = ref<ExtendedDevice | null>(null)

const handleViewSensors = (row: ExtendedDevice) => {
  console.log('查看传感器数据:', row.device_name);
  currentSensorDevice.value = row;
  sensorListVisible.value = true;
  loadSensorList();
}

// 加载传感器列表数据
const loadSensorList = async () => {
  if (!currentSensorDevice.value) return;

  sensorListLoading.value = true;
  try {
    console.log('正在获取传感器列表，设备编号:', currentSensorDevice.value.device_code);

    // 调用API获取传感器列表
    const response = await getSensorsByCluster(currentSensorDevice.value.device_code);
    console.log('传感器列表API响应:', response);

    if (Array.isArray(response)) {
      sensorListData.value = response.map(device => ({
        sensor_name: device.device_name || '未命名传感器',
        sensor_code: device.device_code || '',
        status: device.operation_status || device.status || '未知'
      }));


      console.log('传感器列表加载完成:', sensorListData.value);
    } else {
      console.warn('API返回的不是数组格式:', response);
      sensorListData.value = [];
      ElMessage.warning('获取传感器列表失败：返回数据格式错误');
    }
  } catch (error) {
    console.error('加载传感器列表失败:', error);
    ElMessage.error('加载传感器列表失败');
    sensorListData.value = [];
  } finally {
    sensorListLoading.value = false;
  }
}





// 硬件采集频率设置表单
const controlForm = reactive({
  wind_speed: 10,
  wind_scale: 10,
  wind_direction: 10,
  wind_angle: 10,
  relative_humidity: 10,
  environment_temperature: 10,
  soil_moisture: 10,
  soil_temperature: 10,
  ec: 10,
  ph: 10,
  nitrogen_content: 10,
  phosphorus_content: 10,
  potassium_content: 10,
  ammonium_nitrogen: 10,
  nitrate_nitrogen: 10,
})

// 硬件采集频率设置规则
const controlRules = {
  wind_speed: [
    { required: true, message: '请输入风速采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  wind_scale: [
    { required: true, message: '请输入风级采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  wind_direction: [
    { required: true, message: '请输入风向采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  wind_angle: [
    { required: true, message: '请输入风角采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  relative_humidity: [
    { required: true, message: '请输入相对湿度采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  environment_temperature: [
    { required: true, message: '请输入环境温度采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  soil_moisture: [
    { required: true, message: '请输入土壤湿度采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  soil_temperature: [
    { required: true, message: '请输入土壤温度采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  ec: [
    { required: true, message: '请输入电导率采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  ph: [
    { required: true, message: '请输入酸碱度采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  nitrogen_content: [
    { required: true, message: '请输入氮含量采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  phosphorus_content: [
    { required: true, message: '请输入磷含量采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  potassium_content: [
    { required: true, message: '请输入钾含量采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  ammonium_nitrogen: [
    { required: true, message: '请输入铵态氮采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
  nitrate_nitrogen: [
    { required: true, message: '请输入硝态氮采集频率', trigger: 'blur' },
    { type: 'number', min: 1, max: 1440, message: '采集频率必须在1-1440分钟之间', trigger: 'blur' }
  ],
}

// 保存硬件采集频率设置
const handleSaveControlSettings = async () => {
  try {
    // 先进行表单验证
    if (!controlFormRef.value) {
      ElMessage.error('表单验证失败');
      return;
    }

    await controlFormRef.value.validate();

    // 获取用户信息
    const userInfo = userStore.userInfo;
    if (!userInfo || !userInfo.phone) {
      ElMessage.error('无法获取用户信息，请重新登录');
      return;
    }

    // 获取当前设备编号
    const deviceCode = currentControlDevice.value?.device_code;
    if (!deviceCode) {
      ElMessage.error('无法获取设备编号');
      return;
    }

    // 准备API请求数据
    const hardware_settings: HardwareControlCreate = {
      device_code: deviceCode,
      wind_speed: controlForm.wind_speed,
      wind_scale: controlForm.wind_scale,
      wind_direction: controlForm.wind_direction,
      wind_angle: controlForm.wind_angle,
      relative_humidity: controlForm.relative_humidity,
      environment_temperature: controlForm.environment_temperature,
      soil_moisture: controlForm.soil_moisture,
      soil_temperature: controlForm.soil_temperature,
      ec: controlForm.ec,
      ph: controlForm.ph,
      nitrogen_content: controlForm.nitrogen_content,
      phosphorus_content: controlForm.phosphorus_content,
      potassium_content: controlForm.potassium_content,
      ammonium_nitrogen: controlForm.ammonium_nitrogen,
      nitrate_nitrogen: controlForm.nitrate_nitrogen,
    };

    console.log('准备发送硬件采集频率设置:', {
      operator: userInfo.phone,
      hardware_settings,
      note: '所有频率单位均为分钟，范围1-1440'
    });

    // 调用API保存设置
    await createHardwareCollectionInterval(userInfo.phone, hardware_settings);

    ElMessage.success('硬件采集频率设置保存成功');
    controlDialogVisible.value = false;
  } catch (error: any) {
    console.error('保存硬件采集频率设置失败:', error);

    // 如果是表单验证失败
    if (error.message && error.message.includes('validate')) {
      ElMessage.error('请检查输入值，采集频率必须在1-1440分钟之间');
    } else {
      ElMessage.error('保存设置失败，请稍后重试');
    }
  }
}

// 硬件采集频率设置对话框
const controlDialogVisible = ref(false)
const controlFormRef = ref()
const currentControlDevice = ref<ExtendedDevice | null>(null)
</script>

<style scoped>
.device-container {
  padding: 20px;
}

/* 搜索区域样式 */
.search-area {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

/* 操作按钮区域样式 */
.operation-area {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

/* 表格区域样式 */
:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: none;
  margin-bottom: 20px;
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

/* 标签样式统一 */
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

/* 按钮样式统一 */
:deep(.el-button--link) {
  padding: 6px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

:deep(.el-button--link:hover) {
  background: rgba(0, 133, 90, 0.1);
  transform: translateY(-1px);
}

/* 分页区域样式 */
.pagination-area {
  margin-top: 20px;
  background: #fff;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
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

/* 对话框样式 */
:deep(.el-dialog) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.el-dialog__header) {
  padding: 15px 20px;
  margin: 0;
}

:deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 500;
  color: #333;
}

:deep(.el-dialog__headerbtn) {
  top: 15px;
  right: 20px;
}

:deep(.el-dialog__body) {
  padding-top: 15px;
}

:deep(.el-dialog__footer) {
  text-align: right;
  padding: 10px 20px 20px;
}

:deep(.el-dialog__footer .el-button) {
  padding: 9px 20px;
  min-width: 80px;
}

/* 表单样式 */
:deep(.el-form-item__label) {
  font-weight: 500;
}

:deep(.el-select) {
  width: 100%;
}

:deep(.el-textarea__inner) {
  font-family: inherit;
  line-height: 1.5;
}

.form-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 5px;
  line-height: 1.4;
}

:deep(.el-select-dropdown__item) {
  display: flex;
  align-items: center;
  justify-content: flex-start;
}

/* 确保表单项之间有合适的间距 */
:deep(.el-form-item) {
  margin-bottom: 22px;
}

/* 表单项标题的样式 */
:deep(.el-form-item__label) {
  color: #333;
}

/* 加载状态样式 */
:deep(.el-loading-mask) {
  background-color: rgba(255, 255, 255, 0.9);
}

:deep(.el-loading-spinner .path) {
  stroke: #00855a;
}

/* 选择框样式 */
:deep(.el-select-dropdown__item.selected) {
  color: #00855a;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: #f0f9eb;
}

/* 优化表格样式 */
:deep(.el-table) {
  --el-table-header-bg-color: #f8f9fa;
  --el-table-row-hover-bg-color: #f0f9eb;
  --el-table-border-color: #ebeef5;
}

:deep(.el-table__header) th {
  font-weight: 600;
  color: #606266;
  height: 50px;
  background-color: var(--el-table-header-bg-color);
}

:deep(.el-table__row) {
  height: 50px;
}

/* 优化状态标签样式 */
.status-tag {
  padding: 0 12px;
  height: 24px;
  line-height: 24px;
  border-radius: 12px;
}

:deep(.el-tag--success) {
  --el-tag-bg-color: #e7f6e7;
  --el-tag-border-color: #67c23a;
  --el-tag-text-color: #67c23a;
}

:deep(.el-tag--danger) {
  --el-tag-bg-color: #fef0f0;
  --el-tag-border-color: #f56c6c;
  --el-tag-text-color: #f56c6c;
}

/* 优化按钮样式 */
:deep(.el-button--link) {
  height: 32px;
  padding: 0 12px;
  border-radius: 16px;
  transition: all 0.3s ease;
}

:deep(.el-button--link:hover) {
  background: rgba(0, 133, 90, 0.1);
  transform: translateY(-1px);
}

/* 优化分页样式 */
.pagination-area {
  padding: 16px 24px;
  background: #fff;
  border-radius: 8px;
  box-shadow: none;
}

:deep(.el-pagination) {
  --el-pagination-button-color: #606266;
  --el-pagination-hover-color: #00855a;
}

:deep(.el-pagination .el-select .el-input) {
  margin: 0 8px;
}

:deep(.el-input.is-disabled .el-input__wrapper) {
  background-color: #f5f7fa;
}

/* 园区列表样式 */
.area-list {
  margin-bottom: 20px;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.area-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.area-info {
  display: flex;
  gap: 12px;
  margin-right: 20px;
}

.device-count {
  min-width: 80px;
  text-align: center;
  border-radius: 12px;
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

/* 优化表格在折叠面板中的样式 */
:deep(.el-table) {
  margin-top: 12px;
}

/* 优化搜索区域的表单项间距 */
:deep(.el-form--inline .el-form-item) {
  margin-right: 20px;
}

:deep(.el-form--inline .el-form-item:last-child) {
  margin-right: 0;
}

/* 数据查看对话框样式优化 */
:deep(.data-dialog) {
  max-height: calc(100vh - 60px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

:deep(.data-dialog .el-dialog__header) {
  padding: 10px 14px;
  flex-shrink: 0;
}

:deep(.data-dialog .el-dialog__title) {
  font-size: 15px;
  font-weight: 500;
}

:deep(.data-dialog .el-dialog__headerbtn) {
  top: 10px;
  right: 14px;
}

:deep(.data-dialog .el-dialog__body) {
  flex: 1;
  overflow-y: hidden;
  padding: 20px;
  max-height: calc(100vh - 160px);
}

.data-view {
  min-height: 800px;
  max-height: calc(100vh - 150px);
  overflow-y: hidden;
}

.data-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}

.date-range {
  display: flex;
  gap: 10px;
  align-items: center;
}

.chart-view {
  display: flex;
  flex-direction: column;
  gap: 20px;
  /* 让图表视图高度自适应，不固定高度 */
}

.chart-container {
  width: 100%;
  height: 380px;
  border: 1px solid #eee;
  border-radius: 4px;
}

.data-chart {
  width: 100%;
  height: 100%;
}

.chart-legend {
  padding: 10px;
  background: #f9f9f9;
  border-radius: 4px;
}

.legend-items {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 20px;
}

:deep(.el-checkbox-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}

/* 新增的媒体网格样式 */
.media-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 20px;
}

.media-item {
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  transition: transform 0.3s;
}

.media-item:hover {
  transform: translateY(-5px);
  box-shadow: 0 3px 8px rgba(0, 0, 0, 0.15);
}

.media-image {
  height: 160px;
  width: 100%;
  object-fit: cover;
}

.media-content {
  position: relative;
  cursor: pointer;
  overflow: hidden;
}

.media-hover {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.3s;
}

.media-content:hover .media-hover {
  opacity: 1;
}

.media-hover .el-icon {
  font-size: 24px;
  color: #fff;
}

.video-thumbnail {
  width: 100%;
  height: 140px;
  background-size: cover;
  background-position: center;
  position: relative;
}

.play-icon {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
}

.play-icon .el-icon {
  font-size: 24px;
  color: #fff;
}

.media-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #f8f9fa;
  font-size: 13px;
}

.media-time {
  color: #606266;
}

/* 视频播放对话框样式 */
.video-player {
  width: 100%;
  background: #000;
  border-radius: 4px;
  overflow: hidden;
}

.video-player video {
  width: 100%;
  aspect-ratio: 16/9;
}

.video-info {
  margin-top: 12px;
  color: #606266;
  font-size: 13px;
}

.image-placeholder {
  width: 100%;
  height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #909399;
  gap: 8px;
}

.image-placeholder .el-icon {
  font-size: 24px;
}

/* 指标选择器样式 */
.metric-selector {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}

.selector-label {
  margin-right: 10px;
  font-size: 14px;
  color: #606266;
}

.metric-selector :deep(.el-select) {
  width: 200px;
}

/* 图表样式优化 */
.chart-container {
  height: 420px;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  padding: 20px;
  background: #fff;
}

/* 表格视图样式优化 */
.table-view {
  width: 100%;
  max-height: 400px;
  overflow: auto;
}

.table-view .el-table {
  width: 100% !important;
}

:deep(.el-table__body) td {
  padding: 8px 0;
}

:deep(.el-table__row) {
  height: 46px;
}

:deep(.el-table__empty-block) {
  width: 100% !important;
}

:deep(.el-table th.el-table__cell) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 500;
  padding: 10px 0;
}

.image-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #909399;
}

.image-loading .el-icon {
  margin-right: 8px;
}

/* 传感器数据样式 */
.sensor-data-section {
  margin-top: 24px;
  padding-top: 20px;
  border-top: 1px solid #e4e7ed;
  min-height: 650px;
  overflow: hidden;
}

.sensor-table-view {
  min-height: 600px;
  height: 600px;
  overflow: hidden;
}

.sensor-table-view .el-table {
  font-size: 14px;
}

.sensor-table-view .el-table th {
  font-size: 14px;
  font-weight: 600;
}

.sensor-table-view .el-table td {
  font-size: 13px;
}

.chart-view {
  min-height: 600px;
  height: 600px;
}

.chart-container {
  height: 550px;
  min-height: 400px;
  margin-top: 20px;
  position: relative;
  overflow: hidden;
}

.chart-container .data-chart {
  height: 100%;
  width: 100%;
  min-height: 400px;
  min-width: 300px;
}

.sensor-data-section .section-title {
  margin-bottom: 16px;
}

.sensor-data-section .section-title h3 {
  font-size: 16px;
  font-weight: 500;
  color: #333;
  margin: 0;
  display: flex;
  align-items: center;
}

.sensor-data-section .section-title h3::before {
  content: '';
  width: 4px;
  height: 16px;
  background: #409eff;
  margin-right: 8px;
  border-radius: 2px;
}

.sensor-table-view {
  width: 100%;
  max-height: 400px;
  overflow: auto;
  margin-bottom: 16px;
}

.sensor-table-view .el-table {
  width: 100% !important;
  min-width: 1500px;
  /* 确保传感器表格有足够的宽度 */
}

.sensor-table-view :deep(.el-table__body) td {
  padding: 8px 0;
  font-size: 13px;
}

.sensor-table-view :deep(.el-table__row) {
  height: 46px;
}

.sensor-table-view :deep(.el-table th.el-table__cell) {
  background-color: #f5f7fa;
  color: #606266;
  font-weight: 500;
  padding: 10px 0;
  font-size: 13px;
}

.sensor-table-view :deep(.el-table__cell) {
  text-align: center;
}

/* 传感器数据值样式 */
.sensor-table-view :deep(.el-table__body td) {
  color: #333;
}

.sensor-table-view :deep(.el-table__body td:first-child) {
  color: #606266;
  /* 时间列使用较淡的颜色 */
}

.empty-video {
  display: flex;
  justify-content: center;
  align-items: center;
  height: 200px;
  border: 1px dashed #ccc;
  border-radius: 8px;
  margin-top: 20px;
}

.empty-video .el-empty {
  margin: 0;
}

.video-container {
  position: relative;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.video-container video {
  width: 100%;
  height: 200px;
  object-fit: cover;
}

.video-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px;
  background: #f9f9f9;
}

.video-url {
  font-size: 11px;
  color: #999;
  word-break: break-all;
  margin-top: 4px;
  padding: 4px;
  background: #f5f5f5;
  border-radius: 4px;
}

.media-info {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.video-time {
  font-size: 14px;
  font-weight: 500;
  color: #333;
}

.video-url {
  font-size: 11px;
  color: #999;
  word-break: break-all;
  padding: 4px;
  background: #f5f5f5;
  border-radius: 4px;
}

.download-btn {
  width: 100%;
  margin-top: 4px;
}

/* 硬件采集频率设置对话框样式 */
.control-form {
  padding: 12px;
}

.control-form :deep(.el-form-item) {
  margin-bottom: 8px;
}

.control-form :deep(.el-form-item__label) {
  font-size: 13px;
  padding-bottom: 2px;
}

.control-form :deep(.el-input) {
  --el-input-height: 32px;
}

.control-form :deep(.el-select) {
  --el-select-input-height: 32px;
}

.form-section {
  margin-bottom: 12px;
}

.section-title {
  font-size: 14px;
  font-weight: bold;
  margin-bottom: 6px;
  color: #333;
  padding: 4px 0;
  border-bottom: 1px solid #f0f0f0;
}

.form-row {
  display: flex;
  gap: 16px;
  margin-bottom: 6px;
}

.form-item-half {
  flex: 1;
}

.input-with-select {
  display: flex;
  gap: 6px;
}

.input-with-select .el-input {
  flex: 1;
}

.unit-select {
  width: 70px;
  flex-shrink: 0;
}

.dialog-footer {
  text-align: right;
  padding-top: 8px;
}

/* 传感器列表对话框样式 */
.sensor-list-dialog :deep(.el-dialog__body) {
  padding: 20px;
}
</style>
