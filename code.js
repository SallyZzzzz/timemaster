// Figma插件主逻辑代码
// 运行在Figma的沙盒环境中

// 显示插件UI
figma.showUI(__html__, { width: 400, height: 300 });

// 消息处理
figma.ui.onmessage = async (msg) => {
  if (msg.type === 'start-translation') {
    await startTranslation();
  } else if (msg.type === 'start-image-translation') {
    await startImageTranslation();
  } else if (msg.type === 'cancel') {
    figma.closePlugin();
  }
};

// 开始翻译流程
async function startTranslation() {
  try {
    // 检查是否选中了frame
    if (figma.currentPage.selection.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: '请先选择一个Frame或组件'
      });
      return;
    }

    // 获取选中的节点
    const selectedNodes = figma.currentPage.selection;
    let allTextNodes = [];

    // 遍历所有选中的节点，收集文本节点
    for (const node of selectedNodes) {
      const textNodes = collectTextNodes(node);
      allTextNodes = allTextNodes.concat(textNodes);
    }

    if (allTextNodes.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: '未找到任何文本图层'
      });
      return;
    }

    // 筛选包含中文的文本节点
    const chineseTextNodes = allTextNodes.filter(node => containsChinese(node.characters));

    if (chineseTextNodes.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: '未找到包含中文的文本'
      });
      return;
    }

    figma.ui.postMessage({
      type: 'scan-complete',
      count: chineseTextNodes.length
    });

    // 开始翻译每个文本节点
    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < chineseTextNodes.length; i++) {
      const textNode = chineseTextNodes[i];
      
      figma.ui.postMessage({
        type: 'translation-progress',
        current: i + 1,
        total: chineseTextNodes.length,
        text: textNode.characters.substring(0, 20) + '...'
      });

      try {
        // 请求翻译
        const translatedText = await requestTranslation(textNode.characters);
        
        if (translatedText && translatedText !== textNode.characters) {
          // 保存原始样式信息
          const originalStyles = await saveTextStyles(textNode);
          
          // 替换文本内容
          await loadFontsForTextNode(textNode);
          textNode.characters = translatedText;
          
          // 恢复样式（对齐方式和颜色）
          await restoreTextStyles(textNode, originalStyles);
          
          successCount++;
        } else {
          failCount++;
        }
      } catch (error) {
        console.error('Translation failed for text:', textNode.characters, error);
        failCount++;
      }

      // 添加延迟避免API限制
      if (i < chineseTextNodes.length - 1) {
        await sleep(500); // 延迟500ms
      }
    }

    // 发送完成消息
    figma.ui.postMessage({
      type: 'translation-complete',
      success: successCount,
      failed: failCount,
      total: chineseTextNodes.length
    });

  } catch (error) {
    console.error('Translation process failed:', error);
    figma.ui.postMessage({
      type: 'error',
      message: '翻译过程中发生错误：' + error.message
    });
  }
}

// 递归收集所有文本节点
function collectTextNodes(node) {
  let textNodes = [];

  if (node.type === 'TEXT') {
    textNodes.push(node);
  }

  if ('children' in node) {
    for (const child of node.children) {
      textNodes = textNodes.concat(collectTextNodes(child));
    }
  }

  return textNodes;
}

