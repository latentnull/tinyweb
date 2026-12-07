const test = require("node:test");
const assert = require("node:assert/strict");
const Module = require("node:module");

const prismaPath = require.resolve("../src/prisma");
const authServicePath = require.resolve("../src/services/authService");
const blobClientPath = require.resolve("@vercel/blob/client");
let authenticatedUser = null;
let createdShare;
let foundShare;
let completionShare;
let uploadOptions;
let requestedCode;

const mockedPrisma = {
    share: {
        create: async ({ data }) => {
            createdShare = data;
            return {
                id: "share-id",
                createdAt: new Date(),
                ...data
            };
        },
        findUnique: async ({ where }) => {
            if (where.accessCode) {
                requestedCode = where.accessCode;
            }
            return foundShare;
        },
        findFirst: async () => completionShare
    }
};

function installMock(modulePath, exports) {
    const mockedModule = new Module(modulePath);
    mockedModule.filename = modulePath;
    mockedModule.loaded = true;
    mockedModule.exports = exports;
    require.cache[modulePath] = mockedModule;
}

installMock(prismaPath, mockedPrisma);
installMock(authServicePath, {
    getUserFromRequest: async () => authenticatedUser
});
installMock(blobClientPath, {
    handleUpload: async options => {
        uploadOptions = await options.onBeforeGenerateToken(
            "uploads/123e4567-e89b-12d3-a456-426614174000",
            JSON.stringify({ fileName: "clip.txt", expiryDays: 1 })
        );
        return uploadOptions;
    }
});

const {
    completeFileUpload,
    createPaste,
    getClipboardByCode,
    handleFileUpload
} = require("../src/controllers/shareController");
const {
    MAX_FILE_BYTES,
    MAX_GUEST_FILE_BYTES
} = require("../src/utils/share");

function response() {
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

test("anonymous users can create and retrieve clipboard shares by code", async () => {
    authenticatedUser = null;
    const createdResponse = response();
    await createPaste({
        body: { content: "text from another device", expiryDays: 1 }
    }, createdResponse);

    assert.equal(createdResponse.statusCode, 201);
    assert.equal(createdShare.userId, null);
    assert.match(createdShare.accessCode, /^[2-9A-HJ-NP-Z]{8}$/);
    assert.equal(createdResponse.body.share.code, createdShare.accessCode);

    foundShare = {
        kind: "PASTE",
        status: "READY",
        content: "text from another device",
        expiresAt: new Date(Date.now() + 60_000)
    };
    const lookupResponse = response();
    await getClipboardByCode({ params: { code: createdShare.accessCode.toLowerCase() } }, lookupResponse);

    assert.equal(lookupResponse.statusCode, 200);
    assert.equal(requestedCode, createdShare.accessCode);
    assert.equal(lookupResponse.body.content, "text from another device");
});

test("anonymous and signed-in Blob uploads receive their respective size limits", async () => {
    const request = {
        body: { type: "blob.generate-client-token" },
        headers: {}
    };

    authenticatedUser = null;
    await handleFileUpload(request, response());
    assert.equal(uploadOptions.maximumSizeInBytes, MAX_GUEST_FILE_BYTES);
    assert.equal(createdShare.userId, null);

    authenticatedUser = { id: "user-1" };
    await handleFileUpload(request, response());
    assert.equal(uploadOptions.maximumSizeInBytes, MAX_FILE_BYTES);
    assert.equal(createdShare.userId, "user-1");

    authenticatedUser = null;
    completionShare = {
        id: "guest-file",
        token: "shared-token",
        kind: "FILE",
        status: "READY",
        userId: null,
        expiresAt: new Date(Date.now() + 60_000)
    };
    const completionResponse = response();
    await completeFileUpload({
        body: { pathname: "uploads/123e4567-e89b-12d3-a456-426614174000" },
        headers: {}
    }, completionResponse);
    assert.equal(completionResponse.statusCode, 200);
});
