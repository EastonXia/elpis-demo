<template>
  <div class="agent-chat">
    <div ref="scrollRef" class="agent-chat__messages">
      <div v-if="messages.length === 0" class="agent-chat__empty">输入问题开始对话</div>

      <div
        v-for="msg in messages"
        :key="msg.id"
        class="agent-chat__row"
        :class="`agent-chat__row--${msg.role}`"
      >
        <div class="agent-chat__role">{{ msg.role === 'user' ? '用户' : '助手' }}</div>

        <div class="agent-chat__bubble" :class="`agent-chat__bubble--${msg.role}`">
          <template v-if="msg.role === 'assistant'">
            <!-- 时间线在正文上方：全部 step 按到达顺序渲染，step 事件到达即插入，不等 done -->
            <ol v-if="msg.steps.length > 0" class="agent-chat__timeline">
              <li v-for="(step, idx) in msg.steps" :key="idx" class="agent-chat__timeline-item">
                <ToolCallCard v-if="isToolStep(step)" :step="step" />
                <div v-else class="agent-chat__step-line">
                  <span class="agent-chat__step-type" :class="`agent-chat__step-type--${step.type}`">{{ step.type }}</span>
                  <span class="agent-chat__step-summary">{{ stepSummary(step) }}</span>
                </div>
              </li>
            </ol>

            <div v-if="msg.status === 'streaming' && !msg.text" class="agent-chat__hint">正在思考…</div>
            <div v-if="msg.text" class="agent-chat__text">{{ msg.text }}</div>

            <div v-if="msg.status === 'error'" class="agent-chat__error">运行失败：{{ msg.error }}</div>
            <div v-if="msg.status === 'interrupted'" class="agent-chat__error">{{ msg.error }}</div>
          </template>

          <div v-else class="agent-chat__text">{{ msg.text }}</div>
        </div>
      </div>
    </div>

    <form class="agent-chat__composer" @submit.prevent="send">
      <textarea
        v-model="input"
        class="agent-chat__input"
        rows="2"
        placeholder="输入问题，Enter 发送，Shift+Enter 换行"
        @keydown="onKeydown"
      />
      <button v-if="!running" type="submit" class="agent-chat__btn agent-chat__btn--send" :disabled="!canSend">
        发送
      </button>
      <button v-else type="button" class="agent-chat__btn agent-chat__btn--stop" @click="stop">
        停止
      </button>
    </form>
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';

import ToolCallCard from '../tool-call-card/tool-call-card.vue';
import { stepSummary } from '../tool-call-card/step-format.js';
import { mergeSteps, runAgentStream } from './agent-chat-stream.js';

const props = defineProps({
  agentName: { type: String, default: 'project-assistant' },
  apiBase: { type: String, default: '/api/ai' },
  // 由菜单 agentConfig.threadEnabled 传入；开启后带 threadId 追问，threadId 存 sessionStorage
  threadEnabled: { type: Boolean, default: false },
});

const emit = defineEmits(['run-complete']);

// ---------- Thread（会话 ID） ----------

const threadId = ref('');
let threadLoadedFor = '';

function threadStorageKey() {
  return `elpis-agent-thread:${props.agentName}`;
}

function loadThreadId() {
  threadLoadedFor = threadStorageKey();
  if (!props.threadEnabled) {
    threadId.value = '';
    return;
  }
  try {
    threadId.value = sessionStorage.getItem(threadStorageKey()) ?? '';
  } catch (e) {
    // sessionStorage 不可用（隐私模式等）时退化为无状态对话
    threadId.value = '';
  }
}

function saveThreadId(id) {
  if (!props.threadEnabled || typeof id !== 'string' || id === '') {
    return;
  }
  threadId.value = id;
  try {
    sessionStorage.setItem(threadStorageKey(), id);
  } catch (e) {
    // 写入失败不影响本轮对话，仅丢失刷新后的续接能力
  }
}

// 异步菜单就绪前 threadEnabled 可能为 false，发送前确认已按当前 agent 读过一次
function ensureThreadIdLoaded() {
  if (threadLoadedFor !== threadStorageKey()) {
    loadThreadId();
  }
}

watch([() => props.threadEnabled, () => props.agentName], loadThreadId, { immediate: true });

// skill / tool 用卡片展示；plan / observe / final 等用一行摘要。两者都保留在时间线中
function isToolStep(step) {
  return step.type === 'skill' || step.type === 'tool';
}

const messages = ref([]);
const input = ref('');
const running = ref(false);
const scrollRef = ref(null);
let seq = 0;
let abortCtrl = null;

const canSend = computed(() => input.value.trim() !== '' && !running.value);

function scrollToBottom() {
  nextTick(() => {
    const el = scrollRef.value;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  });
}

function onKeydown(event) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault();
    send();
  }
}

function stop() {
  abortCtrl?.abort();
}

