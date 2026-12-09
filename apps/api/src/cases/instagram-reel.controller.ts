import { Controller, Get } from '@nestjs/common';
import { InstagramReelService } from './instagram-reel.service.js';

@Controller('cases/reels')
export class InstagramReelController {
  constructor(private readonly instagram: InstagramReelService) {}

  @Get('latest-video')
  latest() { return this.instagram.latest(); }
}
