import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { createServer } from 'node:http';

async function bootstrap() {
  const { AppModule } = await import('./app.module.js');
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // '사건 파일 올리기'로 사건 여러 건을 한 번에 받으므로 기본(100kb)보다 크게
  app.useBodyParser('json', { limit: '2mb' });
  app.setGlobalPrefix('api');
  await app.listen(process.env.PORT ?? 4000);
}
if (process.env.MAINTENANCE_MODE === '1') {
  createServer((_req, res) => {
    res.writeHead(503, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Retry-After': '300',
    });
    res.end(JSON.stringify({ statusCode: 503, message: '서비스 점검 중입니다. 잠시 후 다시 시도해 주세요.' }));
  }).listen(process.env.PORT ?? 4000);
} else {
  await bootstrap();
}
