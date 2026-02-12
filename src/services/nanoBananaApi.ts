const API_BASE_URL = 'https://api.kie.ai/api/v1/jobs';

export interface CreateTaskResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
  };
}

export interface QueryTaskResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
    model: string;
    state: 'waiting' | 'success' | 'fail';
    param: string;
    resultJson: string | null;
    failCode: string | null;
    failMsg: string | null;
    costTime: number | null;
    completeTime: number | null;
    createTime: number;
  };
}

export interface GenerateImageOptions {
  prompt: string;
  apiKey: string;
  aspectRatio?: string;
  resolution?: string;
  outputFormat?: string;
}

export interface ProgressCallback {
  (status: string, progress?: number): void;
}

export async function createTask(
  prompt: string,
  apiKey: string,
  options: Partial<GenerateImageOptions> = {}
): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/createTask`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'nano-banana-pro',
      input: {
        prompt,
        image_input: [],
        aspect_ratio: options.aspectRatio || '3:4',
        resolution: options.resolution || '2K',
        output_format: options.outputFormat || 'png',
      },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API request failed: ${response.status} - ${errorText}`);
  }

  const data: CreateTaskResponse = await response.json();

  if (data.code !== 200) {
    throw new Error(`API error: ${data.msg}`);
  }

  return data.data.taskId;
}

export async function queryTask(taskId: string, apiKey: string): Promise<QueryTaskResponse> {
  const response = await fetch(`${API_BASE_URL}/recordInfo?taskId=${taskId}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Query task failed: ${response.status} - ${errorText}`);
  }

  const data: QueryTaskResponse = await response.json();

  if (data.code !== 200) {
    throw new Error(`Query error: ${data.msg}`);
  }

  return data;
}

export async function generateImage(
  options: GenerateImageOptions,
  onProgress?: ProgressCallback
): Promise<string> {
  const { prompt, apiKey } = options;

  onProgress?.('正在创建任务...', 10);

  const taskId = await createTask(prompt, apiKey, options);

  onProgress?.('任务已创建，等待生成结果...', 20);

  const maxAttempts = 120; // 10 minutes max (5 seconds per attempt)
  let attempts = 0;

  while (attempts < maxAttempts) {
    attempts++;

    const result = await queryTask(taskId, apiKey);

    if (result.data.state === 'success') {
      onProgress?.('图片生成成功！', 100);

      if (result.data.resultJson) {
        try {
          const parsed = JSON.parse(result.data.resultJson);
          if (parsed.resultUrls && parsed.resultUrls.length > 0) {
            return parsed.resultUrls[0];
          }
        } catch {
          throw new Error('解析结果失败');
        }
      }

      throw new Error('结果中没有图片地址');
    }

    if (result.data.state === 'fail') {
      throw new Error(result.data.failMsg || '图片生成失败');
    }

    // Calculate progress (20 to 90)
    const progress = Math.min(90, 20 + Math.floor((attempts / maxAttempts) * 70));
    onProgress?.(`正在生成图片... (${attempts}/${maxAttempts})`, progress);

    // Wait 5 seconds before next check
    await new Promise((resolve) => setTimeout(resolve, 5000));
  }

  throw new Error('图片生成超时');
}
