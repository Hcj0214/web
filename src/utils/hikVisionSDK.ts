import { ref } from '@vue/runtime-core'
import { ElMessage } from 'element-plus'
import { getAccessToken } from '@/api/device'
import JSEncrypt from 'jsencrypt'
import * as crypto from 'crypto'

interface HikSDKInstance {
  wsClient: any
  isConnected: boolean
  isInitialized: boolean
}

interface PreviewParams {
  id: string
  type: number
  channelId: string
  deviceId: string
  name: string
  deviceSerial: string
}

// 创建一个单例来管理 SDK 实例
const hikSDK = ref<HikSDKInstance>({
  wsClient: null,
  isConnected: false,
  isInitialized: false
})

// WebSocket 消息处理函数
const handleWebSocketMessage = (event: CustomEvent) => {
  const data = event.detail;
  // console.log('实时收到消息:', data); // 注释掉此行以避免日志刷屏
  
  if (data.cmd === 'disconnect') { // 断开连接
    console.log('收到断开连接消息');
    hikSDK.value.isConnected = false;
    hikSDK.value.isInitialized = false;
  } else if (data.cmd === 'selectedCamera') { // 选中窗口对应资源
    console.log('收到摄像头选中消息:', data);
    // 可以在这里处理摄像头选中事件
  }
}

// 添加全局消息监听器
const addGlobalWebSocketListener = () => {
  if (typeof window !== 'undefined') {
    // 移除可能存在的旧监听器
    window.removeEventListener('websocket-message', handleWebSocketMessage as EventListener);
    // 添加新的监听器
    window.addEventListener('websocket-message', handleWebSocketMessage as EventListener);
    console.log('已添加全局 WebSocket 消息监听器');
  }
}

// 检查当前是否在可视化页面
const isVisualizationPage = (): boolean => {
  const currentPath = window.location.pathname;
  const currentHash = window.location.hash;
  const currentTitle = document.title;
  
  return currentPath.includes('visualization') || 
         currentHash.includes('visualization') ||
         currentTitle.includes('可视化') ||
         currentTitle.includes('大屏') ||
         currentPath.includes('visualization.html');
};

// 强制隐藏海康视频窗口
const forceHideVideo = async (): Promise<void> => {
  try {
    if (hikSDK.value.isConnected && hikSDK.value.wsClient) {
      console.log('强制隐藏海康视频窗口...');
      await hideWindow();
      console.log('海康视频窗口已强制隐藏');
    }
  } catch (error) {
    console.error('强制隐藏视频窗口失败:', error);
  }
};

// 处理页面可见性变化
const handleVisibilityChange = async () => {
  if (document.hidden || !isVisualizationPage()) {
    console.log('页面隐藏或非可视化页面，强制隐藏视频');
    await forceHideVideo();
  } else if (isVisualizationPage() && hikSDK.value.isConnected) {
    console.log('可视化页面可见，检查是否需要显示视频');
    // 这里不自动显示，只有用户点击地标时才显示
  }
};

// 处理路由变化
const handleRouteChange = async () => {
  console.log('路由变化检测，当前页面:', window.location.pathname, window.location.hash);
  
  if (!isVisualizationPage()) {
    console.log('离开可视化页面，强制隐藏并断开视频连接');
    await forceHideVideo();
    
    // 如果不在可视化页面，直接断开连接
    try {
      await disconnect();
      console.log('已断开海康连接');
    } catch (error) {
      console.error('断开连接失败:', error);
    }
  }
};

// 处理窗口焦点变化，重新绑定海康插件
const handleWindowFocus = async () => {
  // 首先检查是否在可视化页面
  if (!isVisualizationPage()) {
    console.log('非可视化页面获得焦点，强制隐藏视频');
    await forceHideVideo();
    return;
  }

  if (hikSDK.value.isConnected && hikSDK.value.wsClient) {
    console.log('可视化页面获得焦点，更新父窗口绑定并重新调整位置...');
    
    // 使用 updateParentWnd 更新父窗口绑定
    const result = await updateParentWindow();
    if (result) {
      console.log('父窗口更新成功，海康插件已跟随到新窗口');
      
      // 关键：重新调整视频窗口位置到地图区域
       try {
         console.log('重新调整海康视频窗口位置到地图区域...');
         // 添加延迟确保父窗口更新完成
         await new Promise(resolve => setTimeout(resolve, 300));
         await adjustVideoToMapArea();
         console.log('海康视频窗口位置已重新调整到地图区域');
       } catch (error) {
         console.error('重新调整视频位置失败:', error);
       }
    } else {
      console.error('父窗口更新失败');
      // 如果更新失败，尝试重新设置父窗口
      console.log('尝试重新设置父窗口...');
      const setResult = await setParentWindow();
      if (setResult) {
        console.log('重新设置父窗口成功');
        
        // 重新设置成功后也要调整位置
         try {
           console.log('重新调整海康视频窗口位置到地图区域...');
           // 添加延迟确保父窗口设置完成
           await new Promise(resolve => setTimeout(resolve, 300));
           await adjustVideoToMapArea();
           console.log('海康视频窗口位置已重新调整到地图区域');
         } catch (error) {
           console.error('重新调整视频位置失败:', error);
         }
      } else {
        console.error('重新设置父窗口也失败');
      }
    }
  }
}

// 添加窗口焦点监听器
const addWindowFocusListener = () => {
  if (typeof window !== 'undefined') {
    // 窗口获得焦点时
    window.addEventListener('focus', handleWindowFocus);
    
    // 页面可见性变化时
    window.addEventListener('visibilitychange', async () => {
      if (!document.hidden) {
        // 页面变为可见时，更新父窗口绑定并显示视频
        console.log('页面变为可见，触发父窗口更新并显示海康视频');
        handleWindowFocus();
        
        // 如果视频正在播放，确保显示视频窗口
        if (hikSDK.value.isConnected && hikSDK.value.wsClient) {
          try {
            await showWindow();
            console.log('页面可见时已显示海康视频窗口');
          } catch (error) {
            console.error('显示海康视频窗口失败:', error);
          }
        }
      } else {
        // 页面变为隐藏时，隐藏海康视频窗口
        console.log('页面变为隐藏，隐藏海康视频窗口');
        if (hikSDK.value.isConnected && hikSDK.value.wsClient) {
          try {
            await hideWindow();
            console.log('页面隐藏时已隐藏海康视频窗口');
          } catch (error) {
            console.error('隐藏海康视频窗口失败:', error);
          }
        }
      }
    });
    
    // 页面加载完成时（适用于新窗口）
    window.addEventListener('load', () => {
      console.log('页面加载完成，触发父窗口更新');
      setTimeout(handleWindowFocus, 1000); // 延迟1秒确保SDK已初始化
    });
    
    // 窗口大小变化时（可能表示移动到新窗口）
    let resizeTimer: ReturnType<typeof setTimeout>;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        console.log('窗口大小变化，可能移动到新窗口，触发父窗口更新');
        handleWindowFocus();
      }, 500);
    });
    
    console.log('已添加窗口焦点和状态变化监听器');
  }
}

