// step 展示用的格式化工具，agent-chat 与 tool-call-card 共用。

export const PREVIEW_MAX = 160;

/** 把任意入参 / 结果转成短文本；按码点截断，避免把代理对切成两半 */
export function previewValue(value) {
  if (value === undefined || value === null) {
    return '';
  }
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  const chars = Array.from(text);
  return chars.length > PREVIEW_MAX ? `${chars.slice(0, PREVIEW_MAX).join('')}…` : text;
}

/** 非 skill/tool 步骤的一行摘要：轮次 + 名称 + 关键字段（错误优先，其次结果，再次入参） */
export function stepSummary(step) {
  const parts = [];
  if (step.round !== undefined) {
    parts.push(`第 ${step.round} 轮`);
  }
  if (step.name) {
    parts.push(step.name);
  }
  const body = step.error ?? step.output ?? step.input;
  if (body !== undefined && body !== null) {
    parts.push(previewValue(body));
  }
  return parts.join(' · ');
}
