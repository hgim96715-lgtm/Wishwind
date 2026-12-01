import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { InstagramPostInput } from './admin-instagram.dto.js';
import { toInstagramPostData } from './admin-instagram.mapper.js';

@Injectable()
export class AdminInstagramRepository {
  constructor(private readonly prisma: PrismaService) {}

  posts() {
    return this.prisma.instagramPost.findMany({ orderBy: { postedOn: 'desc' }, take: 200, omit: { thumbnailData: true } });
  }

  featured() {
    return this.prisma.case.findMany({ where: { isHomeFeatured: true }, select: { slug: true, title: true } });
  }

  images(ids: string[]) {
    return this.prisma.instagramPost.findMany({ where: { id: { in: ids }, thumbnailData: { not: null } }, select: { id: true } });
  }

  create(input: InstagramPostInput) {
    return this.prisma.instagramPost.create({ data: toInstagramPostData(input) });
  }

  update(id: string, input: InstagramPostInput) {
    return this.prisma.instagramPost.update({ where: { id }, data: toInstagramPostData(input) });
  }

  remove(id: string) {
    return this.prisma.instagramPost.delete({ where: { id } });
  }

  findCase(slug: string) {
    return this.prisma.case.findUnique({ where: { slug }, select: { id: true } });
  }

  setFeatured(id: string, featured: boolean) {
    return this.prisma.case.update({ where: { id }, data: { isHomeFeatured: featured } });
  }
}
