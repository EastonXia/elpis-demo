// agent-chat 的流式辅助模块：签名、SSE 解析、run/stream 请求、步骤合并
// 与 sara 的 app/pages/common/curl.js、api-sign.guard.ts 保持同一签名算法。

const SIGN_KEY = 'fjoq23uj90JW0J039JFWJ3J3J032JFVXER';

// ---------- MD5（仅用于 s_sign；demo 未直接依赖 md5 包，故内联） ----------

const MD5_S = [
  7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
  5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
  4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
  6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
];
const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0);

function rotl(x, c) {
  return ((x << c) | (x >>> (32 - c))) >>> 0;
}

function hexLE(v) {
  return Array.from({ length: 4 }, (_, i) => ((v >>> (i * 8)) & 0xff).toString(16).padStart(2, '0')).join('');
}

export function md5Hex(str) {
  const bytes = new TextEncoder().encode(str);
  const padLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(padLen);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const view = new DataView(buf.buffer);
  const bitLen = bytes.length * 8;
  view.setUint32(padLen - 8, bitLen >>> 0, true);
  view.setUint32(padLen - 4, Math.floor(bitLen / 2 ** 32), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let off = 0; off < padLen; off += 64) {
    const W = Array.from({ length: 16 }, (_, i) => view.getUint32(off + i * 4, true));
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F;
      let g;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }
      F = (F + A + MD5_K[i] + W[g]) >>> 0;
      A = D;
      D = C;
      C = B;
      B = (B + rotl(F, MD5_S[i])) >>> 0;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  return hexLE(a0) + hexLE(b0) + hexLE(c0) + hexLE(d0);
}

/** 与 curl.js 相同的签名头 */
export function buildSignHeaders() {
  const st = Date.now();
  return {
    s_sign: md5Hex(`${SIGN_KEY}_${st}`),
    s_t: String(st),
  };
}

// ---------- SSE 解析 ----------

/**
 * 增量 SSE 解析器：push 任意切分的文本块，按空行切出事件块。
 * onEvent(eventName, rawDataString)
 */
export function createSseParser(onEvent) {
  let buffer = '';

  function dispatch(block) {
    let eventName = 'message';
    const dataLines = [];
    for (const line of block.split('\n')) {
      if (!line || line.startsWith(':')) {
        continue;
      }
      const colon = line.indexOf(':');
      const field = colon === -1 ? line : line.slice(0, colon);
      let value = colon === -1 ? '' : line.slice(colon + 1);
      if (value.startsWith(' ')) {
        value = value.slice(1);
      }
      if (field === 'event') {
        eventName = value;
      } else if (field === 'data') {
        dataLines.push(value);
      }
    }
    if (dataLines.length > 0) {
      onEvent(eventName, dataLines.join('\n'));
    }
  }

  return {
    push(text) {
      buffer = (buffer + text).replace(/\r\n/g, '\n');
      let idx = buffer.indexOf('\n\n');
      while (idx !== -1) {
        const block = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        dispatch(block);
        idx = buffer.indexOf('\n\n');
      }
    },
    flush() {
      if (buffer.trim() !== '') {
        dispatch(buffer);
      }
      buffer = '';
    },
  };
}

function safeParse(raw) {
  try {
    return JSON.parse(raw);
  } catch (e) {
    return raw;
  }
}

/**
 * 发起 POST {url} 并逐个事件回调 onEvent(eventName, parsedData)。
 * 正常结束时 resolve；HTTP / 鉴权失败 throw Error(message)；
 * 调用方 abort 时抛出 AbortError。
 */
export async function runAgentStream({ url, body, signal, onEvent }) {
  const res = await fetch(url, {
    method: 'POST',
    credentials: 'include',
    signal,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...buildSignHeaders(),
    },
    body: JSON.stringify(body),
  });

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok || !res.body || !contentType.includes('text/event-stream')) {
    // 签名/登录失败时后端以 200 + JSON { success:false, message } 返回
    let message = `请求失败（${res.status}）`;
    try {
      const text = await res.text();
      const json = safeParse(text);
      if (json && typeof json === 'object' && json.message) {
        message = json.message;
      }
    } catch (e) {
      // 忽略读取错误，使用默认文案
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder('utf-8');
  const parser = createSseParser((eventName, raw) => onEvent(eventName, safeParse(raw)));

  while (true) {
    const { value, done } = await reader.read();
    if (done) {
      break;
    }
    // stream:true 保证多字节字符被切断时不会乱码
    parser.push(decoder.decode(value, { stream: true }));
  }
  parser.push(decoder.decode());
  parser.flush();
}

// ---------- 步骤合并 ----------

function stepKey(step) {
  return JSON.stringify([step.type, step.round, step.name ?? null, step.toolCallId ?? null]);
}

/**
 * 把 done.steps 补进已收到的 step 时间线：
 * 已经通过 step 事件收到的保持原样，缺的按出现次数补齐，不做过滤。
 */
export function mergeSteps(received, finalSteps) {
  const merged = [...received];
  if (!Array.isArray(finalSteps)) {
    return merged;
  }
  const haveCount = new Map();
  for (const step of received) {
    const key = stepKey(step);
    haveCount.set(key, (haveCount.get(key) ?? 0) + 1);
  }
  const seenCount = new Map();
  for (const step of finalSteps) {
    const key = stepKey(step);
    const n = (seenCount.get(key) ?? 0) + 1;
    seenCount.set(key, n);
    if (n > (haveCount.get(key) ?? 0)) {
      merged.push(step);
    }
  }
  return merged;
}
