const WORDS_PER_MINUTE = 200;
const collator = new Intl.Collator("en", { numeric: true });
const segmenters = typeof Intl.Segmenter === "function"
    ? Object.fromEntries(["word", "sentence", "grapheme"].map(granularity =>
        [granularity, new Intl.Segmenter("en", { granularity })]))
    : null;

function countText(text) {
    let characters = 0;
    let words = 0;
    let sentences = 0;
    if (segmenters) {
        for (const part of segmenters.grapheme.segment(text)) characters++;
        for (const part of segmenters.word.segment(text)) {
            if (part.isWordLike) words++;
        }
        for (const { segment } of segmenters.sentence.segment(text)) {
            if (/[\p{L}\p{N}]/u.test(segment)) sentences++;
        }
    } else {
        characters = Array.from(text).length;
        words = text.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}'’]*/gu)?.length ?? 0;
        sentences = text.split(/[.!?。！？\r\n]+/).filter(line => /[\p{L}\p{N}]/u.test(line)).length;
    }
    const seconds = Math.ceil(words * 60 / WORDS_PER_MINUTE);
    const readingTime = seconds < 60 ? seconds + " sec"
        : Math.floor(seconds / 60) + " min" + (seconds % 60 ? " " + seconds % 60 + " sec" : "");
    return { words, characters, sentences, readingTime };
}

function cleanText(text, {
    trim = false, normalize = false, removeEmpty = false,
    deduplicate = false, letterCase = "keep", order = "keep"
} = {}) {
    let lines = text.split(/\r\n?|\n/).map(line => {
        if (trim) line = line.trim();
        if (normalize) line = line.replace(/[^\S\r\n]+/gu, " ");
        if (letterCase === "lower") return line.toLowerCase();
        if (letterCase === "upper") return line.toUpperCase();
        return line;
    });
    if (removeEmpty) lines = lines.filter(line => line.trim());
    if (deduplicate) lines = [...new Set(lines)];
    if (order === "ascending") lines.sort(collator.compare);
    if (order === "descending") lines.sort((a, b) => collator.compare(b, a));
    return lines.join("\n");
}

module.exports = { countText, cleanText, WORDS_PER_MINUTE };