// 检查文本是否包含中文字符
function containsChinese(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

// 加载文本节点所需的字体
async function loadFontsForTextNode(textNode) {
  try {
    // 获取文本的所有字体
    const fontNames = [];
    const len = textNode.characters.length;
    
    for (let i = 0; i < len; i++) {
      try {
        const fontName = textNode.getRangeFontName(i, i + 1);
        if (fontName !== figma.mixed) {
          if (!fontNames.some(f => f.family === fontName.family && f.style === fontName.style)) {
            fontNames.push(fontName);
          }
        }
      } catch (e) {
        // 忽略单个字符的字体获取错误
      }
    }

    // 如果没有获取到字体，尝试获取默认字体
    if (fontNames.length === 0) {
      try {
        const defaultFont = textNode.fontName;
        if (defaultFont !== figma.mixed) {
          fontNames.push(defaultFont);
        }
      } catch (e) {
        // 使用系统默认字体
        fontNames.push({ family: "Inter", style: "Regular" });
      }
    }

    // 加载所有字体
    for (const fontName of fontNames) {
      try {
        await figma.loadFontAsync(fontName);
      } catch (e) {
        console.warn('Failed to load font:', fontName, e);
        // 尝试加载备用字体
        try {
          await figma.loadFontAsync({ family: "Inter", style: "Regular" });
        } catch (fallbackError) {
          console.error('Failed to load fallback font:', fallbackError);
        }
      }
    }
  } catch (error) {
    console.error('Error loading fonts:', error);
    // 尝试加载默认字体
    try {
      await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    } catch (e) {
      console.error('Failed to load default font:', e);
    }
  }
}

// 请求翻译（通过UI进程）
async function requestTranslation(text) {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    
    // 设置超时
    const timeout = setTimeout(() => {
      reject(new Error('Translation request timeout'));
    }, 10000);

    // 监听翻译结果
    const messageHandler = (msg) => {
      if (msg.type === 'translation-result' && msg.requestId === requestId) {
        clearTimeout(timeout);
        figma.ui.off('message', messageHandler);
        
        if (msg.success) {
          resolve(msg.translatedText);
        } else {
          reject(new Error(msg.error || 'Translation failed'));
        }
      }
    };

    figma.ui.on('message', messageHandler);

    // 发送翻译请求
    figma.ui.postMessage({
      type: 'translate-request',
      requestId: requestId,
      text: text
    });
  });
}

// 保存文本样式信息
async function saveTextStyles(textNode) {
  try {
    const styles = {
      textAlignHorizontal: textNode.textAlignHorizontal,
      textAlignVertical: textNode.textAlignVertical,
      fontSize: textNode.fontSize,
      fontName: textNode.fontName,
      fills: [],
      textCase: textNode.textCase,
      textDecoration: textNode.textDecoration,
      letterSpacing: textNode.letterSpacing,
      lineHeight: textNode.lineHeight,
      paragraphSpacing: textNode.paragraphSpacing,
      paragraphIndent: textNode.paragraphIndent,
      textStyleId: textNode.textStyleId
    };

    // 保存文本颜色信息（处理混合样式）
    const textLength = textNode.characters.length;
    
    if (textLength > 0) {
      // 检查是否有混合填充样式
      const fills = textNode.fills;
      if (fills !== figma.mixed && Array.isArray(fills)) {
        // 统一的填充样式
        styles.fills = [...fills];
        styles.isUniformFills = true;
      } else {
        // 混合填充样式，需要逐字符保存
        styles.isUniformFills = false;
        styles.characterFills = [];
        
        for (let i = 0; i < textLength; i++) {
          try {
            const charFills = textNode.getRangeFills(i, i + 1);
            styles.characterFills.push({
              start: i,
              end: i + 1,
              fills: Array.isArray(charFills) ? [...charFills] : []
            });
          } catch (e) {
            // 如果获取失败，使用默认颜色
            styles.characterFills.push({
              start: i,
              end: i + 1,
              fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]
            });
          }
        }
      }
    }

    console.log('Saved text styles:', styles);
    return styles;
  } catch (error) {
    console.error('Error saving text styles:', error);
    // 返回默认样式
    return {
      textAlignHorizontal: 'LEFT',
      textAlignVertical: 'TOP',
      fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }],
      isUniformFills: true
    };
  }
}

