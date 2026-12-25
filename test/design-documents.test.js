const test = require("node:test");
const assert = require("node:assert/strict");
const { gradientCss, shadowCss } = require("../public/designTools");
const { invoiceTotals } = require("../public/documentTools");

test("gradients order stops and validate positions", () => {
    const stops = [{ color: "#ff0000", position: 100 }, { color: "#ffffff", position: 10 }];
    assert.equal(gradientCss("Linear", 60, stops), "linear-gradient(60deg, #ffffff 10%, #ff0000 100%)");
    assert.match(gradientCss("Radial", 0, stops), /^radial-gradient\(circle/);
    assert.throws(() => gradientCss("Linear", 0, []));
    stops[0].position = 101;
    assert.throws(() => gradientCss("Linear", 60, stops));
});

test("shadow output preserves layer order, opacity and inset", () => {
    const layer = { x: 0, y: -5, blur: 6, spread: 1, color: "#123456", opacity: 50 };
    assert.equal(shadowCss([layer, { ...layer, opacity: 100, inset: true }]),
        "0px -5px 6px 1px #12345680, inset 0px -5px 6px 1px #123456ff");
    assert.throws(() => shadowCss([{ ...layer, blur: -1 }]));
});

test("invoice rounds cents per line, discounts before tax and rejects bad rates", () => {
    const items = [{ quantity: 2, price: 10.25 }, { quantity: 1.5, price: 3 }];
    assert.deepEqual(invoiceTotals(items, 10, 5), {
        lines: [2050, 450], subtotal: 2500, reduction: 250, taxes: 113, total: 2363
    });
    assert.equal(invoiceTotals(items, 100, 25).total, 0);
    assert.throws(() => invoiceTotals(items, -1, 0));
    assert.throws(() => invoiceTotals([{ quantity: 0, price: 1 }], 0, 0));
    assert.throws(() => invoiceTotals(items, 0, NaN));
    assert.equal(invoiceTotals([{ quantity: 1.5, price: 0.29 }], 0, 0).total, 44);
    assert.throws(() => invoiceTotals([{ quantity: 1, price: 0.001 }], 0, 0), /two decimal/);
});
