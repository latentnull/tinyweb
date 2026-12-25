function invoiceTotals(items, discount, tax) {
    if (![discount, tax].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) {
        throw new Error("Discount and tax must be between 0 and 100%.");
    }
    const lines = items.map(({ quantity, price }) => {
        if (!(quantity > 0 && quantity <= 100000 && price >= 0 && price <= 1000000)) {
            throw new Error("Use a positive quantity up to 100,000 and a price from 0 to 1,000,000.");
        }
        const cents = Math.round(price * 100);
        const hundredths = Math.round(quantity * 100);
        if (price !== cents / 100 || quantity !== hundredths / 100) {
            throw new Error("Use at most two decimal places for quantities and prices.");
        }
        return Math.round(hundredths * cents / 100);
    });
    const subtotal = lines.reduce((a, b) => a + b, 0);
    const reduction = Math.round(subtotal * discount / 100);
    const taxes = Math.round((subtotal - reduction) * tax / 100);
    return { lines, subtotal, reduction, taxes, total: subtotal - reduction + taxes };
}

function printable(ui) {
    const sheet = ui.block("documentSheet");
    const print = ui.button("Print / PDF", () => {
        const copy = sheet.cloneNode(true);
        copy.id = "printSheet";
        document.body.append(copy);
        const clear = () => copy.remove();
        window.addEventListener("afterprint", clear, { once: true });
        try { window.print(); } finally { clear(); }
    });
    return { sheet, print };
}

function resume(ui) {
    const name = ui.field("Name", "Full name");
    const role = ui.field("Role", "Professional title");
    const contact = ui.field("Contact", "Email, phone or portfolio");
    const style = ui.field("Style", "Template", ["Modern", "Classic"]);
    const sections = ["Profile", "Experience", "Education", "Skills"].map(label =>
        [label, ui.field(label, label, "textarea")]);
    const { sheet, print } = printable(ui);
    ui.live(() => {
        sheet.classList.toggle("classic", style.value === "Classic");
        sheet.replaceChildren(ui.element("h2", "", name.value.trim() || "Your name"));
        print.disabled = !name.value.trim();
        for (const field of [role, contact]) {
            if (field.value.trim()) sheet.append(ui.element("p", "", field.value));
        }
        for (const [title, field] of sections) {
            if (field.value.trim()) sheet.append(ui.element("h3", "", title), ui.element("p", "", field.value));
        }
    });
}

function invoice(ui) {
    const key = "tinyweb-invoice-v1";
    const header = ui.block();
    const fields = {
        type: ui.field("Type", "Document", ["Invoice", "Quote"], "", header),
        reference: ui.field("Reference", "Reference", "text", "001", header),
        currency: ui.field("Currency", "Currency", ["INR", "USD", "GBP", "EUR", "CAD", "AUD"], "", header),
        date: ui.field("Date", "Date", "date", "", header),
        from: ui.field("From", "From"),
        to: ui.field("To", "Client")
    };
    const list = ui.block("extraBody");
    const items = [];
    function append(item = {}) {
        const group = ui.block("extraGroup", list);
        const title = ui.field("", "Description", "text", item.title || "", group);
        const row = ui.block("extraRow", group);
        const quantity = ui.field("", "Quantity", "number", item.quantity ?? 1, row, { min: 0.01, step: 0.01 });
        const price = ui.field("", "Unit price", "number", item.price ?? 0, row, { min: 0, step: 0.01 });
        const remove = ui.button("Remove item", () => {
            items.splice(items.findIndex(entry => entry.group === group), 1);
            group.remove();
            update();
        }, group);
        items.push({ title, quantity, price, group, remove });
    }
    append();
    const add = ui.button("Add item", () => { append(); update(); }, ui.body);
    const rates = ui.block();
    fields.discount = ui.field("Discount", "Discount (%)", "number", 0, rates, { min: 0, max: 100, step: 0.01 });
    fields.tax = ui.field("Tax", "Tax after discount (%)", "number", 0, rates, { min: 0, max: 100, step: 0.01 });
    fields.notes = ui.field("Notes", "Notes or terms", "textarea");
    const { sheet, print } = printable(ui);
    const values = () => items.map(item => ({
        title: item.title.value, quantity: item.quantity.valueAsNumber, price: item.price.valueAsNumber
    }));
    function line(label, amount, className = "") {
        const row = ui.element("div", "billRow " + className);
        row.append(ui.element("span", "", label), ui.element("strong", "", amount));
        sheet.append(row);
    }
    const update = ui.live(() => {
        add.disabled = items.length >= 50;
        items.forEach(item => { item.remove.disabled = items.length === 1; });
        sheet.replaceChildren();
        print.disabled = true;
        const rows = values();
        const totals = invoiceTotals(rows, fields.discount.valueAsNumber, fields.tax.valueAsNumber);
        const formatter = new Intl.NumberFormat("en", { style: "currency", currency: fields.currency.value });
        const money = cents => formatter.format(cents / 100);
        sheet.append(ui.element("h2", "", fields.type.value + " " + fields.reference.value));
        line(fields.from.value, fields.date.value);
        sheet.append(ui.element("h3", "", "For " + (fields.to.value || "client")));
        rows.forEach((item, index) => {
            const description = (item.title || "Item " + (index + 1)) + "\n" + item.quantity + " × " + money(item.price * 100);
            line(description, money(totals.lines[index]));
        });
        line("Subtotal", money(totals.subtotal));
        line("Discount (" + fields.discount.value + "%)", "−" + money(totals.reduction));
        line("Tax (" + fields.tax.value + "%)", money(totals.taxes));
        line("Total", money(totals.total), "billTotal");
        sheet.append(ui.element("p", "", fields.notes.value));
        print.disabled = false;
    });
    ui.hint("Save one draft in this browser. Saving replaces the previous draft. Reset clears only the form.");
    ui.button("Save draft", () => {
        if (print.disabled) throw new Error("Fix the amounts before saving.");
        const data = Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value]));
        localStorage.setItem(key, JSON.stringify({ data, items: values() }));
        ui.message("Draft saved on this device.");
    });
    ui.button("Load draft", () => {
        const draft = JSON.parse(localStorage.getItem(key));
        if (!draft) throw new Error("No saved draft.");
        if (!draft.data || !Array.isArray(draft.items) || !draft.items.length || draft.items.length > 50 ||
            draft.items.some(item => !item || typeof item.title !== "string")) throw new Error("Invalid saved draft.");
        for (const [name, field] of Object.entries(fields)) field.value = draft.data[name] ?? "";
        list.replaceChildren();
        items.length = 0;
        draft.items.forEach(append);
        update();
    });
    ui.button("Delete draft", () => {
        localStorage.removeItem(key);
        ui.message("Saved draft deleted.");
    });
}

module.exports = { invoiceTotals, documentTools: { resume, invoice } };
