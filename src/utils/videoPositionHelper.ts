// 海康视频框位置调整辅助工具
import { adjustVideoToMapArea, startVideoPositionMonitor } from '@/utils/hikVisionSDK'

/**
 * 在智慧大屏中显示海康视频并调整到地图区域
 * 使用示例：
 * 
 * import { showVideoInMapArea, stopVideoPositionMonitoring } from '@/utils/videoPositionHelper'
 * 
 * // 显示视频并调整位置
 * const cleanup = await showVideoInMapArea()
 * 
 * // 停止监听窗口变化（组件卸载时调用）
 * cleanup()
 */

let positionMonitorCleanup: (() => void) | null = null

/**
 * 在地图区域显示海康视频
 * @returns 返回清理函数，用于停止位置监听
 */
export const showVideoInMapArea = async (): Promise<(() => void) | null> => {
  try {
    console.log('开始调整海康视频框到地图区域位置...')
    
    // 1. 首次调整视频框位置到地图区域
    const success = await adjustVideoToMapArea()
    if (!success) {
      console.error('初始位置调整失败')
      return null
    }
    
    console.log('海康视频框位置调整成功')
    
    // 2. 启动位置监听，当窗口大小变化时自动重新调整
    positionMonitorCleanup = startVideoPositionMonitor()
    console.log('海康视频框位置监听已启动')
    
    // 3. 返回清理函数
    return () => {
      if (positionMonitorCleanup) {
        positionMonitorCleanup()
        positionMonitorCleanup = null
        console.log('海康视频框位置监听已停止')
      }
    }
  } catch (error) {
    console.error('调整海康视频框位置时出错:', error)
    return null
  }
}

/**
 * 手动调整视频框位置（用于特殊情况下的手动调整）
 */
export const manualAdjustVideoPosition = async (): Promise<boolean> => {
  return await adjustVideoToMapArea()
}

/**
 * 停止视频位置监听
 */
export const stopVideoPositionMonitoring = (): void => {
  if (positionMonitorCleanup) {
    positionMonitorCleanup()
    positionMonitorCleanup = null
    console.log('海康视频框位置监听已手动停止')
  }
}

/**
 * 获取地图区域的位置信息（用于调试）
 */
export const getMapAreaInfo = (): DOMRect | null => {
  const mapContainer = document.querySelector('.map-3d') as HTMLElement
  if (!mapContainer) {
    console.error('未找到地图容器')
    return null
  }
  
  const rect = mapContainer.getBoundingClientRect()
  console.log('地图区域信息:', {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    right: rect.right,
    bottom: rect.bottom
  })
  
  return rect
} 