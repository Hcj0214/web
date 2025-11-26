import * as THREE from 'three'

// 创建外圈
export const outerCircle = () => {
  // 创建一个由多个圆环组成的组
  const group = new THREE.Group()
  
  // 创建主圆环
  const mainRing = new THREE.Mesh(
    new THREE.RingGeometry(3.5, 3.6, 64),
    new THREE.MeshBasicMaterial({
      color: 0x33ffcc,
      transparent: true,
      opacity: 0.4,
      side: THREE.DoubleSide
    })
  )
  
  // 创建装饰性的小刻度
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2
    const length = i % 5 === 0 ? 0.15 : 0.1  // 每5个刻度一个大刻度
    
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.02, length),
      new THREE.MeshBasicMaterial({
        color: 0x33ffcc,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
      })
    )
    
    mark.position.x = 3.55 * Math.cos(angle)
    mark.position.y = 3.55 * Math.sin(angle)
    mark.rotation.z = angle
    group.add(mark)
  }

  group.add(mainRing)
  group.position.z = -0.2
  
  // 添加旋转动画数据
  group.userData = {
    rotationSpeed: 0.1  // 旋转速度
  }
  
  return group
}

// 创建内圈
export const innerCircle = () => {
  const group = new THREE.Group()
  
  // 创建主圆环
  const mainRing = new THREE.Mesh(
    new THREE.RingGeometry(2.3, 2.4, 64),
    new THREE.MeshBasicMaterial({
      color: 0x33ffcc,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide
    })
  )
  
  // 创建装饰性的小刻度
  for (let i = 0; i < 40; i++) {
    const angle = (i / 40) * Math.PI * 2
    const length = i % 4 === 0 ? 0.12 : 0.08
    
    const mark = new THREE.Mesh(
      new THREE.PlaneGeometry(0.02, length),
      new THREE.MeshBasicMaterial({
        color: 0x33ffcc,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide
      })
    )
    
    mark.position.x = 2.35 * Math.cos(angle)
    mark.position.y = 2.35 * Math.sin(angle)
    mark.rotation.z = angle
    group.add(mark)
  }

  group.add(mainRing)
  group.position.z = -0.2
  
  // 添加旋转动画数据
  group.userData = {
    rotationSpeed: -0.15  // 反向旋转，速度稍快
  }
  
  return group
}

// 创建扩散波纹
export const diffuseCircle = () => {
  const group = new THREE.Group()
  
  // 创建多个波纹
  for (let i = 0; i < 3; i++) {
    const geometry = new THREE.RingGeometry(2.9, 3.0, 64)
    const material = new THREE.MeshBasicMaterial({
      color: 0x33ffcc,
      transparent: true,
      opacity: 0.2,
      side: THREE.DoubleSide
    })
    const ring = new THREE.Mesh(geometry, material)
    ring.position.z = -0.2
    ring.userData = {
      phase: (i * Math.PI * 2) / 3
    }
    group.add(ring)
  }

  // 添加动画更新函数
  group.userData.update = (time) => {
    group.children.forEach((ring, i) => {
      const scale = 1 + 0.3 * Math.sin(time + ring.userData.phase)
      ring.scale.set(scale, scale, 1)
      ring.material.opacity = 0.2 * (1 - (scale - 1) / 0.3)
    })
  }

  return group
}

// 创建渐变平面
export const gradientPlane = () => {
  const geometry = new THREE.CircleGeometry(6, 64)  // 将半径从 5 增加到 6
  
  // 创建渐变纹理
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const context = canvas.getContext('2d')
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(51, 255, 204, 0.3)')  // 改为蓝绿色
  gradient.addColorStop(1, 'rgba(51, 255, 204, 0)')    // 改为蓝绿色
  context.fillStyle = gradient
  context.fillRect(0, 0, 128, 128)

  const texture = new THREE.CanvasTexture(canvas)
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide
  })

  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.z = -0.1  // 调整到合适的位置
  return mesh
}

// 创建装饰性平面
export const planeUf = () => {
  const group = new THREE.Group()

  // 创建四个角的装饰
  for (let i = 0; i < 4; i++) {
    const angle = (i * Math.PI) / 2
    const cornerGroup = new THREE.Group()

    // 创建角落的直线装饰
    const line1 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.02),
      new THREE.MeshBasicMaterial({
        color: 0x33ffcc,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide
      })
    )
    line1.position.x = 3.8 * Math.cos(angle + Math.PI / 4)
    line1.position.y = 3.8 * Math.sin(angle + Math.PI / 4)
    line1.rotation.z = angle

    const line2 = new THREE.Mesh(
      new THREE.PlaneGeometry(0.02, 0.8),
      new THREE.MeshBasicMaterial({
        color: 0x33ffcc,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide
      })
    )
    line2.position.x = line1.position.x
    line2.position.y = line1.position.y

    // 创建角落的小方块装饰
    const box = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.1),
      new THREE.MeshBasicMaterial({
        color: 0x33ffcc,
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide
      })
    )
    box.position.x = line1.position.x + 0.4 * Math.cos(angle + Math.PI / 4)
    box.position.y = line1.position.y + 0.4 * Math.sin(angle + Math.PI / 4)

    cornerGroup.add(line1)
    cornerGroup.add(line2)
    cornerGroup.add(box)
    
    // 添加闪烁动画数据
    cornerGroup.userData = {
      phase: i * Math.PI / 2,
      baseOpacity: {
        line1: 0.4,
        line2: 0.4,
        box: 0.6
      }
    }

    group.add(cornerGroup)
  }

  group.position.z = -0.2

  // 添加动画更新函数
  group.userData.update = (time) => {
    group.children.forEach((corner, i) => {
      const opacity = Math.sin(time * 2 + corner.userData.phase) * 0.2 + 0.8
      corner.children.forEach((element, j) => {
        element.material.opacity = corner.userData.baseOpacity[['line1', 'line2', 'box'][j]] * opacity
      })
    })
  }

  return group
}

// 修改圆形装饰组合
export const circleUf = () => {
  const group = new THREE.Group()
  
  const outer = outerCircle()
  const inner = innerCircle()
  const plane = planeUf()
  const gradient = gradientPlane()  // 添加渐变平面
  
  group.add(outer)
  group.add(inner)
  group.add(diffuseCircle())
  group.add(gradient)  // 添加渐变平面
  group.add(plane)

  // 添加组的动画更新函数
  group.userData.update = (time) => {
    // 更新扩散波纹的动画
    const diffuse = group.children[2]
    if (diffuse.userData.update) {
      diffuse.userData.update(time)
    }
    
    // 更新圆环旋转
    outer.rotation.z += outer.userData.rotationSpeed * 0.001
    inner.rotation.z += inner.userData.rotationSpeed * 0.001

    // 更新装饰平面动画
    const plane = group.children[4]
    if (plane.userData.update) {
      plane.userData.update(time)
    }
  }

  return group
} 