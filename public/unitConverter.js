const UNIT_DEFINITIONS = {
    length: {
        mm: { label: "Millimeters", factor: 0.001 },
        cm: { label: "Centimeters", factor: 0.01 },
        m: { label: "Meters", factor: 1 },
        km: { label: "Kilometers", factor: 1000 },
        in: { label: "Inches", factor: 0.0254 },
        ft: { label: "Feet", factor: 0.3048 },
        yd: { label: "Yards", factor: 0.9144 },
        mi: { label: "Miles", factor: 1609.344 }
    },
    mass: {
        mg: { label: "Milligrams", factor: 0.001 },
        g: { label: "Grams", factor: 1 },
        kg: { label: "Kilograms", factor: 1000 },
        oz: { label: "Ounces", factor: 28.349523125 },
        lb: { label: "Pounds", factor: 453.59237 },
        tonne: { label: "Metric tons", factor: 1000000 }
    },
    temperature: {
        c: { label: "Celsius", factor: 1, offset: 273.15 },
        f: { label: "Fahrenheit", factor: 5 / 9, offset: 255.3722222222222 },
        k: { label: "Kelvin", factor: 1, offset: 0 }
    },
    area: {
        cm2: { label: "Square centimeters", factor: 0.0001 },
        m2: { label: "Square meters", factor: 1 },
        km2: { label: "Square kilometers", factor: 1000000 },
        ft2: { label: "Square feet", factor: 0.09290304 },
        yd2: { label: "Square yards", factor: 0.83612736 },
        acre: { label: "Acres", factor: 4046.8564224 },
        hectare: { label: "Hectares", factor: 10000 }
    },
    volume: {
        ml: { label: "Milliliters", factor: 0.001 },
        l: { label: "Liters", factor: 1 },
        m3: { label: "Cubic meters", factor: 1000 },
        tsp: { label: "Teaspoons (US)", factor: 0.00492892159375 },
        tbsp: { label: "Tablespoons (US)", factor: 0.01478676478125 },
        cup: { label: "Cups (US)", factor: 0.2365882365 },
        gal: { label: "Gallons (US)", factor: 3.785411784 }
    },
    speed: {
        ms: { label: "Meters per second", factor: 1 },
        kmh: { label: "Kilometers per hour", factor: 1 / 3.6 },
        mph: { label: "Miles per hour", factor: 0.44704 },
        knot: { label: "Knots", factor: 0.5144444444444445 }
    },
    data: {
        bit: { label: "Bits", factor: 0.125 },
        byte: { label: "Bytes", factor: 1 },
        kib: { label: "Kibibytes", factor: 1024 },
        mib: { label: "Mebibytes", factor: 1024 ** 2 },
        gib: { label: "Gibibytes", factor: 1024 ** 3 },
        tib: { label: "Tebibytes", factor: 1024 ** 4 }
    },
    time: {
        ms: { label: "Milliseconds", factor: 0.001 },
        s: { label: "Seconds", factor: 1 },
        min: { label: "Minutes", factor: 60 },
        h: { label: "Hours", factor: 3600 },
        day: { label: "Days", factor: 86400 },
        week: { label: "Weeks", factor: 604800 }
    }
};

function convertUnit(value, category, fromUnit, toUnit) {
    const units = UNIT_DEFINITIONS[category];
    if (!units || !units[fromUnit] || !units[toUnit]) {
        throw new Error("Choose valid units from the same category.");
    }
    const numericValue = typeof value === "number" ? value : Number(value);
    if (!Number.isFinite(numericValue)) {
        throw new Error("Enter a valid number to convert.");
    }

    const from = units[fromUnit];
    const to = units[toUnit];
    const baseValue = numericValue * from.factor + (from.offset || 0);
    const result = (baseValue - (to.offset || 0)) / to.factor;
    if (!Number.isFinite(result)) {
        throw new Error("The converted value is outside the supported numeric range.");
    }
    return Object.is(result, -0) ? 0 : result;
}

module.exports = {
    UNIT_DEFINITIONS,
    convertUnit
};
