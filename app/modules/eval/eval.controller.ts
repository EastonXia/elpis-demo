import { Controller, Get } from '@eastonshay/sara/dist/nest';
import { BaseController } from '@eastonshay/sara/dist/common/base/base.controller';
import { EvalService } from './eval.service';

/**
 * 回归报告读取接口（业务层）。报告由终端 npm run eval 生成，本接口只读文件，不触发运行。
 * 鉴权沿用全局 ApiSignGuard。
 */
@Controller('api/eval')
export class EvalController extends BaseController {
  constructor(private readonly evalService: EvalService) {
    super();
  }

  @Get('report')
  getReport() {
    return this.success(this.evalService.getReport());
  }
}
