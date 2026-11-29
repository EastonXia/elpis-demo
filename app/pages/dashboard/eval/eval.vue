<template>
  <div class="eval-page">
    <h2 class="eval-page__title">Agent 回归</h2>
    <p class="eval-page__tip">回归在终端跑 —— npm run eval，本页看最近一次报告。</p>

    <div class="eval-page__actions">
      <button type="button" class="eval-page__btn" :disabled="ingesting" @click="onIngest">
        灌库
      </button>
      <button type="button" class="eval-page__btn eval-page__btn--primary" :disabled="loading" @click="loadReport">
        刷新报告
      </button>
    </div>

    <p v-if="ingestResult" class="eval-page__ingest">
      ingested：{{ ingestResult.ingested }}，chunks：{{ ingestResult.chunks }}
    </p>

    <div class="eval-page__summary">
      <span>ranAt：{{ report.ranAt || '' }}</span>
      <span>passCount：{{ report.passCount }}</span>
      <span>failCount：{{ report.failCount }}</span>
    </div>

    <el-table :data="report.results" stripe style="width: 100%">
      <el-table-column prop="id" label="id" min-width="180">
        <template #default="{ row }">
          <span class="eval-page__id">{{ row.id }}</span>
        </template>
      </el-table-column>
      <el-table-column label="结果" width="100">
        <template #default="{ row }">
          <span v-if="row.pass" class="eval-page__badge eval-page__badge--pass">pass</span>
          <span v-else class="eval-page__badge eval-page__badge--fail">fail</span>
        </template>
      </el-table-column>
      <el-table-column prop="reason" label="reason" min-width="240">
        <template #default="{ row }">
          <span class="eval-page__reason">{{ row.reason || '' }}</span>
        </template>
      </el-table-column>
    </el-table>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import $curl from '$saraCurl';

const loading = ref(false);
const ingesting = ref(false);
const ingestResult = ref(null);
const report = ref({ suite: '', ranAt: '', results: [], passCount: 0, failCount: 0 });

// 报告接口走 /api，灌库走 /api/ai（与 agent 同一鉴权链路）
const REPORT_API = '/api/eval/report';
const INGEST_API = '/api/ai/rag/ingest';
const FIXTURES_PATH = './data/fixtures';

async function loadReport() {
  loading.value = true;
  const res = await $curl({
    method: 'get',
    url: REPORT_API,
    errorMessages: '获取回归报告失败',
  });
  loading.value = false;
  if (!res || !res.success || !res.data) {
    return;
  }
  report.value = {
    suite: res.data.suite ?? '',
    ranAt: res.data.ranAt ?? '',
    results: Array.isArray(res.data.results) ? res.data.results : [],
    passCount: res.data.passCount ?? 0,
    failCount: res.data.failCount ?? 0,
  };
}

async function onIngest() {
  ingesting.value = true;
  const res = await $curl({
    method: 'post',
    url: INGEST_API,
    data: { path: FIXTURES_PATH },
    errorMessages: '灌库失败',
  });
  ingesting.value = false;
  if (!res || !res.success || !res.data) {
    return;
  }
  ingestResult.value = res.data;
}

onMounted(() => {
  loadReport();
});
</script>

<style lang="less" scoped>
// 页面自带浅色变量，覆盖 dashboard 暗色主题，避免 Element Plus 继承黑底黑字
.eval-page {
  color-scheme: light;
  --el-text-color-primary: #111827;
  --el-text-color-regular: #374151;
  --el-bg-color: #fff;
  --el-fill-color-lighter: #f3f4f6;
  min-height: 100%;
  box-sizing: border-box;
  padding: 24px;
  background: #fff;
  color: #374151;

  &__title {
    margin: 0 0 8px;
    font-size: 20px;
    font-weight: 600;
    color: #111827;
  }

  &__tip {
    margin: 0 0 16px;
    font-size: 14px;
    color: #374151;
  }

  &__actions {
    display: flex;
    gap: 8px;
    margin-bottom: 12px;
  }

  &__btn {
    padding: 6px 14px;
    border: 1px solid #d1d5db;
    border-radius: 6px;
    background: #fff;
    color: #111827;
    font: inherit;
    font-weight: 500;
    cursor: pointer;

    &--primary {
      background: #2563eb;
      border-color: #2563eb;
      color: #fff;
    }
  }

  &__ingest,
  &__summary {
    margin: 8px 0;
    font-size: 14px;
    color: #374151;
  }

  &__summary {
    display: flex;
    gap: 16px;
    color: #111827;
  }

  &__id {
    color: #111827 !important;
    font-weight: 500;
  }

  &__reason {
    color: #374151 !important;
  }

  &__badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;
    font-weight: 600;

    &--pass {
      background: #d1fae5;
      color: #065f46;
    }

    &--fail {
      background: #fee2e2;
      color: #991b1b;
    }
  }

  :deep(.el-select__wrapper) {
    background: #fff !important;
    box-shadow: 0 0 0 1px #d1d5db inset !important;
  }

  :deep(.el-select__selected-item) {
    color: #111827 !important;
    font-size: 14px;
    font-weight: 500;
  }

  :deep(.el-table) {
    --el-table-bg-color: #fff;
    --el-table-tr-bg-color: #fff;
    --el-table-header-bg-color: #f3f4f6;
    --el-table-text-color: #374151;
    --el-table-header-text-color: #111827;
    --el-fill-color-lighter: #f9fafb;
  }

  :deep(tr.el-table__row) {
    background: #fff !important;
  }

  :deep(tr.el-table__row--striped) {
    background: #f9fafb !important;
  }

  :deep(td.el-table__cell) {
    color: #374151 !important;
    background: inherit !important;
    font-size: 14px;
  }

  :deep(th.el-table__cell) {
    background: #f3f4f6 !important;
    color: #111827 !important;
    font-weight: 600;
  }
}
</style>
