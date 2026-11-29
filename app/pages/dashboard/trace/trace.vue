<template>
  <div class="trace-page">
    <h2 class="trace-page__title">Trace 回放</h2>

    <form class="trace-page__search" @submit.prevent="onSearch">
      <input
        v-model="inputRunId"
        class="trace-page__input"
        type="text"
        placeholder="输入 runId"
      />
      <button type="submit" class="trace-page__btn" :disabled="loading || inputRunId.trim() === ''">
        {{ loading ? '查询中…' : '查询' }}
      </button>
    </form>

    <div v-if="errorMessage" class="trace-page__error">{{ errorMessage }}</div>

    <div v-else-if="!trace && !loading" class="trace-page__empty">输入 runId 查询执行记录</div>

    <div v-if="trace" class="trace-page__meta">
      <div><span class="trace-page__label">runId</span> {{ trace.runId }}</div>
      <div v-if="trace.agent"><span class="trace-page__label">agent</span> {{ trace.agent }}</div>
      <div v-if="trace.status"><span class="trace-page__label">status</span> {{ trace.status }}</div>
      <div v-if="trace.input"><span class="trace-page__label">input</span> {{ trace.input }}</div>
    </div>

    <div v-if="trace && steps.length === 0" class="trace-page__empty">该 run 没有步骤记录</div>

    <ol v-if="steps.length > 0" class="trace-page__steps">
      <li v-for="(step, idx) in steps" :key="idx" class="trace-page__step">
        <div class="trace-page__step-head">
          <span class="trace-page__step-type">{{ step.type }}</span>
          <span v-if="step.name" class="trace-page__step-name">{{ step.name }}</span>
          <span v-if="step.source" class="trace-page__step-source">source: {{ step.source }}</span>
          <span v-if="step.duration !== undefined" class="trace-page__step-duration">{{ step.duration }}ms</span>
        </div>
        <div v-if="hasValue(step.input)" class="trace-page__block">
          <div class="trace-page__block-label">input</div>
          <pre class="trace-page__pre">{{ formatValue(step.input) }}</pre>
        </div>
        <div v-if="hasValue(step.output)" class="trace-page__block">
          <div class="trace-page__block-label">output</div>
          <pre class="trace-page__pre">{{ formatValue(step.output) }}</pre>
        </div>
      </li>
    </ol>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { buildSignHeaders } from '../../widgets/agent-chat/agent-chat-stream.js';

const API_BASE = '/api/ai';

const route = useRoute();

const inputRunId = ref('');
const trace = ref(null);
const loading = ref(false);
const errorMessage = ref('');

const steps = computed(() => (trace.value && Array.isArray(trace.value.steps) ? trace.value.steps : []));

function getRunIdFromRoute() {
  const raw = route.query.runId;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value.trim() : '';
}

function hasValue(value) {
  return value !== undefined && value !== null && value !== '';
}

function formatValue(value) {
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch (e) {
    return String(value);
  }
}

function onSearch() {
  queryTrace(inputRunId.value);
}

async function queryTrace(rawRunId) {
  const runId = String(rawRunId ?? '').trim();
  if (runId === '') {
    return;
  }
  inputRunId.value = runId;
  loading.value = true;
  errorMessage.value = '';
  trace.value = null;

  try {
    const res = await fetch(`${API_BASE}/trace/${encodeURIComponent(runId)}`, {
      method: 'GET',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        ...buildSignHeaders(),
      },
    });

    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch (e) {
      json = null;
    }

    // 鉴权 / 签名失败时后端可能以 200 + { success:false, message } 返回
    if (res.status === 404) {
      errorMessage.value = `未找到 runId 为 ${runId} 的执行记录`;
      return;
    }
    if (!res.ok) {
      errorMessage.value = json?.message || `请求失败（${res.status}）`;
      return;
    }
    if (!json || typeof json !== 'object') {
      errorMessage.value = '返回内容格式错误';
      return;
    }
    if (json.success === false) {
      errorMessage.value = json.message || '查询失败';
      return;
    }

    // 兼容直接返回 trace 对象，或包在 data 中的两种形态
    const payload = json.steps === undefined && json.data && typeof json.data === 'object' ? json.data : json;
    if (payload.runId === undefined && payload.steps === undefined) {
      errorMessage.value = `未找到 runId 为 ${runId} 的执行记录`;
      return;
    }
    trace.value = payload;
  } catch (err) {
    errorMessage.value = err?.message || '查询失败，请稍后重试';
  } finally {
    loading.value = false;
  }
}

// URL 带 runId 时自动填入并查询；同一路由组件复用时（query 变化）也会重新查询
watch(
  () => getRunIdFromRoute(),
  (runId) => {
    if (runId !== '') {
      queryTrace(runId);
    }
  },
  { immediate: true }
);
</script>

<style lang="less" scoped>
// 页面自带浅色底与深色字，保证在 dashboard 下可读
.trace-page {
  min-height: 100%;
  box-sizing: border-box;
  padding: 24px;
  background: #f9fafb;
  color: #1f2937;
  color-scheme: light;

  &__title {
    margin: 0 0 16px;
    font-size: 20px;
    font-weight: 600;
    color: #1f2937;
  }

  &__search {
    display: flex;
    gap: 8px;
    margin-bottom: 16px;
  }

  &__input {
    flex: 1;
    max-width: 480px;
    padding: 6px 10px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    background: #ffffff;
    color: #1f2937;
    font: inherit;
    color-scheme: light;
  }

  &__btn {
    padding: 6px 16px;
    border: 1px solid #93c5fd;
    border-radius: 6px;
    background: #dbeafe;
    color: #1e3a8a;
    font: inherit;
    font-weight: 600;
    cursor: pointer;

    &:disabled {
      background: #e5e7eb;
      border-color: #d1d5db;
      color: #6b7280;
      cursor: not-allowed;
    }
  }

  &__empty {
    padding: 24px 0;
    text-align: center;
    color: #6b7280;
  }

  &__error {
    margin-bottom: 16px;
    color: #b91c1c;
    font-size: 14px;
  }

  &__meta {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 16px;
    font-size: 13px;
    word-break: break-all;
  }

  &__label {
    display: inline-block;
    min-width: 56px;
    color: #6b7280;
  }

  &__steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &__step {
    padding: 12px;
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    background: #ffffff;
  }

  &__step-head {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 8px;
    font-size: 13px;
  }

  &__step-type {
    padding: 0 6px;
    border-radius: 4px;
    font-weight: 600;
    background: #e5e7eb;
    color: #374151;
  }

  &__step-name {
    font-weight: 600;
  }

  &__step-source,
  &__step-duration {
    color: #6b7280;
  }

  &__block {
    margin-top: 6px;
  }

  &__block-label {
    font-size: 12px;
    color: #6b7280;
    margin-bottom: 2px;
  }

  &__pre {
    margin: 0;
    padding: 8px;
    border-radius: 6px;
    background: #f3f4f6;
    color: #1f2937;
    font-size: 12px;
    white-space: pre-wrap;
    word-break: break-all;
  }
}
</style>
