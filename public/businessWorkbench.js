function sheet(ctx, title, sections) {
    const page = document.createElement("article");
    page.className = "paper";
    const heading = document.createElement("h2");
    heading.textContent = title;
    page.append(heading);
    for (const s of sections) {
        const p = document.createElement("p");
        p.textContent = s;
        page.append(p);
    }
    const print = document.createElement("button");
    print.textContent = "Print or save PDF";
    print.className = "secondaryButton";
    print.onclick = () => {
        const copy = page.cloneNode(true);
        copy.classList.add("printing");
        document.body.append(copy);
        try {
            window.print();
        } finally {
            copy.remove();
        }
    };
    ctx.show(page);
    ctx.show(print);
    return page.innerText;
}
module.exports = (group) => {
    const career = group("Career"),
        t = group("Business");
    career(
        "Cover Letter Layout",
        "Prepare a dated letter with a recipient, message and signature.",
        ["Your name", "Contact details", "Recipient", "Subject", "@Letter", "Closing=Sincerely,"],
        ([a, b, c, d, e, f], ctx) =>
            sheet(ctx, d || "Cover letter", [a, b, new Date().toLocaleDateString(), c, e, f + "\n" + a]),
    );
    career(
        "Job Keyword Matcher",
        "Check which recurring job terms your résumé includes or misses.",
        ["@Job description", "@Résumé"],
        ([job, cv]) => {
            const words = (s) => s.toLowerCase().match(/[\p{L}\d][\p{L}\d+#.-]*/gu) || [],
                have = new Set(words(cv)),
                terms = [...new Set(words(job))].filter(
                    (w) =>
                        w.length > 2 && !/^(and|the|are|with|for|you|your|from|our|will|this|that)$/.test(w),
                );
            return { matched: terms.filter((w) => have.has(w)), missing: terms.filter((w) => !have.has(w)) };
        },
    );
    for (const [n, d, title] of [
        ["Receipt Generator", "Record an itemized payment with a printable receipt.", "Receipt"],
        ["Simple Bill Generator", "Add up customer charges on a simple printable bill.", "Bill"],
        ["Expense Report", "Summarize expense lines and the reimbursement due.", "Expense report"],
        ["Packing Slip", "List shipped items and quantities without prices.", "Packing slip"],
        ["Timesheet to Invoice", "Bill hours at separate rates for each task.", "Invoice"],
        [
            "Purchase Order Generator",
            "Prepare a numbered supplier order with quantities and unit prices.",
            "Purchase order",
        ],
        ["Proforma Invoice", "Estimate the value of goods on a preliminary invoice.", "Proforma invoice"],
        ["Credit Note", "Document a credit against an invoice with a refund total.", "Credit note"],
    ]) {
        const slip = n === "Packing Slip";
        t(
            n,
            d,
            [
                "From",
                "To",
                "Reference",
                slip
                    ? "@Item, quantity (one per line)"
                    : n === "Timesheet to Invoice"
                      ? "@Task, hours, rate (one per line)"
                      : "@Item, quantity, unit price (one per line)",
                ...(slip ? [] : ["Currency=USD", "#Tax %=0"]),
                "@Notes",
            ],
            ([from, to, ref, rows, c, tax, notes], ctx) => {
                if (!rows) throw Error("Add an item first.");
                let sum = 0;
                const money = (x) => x.toLocaleString(undefined, { style: "currency", currency: c });
                const lines = rows
                    .trim()
                    .split(/\r?\n/)
                    .map((row) => {
                        let [label, q, p] = row.split(",");
                        if (!label || !(+q > 0) || (!slip && (!p || !Number.isFinite(+p))))
                            throw Error("Check the quantities and prices.");
                        if (slip) return label + " × " + q;
                        sum += Math.round(q * p * 100) / 100;
                        return (
                            label +
                            "   " +
                            q +
                            (n === "Timesheet to Invoice" ? " h" : "") +
                            " × " +
                            money(+p) +
                            " = " +
                            money(q * p)
                        );
                    });
                return sheet(ctx, title + " " + ref, [
                    new Date().toLocaleDateString(),
                    "From " + from,
                    "To " + to,
                    ...lines,
                    ...(slip
                        ? [c]
                        : [
                              "Subtotal " + money(sum),
                              "Tax " + money((sum * tax) / 100),
                              (n === "Receipt Generator"
                                  ? "Paid "
                                  : n === "Credit Note"
                                    ? "Credit "
                                    : "Total ") + money(sum * (1 + tax / 100)),
                              notes,
                          ]),
                ]);
            },
        );
    }
};
