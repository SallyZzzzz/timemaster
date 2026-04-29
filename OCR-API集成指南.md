# 真实OCR API集成示例

## 🛠️ 生产环境OCR集成

为了在生产环境中获得更好的OCR识别效果，以下是集成真实OCR服务的示例代码：

### 1. Tesseract.js (推荐 - 开源免费)

```javascript
// 安装: npm install tesseract.js
import Tesseract from 'tesseract.js';

async function performRealOCR(canvas) {
  try {
    console.log('Starting Tesseract.js OCR...');
    
    // 使用Tesseract.js进行OCR识别
    const { data: { text, words } } = await Tesseract.recognize(
      canvas,
      'chi_sim+eng', // 支持简体中文和英文
      {
        logger: m => console.log('OCR Progress:', m)
      }
    );
    
    // 转换为标准格式
    const textBlocks = words
      .filter(word => word.confidence > 60) // 过滤低置信度文字
      .map(word => ({
        text: word.text,
        bbox: {
          x: word.bbox.x0,
          y: word.bbox.y0,
          width: word.bbox.x1 - word.bbox.x0,
          height: word.bbox.y1 - word.bbox.y0
        },
        confidence: word.confidence / 100
      }));
    
    return {
      text: textBlocks.map(block => block.text).join(' '),
      textBlocks: textBlocks
    };
    
  } catch (error) {
    console.error('Tesseract OCR failed:', error);
    throw error;
  }
}
```

### 2. Google Cloud Vision API

```javascript
// 安装: npm install @google-cloud/vision
const vision = require('@google-cloud/vision');

async function performGoogleOCR(imageBytes) {
  try {
    const client = new vision.ImageAnnotatorClient({
      keyFilename: 'path/to/service-account-key.json', // 服务账户密钥
    });
    
    const [result] = await client.textDetection({
      image: { content: Buffer.from(imageBytes) }
    });
    
    const detections = result.textAnnotations;
    if (!detections || detections.length === 0) {
      return { text: '', textBlocks: [] };
    }
    
    // 处理检测结果
    const textBlocks = detections.slice(1).map(detection => {
      const vertices = detection.boundingPoly.vertices;
      return {
        text: detection.description,
        bbox: {
          x: Math.min(...vertices.map(v => v.x || 0)),
          y: Math.min(...vertices.map(v => v.y || 0)),
          width: Math.max(...vertices.map(v => v.x || 0)) - Math.min(...vertices.map(v => v.x || 0)),
          height: Math.max(...vertices.map(v => v.y || 0)) - Math.min(...vertices.map(v => v.y || 0))
        },
        confidence: 0.9 // Google API 不提供置信度
      };
    });
    
    return {
      text: detections[0].description,
      textBlocks: textBlocks
    };
    
  } catch (error) {
    console.error('Google OCR failed:', error);
    throw error;
  }
}
```

### 3. 百度OCR API

```javascript
// 百度OCR API集成
async function performBaiduOCR(imageBytes) {
  try {
    const API_KEY = 'your_baidu_api_key';
    const SECRET_KEY = 'your_baidu_secret_key';
    
    // 获取access_token
    const tokenResponse = await fetch(`https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${API_KEY}&client_secret=${SECRET_KEY}`, {
      method: 'POST'
    });
    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;
    
    // 将图片转换为base64
    const base64Image = btoa(String.fromCharCode(...imageBytes));
    
    // 调用OCR API
    const ocrResponse = await fetch(`https://aip.baidubce.com/rest/2.0/ocr/v1/general_basic?access_token=${accessToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: `image=${encodeURIComponent(base64Image)}`
    });
    
    const ocrData = await ocrResponse.json();
    
    if (ocrData.error_code) {
      throw new Error(`Baidu OCR Error: ${ocrData.error_msg}`);
    }
    
    // 转换为标准格式
    const textBlocks = ocrData.words_result.map(item => ({
      text: item.words,
      bbox: {
        x: item.location.left,
        y: item.location.top,
        width: item.location.width,
        height: item.location.height
      },
      confidence: 0.85 // 百度API不提供具体置信度
    }));
    
    return {
      text: textBlocks.map(block => block.text).join('\n'),
      textBlocks: textBlocks
    };
    
  } catch (error) {
    console.error('Baidu OCR failed:', error);
    throw error;
  }
}
```

### 4. Azure Computer Vision API

```javascript
// 安装: npm install @azure/cognitiveservices-computervision
const ComputerVisionApi = require('@azure/cognitiveservices-computervision');
const msRest = require('@azure/ms-rest-js');