// 移除全局消息监听器
const removeGlobalWebSocketListener = () => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('websocket-message', handleWebSocketMessage as EventListener);
    console.log('已移除全局 WebSocket 消息监听器');
  }
}

// 移除窗口焦点监听器
const removeWindowFocusListener = () => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('focus', handleWindowFocus);
    window.removeEventListener('visibilitychange', handleWindowFocus);
    console.log('已移除窗口焦点监听器');
  }
}

// 检查插件是否可用
const checkPlugin = () => {
  if (!(window as any).WebSocketClient) {
    console.error('videoOpenPlugin 未找到');
    return false;
  }
  console.log('videoOpenPlugin 检查通过');
  return true;
}

// RSA加密工具类
class RSAUtils {
  private static readonly RSA_ALGORITHM = 'RSA';
  private static readonly CHARSET = 'UTF-8';
  private static readonly MAX_ENCRYPT_BLOCK = 117;
  private static readonly MAX_DECRYPT_BLOCK = 128;

  private constructor() {}

  /**
   * 使用私钥加密数据
   * @param data 需要加密的数据
   * @param privateKey 私钥
   * @returns 加密后的Base64字符串
   */
  public static async encryptByPrivateKey(data: string, privateKey: string): Promise<string> {
    try {
      // 1. 获取私钥对象
      const formattedKey = `-----BEGIN PRIVATE KEY-----\n${privateKey}\n-----END PRIVATE KEY-----`;
      const encrypt = new JSEncrypt();
      encrypt.setPrivateKey(formattedKey);

      // 2. 对数据进行URL编码并转换为字节数组
      const encodedData = encodeURIComponent(data);
      const dataBytes = new TextEncoder().encode(encodedData);
      console.log('URL编码后的数据:', encodedData);

      // 3. 分块加密
      let enBytes: Uint8Array | null = null;
      for (let i = 0; i < dataBytes.length; i += this.MAX_ENCRYPT_BLOCK) {
        // 获取当前块
        const endIndex = Math.min(i + this.MAX_ENCRYPT_BLOCK, dataBytes.length);
        const subBytes = dataBytes.slice(i, endIndex);
        
        // 将字节数组转换为字符串进行加密
        const subStr = new TextDecoder().decode(subBytes);
        const encrypted = encrypt.encrypt(subStr);
        if (!encrypted) {
          throw new Error('RSA加密失败');
        }

        // 将加密后的Base64字符串转换为字节数组
        const encryptedBytes = this.base64ToBytes(encrypted);

        // 合并字节数组（模拟Java的ArrayUtils.addAll）
        if (enBytes === null) {
          enBytes = encryptedBytes;
        } else {
          const newBytes: Uint8Array = new Uint8Array(enBytes.length + encryptedBytes.length);
          newBytes.set(enBytes);
          newBytes.set(encryptedBytes, enBytes.length);
          enBytes = newBytes;
        }
      }

      if (!enBytes) {
        throw new Error('加密结果为空');
      }

      // 4. Base64编码（使用标准Base64，不做URL安全转换）
      const base64Result = btoa(String.fromCharCode.apply(null, Array.from(enBytes)));
      console.log('Base64编码后的数据:', base64Result);

      return base64Result;
    } catch (error) {
      console.error('RSA加密失败:', error);
      throw error;
    }
  }

  /**
   * 将Base64字符串转换为字节数组
   * @param base64 Base64字符串
   * @returns 字节数组
   */
  private static base64ToBytes(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }
}

// 获取 ezAccessData
const getEzAccessData = async (appAccessToken: string) => {
  try {
    const response = await fetch('/hik-api/device/v1/token/ops/get', {
      headers: {
        'App-Access-Token': appAccessToken,
        'Content-Type': 'application/json'
      }
    });
    const data = await response.json();
    // 直接将整个 json 转为字符串返回
    return JSON.stringify(data);
  } catch (error) {
    console.error('获取 ezAccessData 失败:', error);
    throw error;
  }
};

// 获取资源详情
const getResourceDetail = async (appAccessToken: string, userAccessToken: string, appkey: string, appSecret: string, deviceSerial: string = 'FY2751236') => {
  try {
    // 1. 构造请求参数（使用传入的设备序列号）
    const params = `deviceSerial=${deviceSerial}&channelNo=1`;
    console.log('原始请求参数:', params);

    // 2. 调用加密接口
    console.log('开始调用加密接口...');
    console.log('请求参数:', {
      data: params,
      phone: '17885726450'
    });

    const encryptResponse = await fetch('/hik-encrypt/haikang-info/jiami', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        data: params,
        phone: '17885726450'
      })
    });

    console.log('加密接口响应状态:', encryptResponse.status);
    console.log('加密接口响应头:', Object.fromEntries(encryptResponse.headers.entries()));

    if (!encryptResponse.ok) {
      const errorData = await encryptResponse.json().catch(() => null);
      console.error('加密接口错误响应:', errorData);
      throw new Error(`加密请求失败: ${errorData?.message || encryptResponse.statusText}`);
    }

    const encryptResult = await encryptResponse.json();
    console.log('加密接口完整响应:', encryptResult);
    console.log('加密接口响应类型:', typeof encryptResult);
    console.log('加密接口响应数据结构:', Object.keys(encryptResult));
    console.log('加密接口响应内容:', JSON.stringify(encryptResult, null, 2));

    // 获取加密后的参数（使用encrypted_data字段）
    const encryptedParams = encryptResult.encrypted_data;
    console.log('原始加密参数:', encryptedParams);

    // 对加密参数进行URL编码
    const encodedParams = encodeURIComponent(encryptedParams);
    console.log('URL编码后的参数:', encodedParams);

    // 构造querySecret参数
    const querySecret = `querySecret=${encodedParams}`;
    console.log('构造的querySecret参数:', querySecret);

    // 构造最终的URL（使用querySecret替换原有参数）
    const url = `/hik-api/device/desk/pc/resource/v1/getById?${querySecret}`;
    console.log('最终请求URL:', url);

    // 发送GET请求
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'App-Access-Token': appAccessToken,
        'User-Access-Token': userAccessToken
      }
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(`获取资源详情失败: ${errorData.msg || response.statusText}`);
    }

    const data = await response.json();
    console.log('获取到的资源数据:', data);

    // 输出getById接口原始返回内容
    console.log('getById接口原始返回:', data);

    // 返回资源数据（保持密文状态）
    return data;
  } catch (error) {
    console.error('获取资源详情失败:', error);
    throw error;
  }
};

