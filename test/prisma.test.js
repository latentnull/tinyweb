const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const prismaPath = require.resolve("../src/prisma");
const clientPath = require.resolve("@prisma/client");

function loadPrisma(t, pooledUrl) {
    const originalDatabaseUrl = process.env.DATABASE_URL;
    const originalPooledUrl = process.env.DATABASE_URL_POOLED;
    const originalClientModule = require.cache[clientPath];
    let options;

    class MockPrismaClient {
        constructor(clientOptions) {
            options = clientOptions;
        }
    }

    const mockedClientModule = new Module(clientPath);
    mockedClientModule.filename = clientPath;
    mockedClientModule.loaded = true;
    mockedClientModule.exports = { PrismaClient: MockPrismaClient };
    require.cache[clientPath] = mockedClientModule;

    process.env.DATABASE_URL = "postgresql://direct.example/database";
    if (pooledUrl) {
        process.env.DATABASE_URL_POOLED = pooledUrl;
    } else {
        delete process.env.DATABASE_URL_POOLED;
    }
    delete require.cache[prismaPath];
    const prisma = require("../src/prisma");

    t.after(() => {
        delete require.cache[prismaPath];
        if (originalClientModule) {
            require.cache[clientPath] = originalClientModule;
        } else {
            delete require.cache[clientPath];
        }
        if (originalDatabaseUrl === undefined) {
            delete process.env.DATABASE_URL;
        } else {
            process.env.DATABASE_URL = originalDatabaseUrl;
        }
        if (originalPooledUrl === undefined) {
            delete process.env.DATABASE_URL_POOLED;
        } else {
            process.env.DATABASE_URL_POOLED = originalPooledUrl;
        }
    });

    return { prisma, getOptions: () => options };
}

test("Prisma client uses the pooled URL when configured", t => {
    const pooledUrl = "postgresql://pooled.example/database";
    const { prisma, getOptions } = loadPrisma(t, pooledUrl);

    assert.ok(prisma);
    assert.deepEqual(getOptions(), {
        datasources: { db: { url: pooledUrl } }
    });
});

test("Prisma client falls back to the direct URL when pooling is unset", t => {
    const { prisma, getOptions } = loadPrisma(t, "");

    assert.ok(prisma);
    assert.deepEqual(getOptions(), {});
});
