import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
const vfs = require('pdfmake/build/vfs_fonts');
import pdfMake from 'pdfmake';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  //pdfMake.vfs = vfs;
  app.enableCors();
  await app.listen(process.env.PORT || 8081);
}
bootstrap();