const assert = require("node:assert/strict");
const test = require("node:test");
const {
    generatePassphrase,
    generatePassword
} = require("../public/passwordTools.js");

function createDeterministicCrypto() {
    let value = 0;
    return {
        getRandomValues(array) {
            for (let index = 0; index < array.length; index += 1) {
                array[index] = value++;
            }
            return array;
        }
    };
}

test("password generation uses selected sets and enforces length and configuration", () => {
    const password = generatePassword({
        length: 16,
        lowercase: true,
        uppercase: true,
        numbers: true,
        symbols: true,
        cryptoApi: createDeterministicCrypto()
    });
    assert.equal(password.length, 16);
    assert.match(password, /[a-z]/);
    assert.match(password, /[A-Z]/);
    assert.match(password, /\d/);
    assert.match(password, /[!@#$%^&*()-_=+\[\]{};:,.?]/);
    assert.throws(() => generatePassword({ length: 7 }), /between 8 and 128/);
    assert.throws(() => generatePassword({ length: 8, lowercase: false, uppercase: false, numbers: false, symbols: false }), /at least one/);
    assert.throws(() => generatePassword({ length: 12, cryptoApi: {} }), /Secure random/);
});

test("passphrase generation returns configurable capitalized words", () => {
    const phrase = generatePassphrase({
        wordCount: 5,
        separator: ".",
        capitalize: true,
        cryptoApi: createDeterministicCrypto()
    });
    assert.equal(phrase.split(".").length, 5);
    assert.ok(phrase.split(".").every(word => /^[A-Z][a-z]+$/.test(word)));
    assert.throws(() => generatePassphrase({ wordCount: 2 }), /between 3 and 8/);
    assert.throws(() => generatePassphrase({ wordCount: 4, separator: "-----" }), /separator/);
});