async function send() {
  const text = input.value.trim();
  if (text === '' || running.value) {
    return;
  }
  input.value = '';

  ensureThreadIdLoaded();

  messages.value.push({ id: ++seq, role: 'user', text, steps: [], status: 'done', error: '', runId: '' });
  messages.value.push({ id: ++seq, role: 'assistant', text: '', steps: [], status: 'streaming', error: '', runId: '' });
  const target = messages.value[messages.value.length - 1];

  running.value = true;
  const controller = new AbortController();
  abortCtrl = controller;
  let finished = false;
  scrollToBottom();

  try {
    await runAgentStream({
      url: `${props.apiBase.replace(/\/$/, '')}/agent/run/stream`,
      body: {
        agent: props.agentName,
        input: text,
        ...(threadId.value ? { threadId: threadId.value } : {}),
      },
      signal: controller.signal,
      onEvent: (eventName, data) => {
        if (eventName === 'delta') {
          if (data && typeof data.delta === 'string') {
            target.text += data.delta;
          }
        } else if (eventName === 'step') {
          // step 立刻入时间线，不等待回答
          if (data && typeof data.type === 'string') {
            target.steps.push(data);
          }
        } else if (eventName === 'done') {
          finished = true;
          if (data && typeof data === 'object') {
            target.runId = data.runId ?? '';
            saveThreadId(data.threadId);
            if (typeof data.output === 'string' && data.output !== '') {
              target.text = data.output;
            }
            // 补齐缺失的 step，保留 plan / observe / final
            target.steps = mergeSteps(target.steps, data.steps);
          }
          target.status = 'done';
          emit('run-complete', { runId: target.runId, steps: [...target.steps] });
        } else if (eventName === 'error') {
          finished = true;
          target.status = 'error';
          target.error = data?.message || '未知错误';
        }
        scrollToBottom();
      },
    });

    if (!finished) {
      target.status = 'interrupted';
      target.error = '连接已中断，以上为已收到的内容';
    }
  } catch (err) {
    if (err?.name === 'AbortError') {
      target.status = 'interrupted';
      target.error = '已停止生成，以上为已收到的内容';
    } else {
      target.status = 'error';
      target.error = err?.message || String(err);
    }
  } finally {
    running.value = false;
    abortCtrl = null;
    scrollToBottom();
  }
}

onBeforeUnmount(() => {
  abortCtrl?.abort();
});
</script>

<style lang="less" scoped>
// 浅色底 + 深色字，显式声明颜色，不依赖全局 dark 主题变量
.agent-chat {
  display: flex;
  flex-direction: column;
  min-height: 360px;
  height: 100%;
  background: #ffffff;
  color: #1f2937;
  color-scheme: light;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  font-size: 14px;
  line-height: 1.6;

  &__messages {
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  &__empty {
    text-align: center;
    color: #6b7280;
    padding: 40px 0;
  }

  &__row {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-bottom: 16px;

    &--user {
      align-items: flex-end;
    }

    &--assistant {
      align-items: flex-start;
    }
  }

  &__role {
    font-size: 12px;
    font-weight: 600;
    color: #374151;
  }

  &__bubble {
    max-width: 80%;
    padding: 10px 14px;
    border-radius: 10px;
    color: #1f2937;
    word-break: break-word;

    &--user {
      background: #dbeafe;
      border: 1px solid #bfdbfe;
    }

    &--assistant {
      background: #f3f4f6;
      border: 1px solid #e5e7eb;
    }
  }

  &__text {
    white-space: pre-wrap;
    color: #1f2937;
  }

  &__hint {
    color: #374151;
    font-style: italic;
  }

  &__timeline {
    list-style: none;
    margin: 0 0 8px;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  &__timeline-item {
    min-width: 0;
  }

  &__step-line {
    display: flex;
    align-items: baseline;
    flex-wrap: wrap;
    gap: 6px;
    padding: 2px 4px;
    font-size: 12px;
    color: #1f2937;
  }

  &__step-type {
    display: inline-block;
    padding: 0 6px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;
    background: #e5e7eb;
    color: #374151;

    &--plan {
      background: #ede9fe;
      color: #5b21b6;
    }

    &--observe {
      background: #e0f2fe;
      color: #075985;
    }

    &--final {
      background: #dbeafe;
      color: #1e40af;
    }
  }

  &__step-summary {
    color: #1f2937;
    word-break: break-all;
  }

  &__error {
    margin-top: 6px;
    font-size: 13px;
    color: #b91c1c;
  }

  &__composer {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    padding: 12px;
    border-top: 1px solid #e5e7eb;
    background: #f9fafb;
  }

  &__input {
    flex: 1;
    min-height: 40px;
    max-height: 160px;
    resize: vertical;
    padding: 8px 10px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    background: #ffffff;
    color: #1f2937;
    font: inherit;
    color-scheme: light;

    &::placeholder {
      color: #9ca3af;
      opacity: 1;
    }
  }

  &__btn {
    padding: 8px 16px;
    border-radius: 6px;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    border: 1px solid transparent;

    &--send {
      background: #dbeafe;
      color: #1e3a8a;
      border-color: #93c5fd;

      &:disabled {
        background: #e5e7eb;
        color: #6b7280;
        border-color: #d1d5db;
        cursor: not-allowed;
      }
    }

    &--stop {
      background: #fee2e2;
      color: #991b1b;
      border-color: #fca5a5;
    }
  }
}
</style>