// 恢复文本样式信息
async function restoreTextStyles(textNode, originalStyles) {
  try {
    console.log('Restoring text styles:', originalStyles);
    
    // 恢复对齐方式
    if (originalStyles.textAlignHorizontal) {
      textNode.textAlignHorizontal = originalStyles.textAlignHorizontal;
    }
    if (originalStyles.textAlignVertical) {
      textNode.textAlignVertical = originalStyles.textAlignVertical;
    }

    // 恢复其他文本属性
    if (originalStyles.textCase && originalStyles.textCase !== figma.mixed) {
      textNode.textCase = originalStyles.textCase;
    }
    if (originalStyles.textDecoration && originalStyles.textDecoration !== figma.mixed) {
      textNode.textDecoration = originalStyles.textDecoration;
    }
    if (originalStyles.letterSpacing && originalStyles.letterSpacing !== figma.mixed) {
      textNode.letterSpacing = originalStyles.letterSpacing;
    }
    if (originalStyles.lineHeight && originalStyles.lineHeight !== figma.mixed) {
      textNode.lineHeight = originalStyles.lineHeight;
    }
    if (originalStyles.paragraphSpacing && originalStyles.paragraphSpacing !== figma.mixed) {
      textNode.paragraphSpacing = originalStyles.paragraphSpacing;
    }
    if (originalStyles.paragraphIndent && originalStyles.paragraphIndent !== figma.mixed) {
      textNode.paragraphIndent = originalStyles.paragraphIndent;
    }

    // 恢复文本颜色
    if (originalStyles.isUniformFills && originalStyles.fills && originalStyles.fills.length > 0) {
      // 统一颜色
      textNode.fills = originalStyles.fills;
    } else if (originalStyles.characterFills && originalStyles.characterFills.length > 0) {
      // 混合颜色，逐字符设置
      const newTextLength = textNode.characters.length;
      const originalLength = originalStyles.characterFills.length;
      
      for (let i = 0; i < newTextLength; i++) {
        try {
          // 使用原始字符的颜色，如果超出范围则使用最后一个字符的颜色
          const colorIndex = Math.min(i, originalLength - 1);
          const charStyle = originalStyles.characterFills[colorIndex];
          
          if (charStyle && charStyle.fills && charStyle.fills.length > 0) {
            textNode.setRangeFills(i, i + 1, charStyle.fills);
          }
        } catch (e) {
          console.warn('Failed to set character fill at index', i, e);
        }
      }
    }

    // 恢复文本样式ID（如果存在）
    if (originalStyles.textStyleId && originalStyles.textStyleId !== '') {
      try {
        textNode.textStyleId = originalStyles.textStyleId;
      } catch (e) {
        console.warn('Failed to restore text style ID:', e);
      }
    }

    console.log('Text styles restored successfully');
  } catch (error) {
    console.error('Error restoring text styles:', error);
    // 至少尝试恢复基本的对齐方式和颜色
    try {
      if (originalStyles.textAlignHorizontal) {
        textNode.textAlignHorizontal = originalStyles.textAlignHorizontal;
      }
      if (originalStyles.fills && originalStyles.fills.length > 0) {
        textNode.fills = originalStyles.fills;
      }
    } catch (e) {
      console.error('Failed to restore basic styles:', e);
    }
  }
}

// 开始图片翻译流程
async function startImageTranslation() {
  try {
    // 检查是否选中了图片
    if (figma.currentPage.selection.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: '请先选择一个图片'
      });
      return;
    }

    const selectedNodes = figma.currentPage.selection;
    let imageNodes = [];

    // 收集图片节点
    for (const node of selectedNodes) {
      if (node.type === 'RECTANGLE' || node.type === 'FRAME' || node.type === 'GROUP') {
        // 检查是否有图片填充
        const images = collectImageNodes(node);
        imageNodes = imageNodes.concat(images);
      } else if (hasImageFill(node)) {
        imageNodes.push(node);
      }
    }

    if (imageNodes.length === 0) {
      figma.ui.postMessage({
        type: 'error',
        message: '未找到包含图片的节点'
      });
      return;
    }

    figma.ui.postMessage({
      type: 'image-scan-start',
      count: imageNodes.length
    });

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < imageNodes.length; i++) {
      const imageNode = imageNodes[i];
      
      figma.ui.postMessage({
        type: 'image-translation-progress',
        current: i + 1,
        total: imageNodes.length,
        nodeName: imageNode.name || 'Image'
      });

      try {
        // 导出图片
        const imageBytes = await exportImageBytes(imageNode);
        
        if (imageBytes) {
          // 发送图片进行OCR识别和翻译
          const result = await processImageOCR(imageBytes, imageNode);
          
          if (result && result.success) {
            successCount++;
          } else {
            failCount++;
          }
        } else {
          failCount++;
        }
      } catch (error) {
        console.error('Image translation failed:', error);
        failCount++;
      }

      // 添加延迟避免API限制
      if (i < imageNodes.length - 1) {
        await sleep(1000); // 图片处理需要更长延迟
      }
    }

    // 发送完成消息
    figma.ui.postMessage({
      type: 'image-translation-complete',
      success: successCount,
      failed: failCount,
      total: imageNodes.length
    });

  } catch (error) {
    console.error('Image translation process failed:', error);
    figma.ui.postMessage({
      type: 'error',
      message: '图片翻译过程中发生错误：' + error.message
    });
  }
}

