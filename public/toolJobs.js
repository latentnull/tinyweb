const { diffLines } = require("diff");

function compareLines(before, after) {
    const parts = diffLines(before, after, { timeout: 1000, maxEditLength: 4000 });
    if (!parts) throw new Error("Too many differences. Compare smaller sections.");
    return parts.map(part => ({
        type: part.added ? "added" : part.removed ? "removed" : "same",
        text: part.value
    }));
}

function runPattern({ text, pattern, flags = "", replacement = "", literal = false, test = false, split = false }) {
    if (!pattern) throw new Error("Enter a search pattern.");
    if (literal) {
        const count = text.split(pattern).length - 1;
        if (count * replacement.length > 2000000) throw new Error("Replacement is too large.");
        return { count, text: text.replaceAll(pattern, () => replacement) };
    }
    let regex;
    try {
        regex = new RegExp(pattern, flags);
    } catch (error) {
        throw new Error("Invalid pattern or flags. " + error.message);
    }
    if (split) return text.split(regex,10000).map(match=>JSON.stringify({match}));
    if (!test) {
        // Bound expansion even when the replacement references the entire prefix or suffix.
        let count = 0;
        let size = 0;
        const tokens = replacement.match(/\$(?:[1-9]\d?|&|`|'|<[^>]+>)/g) || [];
        for (const match of text.matchAll(new RegExp(pattern, flags.includes("g") ? flags : flags + "g"))) {
            count++;
            size += replacement.length;
            for (const token of tokens) {
                const code = token.slice(1);
                size += code === "&" ? match[0].length :
                    /^\d/.test(code) ? (match[Number(code)] ?? match[Number(code[0])] ?? "").length :
                    code.startsWith("<") ? (match.groups?.[code.slice(1, -1)] ?? "").length : text.length;
            }
            if (size > 2000000) throw new Error("Replacement is too large.");
            if (!regex.global) break;
        }
        return { count, text: text.replace(regex, replacement) };
    }
    const matches = [];
    const results = regex.global ? text.matchAll(regex) : [regex.exec(text)];
    let size = 0;
    for (const match of results) {
        if (!match) break;
        const line = JSON.stringify({ index: match.index, match: match[0], groups: match.slice(1), named: match.groups });
        size += line.length;
        if (matches.length >= 500 || size > 500000) throw new Error("Too many results. Narrow the pattern or sample.");
        matches.push(line);
    }
    return matches;
}

function checkHtml(node) {
    if (node.kind === "element" && !node.isVoid && !node.endSourceSpan && !node.isSelfClosing &&
        !/^(html|head|body|li|dt|dd|p|rt|rp|optgroup|option|colgroup|thead|tbody|tfoot|tr|td|th)$/i.test(node.name)) {
        throw new Error("Missing closing tag for <" + node.name + ">.");
    }
    for (const child of node.children || []) checkHtml(child);
}

function checkXml(element) {
    // The formatter otherwise silently replaces a mismatched closing tag.
    if (element.END_NAME && element.Name !== element.END_NAME) {
        throw new Error("Expected </" + element.Name + "> instead of </" + element.END_NAME + ">.");
    }
    for (const child of element.content?.element || []) checkXml(child);
}

async function formatSource(language, text) {
    if (!text.trim()) throw new Error("Enter a snippet to format.");
    if (language === "SQL") {
        const { format } = await import("sql-formatter");
        return format(text, { language: "sql", keywordCase: "upper" });
    }
    const { format } = await import("prettier/standalone");
    const plugin = language === "XML" ? await import("@prettier/plugin-xml") :
        language === "HTML" ? await import("prettier/plugins/html") : await import("prettier/plugins/postcss");
    if (language === "HTML") {
        const html = plugin.default || plugin;
        checkHtml(await html.parsers.html.parse(text, { parser: "html" }));
    } else if (language === "XML") {
        const xml = plugin.default || plugin;
        checkXml((await xml.parsers.xml.parse(text)).element);
    }
    return format(text, {
        plugins: [plugin.default || plugin], parser: language.toLowerCase(),
        embeddedLanguageFormatting: "off", xmlWhitespaceSensitivity: "ignore"
    });
}

async function job(input) {
    if ([input.text, input.before, input.after, input.replacement].some(value => value?.length > 100000)) {
        throw new Error("Use up to 100,000 characters per input.");
    }
    if (input.pattern?.length > 2000) throw new Error("Use a pattern up to 2,000 characters.");
    if (input.kind === "diff") return compareLines(input.before, input.after);
    if (input.kind === "format") return formatSource(input.language, input.text);
    return runPattern(input);
}

module.exports = { job };
