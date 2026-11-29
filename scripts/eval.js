/**
 * Agent 回归跑批脚本（demo 自有，纯 node，不进框架）。入口：npm run eval
 *
 * - 配置：app/config/config.default.js → ai.eval（casesGlob / reportPath / apiBase）
 * - 断言：框架提供的 runAssertions（@eastonshay/sara/dist/ai/eval/assertions）
 * - 调用：先登录拿 token cookie，再 POST /agent/run（走真实 HTTP，鉴权与 DTO 校验一并覆盖），不 import Orchestrator
 * - 报告：写入 reportPath，结构 { suite, ranAt, results[], passCount, failCount }，供 /api/eval/report 与 eval 页读取
 * - 退出码：有 fail 时 exit(1)，为 CI 留口
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const config = require(path.join(ROOT, 'app/config/config.default.js'));
const { runAssertions } = require('@eastonshay/sara/dist/ai/eval/assertions');

const evalConf = config.ai.eval;
const apiBase = evalConf.apiBase.replace(/\/$/, '');
const origin = new URL(apiBase).origin;
const reportPath = path.resolve(ROOT, evalConf.reportPath);

// 与 sara ApiSignGuard / 前端 curl 同一签名 key
const SIGN_KEY = 'fjoq23uj90JW0J039JFWJ3J3J032JFVXER';

function signHeaders() {
  const st = Date.now();
  return {
    s_sign: crypto.createHash('md5').update(`${SIGN_KEY}_${st}`).digest('hex'),
    s_t: String(st),
  };
}

/** 支持 dir/*.suffix 形式的单层 glob，避免引入额外依赖 */
function resolveCaseFiles(pattern) {
  const abs = path.resolve(ROOT, pattern);
  const dir = path.dirname(abs);
  const escaped = path.basename(abs).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  const re = new RegExp(`^${escaped}$`);
  return fs
    .readdirSync(dir)
    .filter(file => re.test(file))
    .sort()
    .map(file => path.join(dir, file));
}

async function api(method, url, cookie, body) {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie, ...signHeaders() },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!json.success) {
    throw new Error(json.message || `HTTP ${res.status}`);
  }
  return json.data;
}

async function login() {
  const res = await fetch(`${origin}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...signHeaders() },
    body: JSON.stringify({
      username: process.env.EVAL_USER || 'eval',
      password: process.env.EVAL_PASS || 'eval',
    }),
  });
  const setCookie = res.headers.getSetCookie ? res.headers.getSetCookie().join(';') : res.headers.get('set-cookie') || '';
  const match = /token=([^;]+)/.exec(setCookie);
  if (!match) {
    throw new Error(`登录失败，未拿到 token cookie（HTTP ${res.status}）`);
  }
  return `token=${match[1]}`;
}

/** 单个 case：turns 多轮时同一 threadId 连跑，只对最后一轮断言 */
async function runCase(agentCase, cookie) {
  const turns = Array.isArray(agentCase.turns) && agentCase.turns.length > 0
    ? agentCase.turns
    : [{ input: agentCase.input, assert: agentCase.assert }];

  let threadId;
  let last;
  try {
    for (const turn of turns) {
      const body = { agent: agentCase.agent, input: turn.input };
      if (threadId) {
        body.threadId = threadId;
      }
      last = await api('POST', `${apiBase}/agent/run`, cookie, body);
      threadId = last.threadId || threadId;
    }
  } catch (err) {
    return { id: agentCase.id, pass: false, reason: err.message };
  }

  const verdict = runAssertions(last, turns[turns.length - 1].assert || {});
  return { id: agentCase.id, pass: verdict.pass, reason: verdict.reason || '' };
}

async function main() {
  let files;
  try {
    files = resolveCaseFiles(evalConf.casesGlob);
  } catch (err) {
    throw new Error(`读取 casesGlob 失败（请先 npm run build:modules）：${err.message}`);
  }
  if (files.length === 0) {
    throw new Error(`casesGlob 未匹配到文件：${evalConf.casesGlob}`);
  }

  const suites = files.map(file => {
    const mod = require(file);
    return mod.default || mod;
  });

  const cookie = await login();
  // rag-fixture 依赖索引，先灌库
  await api('POST', `${apiBase}/rag/ingest`, cookie, { path: './data/fixtures' });

  const results = [];
  for (const suite of suites) {
    for (const agentCase of suite.cases) {
      const result = await runCase(agentCase, cookie);
      results.push(result);
      const tag = result.pass ? 'PASS' : 'FAIL';
      const detail = result.pass ? '' : `  ← ${result.reason}`;
      console.log(`[${tag}] ${result.id}${detail}`);
    }
  }

  const passCount = results.filter(r => r.pass).length;
  const failCount = results.length - passCount;
  const report = {
    suite: suites.map(s => s.name).join(','),
    ranAt: new Date().toISOString(),
    results,
    passCount,
    failCount,
  };

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

  console.log(`\n合计 ${results.length}：pass ${passCount} / fail ${failCount}`);
  console.log(`报告已写入 ${path.relative(ROOT, reportPath)}`);

  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error(`[eval] ${err.message}`);
  process.exit(1);
});
