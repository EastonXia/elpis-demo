<template>
  <div class="tool-call-card" :class="`tool-call-card--${step.type}`">
    <div class="tool-call-card__head">
      <span class="tool-call-card__type">{{ step.type }}</span>
      <span class="tool-call-card__name">{{ step.name || '未命名' }}</span>
      <span v-if="sourceLabel" class="tool-call-card__source">{{ sourceLabel }}</span>
      <span v-if="step.round !== undefined" class="tool-call-card__round">第 {{ step.round }} 轮</span>
    </div>

    <div v-if="step.input !== undefined" class="tool-call-card__row">
      <span class="tool-call-card__key">入参</span>
      <pre class="tool-call-card__value">{{ preview(step.input) }}</pre>
    </div>

    <div v-if="step.output !== undefined" class="tool-call-card__row">
      <span class="tool-call-card__key">结果</span>
      <pre class="tool-call-card__value">{{ preview(step.output) }}</pre>
    </div>

    <div v-if="step.error" class="tool-call-card__error">{{ step.error }}</div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

import { previewValue } from './step-format.js';

const props = defineProps({
  step: { type: Object, required: true },
});

const SOURCE_LABELS = {
  builtin: '内置',
  mcp: 'MCP',
};

// source 可选：未知取值原样显示，避免信息丢失
const sourceLabel = computed(() => {
  const source = props.step.source;
  if (!source) {
    return '';
  }
  return SOURCE_LABELS[source] ?? String(source);
});

const preview = previewValue;
</script>

<style lang="less" scoped>
// 浅底深字，显式声明颜色，不依赖全局 dark 主题变量
.tool-call-card {
  background: #ffffff;
  color: #1f2937;
  color-scheme: light;
  border: 1px solid #cbd5e1;
  border-left-width: 3px;
  border-radius: 6px;
  padding: 6px 8px;
  font-size: 13px;
  line-height: 1.5;

  &--skill {
    border-left-color: #16a34a;
  }

  &--tool {
    border-left-color: #d97706;
  }

  &__head {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px;
  }

  &__type {
    display: inline-block;
    padding: 0 6px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    background: #e5e7eb;
    color: #374151;
  }

  &--skill &__type {
    background: #dcfce7;
    color: #166534;
  }

  &--tool &__type {
    background: #fef3c7;
    color: #92400e;
  }

  &__name {
    font-weight: 600;
    color: #1f2937;
  }

  &__source {
    font-size: 12px;
    padding: 0 6px;
    border-radius: 4px;
    background: #e0e7ff;
    color: #3730a3;
  }

  &__round {
    font-size: 12px;
    color: #4b5563;
  }

  &__row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    margin-top: 4px;
  }

  &__key {
    flex-shrink: 0;
    font-size: 12px;
    color: #4b5563;
  }

  &__value {
    margin: 0;
    flex: 1;
    min-width: 0;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 12px;
    color: #1f2937;
    white-space: pre-wrap;
    word-break: break-all;
  }

  &__error {
    margin-top: 4px;
    font-size: 12px;
    color: #b91c1c;
  }
}
</style>
