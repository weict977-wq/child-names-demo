<script setup lang="ts">
import { ref, computed } from 'vue';
import { getThemeNames, getThemeByKey, type Vocabulary } from '../data/vocabulary';
import { generatePrompt } from '../utils/promptGenerator';
import { generateImage } from '../services/nanoBananaApi';

const themeNames = getThemeNames();

const apiKey = ref('');
const showApiKey = ref(false);
const selectedTheme = ref('supermarket');
const customTheme = ref('');
const useCustomTheme = ref(false);
const title = ref('');
const isGenerating = ref(false);
const progress = ref(0);
const statusMessage = ref('');
const generatedImageUrl = ref('');
const errorMessage = ref('');

const isFormValid = computed(() => {
  return (
    apiKey.value.trim() !== '' &&
    title.value.trim() !== '' &&
    (useCustomTheme.value ? customTheme.value.trim() !== '' : selectedTheme.value !== '')
  );
});

const currentVocabulary = computed<Vocabulary[]>(() => {
  if (useCustomTheme.value) {
    return [];
  }
  const theme = getThemeByKey(selectedTheme.value);
  return theme?.words || [];
});

async function handleGenerate() {
  if (!isFormValid.value || isGenerating.value) return;

  isGenerating.value = true;
  progress.value = 0;
  statusMessage.value = '准备中...';
  generatedImageUrl.value = '';
  errorMessage.value = '';

  try {
    const prompt = generatePrompt({
      theme: selectedTheme.value,
      title: title.value,
      customTheme: useCustomTheme.value ? customTheme.value : undefined,
    });

    const imageUrl = await generateImage(
      {
        prompt,
        apiKey: apiKey.value,
        aspectRatio: '3:4',
        resolution: '2K',
        outputFormat: 'png',
      },
      (status, prog) => {
        statusMessage.value = status;
        progress.value = prog ?? 0;
      }
    );

    generatedImageUrl.value = imageUrl;
    statusMessage.value = '生成完成！';
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '发生未知错误';
    statusMessage.value = '生成失败';
  } finally {
    isGenerating.value = false;
  }
}

function downloadImage() {
  if (!generatedImageUrl.value) return;
  window.open(generatedImageUrl.value, '_blank');
}
</script>

<template>
  <div class="poster-generator">
    <h1 class="title">儿童识字小报生成器</h1>
    <p class="subtitle">为 5-9 岁小朋友制作有趣的识字学习海报</p>

    <div class="form-container">
      <!-- API Key -->
      <div class="form-group">
        <label for="apiKey">API 密钥</label>
        <div class="input-with-toggle">
          <input
            :type="showApiKey ? 'text' : 'password'"
            id="apiKey"
            v-model="apiKey"
            placeholder="请输入您的 API Key"
          />
          <button type="button" class="toggle-btn" @click="showApiKey = !showApiKey">
            {{ showApiKey ? '隐藏' : '显示' }}
          </button>
        </div>
        <a href="https://kie.ai/api-key" target="_blank" class="link">获取 API Key</a>
      </div>

      <!-- Theme Selection -->
      <div class="form-group">
        <label>主题 / 场景</label>
        <div class="theme-selection">
          <div class="preset-theme" v-if="!useCustomTheme">
            <select v-model="selectedTheme">
              <option v-for="theme in themeNames" :key="theme.key" :value="theme.key">
                {{ theme.name }}
              </option>
            </select>
          </div>
          <div class="custom-theme" v-else>
            <input
              type="text"
              v-model="customTheme"
              placeholder="输入自定义主题（如：面包房）"
            />
          </div>
          <label class="checkbox-label">
            <input type="checkbox" v-model="useCustomTheme" />
            使用自定义主题
          </label>
        </div>
      </div>

      <!-- Vocabulary Preview -->
      <div class="form-group vocabulary-preview" v-if="currentVocabulary.length > 0">
        <label>词汇预览</label>
        <div class="vocabulary-list">
          <span
            v-for="word in currentVocabulary.slice(0, 8)"
            :key="word.chinese"
            class="vocab-tag"
          >
            {{ word.chinese }}
          </span>
          <span v-if="currentVocabulary.length > 8" class="vocab-more">
            +{{ currentVocabulary.length - 8 }} 更多
          </span>
        </div>
      </div>

      <!-- Title -->
      <div class="form-group">
        <label for="title">小报标题</label>
        <input
          type="text"
          id="title"
          v-model="title"
          placeholder="例如：走进超市"
        />
      </div>

      <!-- Generate Button -->
      <button
        class="generate-btn"
        :disabled="!isFormValid || isGenerating"
        @click="handleGenerate"
      >
        <span v-if="isGenerating" class="spinner"></span>
        {{ isGenerating ? '生成中...' : '生成小报' }}
      </button>

      <!-- Progress -->
      <div class="progress-section" v-if="isGenerating || statusMessage">
        <div class="progress-bar">
          <div class="progress-fill" :style="{ width: progress + '%' }"></div>
        </div>
        <p class="status">{{ statusMessage }}</p>
      </div>

      <!-- Error Message -->
      <div class="error-message" v-if="errorMessage">
        <p>{{ errorMessage }}</p>
      </div>

      <!-- Result -->
      <div class="result-section" v-if="generatedImageUrl">
        <h3>生成的小报</h3>
        <div class="image-container">
          <img :src="generatedImageUrl" alt="生成的识字小报" />
        </div>
        <button class="download-btn" @click="downloadImage">下载图片</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.poster-generator {
  max-width: 600px;
  margin: 0 auto;
  padding: 2rem;
}