// 重置SDK状态（切换设备时使用）
export const resetSDKState = () => {
  hikSDK.value.isInitialized = false
  hikSDK.value.isConnected = false
  console.log('SDK状态已重置，准备重新初始化')
}

// 初始化 SDK
export const initHikSDK = async (deviceSerial: string = 'FY2751236') => {
  if (hikSDK.value.isInitialized) {
    console.log('SDK已经初始化过了');
    return true;
  }

  try {
    console.log('开始初始化海康威视SDK，设备序列号:', deviceSerial);
    
    // 0. 严格验证是否在可视化大屏页面
    const isVisualizationPage = window.location.pathname.includes('visualization') || 
                               window.location.hash.includes('visualization') ||
                               document.title.includes('可视化') ||
                               document.title.includes('大屏') ||
                               window.location.pathname.includes('visualization.html');
    
    console.log('页面验证 - 是否为可视化大屏页面:', isVisualizationPage);
    console.log('当前页面路径:', window.location.pathname);
    console.log('当前页面哈希:', window.location.hash);
    console.log('当前页面标题:', document.title);
    
    if (!isVisualizationPage) {
      console.error('错误: 当前页面不是可视化大屏页面，拒绝初始化海康SDK');
      throw new Error('只能在可视化大屏页面初始化海康SDK');
    }
    
    // 检查页面是否可见
    if (document.hidden) {
      console.warn('警告: 页面当前不可见，海康SDK初始化可能有问题');
    }
    
    // 1. 添加全局WebSocket消息监听器
    addGlobalWebSocketListener();
    
    // 2. 添加窗口焦点监听器，处理窗口切换
    addWindowFocusListener();
    
    // 1. 检查插件
    if (!(window as any).WebSocketClient) {
      console.error('videoOpenPlugin 未找到');
      throw new Error('插件未找到');
    }
    console.log('videoOpenPlugin 检查通过');

    // 2. 创建通信实例
    hikSDK.value.wsClient = new (window as any).WebSocketClient();
    console.log('WebSocketClient 实例创建成功');

    // 3. 获取 access token（移到最前面）
    console.log('开始获取 access token...');
    const { appAccessToken, userAccessToken, appkey, appSecret } = await getAccessToken('17885726450');
    console.log('获取 access token 成功, appkey:', appkey, 'appSecret长度:', appSecret?.length);

    // 4. 连接服务
    console.log('开始连接服务...');
    try {
      // 如果已经连接，先断开
      if (hikSDK.value.isConnected) {
        console.log('检测到现有连接，先断开...');
        await disconnect();
        await new Promise(resolve => setTimeout(resolve, 1000));
      }

      const response = await hikSDK.value.wsClient.connect({ wsUrl: 'ws://localhost:8088' });
      console.log('连接响应:', response);
      
      if (response.code === 0 && response.message === 'connect success') {
        console.log('连接成功');
        hikSDK.value.isConnected = true;
      } else {
        throw new Error(response.message || '连接失败');
      }
    } catch (err: any) {
      if (err.code === 999) {
        throw new Error('非支持浏览器类型');
      } else if (err.code === 888) {
        throw new Error('非支持系统');
      } else if (err.code === 6) {
        console.log('检测到其他窗口连接，尝试重新连接...');
        // 强制断开所有连接
        await hikSDK.value.wsClient.disconnect();
        await new Promise(resolve => setTimeout(resolve, 2000));
        // 重试连接
        const retryResponse = await hikSDK.value.wsClient.connect({ wsUrl: 'ws://localhost:8088' });
        if (retryResponse.code === 0 && retryResponse.message === 'connect success') {
          console.log('重新连接成功');
          hikSDK.value.isConnected = true;
        } else {
          throw new Error('重新连接失败');
        }
      } else {
        throw err;
      }
    }

    // 5. 设置数据加密配置（使用从接口获取的appkey和appSecret）
    console.log('开始设置加密配置...');
    const secretResult = await setSecretConfig({
      bSecret: true,
      openAppkey: appkey,
      openAppSecret: appSecret
    });
    if (!secretResult) {
      throw new Error('设置加密配置失败');
    }
    console.log('加密配置设置成功');

    // 6. 获取 ezAccessData
    console.log('开始获取 ezAccessData...');
    const responseData = await fetch('/hik-api/device/v1/token/ops/get', {
      headers: {
        'App-Access-Token': appAccessToken,
        'User-Access-Token': userAccessToken,
        'Content-Type': 'application/json'
      }
    });
    if (!responseData.ok) {
      const error = await responseData.json();
      throw new Error(`获取 ezAccessData 失败: ${error.msg || '未知错误'}`);
    }
    const responseDataData = await responseData.json();
    // 输出getById接口原始返回内容
    console.log('getById接口原始返回:', responseDataData);

    // 直接使用完整的json作为ezAccessData，保持data密文状态
    const ezAccessData = JSON.stringify(responseDataData);
    console.log('ezAccessData内容:', ezAccessData);
    console.log('获取 ezAccessData 成功');

    // 7. 初始化插件参数
    console.log('开始初始化插件参数...');
    const initResult = await initWindowParams({
      ezAccessData,
      appAccessToken,
      userAccessToken,
      ezvizAddr: 'https://open.ys7.com',
      authAddr: 'https://auth.ys7.com',
      openAddr: 'https://open.ys7.com'
    });
    if (!initResult) {
      throw new Error('初始化插件参数失败');
    }
    console.log('插件参数初始化成功');

    // 8. 设置父窗口
    console.log('开始设置父窗口...');
    const parentResult = await setParentWindow();
    if (!parentResult) {
      throw new Error('设置父窗口失败');
    }
    console.log('父窗口设置成功');

    // 9. 设置初始窗口位置为隐藏状态（避免在左上角闪现）
    console.log('开始设置初始窗口位置为隐藏状态...');
    const geometryResult = await setWindowGeometry({
      x: -2000, // 设置到屏幕外，避免闪现
      y: -2000,
      width: 800,
      height: 600
    });
    if (!geometryResult) {
      throw new Error('设置窗口位置失败');
    }
    console.log('窗口位置设置成功，已隐藏到屏幕外，等待地标点击事件');

    // 10. 设置窗口模式
    console.log('开始设置播放窗口类型...');
    const typeResult = await setPlayWindowType('preview');
    if (!typeResult) {
      throw new Error('设置播放窗口类型失败');
    }
    console.log('播放窗口类型设置成功');

    // 获取资源详情
    console.log('使用token获取资源详情:', {
      appAccessToken,
      userAccessToken
    });
    const resourceDetail = await getResourceDetail(appAccessToken, userAccessToken, appkey, appSecret, deviceSerial);
    console.log('获取到资源详情:', resourceDetail);

    // 获取设备token
    console.log('开始获取设备token...');
    const tokenRequestData = [
      {
        "deviceSerial": deviceSerial,
        "channelNo": 1
      }
    ];

    // 将请求数据转换为字符串
    const tokenRequestStr = JSON.stringify(tokenRequestData);
    console.log('原始token请求数据:', tokenRequestStr);

    // 调用加密接口
    console.log('开始调用加密接口加密token请求数据...');
    const tokenEncryptResponse = await fetch('/hik-encrypt/haikang-info/jiami', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        data: tokenRequestStr,
        phone: '17885726450'
      })
    });

    if (!tokenEncryptResponse.ok) {
      throw new Error('token加密请求失败');
    }

    const tokenEncryptResult = await tokenEncryptResponse.json();
    const encryptedTokenData = tokenEncryptResult.encrypted_data;

    // 发送加密后的请求
    const tokenResponse = await fetch('/hik-api/device/v1/token/device/batch', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        'Accept': 'application/json',
        'App-Access-Token': appAccessToken,
        'User-Access-Token': userAccessToken
      },
      body: JSON.stringify({
        bodySecret: encryptedTokenData
      })
    });

    // 输出批量获取设备token接口原始返回内容
    const tokenResponseData = await tokenResponse.json();
    console.log('批量获取设备token接口原始返回:', tokenResponseData);

    if (!tokenResponse.ok) {
      throw new Error('获取设备token失败');
    }

    // 直接使用完整的json作为tokensData，保持data密文状态
    const tokensData = JSON.stringify(tokenResponseData);
    console.log('tokensData内容:', tokensData);
    console.log('tokensData类型:', typeof tokensData);
    console.log('tokensData长度:', tokensData.length);

    // 获取设备能力集信息
    console.log('开始获取设备能力集信息...');
    const capacityRequestData = `deviceSerial=${deviceSerial}`;
    console.log('原始能力集请求数据:', capacityRequestData);

    // 调用加密接口
    console.log('开始调用加密接口加密能力集请求数据...');
    const capacityEncryptResponse = await fetch('/hik-encrypt/haikang-info/jiami', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        data: capacityRequestData,
        phone: '17885726450'
      })
    });

    if (!capacityEncryptResponse.ok) {
      throw new Error('能力集加密请求失败');
    }

    const capacityEncryptResult = await capacityEncryptResponse.json();
    const encryptedCapacityData = capacityEncryptResult.encrypted_data;

    // 对加密数据进行URL编码
    const encodedCapacityData = encodeURIComponent(encryptedCapacityData);
    console.log('URL编码后的能力集数据:', encodedCapacityData);

    // 构造querySecret参数
    const capacityQuerySecret = `querySecret=${encodedCapacityData}`;
    console.log('构造的能力集querySecret参数:', capacityQuerySecret);

    // 构造最终的URL
    const capacityUrl = `/hik-api/device/v1/getDeviceCapacities?${capacityQuerySecret}`;
    console.log('最终能力集请求URL:', capacityUrl);

    // 发送加密后的请求
    const capacityResponse = await fetch(capacityUrl, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'App-Access-Token': appAccessToken,
        'User-Access-Token': userAccessToken
      }
    });

    // 输出能力集信息接口原始返回内容
    const capacityResponseData = await capacityResponse.json();
    console.log('能力集信息接口原始返回:', capacityResponseData);

    if (!capacityResponse.ok) {
      throw new Error('获取设备能力集失败');
    }

    // 直接使用完整的json作为capacitysData，保持data密文状态
    const capacitysData = JSON.stringify(capacityResponseData);
    console.log('capacitysData内容:', capacitysData);
    console.log('capacitysData类型:', typeof capacitysData);
    console.log('capacitysData长度:', capacitysData.length);

    // 初始化资源
    console.log('开始初始化资源...');
    const resourceResult = await initResource({
      resourcesData: JSON.stringify(resourceDetail),
      tokensData,
      capacitysData
    });

    if (!resourceResult) {
      throw new Error('初始化资源失败');
    }
    console.log('资源初始化成功');

    // 设置初始化完成状态，避免重复初始化
    hikSDK.value.isInitialized = true;
    console.log('海康SDK基础初始化完成，已准备好接收预览请求');

    return true;
  } catch (error: any) {
    console.error('海康威视SDK初始化失败:', error);
    throw error;
  }
}

