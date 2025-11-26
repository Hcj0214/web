import * as THREE from 'three'

// 创建网格点函数
export const meshPoint = () => {
  const pointsGroup = new THREE.Group()

  // 创建点的几何体
  const geometry = new THREE.SphereGeometry(0.03, 8, 8)  // 小点
  const material = new THREE.MeshBasicMaterial({
    color: 0x33ffcc,  // 改为蓝绿色
    transparent: true,
    opacity: 0.3      // 较低的不透明度
  })

  // 在网格的交叉点上创建点
  const gridSize = 30
  const divisions = 40
  const step = gridSize / divisions

  for (let i = -gridSize/2; i <= gridSize/2; i += step) {
    for (let j = -gridSize/2; j <= gridSize/2; j += step) {
      // 创建基础点
      const point = new THREE.Mesh(geometry, material.clone())
      point.position.set(i, j, -1)
      point.userData = {
        originalZ: point.position.z,
        phase: Math.random() * Math.PI * 2
      }
      pointsGroup.add(point)
    }
  }

  // 添加动画更新函数
  pointsGroup.userData.update = (time) => {
    pointsGroup.children.forEach((point) => {
      // 轻微的上下浮动动画
      point.position.z = point.userData.originalZ + Math.sin(time * 1.5 + point.userData.phase) * 0.02
      
      // 轻微的透明度变化
      point.material.opacity = 0.3 + Math.sin(time * 1.5 + point.userData.phase) * 0.1
    })
  }

  pointsGroup.position.set(0, 0, 0)

  return pointsGroup
} 