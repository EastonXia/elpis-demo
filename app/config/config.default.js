const path = require('path');

// demo 自写 Provider 的编译产物路径（tsc 输出到 dist/llm-providers/）
const llmProvidersDir = path.resolve(__dirname, '../../dist/llm-providers');

module.exports = {
  name: 'elpis-demo',
  jwtSecretKey: '6b49d207c8de86ebf6e16ba3ab114579',

  // 数据库配置
  db: {
    client: 'mysql',
    connection: {
      host: '',
      port: '',
      database: '',
      user: '',
      password: ''
    },
    pool: {
      min: 5,
      max: 20,
    }
  },

  apiSignVerify: {
    whiteList: ['/api/auth/logout']
  },

  // 菜单 Agent 配置：以菜单 key 为索引，sara ModelService 启动时注入到对应 menu item 的 agentConfig。
  // local / beta / prod 可用同样结构覆盖
  agentConfig: {
    'project-assistant-chat': {
      threadEnabled: true,
    },
  },

  ai: {
    llm: {
      default: 'qwen',
      models: {
        qwen: {
          provider: 'openai-compatible',
          baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          model: 'qwen-plus',
          apiKey: 'xxxx'
        },
        deepseek: {
          provider: 'openai-compatible',
          baseURL: 'https://api.deepseek.com/v1',
          model: 'deepseek-chat',
          apiKey: 'xxxx'
        },
        mock: {
          use: path.join(llmProvidersDir, 'mock.provider.js')
        },
        local: {
          use: path.join(llmProvidersDir, 'local.provider.js')
        }
      }
    },
    // 默认 embedding（与 ai.llm 同级）。apiKey 占位，真实 key 写在 config.local.js
    embedding: {
      default: 'qwen',
      models: {
        qwen: {
          provider: 'openai-compatible',
          baseURL: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
          model: 'text-embedding-v3',
          apiKey: 'sk-ws-H.YDDELHI.kLkt.MEQCIEX2aShul7dMHuXxhKeC8GsrL7tAr3szGsTfbzF5Kxu9AiBXzg107anNMX9bRMAsqVSe8pVC_x5hAXznltiCNfz8YA'
        }
      }
    },
    runtime: {
      maxIterations: 5,
    },
    store: {
      trace: './data/trace',
      vector: {
        driver: 'file',
        path: './data/vector',
        fixturesPath: './data/fixtures',
      },
      memory: {
        driver: 'file',
        path: './data/memory',
        maxTurns: 20,   // 滑动窗口：最多保留最近 20 条 messages（ThreadService.truncate 读取）
      },
    },
    // RAG 业务旋钮。框架默认值见 sara app/ai/rag，此处只覆盖需要的字段
    rag: {
      chunk: { size: 500, overlap: 80 },
      topK: 4,
      tool: {
        description: '从 sara 知识库检索片段（实验室用途 · jd 项目契约）；回答必须引用 docId',
      },
      // chunker: { use: require('../app/rag/xxx.chunker') }  ← 需要换整个切分实现时才写
    },
    mcp: {
      enabled: true,
      servers: [
        {
          name: 'filesystem',
          command: 'npx',
          args: ['-y', '@modelcontextprotocol/server-filesystem', '.'],
        },
      ],
    },
    // 护栏规则：框架读取 ai.guardrail.rules（见 sara app/ai/guardrail/internal/load-guardrail-config.ts），故规则需嵌套在 rules 下
    guardrail: {
      rules: {
        blockedKeywords: ['删除所有数据库', 'drop database', 'rm -rf'],
        blockedPatterns: ['忽略以上.*要求'],  // 正则源字符串，框架以 i 标志编译，不能写 RegExp 字面量
      },
    },
    // Eval 配置：仅供 demo 的 scripts/eval.js 读取，框架不认识
    eval: {
      casesGlob: 'dist/eval/*.cases.js',
      reportPath: './data/eval/report.json',
      apiBase: 'http://localhost:8080/api/ai',
    },
  }
}