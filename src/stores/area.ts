import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAreaStore = defineStore('area', () => {
  // 修改设备列表的模拟数据，删除温湿度传感器相关数据
  const mockDevices = [
    {
      id: 1,
      name: '1号摄像机',
      code: 'CAM001',
      type: '摄像机',
      status: '正常',
      createTime: '2024-01-15 10:00:00'
    },
    {
      id: 2,
      name: '气象站01',
      code: 'WS001',
      type: '气象',
      status: '正常',
      createTime: '2024-01-15 10:00:00'
    },
    {
      id: 3,
      name: '提灌机01',
      code: 'PUMP001',
      type: '提灌机',
      status: '正常',
      createTime: '2024-01-15 10:00:00'
    }
  ]

  // 修改园区的模拟数据，确保只包含这三种设备
  const mockAreas = [
    {
      id: 1,
      name: '示范园区',
      plots: [
        {
          id: 1,
          name: '1号地块',
          code: 'A001',
          area: 1000,
          createTime: '2024-01-15 10:00:00',
          devices: [
            {
              id: 1,
              name: '1号摄像机',
              code: 'CAM001',
              type: '摄像机',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            },
            {
              id: 2,
              name: '气象站01',
              code: 'WS001',
              type: '气象',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            }
          ]
        },
        {
          id: 2,
          name: '2号地块',
          code: 'A002',
          area: 1500,
          createTime: '2024-01-15 10:00:00',
          devices: [
            {
              id: 3,
              name: '提灌机01',
              code: 'PUMP001',
              type: '提灌机',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            }
          ]
        }
      ]
    }
  ]

  // 园区列表
  const areaList = ref([
    { 
      id: 1, 
      name: '一号果园', 
      description: '主要种植苹果、梨', 
      plots: [
        {
          id: 1,
          code: 'dk001',
          name: '一号地块',
          area: 15.5,
          location: '106.667187,26.958782',
          contact: '张经理',
          phone: '13812345678',
          address: '贵阳市修文县久长镇宅家井一号地块',
          createTime: '2024-01-15 10:10:05',
          images: [],
          devices: [
            {
              id: 2,
              name: '果园球机一',
              code: '104a6e0efd584676a7c34777bcbe6934',
              type: '摄像机',
              status: '正常',
              createTime: '2024-01-01 09:15:23'
            }
          ]
        },
        {
          id: 4,
          code: 'dk004',
          name: '苹果示范区',
          area: 12.3,
          location: '106.667245,26.958890',
          contact: '张经理',
          phone: '13812345678',
          address: '贵阳市修文县久长镇宅家井一号果园东区',
          createTime: '2024-01-16 09:30:15',
          images: [],
          devices: [
            {
              id: 7,
              name: '气象站1号',
              code: 'QX001',
              type: '气象',
              status: '异常',
              createTime: '2024-01-16 09:35:22'
            }
          ]
        },
        {
          id: 5,
          code: 'dk005',
          name: '梨示范区',
          area: 18.6,
          location: '106.667356,26.958923',
          contact: '张经理',
          phone: '13812345678',
          address: '贵阳市修文县久长镇宅家井一号果园西区',
          createTime: '2024-01-16 14:20:33',
          images: [],
          devices: [
            {
              id: 8,
              name: '提灌机1号',
              code: 'TG001',
              type: '提灌机',
              status: '正常',
              createTime: '2024-01-16 14:25:45'
            }
          ]
        }
      ]
    },
    { 
      id: 2, 
      name: '二号果园', 
      description: '主要种植柑橘、柚子', 
      plots: [
        {
          id: 2,
          code: 'dk002',
          name: '二号地块',
          area: 12.8,
          location: '106.668234,26.959123',
          contact: '李经理',
          phone: '13987654321',
          address: '贵阳市修文县久长镇宅家井二号地块',
          createTime: '2024-01-11 10:42:18',
          images: [],
          devices: [
            {
              id: 3,
              name: '提灌机01',
              code: 'PUMP001',
              type: '提灌机',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            }
          ]
        },
        {
          id: 6,
          code: 'dk006',
          name: '柑橘示范区',
          area: 16.7,
          location: '106.668345,26.959234',
          contact: '李经理',
          phone: '13987654321',
          address: '贵阳市修文县久长镇宅家井二号果园南区',
          createTime: '2024-01-17 08:40:12',
          images: [],
          devices: [
            {
              id: 9,
              name: '气象站2号',
              code: 'QX002',
              type: '气象',
              status: '正常',
              createTime: '2024-01-17 08:45:30'
            }
          ]
        },
        {
          id: 7,
          code: 'dk007',
          name: '柚子示范区',
          area: 14.2,
          location: '106.668456,26.959345',
          contact: '李经理',
          phone: '13987654321',
          address: '贵阳市修文县久长镇宅家井二号果园北区',
          createTime: '2024-01-17 15:10:25',
          images: [],
          devices: [
            {
              id: 10,
              name: '提灌机2号',
              code: 'TG002',
              type: '提灌机',
              status: '正常',
              createTime: '2024-01-17 15:15:40'
            }
          ]
        }
      ]
    },
    { 
      id: 3, 
      name: '三号果园', 
      description: '主要种植葡萄、猕猴桃', 
      plots: [
        {
          id: 3,
          code: 'dk003',
          name: '三号地块',
          area: 18.2,
          location: '106.669876,26.957654',
          contact: '王经理',
          phone: '13765432198',
          address: '贵阳市修文县久长镇宅家井三号地块',
          createTime: '2024-01-05 14:20:43',
          images: [],
          devices: [
            {
              id: 5,
              name: '1号摄像机',
              code: 'CAM001',
              type: '摄像机',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            },
            {
              id: 6,
              name: '气象站01',
              code: 'WS001',
              type: '气象',
              status: '正常',
              createTime: '2024-01-15 10:00:00'
            }
          ]
        },
        {
          id: 8,
          code: 'dk008',
          name: '葡萄示范区',
          area: 13.9,
          location: '106.669987,26.957765',
          contact: '王经理',
          phone: '13765432198',
          address: '贵阳市修文县久长镇宅家井三号果园东区',
          createTime: '2024-01-18 09:20:15',
          images: [],
          devices: [
            {
              id: 11,
              name: '气象站3号',
              code: 'QX003',
              type: '气象',
              status: '正常',
              createTime: '2024-01-18 09:25:33'
            }
          ]
        },
        {
          id: 9,
          code: 'dk009',
          name: '猕猴桃示范区',
          area: 15.8,
          location: '106.670098,26.957876',
          contact: '王经理',
          phone: '13765432198',
          address: '贵阳市修文县久长镇宅家井三号果园西区',
          createTime: '2024-01-18 14:30:45',
          images: [],
          devices: [
            {
              id: 12,
              name: '提灌机3号',
              code: 'TG003',
              type: '提灌机',
              status: '正常',
              createTime: '2024-01-18 14:35:55'
            }
          ]
        }
      ]
    }
  ])

  // 添加园区
  const addArea = (area: any) => {
    console.log('执行addArea，参数:', area)
    try {
      // 检查园区名称是否重复
      const isNameDuplicate = areaList.value.some(a => {
        const isDuplicate = a.name === area.name
        if (isDuplicate) {
          console.log(`发现重复名称: ${a.name} === ${area.name}`)
        }
        return isDuplicate
      })
      
      if (isNameDuplicate) {
        console.error('园区名称重复错误:', area.name)
        throw new Error('园区名称已存在，请使用其他名称')
      }
      
      const newArea = {
        ...area,
        id: Date.now(),
        plots: []
      }
      areaList.value.push(newArea)
      console.log('添加园区成功:', newArea)
    } catch (error) {
      console.error('添加园区失败:', error)
      throw error // 确保错误被正确传播
    }
  }

  // 更新园区
  const updateArea = (area: any) => {
    console.log('执行updateArea，参数:', area)
    try {
      // 确保ID为数字类型
      const areaId = typeof area.id === 'string' ? parseInt(area.id) : area.id
      
      // 检查园区名称是否与其他园区重复
      const isNameDuplicate = areaList.value.some(a => {
        // 转换ID为相同类型进行比较
        const currentId = typeof a.id === 'string' ? parseInt(a.id) : a.id
        const isDuplicate = a.name === area.name && currentId !== areaId
        
        if (isDuplicate) {
          console.log(`发现重复名称: ${a.name} === ${area.name}，ID不同: ${a.id}(${typeof a.id}) !== ${area.id}(${typeof area.id})`)
        }
        return isDuplicate
      })
      
      if (isNameDuplicate) {
        console.error('园区名称重复错误:', area.name)
        throw new Error('园区名称已存在，请使用其他名称')
      }
      
      // 使用一致的ID类型进行查找
      const index = areaList.value.findIndex(a => {
        const currentId = typeof a.id === 'string' ? parseInt(a.id) : a.id
        return currentId === areaId
      })
      
      if (index !== -1) {
        // 保留原始对象的数据结构，只更新提供的字段
        areaList.value[index] = { 
          ...areaList.value[index], 
          name: area.name,
          description: area.description
        }
        console.log('更新园区成功:', areaList.value[index])
      } else {
        console.error('未找到要更新的园区:', area.id)
        throw new Error('未找到要更新的园区')
      }
    } catch (error) {
      console.error('更新园区失败:', error)
      throw error // 确保错误被正确传播
    }
  }

  // 删除园区
  const deleteArea = (areaId: number) => {
    areaList.value = areaList.value.filter(a => a.id !== areaId)
  }

  // 添加地块
  const addPlot = (areaId: number, plot: any) => {
    const area = areaList.value.find(a => a.id === areaId)
    if (area) {
      const newPlot = {
        ...plot,
        id: Date.now(),
        devices: []
      }
      area.plots.push(newPlot)
    }
  }

  // 更新地块
  const updatePlot = (areaId: number, plot: any) => {
    const area = areaList.value.find(a => a.id === areaId)
    if (area) {
      const index = area.plots.findIndex(p => p.id === plot.id)
      if (index !== -1) {
        area.plots[index] = { ...area.plots[index], ...plot }
      }
    }
  }

  // 删除地块
  const deletePlot = (areaId: number, plotId: number) => {
    const area = areaList.value.find(a => a.id === areaId)
    if (area) {
      area.plots = area.plots.filter(p => p.id !== plotId)
    }
  }

  // 获取所有设备
  const getAllDevices = () => {
    return areaList.value.reduce((devices: any[], area) => {
      area.plots.forEach(plot => {
        devices.push(...plot.devices.map(device => ({
          ...device,
          plotCode: plot.code,
          areaId: area.id
        })))
      })
      return devices
    }, [])
  }

  return {
    areaList,
    addArea,
    updateArea,
    deleteArea,
    addPlot,
    updatePlot,
    deletePlot,
    getAllDevices
  }
}) 