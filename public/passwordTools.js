const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
const PASSPHRASE_WORDS = [
    "amber", "anchor", "apricot", "arrow", "aspen", "atlas", "autumn", "badger",
    "bamboo", "beacon", "birch", "bison", "bluebird", "breeze", "brook", "cactus",
    "candle", "canvas", "cedar", "cinder", "citrus", "clover", "comet", "copper",
    "coral", "cricket", "daisy", "delta", "desert", "dolphin", "drift", "eagle",
    "elm", "ember", "falcon", "fern", "finch", "fjord", "flannel", "forest",
    "fox", "frost", "galaxy", "garden", "ginger", "glacier", "granite", "harbor",
    "hazel", "heron", "honey", "island", "ivory", "jasmine", "juniper", "kettle",
    "lagoon", "lantern", "laurel", "lemon", "lilac", "linden", "lotus", "maple",
    "marble", "meadow", "meteor", "mint", "monarch", "moss", "mountain", "nectar",
    "oasis", "ocean", "olive", "onyx", "orchid", "otter", "panda", "paper",
    "parrot", "pebble", "pepper", "petal", "phoenix", "piano", "pine", "planet",
    "plum", "pocket", "prairie", "quartz", "rabbit", "raven", "ripple", "river",
    "robin", "saffron", "sailor", "scarlet", "shadow", "silver", "sparrow", "spruce",
    "starling", "stone", "summer", "sunbeam", "tangerine", "thistle", "thunder", "timber",
    "topaz", "tulip", "umber", "valley", "velvet", "violet", "willow", "winter",
    "wren", "yellow", "zephyr", "zinnia"
];

function getCrypto(cryptoApi) {
    const cryptoRef = cryptoApi || globalThis.crypto;
    if (!cryptoRef || typeof cryptoRef.getRandomValues !== "function") {
        throw new Error("Secure random generation is unavailable in this browser.");
    }
    return cryptoRef;
}

function secureRandomInteger(maxExclusive, cryptoApi) {
    if (!Number.isSafeInteger(maxExclusive) || maxExclusive < 1 || maxExclusive > 0x100000000) {
        throw new Error("The requested random range is invalid.");
    }
    const cryptoRef = getCrypto(cryptoApi);
    const range = 0x100000000;
    const limit = Math.floor(range / maxExclusive) * maxExclusive;
    const sample = new Uint32Array(1);
    do {
        cryptoRef.getRandomValues(sample);
    } while (sample[0] >= limit);
    return sample[0] % maxExclusive;
}

function generatePassword({
    length = 20,
    lowercase = true,
    uppercase = true,
    numbers = true,
    symbols = true,
    cryptoApi
} = {}) {
    if (!Number.isInteger(length) || length < PASSWORD_MIN_LENGTH || length > PASSWORD_MAX_LENGTH) {
        throw new Error(`Password length must be between ${PASSWORD_MIN_LENGTH} and ${PASSWORD_MAX_LENGTH}.`);
    }

    const groups = [];
    if (lowercase) groups.push("abcdefghijklmnopqrstuvwxyz");
    if (uppercase) groups.push("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
    if (numbers) groups.push("0123456789");
    if (symbols) groups.push("!@#$%^&*()-_=+[]{};:,.?");
    if (groups.length === 0) {
        throw new Error("Choose at least one character set.");
    }

    const random = cryptoApi || globalThis.crypto;
    const password = groups.map(group => group[secureRandomInteger(group.length, random)]);
    const characterPool = groups.join("");
    while (password.length < length) {
        password.push(characterPool[secureRandomInteger(characterPool.length, random)]);
    }
    for (let index = password.length - 1; index > 0; index -= 1) {
        const otherIndex = secureRandomInteger(index + 1, random);
        [password[index], password[otherIndex]] = [password[otherIndex], password[index]];
    }
    return password.join("");
}

function generatePassphrase({
    wordCount = 4,
    separator = "-",
    capitalize = false,
    cryptoApi
} = {}) {
    if (!Number.isInteger(wordCount) || wordCount < 3 || wordCount > 8) {
        throw new Error("Choose between 3 and 8 words.");
    }
    if (typeof separator !== "string" || separator.length > 4) {
        throw new Error("The word separator must be 0 to 4 characters.");
    }

    const random = cryptoApi || globalThis.crypto;
    const words = Array.from({ length: wordCount }, () =>
        PASSPHRASE_WORDS[secureRandomInteger(PASSPHRASE_WORDS.length, random)]
    );
    return words
        .map(word => capitalize ? `${word[0].toUpperCase()}${word.slice(1)}` : word)
        .join(separator);
}

module.exports = {
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    PASSPHRASE_WORDS,
    generatePassphrase,
    generatePassword
};
