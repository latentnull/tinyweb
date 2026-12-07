const { randomInt } = require("node:crypto");

function generateCode(length = 6) {
    const chars =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    let code = "";

    for (let i = 0; i < length; i++) {
        code += chars.charAt(randomInt(chars.length));
    }

    return code;
}

module.exports = generateCode;