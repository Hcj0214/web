// 屏幕适配 mixin 函数

// * 默认缩放值
const scale = {
    width: '1',
    height: '1',
  }
  
  // * 设计稿尺寸（px）
  const baseWidth = 1920
  const baseHeight = 1080
  
  // * 需保持的比例（默认1.77778）
  const baseProportion = parseFloat((baseWidth / baseHeight).toFixed(5))
  
  // * 设备类型判断
  const isMobile = () => {
    return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)
  }
  
  // * 获取设备方向
  const getOrientation = () => {
    return window.innerWidth > window.innerHeight ? 'landscape' : 'portrait'
  }
  
  export default {
    data() {
      return {
        // * 定时函数
        drawTiming: null,
        // * 设备信息
        deviceInfo: {
          isMobile: isMobile(),
          orientation: getOrientation(),
          dpr: window.devicePixelRatio || 1
        }
      }
    },
    mounted () {
      // 初始化
      this.initResize()
      
      // 监听屏幕旋转
      window.addEventListener('orientationchange', this.handleOrientationChange)
      
      // 监听窗口大小变化
      window.addEventListener('resize', this.handleResize)
    },
    beforeDestroy () {
      // 移除事件监听
      window.removeEventListener('orientationchange', this.handleOrientationChange)
      window.removeEventListener('resize', this.handleResize)
      clearTimeout(this.drawTiming)
    },
    methods: {
      initResize() {
        this.deviceInfo.orientation = getOrientation()
        this.calcRate()
      },
      handleOrientationChange() {
        this.deviceInfo.orientation = getOrientation()
        // 等待方向变化完成后再计算
        setTimeout(() => {
          this.calcRate()
        }, 300)
      },
      handleResize() {
        clearTimeout(this.drawTiming)
        this.drawTiming = setTimeout(() => {
          this.calcRate()
        }, 200)
      },
      calcRate () {
        //拿到整个页面元素
        const appRef = this.$refs["appRef"]
        //如果没有值就结束
        if (!appRef) return 
        // 当前宽高比
        const currentRate = parseFloat((window.innerWidth / window.innerHeight).toFixed(5))
        //判断：如果有值代表页面变化了
        if (appRef) {
          // 移动设备特殊处理
          if (this.deviceInfo.isMobile) {
            // 横屏模式
            if (this.deviceInfo.orientation === 'landscape') {
              scale.width = (window.innerHeight * baseProportion / baseWidth).toFixed(5)
              scale.height = (window.innerHeight / baseHeight).toFixed(5)
            } 
            // 竖屏模式
            else {
              scale.width = (window.innerWidth / baseWidth).toFixed(5)
              scale.height = (window.innerWidth / baseProportion / baseHeight).toFixed(5)
            }
          } 
          // 桌面设备
          else {
            if (currentRate > baseProportion) {
              scale.width = ((window.innerHeight * baseProportion) / baseWidth).toFixed(5)
              scale.height = (window.innerHeight / baseHeight).toFixed(5)
            } else {
              scale.height = ((window.innerWidth / baseProportion) / baseHeight).toFixed(5)
              scale.width = (window.innerWidth / baseWidth).toFixed(5)
            }
          }
          //整个页面的元素样式，缩放宽高用当前同比例放大的宽高
          appRef.style.transform = `scale(${scale.width}, ${scale.height}) translate(-50%, -50%)`
          
          // 高分屏优化
          if (this.deviceInfo.dpr > 1) {
            appRef.style.transformOrigin = 'center center'
            appRef.style.backfaceVisibility = 'hidden'
          }
        }
      },
    },
  }
  