// 连接到服务器
export const connectToServer = async (wsUrl: string, port?: number) => {
  // 如果已经初始化过，直接返回成功，避免重复初始化
  if (hikSDK.value.isInitialized) {
    console.log('SDK已初始化，跳过重复初始化');
    return true;
  }

  if (!hikSDK.value.wsClient) {
    await initHikSDK()
    return true // 如果需要初始化，初始化过程中已经建立了连接
  }

  // 如果已经连接且是同一个地址，不需要重新连接
  if (hikSDK.value.isConnected && wsUrl === 'ws://localhost:8088') {
    console.log('已经连接到目标服务器，无需重新连接')
    return true
  }

  try {
    // 先尝试断开现有连接
    if (hikSDK.value.isConnected) {
      console.log('检测到不同地址的连接，需要重新连接...')
      await disconnect()
      // 等待一段时间确保连接完全断开
      await new Promise(resolve => setTimeout(resolve, 1000))
    }

    console.log('正在连接到服务器:', wsUrl)
    const response = await hikSDK.value.wsClient.connect({ wsUrl })
    console.log('服务器连接响应:', response)
    
    if (response.code === 0 && response.message === 'connect success') {
      hikSDK.value.isConnected = true
      console.log('连接成功')
      return true
    }
    
    if (response.code === 6) {
      console.log('检测到其他窗口连接，尝试重新连接...')
      // 强制断开所有连接
      await hikSDK.value.wsClient.disconnect()
      await new Promise(resolve => setTimeout(resolve, 2000))
      // 重试连接
      const retryResponse = await hikSDK.value.wsClient.connect({ wsUrl })
      if (retryResponse.code === 0 && retryResponse.message === 'connect success') {
        hikSDK.value.isConnected = true
        console.log('重新连接成功')
        return true
      }
    }
    
    console.error('连接失败:', response)
    return false
  } catch (err: any) {
    console.error('连接出错:', err)
    if (err.code === 999) {
      ElMessage.error('非支持浏览器类型')
    } else if (err.code === 888) {
      ElMessage.error('非支持系统')
    } else if (err.code === 6) {
      ElMessage.error('请关闭其他视频窗口后重试')
      // 尝试断开所有连接
      await hikSDK.value.wsClient.disconnect()
    } else {
      ElMessage.error(`连接失败: ${err.message || '未知错误'}`)
    }
    return false
  }
}

