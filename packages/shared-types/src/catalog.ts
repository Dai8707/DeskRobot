export type ProductType =
  | 'skin'
  | 'pet_egg'
  | 'action'
  | 'accessory'
  | 'season_pass'
  | 'quote_pack'
  | 'pro_subscription';

export type ProductStatus = 'draft' | 'published' | 'archived';

export interface Product {
  id: string;
  type: ProductType;
  name: string;
  description?: string;
  priceCents: number;
  previewUrl: string;
  assetUrl?: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}