async function performAzureOCR(imageBytes) {
  try {
    const key = 'your_azure_subscription_key';
    const endpoint = 'https://your-resource.cognitiveservices.azure.com/';
    
    const cognitiveServiceCredentials = new msRest.ApiKeyCredentials({
      inHeader: { 'Ocp-Apim-Subscription-Key': key }
    });
    
    const client = new ComputerVisionApi.ComputerVisionClient(
      cognitiveServiceCredentials, 
      endpoint
    );
    
    // 读取文本
    const result = await client.readInStream(
      () => new Uint8Array(imageBytes),
      { language: 'zh-Hans' }
    );
    
    // 获取操作ID
    const operationId = result.operationLocation.split('/').slice(-1)[0];
    
    // 等待处理完成
    let readResult;
    do {
      await new Promise(resolve => setTimeout(resolve, 1000));
      readResult = await client.getReadResult(operationId);
    } while (readResult.status === 'running');
    
    if (readResult.status === 'failed') {
      throw new Error('Azure OCR processing failed');
    }
    
    // 处理结果
    const textBlocks = [];
    for (const page of readResult.analyzeResult.readResults) {
      for (const line of page.lines) {
        const bbox = line.boundingBox;
        textBlocks.push({
          text: line.text,
          bbox: {
            x: Math.min(bbox[0], bbox[2], bbox[4], bbox[6]),
            y: Math.min(bbox[1], bbox[3], bbox[5], bbox[7]),
            width: Math.max(bbox[0], bbox[2], bbox[4], bbox[6]) - Math.min(bbox[0], bbox[2], bbox[4], bbox[6]),
            height: Math.max(bbox[1], bbox[3], bbox[5], bbox[7]) - Math.min(bbox[1], bbox[3], bbox[5], bbox[7])
          },
          confidence: 0.9
        });
      }
    }
    
    return {
      text: textBlocks.map(block => block.text).join('\n'),
      textBlocks: textBlocks
    };
    
  } catch (error) {
    console.error('Azure OCR failed:', error);
    throw error;
  }
}
```

### 5. 腾讯云OCR API

```javascript
// 安装: npm install tencentcloud-sdk-nodejs
const tencentcloud = require('tencentcloud-sdk-nodejs');

async function performTencentOCR(imageBytes) {
  try {
    const OcrClient = tencentcloud.ocr.v20181119.Client;
    
    const clientConfig = {
      credential: {
        secretId: 'your_secret_id',
        secretKey: 'your_secret_key',
      },
      region: 'ap-beijing',
      profile: {
        httpProfile: {
          endpoint: 'ocr.tencentcloudapi.com',
        },
      },
    };
    
    const client = new OcrClient(clientConfig);
    
    // 将图片转换为base64
    const base64Image = Buffer.from(imageBytes).toString('base64');
    
    const params = {
      ImageBase64: base64Image,
    };
    
    const result = await client.GeneralBasicOCR(params);
    
    // 转换为标准格式
    const textBlocks = result.TextDetections.map(item => ({
      text: item.DetectedText,
      bbox: {
        x: item.Polygon[0].X,
        y: item.Polygon[0].Y,
        width: Math.max(...item.Polygon.map(p => p.X)) - Math.min(...item.Polygon.map(p => p.X)),
        height: Math.max(...item.Polygon.map(p => p.Y)) - Math.min(...item.Polygon.map(p => p.Y))
      },
      confidence: item.Confidence / 100
    }));
    
    return {
      text: textBlocks.map(block => block.text).join('\n'),
      textBlocks: textBlocks
    };
    
  } catch (error) {
    console.error('Tencent OCR failed:', error);
    throw error;
  }
}
```

## 🔧 集成到Figma插件

### 更新 ui.html 中的 performOCR 函数

```javascript
// 替换 ui.html 中的模拟OCR函数
async function performOCR(canvas) {
  console.log('Performing real OCR on canvas');
  
  try {
    // 将canvas转换为图片字节
    const imageBytes = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) {
          const reader = new FileReader();
          reader.onload = () => {
            const arrayBuffer = reader.result;
            const uint8Array = new Uint8Array(arrayBuffer);
            resolve(uint8Array);
          };
          reader.onerror = reject;
          reader.readAsArrayBuffer(blob);
        } else {
          reject(new Error('Failed to convert canvas to blob'));
        }
      }, 'image/png');
    });
    
    // 选择使用哪个OCR服务（可以做成配置选项）
    const ocrService = 'tesseract'; // 'tesseract', 'google', 'baidu', 'azure', 'tencent'
    
    switch (ocrService) {
      case 'tesseract':
        return await performRealOCR(canvas);
      case 'google':
        return await performGoogleOCR(imageBytes);
      case 'baidu':
        return await performBaiduOCR(imageBytes);
      case 'azure':
        return await performAzureOCR(imageBytes);
      case 'tencent':
        return await performTencentOCR(imageBytes);
      default:
        throw new Error('Unknown OCR service');
    }
    
  } catch (error) {
    console.error('Real OCR failed, falling back to mock:', error);
    
    // 如果真实OCR失败，回退到模拟数据
    return {
      text: '演示文本',
      textBlocks: [{
        text: '演示文本',
        bbox: { x: 50, y: 50, width: 100, height: 30 },
        confidence: 0.5
      }]
    };
  }
}
```

## 📊 OCR服务对比

| 服务 | 优势 | 劣势 | 成本 | 中文支持 |
|------|------|------|------|----------|
| **Tesseract.js** | 免费、本地处理、无需API | 准确率较低 | 免费 | ⭐⭐⭐ |
| **Google Cloud Vision** | 高准确率、快速 | 需要付费、依赖网络 | 按使用量 | ⭐⭐⭐⭐⭐ |
| **百度OCR** | 中文优化、价格便宜 | 需要实名认证 | 低成本 | ⭐⭐⭐⭐⭐ |
| **Azure Computer Vision** | 企业级、稳定 | 价格较高 | 中等成本 | ⭐⭐⭐⭐ |
| **腾讯云OCR** | 中文优化、性价比高 | API复杂度较高 | 低成本 | ⭐⭐⭐⭐⭐ |

## 🎯 推荐方案

### 开发测试阶段
使用 **Tesseract.js** - 免费且易于集成

### 生产环境
- **中文项目**：百度OCR 或 腾讯云OCR
- **国际项目**：Google Cloud Vision API
- **企业项目**：Azure Computer Vision API

---

**更新时间**：2026年3月24日  
**适用版本**：v1.3.0+