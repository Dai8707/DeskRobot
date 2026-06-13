import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get('products')
  listProducts() {
    return this.catalog.listPublished();
  }

  @Get('products/:id')
  @UseGuards(JwtAuthGuard)
  getProduct(@Param('id') id: string) {
    return this.catalog.findById(id);
  }

  @Get('seasons')
  listSeasons() {
    return this.catalog.listActiveSeasons();
  }
}
