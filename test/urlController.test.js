const test = require("node:test");
const assert = require("node:assert/strict");
const urlService = require("../src/services/urlService");

let findHandler;
let createHandler;
urlService.findByShortCode = (...args) => findHandler(...args);
urlService.createShortUrl = (...args) => createHandler(...args);

const { shortenUrl } = require("../src/controllers/urlController");

function createResponse() {
    return {
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };
}

test("shortener rejects unsupported expiry values without writing", async () => {
    const response = createResponse();
    findHandler = async () => {
        throw new Error("Database should not be queried");
    };
    createHandler = async () => {
        throw new Error("Database should not be written");
    };

    await shortenUrl({ body: { url: "https://example.com", expiry: "2" } }, response);

    assert.equal(response.statusCode, 400);
    assert.equal(response.body.message, "Expiry must be 1, 7, or 30 days");
});

test("shortener retries generated aliases after a concurrent uniqueness conflict", async () => {
    const response = createResponse();
    let attempts = 0;
    findHandler = async () => null;
    createHandler = async (url, shortCode, expiresAt) => {
        attempts += 1;
        if (attempts === 1) {
            throw { code: "P2002" };
        }
        return { originalUrl: url, shortCode, expiresAt };
    };

    await shortenUrl({ body: { url: "https://example.com/path" } }, response);

    assert.equal(response.statusCode, 201);
    assert.equal(attempts, 2);
    assert.equal(response.body.data.originalUrl, "https://example.com/path");
    assert.match(response.body.data.shortUrl, /\/[A-Za-z0-9]{6}$/);
});

test("shortener reports an actionable schema error when the database is out of date", async t => {
    const response = createResponse();
    findHandler = async () => {
        throw { code: "P2022" };
    };
    createHandler = async () => {
        throw new Error("Database should not be written");
    };
    t.mock.method(console, "error", () => {});

    await shortenUrl({ body: { url: "https://example.com" } }, response);

    assert.equal(response.statusCode, 503);
    assert.match(response.body.message, /npx prisma db push/);
});
