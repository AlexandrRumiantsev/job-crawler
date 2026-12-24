import { Controller, Post } from '@nestjs/common';
import { SchedulerService } from './scheduler/scheduler.service';

@Controller('api')
export class CrawlController {
  constructor(private schedulerService: SchedulerService) {}

  @Post('/crawl')
  async triggerCrawl() {
    await this.schedulerService.start();
    return { status: 'crawl_started' };
  }
}