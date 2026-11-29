import { Injectable } from '@eastonshay/sara/dist/nest';
import { ConfigService } from '@eastonshay/sara/dist/config/config.service';
import * as fs from 'fs';
import * as path from 'path';

/** 回归报告结构，与 scripts/eval.js 写入的 reportPath 文件同构 */
export interface EvalReportResult {
  id: string;
  pass: boolean;
  reason?: string;
}

export interface EvalReport {
  suite: string;
  ranAt: string;
  results: EvalReportResult[];
  passCount: number;
  failCount: number;
}

const EMPTY_REPORT: EvalReport = { suite: '', ranAt: '', results: [], passCount: 0, failCount: 0 };

@Injectable()
export class EvalService {
  constructor(private readonly config: ConfigService) {}

  /** 读取 ai.eval.reportPath 指向的报告文件；文件不存在时返回空报告 */
  getReport(): EvalReport {
    const evalConfig = this.config.get<{ eval?: { reportPath?: string } }>('ai')?.eval;
    const reportPath = path.resolve(process.cwd(), evalConfig?.reportPath ?? './data/eval/report.json');
    if (!fs.existsSync(reportPath)) {
      return { ...EMPTY_REPORT, results: [] };
    }
    const raw = fs.readFileSync(reportPath, 'utf8');
    return JSON.parse(raw) as EvalReport;
  }
}