.title {
  font-size: 2rem;
  color: #333;
  margin-bottom: 0.5rem;
  text-align: center;
}

.subtitle {
  color: #666;
  text-align: center;
  margin-bottom: 2rem;
}

.form-container {
  background: white;
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.form-group {
  margin-bottom: 1.5rem;
}

.form-group label {
  display: block;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: #444;
}

.input-with-toggle {
  display: flex;
  gap: 0.5rem;
}

.input-with-toggle input {
  flex: 1;
}

input[type='text'],
input[type='password'],
select {
  width: 100%;
  padding: 0.75rem 1rem;
  border: 2px solid #e0e0e0;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.2s;
}

input[type='text']:focus,
input[type='password']:focus,
select:focus {
  outline: none;
  border-color: #4a90d9;
}

.toggle-btn {
  padding: 0.5rem 1rem;
  background: #f0f0f0;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.875rem;
}

.toggle-btn:hover {
  background: #e0e0e0;
}

.link {
  display: inline-block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #4a90d9;
}

.theme-selection {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.checkbox-label {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.875rem;
  color: #666;
  cursor: pointer;
}

.vocabulary-preview {
  background: #f8f9fa;
  border-radius: 8px;
  padding: 1rem;
}

.vocabulary-list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.vocab-tag {
  background: #4a90d9;
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.875rem;
}

.vocab-more {
  color: #666;
  font-size: 0.875rem;
  padding: 0.25rem 0.5rem;
}

.generate-btn {
  width: 100%;
  padding: 1rem;
  background: linear-gradient(135deg, #4a90d9 0%, #67b26f 100%);
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: transform 0.2s, box-shadow 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.generate-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(74, 144, 217, 0.4);
}

.generate-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner {
  width: 20px;
  height: 20px;
  border: 3px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.progress-section {
  margin-top: 1.5rem;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #4a90d9 0%, #67b26f 100%);
  transition: width 0.3s ease;
}

.status {
  text-align: center;
  color: #666;
  margin-top: 0.5rem;
  font-size: 0.875rem;
}

.error-message {
  margin-top: 1rem;
  padding: 1rem;
  background: #fee2e2;
  border: 1px solid #ef4444;
  border-radius: 8px;
  color: #dc2626;
}

.result-section {
  margin-top: 2rem;
  text-align: center;
}

.result-section h3 {
  color: #333;
  margin-bottom: 1rem;
}

.image-container {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
}

.image-container img {
  width: 100%;
  height: auto;
  display: block;
}

.download-btn {
  margin-top: 1rem;
  padding: 0.75rem 2rem;
  background: #67b26f;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  cursor: pointer;
  transition: background 0.2s;
}

.download-btn:hover {
  background: #5a9f5d;
}
</style>
