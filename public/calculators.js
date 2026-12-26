const { UNIT_DEFINITIONS, convertUnit } = require("./unitConverter");
const Fraction = require("fraction.js").default;
const numberWords = require("number-to-words");
function positive(x) {
    if (x <= 0) throw Error("Use a positive value.");
    return x;
}
function gcd(x, y) {
    while (y) [x, y] = [y, x % y];
    return Math.abs(x);
}
function format(x) {
    if (!Number.isFinite(x)) throw Error("Check the inputs and avoid division by zero.");
    return String(+x.toPrecision(12));
}
const lines = (o) =>
    Object.entries(o)
        .map(([k, v]) => k + ": " + (typeof v === "number" ? format(v) : v))
        .join("\n");
function random(max) {
    if (!Number.isSafeInteger(max) || max <= 0 || max > 2 ** 32)
        throw Error("Choose a smaller positive integer range.");
    const cap = Math.floor(2 ** 32 / max) * max;
    let value;
    do value = crypto.getRandomValues(new Uint32Array(1))[0];
    while (value >= cap);
    return value % max;
}
module.exports = (group) => {
    const u = group("Utilities"),
        b = group("Business"),
        d = group("Developer");
    function calc(name, desc, inputs, fn, add = u) {
        add(
            name,
            desc,
            inputs.split("|").map((s) => "#" + s),
            (a) => {
                const result = fn(...a);
                return typeof result === "object"
                    ? lines(result)
                    : typeof result === "number"
                      ? format(result)
                      : result;
            },
            { action: "Calculate" },
        );
    }
    for (const [k, name] of Object.entries({
        length: "Length Converter",
        mass: "Weight Converter",
        temperature: "Temperature Converter",
        speed: "Speed Converter",
        area: "Area Converter",
        volume: "Volume Converter",
        data: "Bytes Converter",
    })) {
        const units = Object.keys(UNIT_DEFINITIONS[k]);
        u(
            name,
            "Convert " + k + " values between supported units at full precision.",
            ["#Value=1", ["From", ...units], ["To", ...units.slice(1), units[0]]],
            ([n, a, b]) => format(convertUnit(n, k, a, b)) + " " + b,
        );
    }
    calc(
        "Aspect Ratio Calculator",
        "Simplify image dimensions and scale to a new width.",
        "Width=1920|Height=1080|New width=800",
        (w, h, n) => {
            if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h)) throw Error("Use whole pixels.");
            const g = gcd(positive(w), positive(h));
            return { Ratio: w / g + ":" + h / g, Height: (n * h) / w };
        },
    );
    calc(
        "Compound Interest",
        "Project a balance with periodic compounding.",
        "Principal|Annual rate %|Years|Periods per year=12",
        (p, r, t, n) => {
            const a = p * (1 + r / 100 / positive(n)) ** (t * n);
            return { Balance: a, Interest: a - p };
        },
    );
    calc(
        "Percentage Calculator",
        "Find a percentage of an amount and its adjusted totals.",
        "Amount|Percent",
        (a, b) => ({ Portion: (a * b) / 100, Increased: a * (1 + b / 100), Reduced: a * (1 - b / 100) }),
    );
    calc(
        "Percentage Change",
        "Measure the absolute and percentage change between two values.",
        "Before|After",
        (a, b) => ({ Change: b - a, "Percent change": (100 * (b - a)) / Math.abs(a) }),
    );
    calc(
        "Ratio Calculator",
        "Reduce an integer ratio and express it as a decimal.",
        "First|Second",
        (a, b) => {
            if (![a, b].every(Number.isSafeInteger)) throw Error("Use whole numbers.");
            const g = gcd(a, b);
            return { Ratio: a / g + ":" + b / g, Decimal: a / b };
        },
    );
    calc(
        "CAGR Calculator",
        "Calculate annualized growth over a holding period.",
        "Starting value|Ending value|Years",
        (a, b, n) => ({ "CAGR %": 100 * ((b / positive(a)) ** (1 / positive(n)) - 1) }),
    );
    for (const [name, years] of [
        ["Loan Calculator", true],
        ["EMI Calculator", false],
        ["Mortgage Calculator", true],
    ])
        calc(
            name,
            name === "EMI Calculator"
                ? "Find the monthly installment for a loan term in months."
                : name === "Mortgage Calculator"
                  ? "Include monthly property tax and insurance in a home loan estimate."
                  : "Estimate monthly principal and interest payments at a fixed rate.",
            "Principal|Annual interest %|" +
                (years ? "Years" : "Months") +
                (name === "Mortgage Calculator" ? "|Monthly tax and insurance=0" : ""),
            (p, r, n, c = 0) => {
                n = positive(n) * (years ? 12 : 1);
                r /= 1200;
                const pay = r ? (p * r) / (1 - (1 + r) ** -n) : p / n;
                return { Monthly: pay + c, Interest: pay * n - p, Total: (pay + c) * n };
            },
        );
    for (const name of ["Tip Calculator", "Split Bill Calculator"])
        calc(
            name,
            name === "Tip Calculator"
                ? "Choose a gratuity percentage and see the final charge."
                : "Divide a bill including gratuity and tax.",
            "Subtotal|Tip %=15|People=1|Tax %=0",
            (p, t, n, r) => ({
                Tip: (p * t) / 100,
                Total: p * (1 + (t + r) / 100),
                "Per person": (p * (1 + (t + r) / 100)) / positive(n),
            }),
        );
    calc(
        "Time Calculator",
        "Combine hours, minutes and seconds into total duration.",
        "Hours=0|Minutes=0|Seconds=0",
        (h, m, s) => ({
            Seconds: h * 3600 + m * 60 + s,
            Minutes: h * 60 + m + s / 60,
            Hours: h + m / 60 + s / 3600,
        }),
    );
    calc(
        "Resolution Calculator",
        "Calculate screen density, diagonal resolution and megapixels.",
        "Width=1920|Height=1080|Diagonal inches=24",
        (w, h, n) => ({
            PPI: Math.hypot(w, h) / positive(n),
            Megapixels: (w * h) / 1e6,
            "Diagonal pixels": Math.hypot(w, h),
        }),
    );
    u(
        "Scientific Calculator",
        "Evaluate arithmetic, powers and trigonometric functions in radians.",
        ["Expression=sqrt(81) + 2^3"],
        ([s]) => {
            if (!/^[a-z\d +*/^%.,()_-]{1,500}$/i.test(s) || /[a-z_]\w*\./i.test(s))
                throw Error("Enter a numeric expression.");
            return format(new (require("expr-eval-fork").Parser)({ allowMemberAccess: false }).evaluate(s));
        },
    );
    calc(
        "Simple Interest",
        "Estimate interest without compounding.",
        "Principal|Annual rate %|Years",
        (p, r, n) => ({ Interest: (p * r * n) / 100, Balance: p * (1 + (r * n) / 100) }),
    );
    calc(
        "SIP Calculator",
        "Estimate returns on regular monthly investments paid in advance.",
        "Monthly deposit|Annual rate %|Years",
        (a, r, n) => {
            r /= 1200;
            n *= 12;
            const total = r ? ((a * ((1 + r) ** n - 1)) / r) * (1 + r) : a * n;
            return { Deposits: a * n, Return: total - a * n, Total: total };
        },
    );
    calc(
        "Inflation Calculator",
        "Compare future prices with current purchasing power.",
        "Amount|Annual inflation %|Years",
        (a, r, n) => ({ "Future cost": a * (1 + r / 100) ** n, "Present value": a / (1 + r / 100) ** n }),
    );
    calc(
        "Savings Goal Calculator",
        "Find the monthly deposit needed to reach a target.",
        "Target|Already saved=0|Months|Annual rate %=0",
        (t, a, m, r) => {
            r /= 1200;
            return {
                Monthly: Math.max(
                    0,
                    r ? ((t - a * (1 + r) ** m) * r) / ((1 + r) ** m - 1) : (t - a) / positive(m),
                ),
            };
        },
    );
    calc("Rule of 72", "Estimate doubling time from an annual growth rate.", "Annual percent", (r) => ({
        Years: 72 / positive(r),
    }));
    calc(
        "Unit Price Comparison",
        "Compare two offers using the same unit of measure.",
        "Price A|Quantity A|Price B|Quantity B",
        (a, n, b, m) => ({
            A: a / positive(n),
            B: b / positive(m),
            Cheaper: a / n === b / m ? "Equal" : a / n < b / m ? "A" : "B",
        }),
    );
    calc(
        "VAT / GST / Sales Tax",
        "Add tax to a net price or extract tax from a gross price.",
        "Amount|Rate %",
        (a, r) => ({
            "Price including tax": a * (1 + r / 100),
            "Tax added": (a * r) / 100,
            "Price excluding included tax": a / (1 + r / 100),
            "Included tax": (a * r) / (100 + r),
        }),
    );
    for (const name of ["Average Calculator", "Weighted Average"])
        u(
            name,
            name === "Average Calculator"
                ? "Find the mean and sum of a series."
                : "Enter one value and weight per line, separated by commas.",
            ["@Values"],
            ([s]) => {
                let sum = 0,
                    w = 0;
                for (const v of s.trim().split(name === "Average Calculator" ? /[\s,]+/ : /\n/)) {
                    const [a, b] = v.split(",").map(Number),
                        weight = name === "Average Calculator" ? 1 : b;
                    sum += a * weight;
                    w += weight;
                }
                return lines({ Sum: sum, Mean: sum / w });
            },
        );
    calc("Prime Number Checker", "Check whole numbers up to one trillion for primality.", "Integer", (n) => {
        if (!Number.isInteger(n) || n > 1e12) throw Error("Use an integer up to one trillion.");
        if (n < 2) return "Not prime";
        for (let i = 2; i * i <= n; i++) if (!(n % i)) return "Composite · divisible by " + i;
        return "Prime";
    });
    calc(
        "GCD & LCM Calculator",
        "Find the greatest common divisor and least common multiple.",
        "A|B",
        (a, b) => {
            if (![a, b].every(Number.isSafeInteger)) throw Error("Use whole numbers.");
            const g = gcd(a, b);
            return { GCD: g, LCM: g ? Math.abs((a / g) * b) : 0 };
        },
    );
    calc("Factorial Calculator", "Compute exact factorials up to 5,000.", "Integer", (n) => {
        if (n < 0 || n > 5000 || !Number.isInteger(n)) throw Error("Use 0 to 5000.");
        let v = 1n;
        for (let i = 2n; i <= n; i++) v *= i;
        return String(v);
    });
    calc(
        "Exponent & Root Calculator",
        "Raise a value to a power and calculate its corresponding root.",
        "Value|Exponent=2",
        (v, n) => ({ Power: v ** n, Root: v < 0 && n % 2 ? -(Math.abs(v) ** (1 / n)) : v ** (1 / n) }),
    );
    calc(
        "Logarithm Calculator",
        "Evaluate a logarithm in any positive base except one.",
        "Value|Base=10",
        (x, b) => Math.log(x) / Math.log(b),
    );
    calc(
        "Modulo Calculator",
        "Calculate a nonnegative remainder.",
        "Dividend|Divisor",
        (a, b) => ((a % positive(b)) + b) % b,
    );
    calc(
        "Quadratic Equation Solver",
        "Solve ax² + bx + c = 0 with real or complex roots.",
        "a=1|b|c",
        (a, b, c) => {
            const v = b * b - 4 * a * c;
            if (!a) return format(-c / b);
            return v < 0
                ? format(-b / (2 * a)) + " ± " + format(Math.sqrt(-v) / (2 * Math.abs(a))) + "i"
                : { First: (-b + Math.sqrt(v)) / (2 * a), Second: (-b - Math.sqrt(v)) / (2 * a) };
        },
    );
    u(
        "Fraction Calculator",
        "Combine fractions and reduce the result.",
        ["First fraction=1/2", ["Operation", "add", "sub", "mul", "div"], "Second fraction=1/3"],
        ([a, op, b]) => new Fraction(a)[op](b).toFraction(),
    );
    calc("Proportion Calculator", "Find x in the proportion a:b = c:x.", "a|b|c", (a, b, c) => (b * c) / a);
    u(
        "Random Number Generator",
        "Draw an integer from an inclusive range.",
        ["#Minimum=1", "#Maximum=100"],
        ([a, b]) => a + random(b - a + 1),
    );
    u(
        "Random Color Generator",
        "Generate random swatches and copy their hex, RGB and HSL values.",
        ["#Colors=5"],
        ([n], ctx) =>
            Array.from({ length: Math.min(100, n) }, () => {
                const h = "#" + random(16777216).toString(16).padStart(6, "0");
                const el = document.createElement("div");
                el.style.background = h;
                el.style.width = el.style.height = "64px";
                ctx.show(el);
                const c = new (require("@ctrl/tinycolor").TinyColor)(h);
                return [h, c.toRgbString(), c.toHslString()].join("  ");
            }).join("\n"),
    );
    u(
        "Random Name Generator",
        "Generate fictional names by mixing first and last names.",
        ["#Count=5"],
        ([n]) =>
            Array.from(
                { length: Math.min(n, 100) },
                () =>
                    ["Alex", "Robin", "Morgan", "Jules", "Rohan", "Maya", "Ari", "Kai"][random(8)] +
                    " " +
                    ["Shah", "Diaz", "Taylor", "Sato", "Green", "Stone", "Tran", "Liu"][random(8)],
            ).join("\n"),
    );
    u(
        "Random Picker",
        "Draw entries without replacement from a list.",
        ["@Entries, one per line", "#Winners=1"],
        ([s, n]) => {
            const a = s.split("\n").filter(Boolean);
            return Array.from({ length: Math.min(n, a.length) }, () => a.splice(random(a.length), 1)[0]).join(
                "\n",
            );
        },
    );
    u(
        "Dice Roller & Coin Flip",
        "Toss coins or roll dice of any size.",
        [["Mode", "Dice", "Coin"], "#Sides=6", "#Count=1"],
        ([m, n, k]) =>
            Array.from({ length: Math.min(1000, k) }, () =>
                m === "Coin" ? ["Heads", "Tails"][random(2)] : 1 + random(n),
            ).join(", "),
    );
    u(
        "Roman Numeral Converter",
        "Translate decimal numbers and canonical Roman numerals from 1 to 3999.",
        ["Number or Roman numeral"],
        ([s]) => {
            const pairs = [
                [1000, "M"],
                [900, "CM"],
                [500, "D"],
                [400, "CD"],
                [100, "C"],
                [90, "XC"],
                [50, "L"],
                [40, "XL"],
                [10, "X"],
                [9, "IX"],
                [5, "V"],
                [4, "IV"],
                [1, "I"],
            ];
            let n = Number(s),
                r = s.toUpperCase(),
                out = "";
            const roman = isNaN(n);
            if (roman) {
                n = 0;
                for (const [v, l] of pairs)
                    while (r.startsWith(l)) {
                        n += v;
                        r = r.slice(l.length);
                    }
            }
            if (n < 1 || n > 3999 || !Number.isInteger(n)) throw Error("Enter 1–3999.");
            const orig = n;
            for (const [v, l] of pairs)
                while (n >= v) {
                    out += l;
                    n -= v;
                }
            if (roman && out !== s.toUpperCase()) throw Error("Invalid Roman numeral.");
            return roman ? orig : out;
        },
    );
    u("Number to Words", "Spell an integer in English.", ["#Integer"], ([n]) => numberWords.toWords(n));
    u(
        "Amount in Words (Cheque Writer)",
        "Write a monetary amount in words and hundredths.",
        ["#Amount", "Currency=dollars"],
        ([a, c]) => {
            const n = Math.round(a * 100);
            return (
                numberWords.toWords(Math.floor(n / 100)) +
                " " +
                c +
                " and " +
                String(n % 100).padStart(2, "0") +
                "/100 only"
            );
        },
    );
    calc(
        "BMI Calculator",
        "Calculate the ratio of weight to squared height in metric units.",
        "Weight kg|Height cm",
        (m, h) => ({ BMI: positive(m) / (positive(h) / 100) ** 2 }),
    );
    calc(
        "Calorie Calculator (TDEE)",
        "Estimate resting and daily energy using the Mifflin–St Jeor equation and an activity multiplier.",
        "Weight kg|Height cm|Age in years|Equation offset (5 or −161)=5|Activity factor=1.2",
        (m, h, a, k, f) => {
            const b = 10 * m + 6.25 * h - 5 * a + k;
            return { "Resting kcal": b, "Daily kcal": b * f };
        },
    );
    calc(
        "Fuel Cost Calculator",
        "Estimate fuel volume and trip cost.",
        "Distance km|Liters per 100 km|Price per liter",
        (d, l, p) => ({ Liters: (d * l) / 100, Cost: (d * l * p) / 100 }),
    );
    calc(
        "Electricity Cost Calculator",
        "Estimate device energy use and cost over a billing period.",
        "Power watts|Daily hours|Days=30|Cost per kWh",
        (w, h, d, p) => ({ kWh: (w * h * d) / 1000, Cost: (w * h * d * p) / 1000 }),
    );
    calc(
        "Running Pace Calculator",
        "Convert a run into pace and average speed.",
        "Distance km|Minutes|Seconds=0",
        (d, m, s) => ({ "Minutes per km": (m + s / 60) / d, "km per hour": (60 * d) / (m + s / 60) }),
    );
    calc(
        "Hourly ↔ Annual Salary",
        "Convert hourly pay to annual earnings and annual pay to hourly.",
        "Hourly rate|Annual pay|Hours per week=40|Weeks per year=52",
        (h, y, w, n) => ({ Annual: h * w * n, Hourly: y / (w * n) }),
    );
    calc("ROI Calculator", "Compare net investment profit to initial cost.", "Cost|Final value", (c, v) => ({
        "Return %": (100 * (v - c)) / c,
        Profit: v - c,
    }));
    calc(
        "Freelance Rate Calculator",
        "Estimate billable rates from income, overhead and tax assumptions.",
        "Target net income|Annual costs|Tax %=0|Billable days=200|Hours per day=8",
        (n, c, t, d, h) => {
            const day = (c + n / positive(1 - t / 100)) / d;
            return { Daily: day, Hourly: day / h };
        },
    );
    for (const [name, desc, f, fn] of [
        [
            "Discount Calculator",
            "Find savings and the discounted price.",
            "Price|Discount %",
            (a, b) => ({ Saved: (a * b) / 100, Price: a * (1 - b / 100) }),
        ],
        [
            "Margin Calculator",
            "Set a selling price from a desired gross margin.",
            "Cost|Margin %",
            (a, b) => a / positive(1 - b / 100),
        ],
        [
            "Profit Margin Calculator",
            "Compare profit and margin against total revenue.",
            "Cost|Revenue",
            (a, b) => ({ Profit: b - a, "Margin %": (100 * (b - a)) / b }),
        ],
        [
            "Markup Calculator",
            "Find a price from cost and percentage markup.",
            "Cost|Markup %",
            (a, b) => a * (1 + b / 100),
        ],
        [
            "Break-even Calculator",
            "Calculate how many units cover fixed expenses.",
            "Fixed costs|Unit price|Unit cost",
            (a, b, c) => Math.ceil(a / positive(b - c)),
        ],
        [
            "Revenue Calculator",
            "Project revenue and gross profit by sales volume.",
            "Units|Unit price|Unit cost=0",
            (a, b, c) => ({ Revenue: a * b, Profit: a * (b - c) }),
        ],
        [
            "Commission Calculator",
            "Calculate commissions and earnings including base pay.",
            "Sales|Rate %|Base=0",
            (a, b, c) => ({ Commission: (a * b) / 100, Total: c + (a * b) / 100 }),
        ],
        [
            "ROAS Calculator",
            "Compare attributed sales to ad spending.",
            "Revenue|Ad spend",
            (a, b) => ({ ROAS: a / b }),
        ],
        [
            "Conversion Rate Calculator",
            "Measure conversions per hundred visitors.",
            "Conversions|Visitors",
            (a, b) => ({ "Conversion %": (100 * a) / b }),
        ],
        [
            "CTR Calculator",
            "Measure clicks per hundred impressions.",
            "Clicks|Impressions",
            (a, b) => ({ "CTR %": (100 * a) / b }),
        ],
        [
            "CPM Calculator",
            "Calculate the cost of a thousand impressions.",
            "Spend|Impressions",
            (a, b) => (1000 * a) / b,
        ],
        ["CPC Calculator", "Find average ad cost per click.", "Spend|Clicks", (a, b) => a / b],
    ])
        calc(name, desc, f, fn, b);
    for (const [name, desc, f, fn] of [
        [
            "CSS clamp() Generator",
            "Interpolate a CSS size between viewport widths.",
            "Minimum px=16|Maximum px=32|Narrow width=360|Wide width=1440",
            (a, b, c, d) => {
                const slope = (b - a) / positive(d - c);
                return (
                    "clamp(" +
                    a +
                    "px, " +
                    (a - slope * c).toFixed(3) +
                    "px + " +
                    (100 * slope).toFixed(4) +
                    "vw, " +
                    b +
                    "px)"
                );
            },
        ],
        [
            "px ⇄ rem / em Converter",
            "Calculate rem and em sizes for a pixel value.",
            "Pixels|Root px=16|Parent px=16",
            (p, r, e) => ({ rem: p / r, em: p / e }),
        ],
        [
            "Viewport Unit Calculator",
            "Express a length as a percentage of the viewport dimensions.",
            "Pixels|Width=1280|Height=720",
            (p, w, h) => ({ vw: (p * 100) / w, vh: (p * 100) / h }),
        ],
        [
            "8px Grid Calculator",
            "Snap a measurement to the nearest grid line.",
            "Pixels|Step=8",
            (p, n) => Math.round(p / n) * n,
        ],
        [
            "Golden Ratio Calculator",
            "Divide a length into golden sections.",
            "Length",
            (p) => ({ Large: p / 1.61803398875, Small: p - p / 1.61803398875 }),
        ],
    ])
        calc(name, desc, f, fn, d);
};
