import { Controller, Get, Post } from '@eastonshay/sara/dist/nest';
import { BaseController } from '@eastonshay/sara/dist/common/base/base.controller';
import { ConfigService } from '@eastonshay/sara/dist/config/config.service';
import { RetrieverService } from '@eastonshay/sara/dist/ai/rag/retriever.service';
import type { IngestResult } from '@eastonshay/sara/dist/ai/rag/retriever.service';
import { EvalService } from './eval.service';

/**
 * 回归报告读取接口（业务层）。报告由终端 npm run eval 生成，本接口只读文件，不触发运行。
 * 鉴权沿用全局 ApiSignGuard。
 */
@Controller('api/eval')
export class EvalController extends BaseController {
  constructor(
    private readonly evalService: EvalService,
    private readonly retrieverService: RetrieverService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  @Get('report')
  getReport() {
    return this.success(this.evalService.getReport());
  }

  /**
   * 灌库接口（宿主自有）。目录只从配置 ai.store.vector.fixturesPath 读取，不接受请求体传路径。
   */
  @Post('ingest')
  async ingest() {
    const dir = this.config.get<{ store?: { vector?: { fixturesPath?: string } } }>('ai')?.store?.vector?.fixturesPath;
    if (!dir) {
      return this.fail('ai.store.vector.fixturesPath 未配置', 500);
    }
    const result: IngestResult = await this.retrieverService.ingestFromDirectory(dir);
    return this.success(result);
  }
}