// 断开连接
export const disconnect = async () => {
  if (hikSDK.value.wsClient) {
    try {
      await hikSDK.value.wsClient.disconnect();
      hikSDK.value.isConnected = false;
      hikSDK.value.isInitialized = false;  // 重置初始化状态
      
      // 移除全局WebSocket消息监听器
      removeGlobalWebSocketListener();
      
      // 移除窗口焦点监听器
      removeWindowFocusListener();
      
      console.log('连接已断开');
    } catch (error) {
      console.error('断开连接时出错:', error);
    }
  }
}

// 设置数据加密配置
export const setSecretConfig = async (config: {
  bSecret: boolean
  openAppkey: string
  openAppSecret: string
}) => {
  if (!hikSDK.value.wsClient) return false

  return new Promise((resolve) => {
    hikSDK.value.wsClient.setSecretConfigInfo(config, (response: any) => {
      console.log('setSecretConfigInfo回调:', response)
      resolve(response?.code === 0)
    })
  })
}

// 初始化窗口参数
export const initWindowParams = async (params: {
  ezAccessData: string
  appAccessToken: string
  userAccessToken: string
  ezvizAddr: string
  authAddr: string
  openAddr: string
}) => {
  if (!hikSDK.value.wsClient) return false;

  // 验证所有必需的参数
  if (!params.ezAccessData || !params.appAccessToken || !params.userAccessToken) {
    console.error('初始化窗口参数失败：缺少必需参数', params);
    return false;
  }

  return new Promise((resolve) => {
    // 直接使用原始参数打印日志
    console.log('初始化窗口参数:', params);
    
    hikSDK.value.wsClient.initWndParam(params, (response: any) => {
      console.log('initWndParam回调:', response);
      if (response?.code !== 0) {
        console.error('初始化窗口参数失败:', response?.msg || '未知错误');
      }
      resolve(response?.code === 0);
    });
  });
}

