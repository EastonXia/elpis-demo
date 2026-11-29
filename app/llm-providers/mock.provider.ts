import type { LlmChatOptions, LlmMessage, LlmProvider } from "@eastonshay/sara/app/ai/llm/llm.interface";

/** 固定回复文本，便于在断网 / Eval 复现时一眼辨认返回来自 Mock。 */
export const MOCK_REPLY = "[mock] 这是 Mock Provider 的固定回复，未调用任何模型。";

/**
 * Mock Provider：不发任何 HTTP 请求，chat() 返回固定文字，
 * stream 时把同一句话按字切片逐段 yield。
 */
export class MockProvider implements LlmProvider {
  async chat(_messages: LlmMessage[], _options?: LlmChatOptions): Promise<string> {
    return MOCK_REPLY;
  }

  async *streamChat(_messages: LlmMessage[], _options?: LlmChatOptions): AsyncIterable<string> {
    for (const ch of Array.from(MOCK_REPLY)) {
      yield ch;
    }
  }
}
