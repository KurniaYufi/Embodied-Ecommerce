import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // Users
  const customerPassword = await bcrypt.hash("password", 10);
  const adminPassword = await bcrypt.hash("embodied123", 10);

  await prisma.user.upsert({
    where: { email: "test@example.com" },
    update: {},
    create: {
      name: "Test User",
      email: "test@example.com",
      password: customerPassword,
      role: "customer",
    },
  });

  await prisma.user.upsert({
    where: { email: "admin-emboied@embodied.com" },
    update: {},
    create: {
      name: "Admin Embodied",
      email: "admin-emboied@embodied.com",
      password: adminPassword,
      role: "admin",
    },
  });

  // Categories
  const categories = [
    { name: "Women", slug: "women" },
    { name: "Men", slug: "men" },
    { name: "Accessories", slug: "accessories" },
  ];
  for (const c of categories) {
    await prisma.category.upsert({ where: { slug: c.slug }, update: { name: c.name }, create: c });
  }
  const women = await prisma.category.findUniqueOrThrow({ where: { slug: "women" } });

  // Sizes
  const sizeDefs = [
    { label: "S-M", sortOrder: 1 },
    { label: "M-L", sortOrder: 2 },
  ];
  for (const s of sizeDefs) {
    await prisma.size.upsert({ where: { label: s.label }, update: { sortOrder: s.sortOrder }, create: s });
  }
  const allSizes = await prisma.size.findMany({ where: { label: { in: sizeDefs.map((s) => s.label) } } });

  // Products — photography ships in public/images/products/<slug>/NN.jpg (01 is the cover).
  const products = [
    {
      slug: "the-eden-set",
      name: "The Eden Set",
      description:
        "A two-piece in soft champagne: a camisole with floral embroidered lace cups, thin straps and a tie front, paired with an asymmetric midi skirt layered with a sheer overlay at the hip. Wear it together, or style each piece on its own.",
      price: 750000,
      photos: 6,
      sizeChart: {
        basis: "around",
        rows: [
          { part: "Top", size: "S-M", bust: 82, waist: 67, length: 50 },
          { part: "Top", size: "M-L", bust: 88, waist: 73, length: 51 },
          { part: "Skirt", size: "S-M", waist: 80, hip: 95, length: 80, lengthMin: 65 },
          { part: "Skirt", size: "M-L", waist: 86, hip: 101, length: 81, lengthMin: 66 },
        ],
      },
    },
    {
      slug: "monroe-pants",
      name: "Monroe Pants",
      description:
        "Ivory wide-leg trousers with a fluid, satin-like drape, finished with a deep scalloped black lace hem. They sit at the waist and fall straight to the floor, made to pair with the Fleur Lace Top.",
      price: 500000,
      photos: 4,
      sizeChart: {
        basis: "around",
        rows: [
          { size: "S-M", waist: 80, waistMin: 70, hip: 100, length: 98 },
          { size: "M-L", waist: 86, waistMin: 76, hip: 106, length: 100 },
        ],
      },
    },
    {
      slug: "fleur-lace-top",
      name: "Fleur Lace Top",
      description:
        "A fitted black top with a sheer floral lace yoke that frames the neckline and falls into soft cap sleeves. Gently ruched at the centre front and cut to skim the body. Wear it with the Monroe Pants for evening, or with denim by day.",
      price: 350000,
      photos: 4,
      sizeChart: [
        { size: "S-M", bust: 38, waist: 26, length: 56 },
        { size: "M-L", bust: 40, waist: 28, length: 57 },
      ],
    },
  ];

  for (const { photos, sizeChart, ...p } of products) {
    const dir = `/images/products/${p.slug}`;
    const data = {
      ...p,
      categoryId: women.id,
      gradient: "from-stone-200 to-stone-400",
      isNew: true,
      images: Array.from({ length: photos - 1 }, (_, i) => `${dir}/${String(i + 2).padStart(2, "0")}.jpg`),
      ...(sizeChart ? { sizeChart } : {}),
    };
    // Sizes, stock and the cover photo are only set on create, so admin edits survive a re-seed.
    const exists = (await prisma.product.count({ where: { slug: p.slug } })) > 0;
    const product = await prisma.product.upsert({
      where: { slug: p.slug },
      update: data,
      create: { ...data, stock: allSizes.length * 5, image: `${dir}/01.jpg` },
    });
    if (!exists) {
      await prisma.productSize.createMany({ data: allSizes.map((s) => ({ productId: product.id, sizeId: s.id, stock: 5 })) });
    }
  }

  // Payment methods
  const paymentMethods = [
    {
      type: "bank" as const,
      name: "Bank Central Asia (BCA)",
      accountName: "PT Embodied Studio",
      accountNumber: "1234567890",
      isActive: true,
      sortOrder: 1,
    },
    {
      type: "qris" as const,
      name: "QRIS",
      isActive: true,
      sortOrder: 2,
    },
  ];
  for (const pm of paymentMethods) {
    const existing = await prisma.paymentMethod.findFirst({ where: { name: pm.name } });
    if (!existing) {
      await prisma.paymentMethod.create({ data: pm });
    }
  }

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