// 生成指定长度的随机字符串
function guid(length: number) {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

// 设置父窗口
export const setParentWindow = async () => {
  if (!hikSDK.value.wsClient) {
    console.error('SDK未初始化');
    return false;
  }

  try {
    // 动态生成窗口标识符，确保海康插件跟随当前活动窗口
    // 使用窗口特征 + 时间戳生成唯一标识，每次初始化都会重新绑定
    const windowId = `${window.screen.width}x${window.screen.height}_${Date.now()}`;
    const webTitle = `visualization_${windowId}`;
    
    console.log('设置父窗口为当前活动的可视化窗口');
    console.log('父窗口标识符:', webTitle);
    console.log('当前页面URL:', window.location.href);
    console.log('当前页面路径:', window.location.pathname);
    console.log('窗口尺寸:', `${window.screen.width}x${window.screen.height}`);
    console.log('窗口位置:', `${window.screenX},${window.screenY}`);
    
    // 检查是否在正确的可视化页面
    const isVisualizationPage = window.location.pathname.includes('visualization') || 
                               window.location.hash.includes('visualization') ||
                               document.title.includes('可视化') ||
                               document.title.includes('大屏');
    
    console.log('是否为可视化页面:', isVisualizationPage);
    
    if (!isVisualizationPage) {
      console.warn('警告: 当前页面可能不是可视化大屏页面，但仍将设置父窗口');
    }
    console.log('开始调用setParentWnd...');

    return new Promise((resolve) => {
      try {
        hikSDK.value.wsClient.setParentWnd({
          webTitle
        }, (response: any) => {
          console.log('setParentWnd原始回调数据:', response);
          
          if (!response) {
            console.error('setParentWnd回调数据为空');
            resolve(false);
            return;
          }

          if (response.code === 0) {
            console.log('设置父窗口成功，视频将显示在当前页面');
            resolve(true);
          } else {
            console.error('设置父窗口失败:', response.msg || '未知错误', '错误码:', response.code);
            resolve(false);
          }
        });
        console.log('setParentWnd调用已发出');
      } catch (callError) {
        console.error('调用setParentWnd时出错:', callError);
        resolve(false);
      }
    });
  } catch (error) {
    console.error('setParentWindow执行出错:', error);
    return false;
  }
}

// 更新父窗口
export const updateParentWindow = async () => {
  if (!hikSDK.value.wsClient) {
    console.error('SDK未初始化，无法更新父窗口');
    return false;
  }

  try {
    console.log('开始更新父窗口，使海康插件跟随到当前窗口...');
    console.log('当前窗口信息:');
    console.log('- 页面URL:', window.location.href);
    console.log('- 页面标题:', document.title);
    console.log('- 窗口尺寸:', `${window.innerWidth}x${window.innerHeight}`);
    console.log('- 屏幕位置:', `${window.screenX},${window.screenY}`);

  return new Promise((resolve) => {
    hikSDK.value.wsClient.updateParentWnd((response: any) => {
        console.log('updateParentWnd原始回调:', response);
        
        if (!response) {
          console.error('updateParentWnd回调数据为空');
          resolve(false);
          return;
        }

        if (response.code === 0) {
          console.log('✅ 父窗口更新成功！海康插件已跟随到当前窗口');
          resolve(true);
        } else {
          console.error('❌ 父窗口更新失败:', response.msg || '未知错误', '错误码:', response.code);
          resolve(false);
        }
      });
      console.log('updateParentWnd调用已发出');
    });
  } catch (error) {
    console.error('更新父窗口时发生异常:', error);
    return false;
  }
}

/**
 * 设置窗口位置和大小
 * @param geometry 窗口位置和大小配置
 * @param geometry.x 距离浏览器文档区左侧距离
 * @param geometry.y 距离浏览器文档区顶部距离
 * @param geometry.width 容器宽度
 * @param geometry.height 容器高度
 * @returns Promise<boolean> 设置是否成功
 */
export const setWindowGeometry = async (geometry: {
  x: number
  y: number
  width: number
  height: number
}) => {
  if (!hikSDK.value.wsClient) {
    console.error('SDK未初始化，无法设置窗口位置')
    return false
  }

  try {
    console.log('设置窗口位置和大小:', geometry)
    const data = {
      rect: {
        left: geometry.x,
        top: geometry.y,
        width: geometry.width,
        height: geometry.height
      }
    }

    return new Promise((resolve) => {
      hikSDK.value.wsClient.setWndGeometry(data, (response: any) => {
        console.log('setWndGeometry回调:', response)
        if (response?.code === 0) {
          console.log('窗口位置设置成功')
          resolve(true)
        } else {
          console.error('窗口位置设置失败:', response?.msg || '未知错误')
          resolve(false)
        }
      })
    })
  } catch (error) {
    console.error('设置窗口位置时出错:', error)
    return false
  }
}

/**
 * 获取元素的位置和大小信息
 * @param element 目标元素
 * @returns 元素的位置和大小信息
 */
export const getElementGeometry = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect()
  return {
    x: rect.left + window.scrollX,
    y: rect.top + window.scrollY,
    width: rect.width,
    height: rect.height
  }
}

// 显示窗口
export const showWindow = async () => {
  if (!hikSDK.value.wsClient) return false

  return new Promise((resolve) => {
    hikSDK.value.wsClient.showWnd({}, (response: any) => {
      console.log('showWnd回调:', response)
      resolve(response?.code === 0)
    })
  })
}

// 隐藏窗口
export const hideWindow = async () => {
  if (!hikSDK.value.wsClient) return false

  return new Promise((resolve) => {
    hikSDK.value.wsClient.hideWnd({}, (response: any) => {
      console.log('hideWnd回调:', response)
      resolve(response?.code === 0)
    })
  })
}

// 设置播放窗口类型
export const setPlayWindowType = async (mode: 'preview' | 'playback') => {
  if (!hikSDK.value.wsClient) return false

  return new Promise((resolve) => {
    hikSDK.value.wsClient.setPlayWindowType({
      windowMode: mode
    }, (response: any) => {
      console.log('setPlayWindowType回调:', response)
      resolve(response?.code === 0)
    })
  })
}

// 初始化资源
export const initResource = async (data: {
  resourcesData: string
  tokensData: string
  capacitysData: string
}) => {
  if (!hikSDK.value.wsClient) return false

  // 打印initResource参数
  console.log('调用initResource参数:', JSON.stringify(data, null, 2));

  return new Promise((resolve) => {
    hikSDK.value.wsClient.initResource(data, (response: any) => {
      console.log('initResource回调:', response)
      resolve(response?.code === 0)
    })
  })
}

// 开启实时预览
export const startPreview = async (params: {
  type: 0 | 1;  // 0-资源id，1-设备序列号+通道号
  deviceSerial?: string;  // 设备序列号（type为1时使用）
  channelNo?: number;    // 通道号（type为1时使用）
  id?: string;          // 资源id（type为0时使用）
}): Promise<boolean> => {
  if (!hikSDK.value.wsClient) {
    console.error('SDK未初始化，无法开启预览');
    return false;
  }

  try {
    console.log('准备调用 startPreview，参数:', JSON.stringify(params, null, 2));
    
    // 根据type构造data参数
    const data = params.type === 0
      ? { id: params.id }
      : {
          deviceSerial: params.deviceSerial,
          channelNo: params.channelNo
        };
    
    console.log('构造的请求数据:', JSON.stringify({
      type: params.type,
      data: data
    }, null, 2));

    return new Promise((resolve) => {
      console.log('开始调用 wsClient.startPreview...');
      hikSDK.value.wsClient.startPreview(
        params.type,
        data,
        (response: any) => {
          console.log('startPreview 原始回调数据:', response);
          if (response?.code === 0) {
            console.log('✅ 预览开启成功，完整响应:', JSON.stringify(response, null, 2));
            resolve(true);
          } else {
            console.error('❌ 预览开启失败详情:');
            console.error('- 错误码:', response?.code);
            console.error('- 错误信息:', response?.msg || '未知错误');
            console.error('- 完整响应:', JSON.stringify(response, null, 2));
            console.error('- 请检查设备序列号和通道号是否正确');
            console.error('- 请检查设备是否在线且有权限访问');
            resolve(false);
          }
        }
      );
      console.log('wsClient.startPreview 调用已发出');
    });
  } catch (error) {
    console.error('开启预览时发生异常:', error);
    return false;
  }
}

