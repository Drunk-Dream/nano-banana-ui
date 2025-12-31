// API 类型定义
export interface GenerationConfig {
  responseModalities: string[];
  numberOfImages: number;
  aspectRatio: string;
}

export interface ImagePart {
  inlineData: {
    mimeType: string;
    data: string;
  };
}

export interface TextPart {
  text: string;
}

export interface ContentPart {
  parts: (TextPart | ImagePart)[];
}

export interface ApiResponse {
  candidates: {
    content: {
      parts: (TextPart | ImagePart)[];
    };
  }[];
}

export interface GenerateImageParams {
  apiUrl: string;
  apiKey: string;
  model: string;
  prompt: string;
  numberOfImages: number;
  aspectRatio: string;
}

// 生成图片的主函数
export async function generateImage(params: GenerateImageParams): Promise<string[]> {
  const { apiUrl, apiKey, model, prompt, numberOfImages, aspectRatio } = params;

  // 构建完整的 API 端点
  const endpoint = `${apiUrl}/models/${model}:generateContent?key=${apiKey}`;

  // 构建请求体
  const requestBody = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      responseModalities: ['TEXT', 'IMAGE'],
      numberOfImages,
      aspectRatio
    }
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(
        `API 请求失败: ${response.status} ${response.statusText}. ${JSON.stringify(errorData)}`
      );
    }

    const data: ApiResponse = await response.json();

    // 提取 base64 图片数据
    const images: string[] = [];
    if (data.candidates && data.candidates.length > 0) {
      for (const candidate of data.candidates) {
        for (const part of candidate.content.parts) {
          if ('inlineData' in part && part.inlineData) {
            // 构建完整的 data URL
            const dataUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            images.push(dataUrl);
          }
        }
      }
    }

    if (images.length === 0) {
      throw new Error('API 响应中没有找到图片数据');
    }

    return images;
  } catch (error) {
    if (error instanceof Error) {
      throw error;
    }
    throw new Error('未知错误');
  }
}

// 下载图片
export function downloadImage(dataUrl: string, filename: string = 'nano-banana-image.png') {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