// 收集包含图片的节点
function collectImageNodes(node) {
  let imageNodes = [];

  if (hasImageFill(node)) {
    imageNodes.push(node);
  }

  if ('children' in node) {
    for (const child of node.children) {
      imageNodes = imageNodes.concat(collectImageNodes(child));
    }
  }

  return imageNodes;
}

// 检查节点是否有图片填充
function hasImageFill(node) {
  if (!node.fills || node.fills === figma.mixed) return false;
  
  for (const fill of node.fills) {
    if (fill.type === 'IMAGE' && fill.imageHash) {
      return true;
    }
  }
  return false;
}

// 导出图片为字节数组
async function exportImageBytes(node) {
  try {
    // 导出为PNG格式，高质量用于OCR识别
    const bytes = await node.exportAsync({
      format: 'PNG',
      constraint: { type: 'SCALE', value: 2 } // 2x缩放提高OCR精度
    });
    
    return bytes;
  } catch (error) {
    console.error('Failed to export image:', error);
    return null;
  }
}

// 处理图片OCR识别和翻译
async function processImageOCR(imageBytes, originalNode) {
  return new Promise((resolve, reject) => {
    const requestId = Date.now() + Math.random();
    
    // 设置超时（图片处理需要更长时间）
    const timeout = setTimeout(() => {
      reject(new Error('Image OCR request timeout'));
    }, 60000); // 60秒超时

    // 监听处理结果
    const messageHandler = (msg) => {
      if (msg.type === 'image-ocr-result' && msg.requestId === requestId) {
        clearTimeout(timeout);
        figma.ui.off('message', messageHandler);
        
        if (msg.success) {
          // 处理OCR结果，创建新的图片节点
          createTranslatedImageNode(originalNode, msg.result)
            .then(result => resolve(result))
            .catch(error => reject(error));
        } else {
          reject(new Error(msg.error || 'Image OCR failed'));
        }
      }
    };

    figma.ui.on('message', messageHandler);

    // 发送图片OCR请求
    figma.ui.postMessage({
      type: 'image-ocr-request',
      requestId: requestId,
      imageBytes: Array.from(imageBytes), // 转换为数组以便传输
      nodeInfo: {
        name: originalNode.name,
        width: originalNode.width,
        height: originalNode.height,
        x: originalNode.x,
        y: originalNode.y
      }
    });
  });
}

// 创建翻译后的图片节点
async function createTranslatedImageNode(originalNode, ocrResult) {
  try {
    console.log('Creating translated image node with OCR result:', ocrResult);
    
    if (!ocrResult.translatedImageBytes) {
      throw new Error('No translated image data received');
    }

    // 创建新的矩形节点来承载翻译后的图片
    const newNode = figma.createRectangle();
    
    // 复制原始节点的基本属性
    newNode.x = originalNode.x + originalNode.width + 20; // 放在原图右侧
    newNode.y = originalNode.y;
    newNode.resize(originalNode.width, originalNode.height);
    newNode.name = originalNode.name + ' (翻译版)';
    
    // 创建图片填充
    const translatedImageBytes = new Uint8Array(ocrResult.translatedImageBytes);
    const imageHash = figma.createImage(translatedImageBytes).hash;
    
    const imageFill = {
      type: 'IMAGE',
      scaleMode: 'FILL',
      imageHash: imageHash,
      imageTransform: [[1, 0, 0], [0, 1, 0]]
    };
    
    newNode.fills = [imageFill];
    
    // 添加到当前页面
    figma.currentPage.appendChild(newNode);
    
    // 选中新创建的节点
    figma.currentPage.selection = [...figma.currentPage.selection, newNode];
    
    console.log('Successfully created translated image node');
    return { success: true, node: newNode };
    
  } catch (error) {
    console.error('Failed to create translated image node:', error);
    return { success: false, error: error.message };
  }
}

// 延迟函数
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}
