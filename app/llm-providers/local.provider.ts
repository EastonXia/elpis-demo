import type { LlmChatOptions, LlmMessage, LlmProvider } from "@eastonshay/sara/app/ai/llm/llm.interface";

/** 固定回复文本，用于验证「内网自部署」扩展路径已走通。 */
export const LOCAL_REPLY = "[local] 内网自部署模型返回";

/**
 * Local Provider：模拟内网自部署模型这一类扩展，不发任何 HTTP 请求、不依赖本机端口。
 * chat() 返回固定文字，stream 时把这句话按字切片逐段 yield。
 */
export class LocalProvider implements LlmProvider {
  async chat(_messages: LlmMessage[], _options?: LlmChatOptions): Promise<string> {
    return LOCAL_REPLY;
  }

  async *streamChat(_messages: LlmMessage[], _options?: LlmChatOptions): AsyncIterable<string> {
    for (const ch of Array.from(LOCAL_REPLY)) {
      yield ch;
    }
  }
}
