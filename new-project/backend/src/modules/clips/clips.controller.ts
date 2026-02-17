import { Controller, Post, Get, Param, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ClipsService } from './clips.service';

export class CreateClipDto {
  script: string;
  duration: number;
  style: string;
  backgroundMusic?: string;
}

@Controller('clips')
export class ClipsController {
  constructor(private readonly clipsService: ClipsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createClip(@Body() dto: CreateClipDto) {
    return this.clipsService.createClip(dto);
  }

  @Get()
  async listClips() {
    return this.clipsService.listClips();
  }

  @Get(':id')
  async getClip(@Param('id') id: string) {
    return this.clipsService.getClip(id);
  }

  @Get('stats/overview')
  async getOverviewStats() {
    return this.clipsService.getOverviewStats();
  }
}
