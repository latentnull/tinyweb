const csv = require("papaparse"),
    yaml = require("yaml");
function parse(s) {
    const { data, errors } = csv.parse(s, { skipEmptyLines: true });
    const err = errors.find((e) => e.code !== "UndetectableDelimiter");
    if (err) throw Error(err.message);
    if (!data.length || data.some((r) => r.length !== data[0].length))
        throw Error("Use a consistent column count.");
    return data;
}
const pack = (rows) => csv.unparse(rows, { escapeFormulae: true });
function object(rows) {
    const [head, ...data] = rows;
    if (new Set(head).size !== head.length) throw Error("Column names must be unique.");
    return data.map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}
const quote = (x) => "'" + String(x).replaceAll("'", "''") + "'";
function insert(rows, table) {
    const cols = Object.keys(rows[0] || {});
    if (!cols.length || !rows.every((r) => r && typeof r === "object"))
        throw Error("Use an array of records.");
    const id = (x) => '"' + String(x).replaceAll('"', '""') + '"';
    return (
        "INSERT INTO " +
        id(table) +
        " (" +
        cols.map(id).join(", ") +
        ") VALUES\n" +
        rows
            .map((row) => "(" + cols.map((k) => (row[k] == null ? "NULL" : quote(row[k]))).join(", ") + ")")
            .join(",\n") +
        ";"
    );
}
function flatten(x, path = "", out = Object.create(null)) {
    if (x && typeof x === "object" && Object.keys(x).length) {
        for (const [key, value] of Object.entries(x))
            flatten(value, path + "/" + key.replaceAll("~", "~0").replaceAll("/", "~1"), out);
    } else out[path] = x;
    return out;
}
function inflate(x) {
    if (
        !x ||
        Array.isArray(x) ||
        typeof x !== "object" ||
        Object.keys(x).some((k) => k && !k.startsWith("/"))
    )
        throw Error("Use an object keyed by JSON Pointer paths, such as /user/name.");
    const root = Object.create(null);
    for (const [key, v] of Object.entries(x)) {
        const parts = key.split("/").map((k) => k.replaceAll("~1", "/").replaceAll("~0", "~"));
        let obj = root;
        for (const k of parts.slice(0, -1)) obj = obj[k] ??= Object.create(null);
        obj[parts.at(-1)] = v;
    }
    function arrays(o) {
        if (!o || typeof o !== "object") return o;
        const entries = Object.entries(o).map(([k, v]) => [k, arrays(v)]);
        return entries.length && entries.every(([k], i) => k === String(i))
            ? entries.map((x) => x[1])
            : Object.fromEntries(entries);
    }
    return arrays(root[""]);
}
function schema(v, ts = false) {
    if (Array.isArray(v))
        return ts
            ? "Array<" + (v.length ? schema(v[0], true) : "unknown") + ">"
            : { type: "array", items: v.length ? schema(v[0]) : {} };
    if (v && typeof v === "object") {
        const fields = Object.entries(v).map(([k, x]) => [k, schema(x, ts)]);
        return ts
            ? "{ " + fields.map(([k, t]) => JSON.stringify(k) + ": " + t).join("; ") + " }"
            : { type: "object", properties: Object.fromEntries(fields), required: Object.keys(v) };
    }
    const type = v === null ? "null" : typeof v;
    return ts ? type : { type };
}
function mock([fields, count]) {
    if (!Number.isInteger(count) || count < 1 || count > 10000) throw Error("Generate 1 to 10,000 rows.");
    const names = fields.split(",").map((x) => x.trim());
    if (names.length > 50) throw Error("Use up to 50 fields.");
    return Array.from({ length: count }, (_, i) =>
        Object.fromEntries(
            names.map((k) => [
                k,
                /email/i.test(k)
                    ? "user" + (i + 1) + "@example.org"
                    : /id|number/i.test(k)
                      ? i + 1
                      : k + " " + (i + 1),
            ]),
        ),
    );
}
module.exports = (group) => {
    const t = group("Data"),
        dev = group("Developer");
    const j = (name, desc, fn, extra = []) =>
        t(name, desc, ["@JSON", ...extra], ([s, ...p]) => fn(JSON.parse(s), ...p));
    const c = (name, desc, fn, extra = []) =>
        t(name, desc, ["@CSV", ...extra], ([s, ...p], ctx) => fn(parse(s), p, ctx));
    c("CSV to JSON", "Treat the first CSV row as names and export an array of records.", object);
    j("JSON to CSV", "Turn JSON records into a CSV table with a header.", pack);
    function preview(rows, _, ctx) {
        const table = document.createElement("table");
        for (const r of rows.slice(0, 101)) {
            const row = table.insertRow();
            for (const v of r) row.insertCell().textContent = v;
        }
        ctx.show(table);
        return rows.length - 1 + " rows, " + rows[0].length + " columns";
    }
    c("CSV Preview", "Preview the first hundred records and check column counts.", preview);
    c("CSV Cleaner", "Trim cells and discard entirely blank rows.", (r) =>
        pack(r.map((x) => x.map((v) => v.trim())).filter((x) => x.some(Boolean))),
    );
    c(
        "CSV Duplicate Remover",
        "Remove duplicate records while retaining the first occurrence.",
        ([h, ...r]) =>
            pack([h, ...Array.from(new Set(r.map((x) => JSON.stringify(x))), (x) => JSON.parse(x))]),
    );
    c(
        "CSV Studio",
        "Filter CSV rows and preview the resulting table before export.",
        ([h, ...r], [q], ctx) => {
            const out = [h, ...r.filter((x) => x.some((v) => v.includes(q)))];
            preview(out, [], ctx);
            return pack(out);
        },
        ["Cell contains"],
    );
    j(
        "JSON Studio",
        "Switch between indented, compact and flattened JSON.",
        (v, m) => (m === "Flatten" ? flatten(v) : JSON.stringify(v, null, m === "Compact" ? 0 : 2)),
        [["View", "Indented", "Compact", "Flatten"]],
    );
    for (const [name, create] of [
        ["Mock Data Generator", t],
        ["Mock CSV Generator", t],
        ["Mock JSON Generator", dev],
    ])
        create(
            name,
            name === "Mock CSV Generator"
                ? "Generate sample CSV rows for testing imports."
                : name === "Mock JSON Generator"
                  ? "Populate custom fields and export a JSON array of sample records."
                  : "Build sample records from your field list with sequential IDs and example email addresses.",
            ["Fields=id,name,email", "#Rows=10"],
            (args) => (name === "Mock CSV Generator" ? pack(mock(args)) : mock(args)),
        );
    c("CSV Analyzer", "Count distinct values and empty cells by column.", ([h, ...r]) =>
        h.map((column, i) => ({
            column,
            distinct: new Set(r.map((x) => x[i])).size,
            empty: r.filter((x) => !x[i]).length,
        })),
    );
    c(
        "CSV Chart",
        "Draw a bar chart from labels and positive values in the first two columns.",
        ([h, ...r], _, ctx) => {
            const canvas = document.createElement("canvas");
            canvas.width = 960;
            canvas.height = 500;
            const g = canvas.getContext("2d");
            const max = Math.max(...r.map((row) => +row[1]));
            if (!Number.isFinite(max) || max <= 0) throw Error("Enter numbers in the second column.");
            g.fillStyle = "#111820";
            g.fillRect(0, 0, 960, 500);
            const step = 900 / r.length;
            r.forEach(([label, v], i) => {
                g.fillStyle = "#76b3ff";
                g.fillRect(30 + step * i, 460, step * 0.8, (-420 * v) / max);
                g.fillStyle = "white";
                g.fillText(label, 30 + step * i, 480, step * 0.95);
                g.fillText(v, 30 + step * i, 450 - (420 * v) / max);
            });
            ctx.show(canvas);
            canvas.toBlob((blob) => ctx.save(blob, "chart.png"));
            return h.join(" / ");
        },
    );
    c(
        "CSV Missing",
        "Fill blank cells with a chosen replacement.",
        (r, [v]) => pack(r.map((x) => x.map((y) => (y.trim() ? y : v)))),
        ["Replacement=NA"],
    );
    c(
        "CSV Split Column",
        "Split one column on a separator and pad shorter rows.",
        (r, [n, sep]) => {
            const chunks = r.map((x) => x[n - 1].split(sep)),
                w = Math.max(...chunks.map((x) => x.length));
            return pack(
                r.map((x, i) => [
                    ...x.slice(0, n - 1),
                    ...chunks[i],
                    ...Array(w - chunks[i].length).fill(""),
                    ...x.slice(n),
                ]),
            );
        },
        ["#Column=1", "Separator= "],
    );
    c(
        "CSV Merge Columns",
        "Append a column joining two cells in each record.",
        (r, [a, b, v]) => pack(r.map((x) => [...x, [x[a - 1], x[b - 1]].join(v)])),
        ["#First column=1", "#Second column=2", "Join with= "],
    );
    c(
        "CSV Sort Filter",
        "Keep matching records and sort a chosen column naturally.",
        ([h, ...r], [n, q, m]) =>
            pack([
                h,
                ...r
                    .filter((x) => x[n - 1].includes(q))
                    .sort(
                        (a, b) =>
                            a[n - 1].localeCompare(b[n - 1], undefined, { numeric: true }) *
                            (m === "Ascending" ? 1 : -1),
                    ),
            ]),
        ["#Column=1", "Contains", ["Sort", "Ascending", "Descending"]],
    );
    j(
        "JSON Validator",
        "Validate syntax and report the top-level JSON type.",
        (x) => "Valid JSON · " + (Array.isArray(x) ? "array" : x === null ? "null" : typeof x),
    );
    j("JSON Viewer", "Inspect nested JSON with readable indentation.", (x) => JSON.stringify(x, null, 4));
    j("JSON Schema", "Infer required properties and array item types from a sample.", (x) => schema(x));
    j(
        "JSON Diff",
        "Compare JSON at each path and show changed values.",
        (v, b) => {
            const x = flatten(v),
                y = flatten(JSON.parse(b));
            return [...new Set([...Object.keys(x), ...Object.keys(y)])]
                .filter((k) => JSON.stringify(x[k]) !== JSON.stringify(y[k]))
                .map((path) => ({ path, before: x[path], after: y[path] }));
        },
        ["@Second JSON"],
    );
    c("CSV · Text", "Lay out CSV values as aligned plain text.", (r) => {
        const widths = r[0].map((_, i) => Math.max(...r.map((x) => x[i].length)));
        return r.map((x) => x.map((v, i) => v.padEnd(widths[i])).join("  ")).join("\n");
    });
    c("CSV To TSV", "Write CSV records with tab separators.", (r) =>
        csv.unparse(r, { delimiter: "\t", escapeFormulae: true }),
    );
    c(
        "CSV Delimiter Converter",
        "Switch between comma, semicolon, tab and pipe delimiters.",
        (r, [v]) => csv.unparse(r, { delimiter: v === "Tab" ? "\t" : v, escapeFormulae: true }),
        [["Delimiter", ";", "|", ",", "Tab"]],
    );
    c(
        "CSV Validator",
        "Check quoting and consistent row widths.",
        (r) => "Valid · " + r.length + " rows × " + r[0].length + " columns",
    );
    c("CSV Formatter", "Normalize CSV quoting, separators and line endings.", pack);
    for (const name of ["Statistics Calculator", "Standard Deviation Calculator", "Percentile Calculator"])
        t(
            name,
            name === "Percentile Calculator"
                ? "Locate an interpolated percentile in a numerical series."
                : name === "Standard Deviation Calculator"
                  ? "Compare the sample and population deviations of the same numbers."
                  : "Measure the mean, median, population and sample deviations and an interpolated percentile.",
            ["@Numbers", "#Percentile=90"],
            ([s, p]) => {
                const a = s
                        .trim()
                        .split(/[,\s]+/)
                        .map(Number)
                        .sort((x, y) => x - y),
                    n = a.length,
                    m = a.reduce((x, y) => x + y, 0) / n,
                    v = a.reduce((x, y) => x + (y - m) ** 2, 0);
                if (!a.every(Number.isFinite) || p < 0 || p > 100)
                    throw Error("Check the values and percentile.");
                const q = (f) => {
                    const k = (n - 1) * f;
                    return a[Math.floor(k)] + (a[Math.ceil(k)] - a[Math.floor(k)]) * (k % 1);
                };
                return {
                    count: n,
                    min: a[0],
                    max: a[n - 1],
                    mean: m,
                    median: q(0.5),
                    populationDeviation: Math.sqrt(v / n),
                    sampleDeviation: n > 1 ? Math.sqrt(v / (n - 1)) : null,
                    percentile: q(p / 100),
                };
            },
        );
    t(
        "YAML · JSON",
        "Translate data between YAML and JSON.",
        ["@Input", ["Direction", "YAML to JSON", "JSON to YAML"]],
        ([s, m]) =>
            m === "JSON to YAML" ? yaml.stringify(JSON.parse(s)) : JSON.stringify(yaml.parse(s), null, 2),
    );
    dev("YAML", "Validate YAML and normalize its layout.", ["@YAML"], ([s]) => yaml.stringify(yaml.parse(s)));
    j("JSON Minifier", "Strip insignificant whitespace while preserving values.", (x) => JSON.stringify(x));
    j("JSON Sort Keys", "Order object keys alphabetically at every level.", (x) =>
        JSON.stringify(
            x,
            (_, v) =>
                v && typeof v === "object" && !Array.isArray(v)
                    ? Object.fromEntries(
                          Object.keys(v)
                              .sort()
                              .map((k) => [k, v[k]]),
                      )
                    : v,
            2,
        ),
    );
    j("JSON Flatten", "Map nested values to JSON Pointer paths.", (x) => flatten(x));
    j("JSON Unflatten", "Rebuild nested objects from slash-separated JSON Pointer keys.", (x) => inflate(x));
    t("JSON Escape", "Quote arbitrary text as a JSON string.", ["@Text"], ([s]) => JSON.stringify(s));
    j("JSON Unescape", "Read the original text from an escaped JSON string.", (x) => {
        if (typeof x !== "string") throw Error("Use a quoted string.");
        return x;
    });
    j(
        "JSON Path",
        "Select JSON values with dot paths, numeric indexes and wildcards.",
        (x, p) =>
            p
                .replace(/^\$\.?/, "")
                .split(/\.|\[|\]/)
                .filter(Boolean)
                .reduce(
                    (a, k) =>
                        a.flatMap((v) =>
                            k === "*" ? Object.values(v ?? {}) : v && Object.hasOwn(v, k) ? [v[k]] : [],
                        ),
                    [x],
                ),
        ["Path=$.items[*]"],
    );
    j(
        "JSON to Typescript",
        "Infer a TypeScript type from a JSON example.",
        "" || ((x) => "type RecordValue = " + schema(x, true) + ";"),
    );
    c(
        "CSV To SQL",
        "Generate quoted SQL INSERT statements from a CSV header and records.",
        (r, [table]) => insert(object(r), table),
        ["Table=records"],
    );
    j("JSON to SQL", "Convert an array of objects to a SQL insert statement.", insert, ["Table=records"]);
    dev(
        "SQL INSERT Generator",
        "Create a SQL INSERT statement from delimited rows.",
        ["@CSV with headers", "Table=records"],
        ([s, k]) => insert(object(parse(s)), k),
    );
    dev(
        "SQL IN Clause Generator",
        "Quote a list of values for a SQL IN condition.",
        ["@Values"],
        ([s]) =>
            "IN (" +
            s
                .split(/[,\n]/)
                .map((x) => quote(x.trim()))
                .join(", ") +
            ")",
    );
};
