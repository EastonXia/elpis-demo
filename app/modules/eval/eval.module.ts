import { Module } from '@eastonshay/sara/dist/nest';
import { RagModule } from '@eastonshay/sara/dist/ai/rag/rag.module';
import { EvalController } from './eval.controller';
import { EvalService } from './eval.service';

@Module({
  imports: [RagModule],
  controllers: [EvalController],
  providers: [EvalService],
})
export class EvalModule {}
