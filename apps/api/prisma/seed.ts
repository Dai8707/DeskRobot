import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const products = [
    {
      type: 'skin',
      name: '像素小猫',
      description: '官方默认皮肤',
      priceCents: 600,
      previewUrl: 'https://api.dicebear.com/7.x/bottts/png?seed=pixel-cat',
      status: 'published',
    },
    {
      type: 'pet_egg',
      name: '赛博精灵蛋',
      description: '孵化后可获得赛博风格宠物',
      priceCents: 1800,
      previewUrl: 'https://api.dicebear.com/7.x/bottts/png?seed=cyber',
      status: 'published',
    },
    {
      type: 'quote_pack',
      name: '温柔学姐语录',
      description: '200+ 条规则对话台词',
      priceCents: 500,
      assetUrl: 'https://raw.githubusercontent.com/github/gitignore/main/Global/GPG.gitignore',
      status: 'published',
    },
    {
      type: 'season_pass',
      name: '春日陪伴季票',
      description: '90 天赛季通行证',
      priceCents: 2500,
      status: 'published',
    },
    {
      type: 'pro_subscription',
      name: 'DeskRobot Pro 月卡',
      description: 'Pro 权益 30 天 · 双宠物槽 · 更多配饰位',
      priceCents: 1200,
      previewUrl: 'https://api.dicebear.com/7.x/shapes/png?seed=pro',
      status: 'published',
    },
  ];

  for (const p of products) {
    const existing = await prisma.product.findFirst({ where: { name: p.name } });
    if (!existing) {
      await prisma.product.create({ data: p });
    }
  }

  const seasonExisting = await prisma.season.findFirst({ where: { name: '2026 春日赛季' } });
  if (!seasonExisting) {
    const start = new Date();
    const end = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
    await prisma.season.create({
      data: {
        name: '2026 春日赛季',
        startAt: start,
        endAt: end,
        priceCents: 2500,
        config: { maxLevel: 30 },
      },
    });
  }

  const testUser = await prisma.user.findUnique({ where: { phone: '13800138000' } });
  if (!testUser) {
    await prisma.user.create({
      data: { phone: '13800138000', nickname: '测试用户', tier: 'free' },
    });
  }

  console.log('Seed completed');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
