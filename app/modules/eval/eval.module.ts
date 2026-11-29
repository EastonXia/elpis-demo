import { Module } from '@eastonshay/sara/dist/nest';
import { EvalController } from './eval.controller';
import { EvalService } from './eval.service';

@Module({
  controllers: [EvalController],
  providers: [EvalService],
})
export class EvalModule {}
