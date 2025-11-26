import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const url = 'https://geo.datav.aliyun.com/areas_v3/bound/520000_full.json';
const outputDir = path.join(__dirname, '../public/map-data');
const outputFile = path.join(outputDir, 'guizhou.json');

// 确保输出目录存在
if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

// 下载文件
https.get(url, (response) => {
  if (response.statusCode !== 200) {
    console.error(`下载失败: ${response.statusCode}`);
    return;
  }

  const file = fs.createWriteStream(outputFile);
  response.pipe(file);

  file.on('finish', () => {
    file.close();
    console.log('地图数据下载完成');
  });
}).on('error', (err) => {
  console.error('下载出错:', err.message);
}); 