// 获取 SDK 实例
export const getSDKInstance = () => hikSDK.value

// 添加重新连接方法
export const reconnect = async () => {
  try {
    if (!hikSDK.value.wsClient) {
      throw new Error('SDK未初始化');
    }

    console.log('尝试重新连接...');
    const response = await hikSDK.value.wsClient.connect({ wsUrl: 'ws://localhost:8088' });
    
    if (response.code === 0 && response.message === 'connect success') {
      console.log('重新连接成功');
      hikSDK.value.isConnected = true;
      return true;
    } else {
      throw new Error(response.message || '重新连接失败');
    }
  } catch (error) {
    console.error('重新连接失败:', error);
    return false;
  }
}

/**
 * 嵌入式显示视频窗口（真正的嵌入，避免闪现）
 * @param mapContainer 地图容器元素
 * @returns Promise<boolean>
 */
export const embeddedShowVideo = async (mapContainer: HTMLElement): Promise<boolean> => {
  try {
    if (!hikSDK.value.wsClient) {
      console.error('SDK未初始化，无法显示视频');
      return false;
    }

    // 1. 先隐藏窗口（确保不可见）
    await hideWindow();
    
    // 2. 获取地图容器的准确位置，并稍微向下调整
    const rect = mapContainer.getBoundingClientRect();
    const geometry = {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY + 40), // 向下偏移40像素
      width: Math.round(rect.width),
      height: Math.round(rect.height - 40) // 相应减少高度以保持在容器内
    };
    
    console.log('准备嵌入视频到位置:', geometry);

    // 3. 设置窗口到准确位置
    const geometryResult = await setWindowGeometry(geometry);
    if (!geometryResult) {
      console.error('设置视频窗口位置失败');
      return false;
    }

    // 4. 显示窗口（此时已经在正确位置）
    const showResult = await showWindow();
    if (!showResult) {
      console.error('显示视频窗口失败');
      return false;
    }

    console.log('视频窗口已嵌入到地图区域，无闪现');
    return true;
  } catch (error) {
    console.error('嵌入式显示视频窗口时出错:', error);
    return false;
  }
}

/**
 * 显示视频窗口并设置位置
 * @param containerId 实时监控区域的容器ID
 * @returns Promise<boolean>
 */
/**
 * 在指定容器位置显示视频
 * @param containerId 实时监控区域的容器ID
 * @returns Promise<boolean>
 */
export const showVideoWindow = async (containerId: string): Promise<boolean> => {
  try {
    // 1. 获取容器元素
    const container = document.getElementById(containerId);
    if (!container) {
      console.error('未找到监控区域容器:', containerId);
      return false;
    }

    // 2. 获取容器的位置和大小
    const rect = container.getBoundingClientRect();
    const geometry = {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    };
    
    console.log('监控区域位置和大小:', geometry);

    // 3. 设置窗口位置和大小
    console.log('设置视频窗口位置和大小...');
    const geometryResult = await setWindowGeometry(geometry);
    if (!geometryResult) {
      console.error('设置视频窗口位置失败');
      return false;
    }

    // 4. 显示视频窗口
    console.log('显示视频窗口...');
    const showResult = await showWindow();
    if (!showResult) {
      console.error('显示视频窗口失败');
      return false;
    }

    console.log('视频窗口已显示在监控区域');
    return true;
  } catch (error) {
    console.error('显示视频窗口时出错:', error);
    return false;
  }
}

/**
 * 隐藏视频窗口
 * @returns Promise<boolean>
 */
export const hideVideoWindow = async (): Promise<boolean> => {
  try {
    const result = await hideWindow();
    if (result) {
      console.log('视频窗口已隐藏');
    } else {
      console.error('隐藏视频窗口失败');
    }
    return result;
  } catch (error) {
    console.error('隐藏视频窗口时出错:', error);
    return false;
  }
}

export default {
  initHikSDK,
  connectToServer,
  disconnect,
  setSecretConfig,
  initWindowParams,
  setParentWindow,
  updateParentWindow,
  setWindowGeometry,
  showWindow,
  hideWindow,
  setPlayWindowType,
  initResource,
  startPreview,
  getSDKInstance,
  reconnect,
  showVideoWindow,
  hideVideoWindow
}

/**
 * 调整海康视频框到地图区域位置
 * @returns Promise<boolean>
 */
export const adjustVideoToMapArea = async (): Promise<boolean> => {
  try {
    // 1. 获取地图容器元素
    const mapContainer = document.querySelector('.map-3d') as HTMLElement;
    if (!mapContainer) {
      console.error('未找到地图容器元素 .map-3d');
      return false;
    }

    // 2. 获取地图容器的位置和大小
    const rect = mapContainer.getBoundingClientRect();
    
    // 3. 计算相对于文档的位置（考虑滚动和视频头部高度）
    const videoHeaderHeight = 50; // 与index.vue中保持一致
    const geometry = {
      left: Math.round(rect.left + window.scrollX),
      top: Math.round(rect.top + window.scrollY + videoHeaderHeight), // 添加头部高度偏移
      width: Math.round(rect.width),
      height: Math.round(rect.height - videoHeaderHeight) // 减去头部高度
    };
    
    console.log('地图区域位置和尺寸:', geometry);

    // 4. 检查SDK是否已连接
    if (!hikSDK.value.wsClient) {
      console.error('海康SDK未连接，无法设置窗口位置');
      return false;
    }

    // 5. 先隐藏窗口，避免位置跳跃
    await hideWindow();
    
    // 6. 等待一小段时间确保隐藏生效
    await new Promise(resolve => setTimeout(resolve, 100));

    // 7. 设置海康视频窗口位置和尺寸
    const data = {
      rect: {
        top: geometry.top,
        left: geometry.left,
        width: geometry.width,
        height: geometry.height,
      }
    };

    return new Promise((resolve) => {
      hikSDK.value.wsClient.setWndGeometry(data, async (response: any) => {
        console.log('海康视频框位置调整回调:', response);
        if (response?.code === 0) {
          console.log('海康视频框已成功调整到地图区域位置');
          
          // 8. 位置设置成功后，重新显示窗口
          await new Promise(resolve => setTimeout(resolve, 100));
          await showWindow();
          console.log('海康视频窗口已重新显示在正确位置');
          
          resolve(true);
        } else {
          console.error('海康视频框位置调整失败:', response?.msg || '未知错误');
          resolve(false);
        }
      });
    });
  } catch (error) {
    console.error('调整海康视频框位置时出错:', error);
    return false;
  }
}

