import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  // 从 src 目录加载 .env.*（项目历史遗留文件放在 src 下）
  envDir: path.resolve(__dirname, 'src'),
  plugins: [vue()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  server: {
    port: 3000,
    open: true,
    proxy: {
      '/api': {
        // target: 'https://10.9.21.243:7826',
        target: 'http://1.13.18.75:7826',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      },
      // 海康IoT平台API代理
      '/hik-api': {
        target: 'https://10.9.21.243:7826/hik-api',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/hik-api/, '')
      },
      // 海康加密服务代理
      '/hik-encrypt': {
        target: 'https://10.9.21.243:7826',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/hik-encrypt/, '')
      },
      // 腾讯云COS视频代理，解决CORS问题
      '/video-proxy': {
        target: 'https://cropagent-1302037000.cos.ap-chengdu.myqcloud.com',
        changeOrigin: true,
        secure: true,
        rewrite: (path) => path.replace(/^\/video-proxy/, ''),
        configure: (proxy, options) => {
          proxy.on('proxyRes', (proxyRes, req, res) => {
            // 添加CORS头部
            proxyRes.headers['Access-Control-Allow-Origin'] = '*'
            proxyRes.headers['Access-Control-Allow-Methods'] = 'GET,HEAD,OPTIONS'
            proxyRes.headers['Access-Control-Allow-Headers'] = 'Range'
          })
        }
      }
    }
  },
  optimizeDeps: {
    // 开发时 解决这些commonjs包转成esm包
    include: [
      "@jiaminghi/c-render",
      "@jiaminghi/c-render/lib/plugin/util",
      "@jiaminghi/charts/lib/util/index",
      "@jiaminghi/charts/lib/util",
      "@jiaminghi/charts/lib/extend/index",
      "@jiaminghi/charts",
      "@jiaminghi/color",
    ],
  },
  clearScreen: false,
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        visualization: path.resolve(__dirname, 'visualization.html')
      }
    },
    commonjsOptions: {
      include: [
        /node_modules/, // 必须包含
      ],
    },
    assetsInlineLimit: 0, // 禁用资源内联
    copyPublicDir: true, // 确保复制public目录
  },
  publicDir: 'public',
  assetsInclude: ['**/*.gltf', '**/*.glb', '**/*.json'] // 确保这些文件类型被正确处理
}) 
