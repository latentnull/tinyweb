const { PrismaClient } = require("@prisma/client");

const pooledUrl = process.env.DATABASE_URL_POOLED;
const prisma = new PrismaClient(pooledUrl
    ? { datasources: { db: { url: pooledUrl } } }
    : {});

module.exports = prisma;