/**
 * 实时监听窗口大小变化并调整视频框位置
 * @returns 返回清理函数
 */
export const startVideoPositionMonitor = (): (() => void) => {
  let resizeTimeout: number;
  
  const handleResize = () => {
    // 防抖处理，避免频繁调整
    clearTimeout(resizeTimeout);
    resizeTimeout = window.setTimeout(async () => {
      console.log('检测到窗口大小变化，重新调整海康视频框位置');
      await adjustVideoToMapArea();
    }, 300);
  };

  // 添加窗口大小变化监听
  window.addEventListener('resize', handleResize);
  
  // 返回清理函数
  return () => {
    clearTimeout(resizeTimeout);
    window.removeEventListener('resize', handleResize);
  };
}

/**
 * 初始化窗口并开始预览
 * @param deviceSerial 设备序列号
 * @param channelNo 通道号
 * @returns Promise<boolean>
 */
// 导出监听器管理函数
export { addGlobalWebSocketListener, removeGlobalWebSocketListener, addWindowFocusListener, removeWindowFocusListener };

export const initWindowAndStartPreview = async (deviceSerial: string = 'FC8667060', channelNo: number = 1): Promise<boolean> => {
  try {
    console.log('开始初始化窗口并启动预览...');

    // 1. 设置窗口位置（使用地图区域位置）
    const mapContainer = document.querySelector('.map-3d') as HTMLElement;
    if (!mapContainer) {
      console.error('未找到地图容器元素');
      return false;
    }

    const rect = mapContainer.getBoundingClientRect();
    const geometry = {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    };

    // 2. 设置窗口位置
    const geometryResult = await setWindowGeometry(geometry);
    if (!geometryResult) {
      console.error('设置窗口位置失败');
      return false;
    }

    // 3. 显示窗口
    const showResult = await showWindow();
    if (!showResult) {
      console.error('显示窗口失败');
      return false;
    }

    // 4. 开始预览
    const previewResult = await startPreview({
      type: 1,
      deviceSerial,
      channelNo
    });

    if (!previewResult) {
      console.error('开启预览失败');
      return false;
    }

    console.log('窗口初始化和预览启动成功');
    return true;
  } catch (error) {
    console.error('初始化窗口并启动预览时出错:', error);
    return false;
  }
}

/**
 * 设置海康视频窗口始终在前台显示（暂不可用，海康SDK中无此方法）
 * @returns Promise<boolean>
 */
export const setWindowAlwaysOnTop = async (alwaysOnTop: boolean = true): Promise<boolean> => {
  // 海康SDK中暂无此方法，直接返回成功
  console.log('海康SDK暂不支持设置窗口置顶，跳过此步骤')
  return true
}

/**
 * 设置窗口透明度（暂不可用，海康SDK中无此方法）
 * @param opacity 透明度值 0-255
 * @returns Promise<boolean>
 */
export const setWindowOpacity = async (opacity: number = 255): Promise<boolean> => {
  // 海康SDK中暂无此方法，直接返回成功
  console.log('海康SDK暂不支持设置窗口透明度，跳过此步骤')
  return true
}

/**
 * 优化的嵌入式视频显示函数
 * @param mapContainer 地图容器元素
 * @param deviceSerial 设备序列号
 * @param channelNo 通道号
 * @returns Promise<boolean>
 */
export const optimizedEmbeddedVideoDisplay = async (
  mapContainer: HTMLElement, 
  deviceSerial: string, 
  channelNo: number
): Promise<boolean> => {
  try {
    if (!hikSDK.value.wsClient) {
      console.error('SDK未初始化，无法显示视频')
      return false
    }

    console.log('开始优化的嵌入式视频显示流程...')

    // 1. 先确保窗口隐藏
    await hideWindow()
    console.log('1. 窗口已隐藏')

    // 2. 获取精确的容器位置
    const rect = mapContainer.getBoundingClientRect()
    const geometry = {
      x: Math.round(rect.left + window.scrollX),
      y: Math.round(rect.top + window.scrollY),
      width: Math.round(rect.width),
      height: Math.round(rect.height)
    }
    
    console.log('2. 计算的视频窗口位置:', geometry)

    // 3. 设置窗口位置
    const geometryResult = await setWindowGeometry(geometry)
    if (!geometryResult) {
      throw new Error('设置窗口位置失败')
    }
    console.log('3. 窗口位置设置成功')

    // 4. 跳过窗口属性设置（海康SDK中无相关方法）
    console.log('4. 跳过窗口属性设置')

    // 5. 启动视频预览
    const previewResult = await startPreview({
      type: 1,
      deviceSerial,
      channelNo
    })
    
    if (!previewResult) {
      throw new Error('启动视频预览失败')
    }
    console.log('5. 视频预览启动成功')

    // 6. 显示窗口
    const showResult = await showWindow()
    if (!showResult) {
      throw new Error('显示窗口失败')
    }
    console.log('6. 视频窗口显示成功')

    // 7. 等待窗口稳定并调整到正确的地图区域位置
    await new Promise(resolve => setTimeout(resolve, 200)) // 稍长延迟确保窗口稳定
    
    // 关键：使用 adjustVideoToMapArea 确保视频正确定位到地图区域
    console.log('7. 开始调整视频窗口到地图区域位置...')
    const adjustResult = await adjustVideoToMapArea()
    if (adjustResult) {
      console.log('7. 视频窗口已成功调整到地图区域位置')
    } else {
      console.warn('7. 视频窗口位置调整失败，但继续流程')
    }

    console.log('优化的嵌入式视频显示流程完成')
    return true

  } catch (error) {
    console.error('优化的嵌入式视频显示失败:', error)
    return false
  }
}