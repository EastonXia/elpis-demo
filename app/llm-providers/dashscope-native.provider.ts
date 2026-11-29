import type { LlmChatOptions, LlmMessage, LlmProvider } from "@eastonshay/sara/app/ai/llm/llm.interface";

export interface DashscopeNativeOptions {
  /** 原生网关地址，例如 https://dashscope.aliyuncs.com/api/v1 */
  baseURL: string;
  apiKey: string;
  model: string;
}

/** DashScope 原生协议请求体形状（对照标本，仅描述结构） */
export interface DashscopeNativeRequestBody {
  model: string;
  input: { messages: LlmMessage[] };
  parameters: { result_format: "message"; incremental_output?: boolean };
}

/**
 * DashScope 原生协议 Provider：原生协议对照标本。
 * 本节只写出请求形状，不调用；chat / streamChat 明确抛错，不发任何 HTTP。
 */
export class DashscopeNativeProvider implements LlmProvider {
  constructor(private readonly options: DashscopeNativeOptions) {}

  /** 组装原生协议请求体（纯函数，不发请求） */
  buildRequestBody(messages: LlmMessage[], options: LlmChatOptions = {}, stream = false): DashscopeNativeRequestBody {
    return {
      model: options.model ?? this.options.model,
      input: { messages },
      parameters: {
        result_format: "message",
        ...(stream ? { incremental_output: true } : {}),
      },
    };
  }

  async chat(_messages: LlmMessage[], _options?: LlmChatOptions): Promise<string> {
    throw new Error("DashscopeNativeProvider 本节不调用，仅作原生协议对照标本");
  }

  async *streamChat(_messages: LlmMessage[], _options?: LlmChatOptions): AsyncIterable<string> {
    throw new Error("DashscopeNativeProvider 本节不调用，仅作原生协议对照标本");
  }
}
