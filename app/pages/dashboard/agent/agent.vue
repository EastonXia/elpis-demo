<template>
  <div class="agent-page">
    <h2 class="agent-page__title">项目助手</h2>

    <AgentChat
      :agent-name="AGENT_NAME"
      :api-base="API_BASE"
      :thread-enabled="threadEnabled"
      @run-complete="onRunComplete"
    />

    <div v-if="lastRunId" class="agent-page__run">
      <span class="agent-page__label">runId</span>
      <code class="agent-page__run-id">{{ lastRunId }}</code>
      <button type="button" class="agent-page__btn" @click="copyRunId">
        {{ copied ? '已复制' : '复制' }}
      </button>
      <button type="button" class="agent-page__btn agent-page__btn--primary" @click="goTrace">
        去 Trace 回放
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useMenuStore } from '$saraStore/menu.js';
import AgentChat from '../../widgets/agent-chat/agent-chat.vue';

const AGENT_NAME = 'project-assistant';
const API_BASE = '/api/ai';
const TRACE_PATH = '/view/dashboard/trace';
const TRACE_MENU_KEY = 'agent-trace';

const route = useRoute();
const router = useRouter();
const menuStore = useMenuStore();

const lastRunId = ref('');
const copied = ref(false);

// 菜单异步加载：menu 未就绪时为 false，就绪后 computed 自动更新
const threadEnabled = computed(() =>
  Boolean(menuStore.findMenuItem({ key: 'key', value: route.query.key })?.agentConfig?.threadEnabled)
);

function onRunComplete(payload) {
  lastRunId.value = payload?.runId ?? '';
  copied.value = false;
}

async function copyRunId() {
  if (!lastRunId.value) {
    return;
  }
  try {
    await navigator.clipboard.writeText(lastRunId.value);
    copied.value = true;
  } catch (e) {
    // 剪贴板不可用时保持原状，runId 仍可手动选中复制
    copied.value = false;
  }
}

// 与顶部菜单同一套 query：key 决定高亮，proj_key 决定项目上下文，缺一则菜单不切换
function goTrace() {
  router.push({
    path: TRACE_PATH,
    query: {
      proj_key: route.query.proj_key,
      key: TRACE_MENU_KEY,
      runId: lastRunId.value,
    },
  });
}
</script>

<style lang="less" scoped>
// 页面自带浅色底与深色字，保证在 dashboard 下可读
.agent-page {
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

  &__run {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
    font-size: 13px;
  }

  &__label {
    color: #6b7280;
  }

  &__run-id {
    padding: 2px 6px;
    border-radius: 4px;
    background: #e5e7eb;
    color: #1f2937;
    word-break: break-all;
  }

  &__btn {
    padding: 4px 12px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    background: #ffffff;
    color: #1f2937;
    font: inherit;
    cursor: pointer;

    &--primary {
      background: #dbeafe;
      border-color: #93c5fd;
      color: #1e3a8a;
      font-weight: 600;
    }
  }
}
</style>
