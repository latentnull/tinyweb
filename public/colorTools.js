function parseHexColor(value) {
    const text = value.trim().replace(/^#/, "");
    if (/^[\da-f]{3}$/i.test(text)) {
        return {
            r: parseInt(text[0] + text[0], 16),
            g: parseInt(text[1] + text[1], 16),
            b: parseInt(text[2] + text[2], 16)
        };
    }
    if (!/^[\da-f]{6}$/i.test(text)) {
        throw new Error("Enter a 3- or 6-digit HEX color.");
    }
    return {
        r: parseInt(text.slice(0, 2), 16),
        g: parseInt(text.slice(2, 4), 16),
        b: parseInt(text.slice(4, 6), 16)
    };
}

function parseRgbColor(value) {
    const match = /^rgba?\((.*)\)$/i.exec(value.trim());
    if (!match) {
        throw new Error("Enter a HEX, RGB, or HSL color.");
    }
    const values = match[1].trim().split(/[,\s/]+/).filter(Boolean);
    if (values.length !== 3 || values.some(component => !/^\d+$/.test(component))) {
        throw new Error("RGB colors must contain three whole-number channels.");
    }
    const [r, g, b] = values.map(Number);
    if ([r, g, b].some(channel => channel < 0 || channel > 255)) {
        throw new Error("RGB channels must be between 0 and 255.");
    }
    return { r, g, b };
}

function parseHslColor(value) {
    const match = /^hsla?\((.*)\)$/i.exec(value.trim());
    if (!match) {
        throw new Error("Enter a HEX, RGB, or HSL color.");
    }
    const values = match[1].trim().split(/[,\s/]+/).filter(Boolean);
    if (values.length !== 3 || !/^-?(?:\d+\.?\d*|\.\d+)(?:deg)?$/i.test(values[0])
        || !/^(?:\d+\.?\d*|\.\d+)%$/.test(values[1])
        || !/^(?:\d+\.?\d*|\.\d+)%$/.test(values[2])) {
        throw new Error("HSL colors need a hue and percentage saturation and lightness.");
    }
    const hue = ((parseFloat(values[0]) % 360) + 360) % 360;
    const saturation = parseFloat(values[1]) / 100;
    const lightness = parseFloat(values[2]) / 100;
    if (saturation > 1 || lightness > 1) {
        throw new Error("HSL saturation and lightness must be between 0% and 100%.");
    }

    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
    const hueSection = hue / 60;
    const secondary = chroma * (1 - Math.abs((hueSection % 2) - 1));
    let red = 0;
    let green = 0;
    let blue = 0;

    if (hueSection < 1) {
        [red, green] = [chroma, secondary];
    } else if (hueSection < 2) {
        [red, green] = [secondary, chroma];
    } else if (hueSection < 3) {
        [green, blue] = [chroma, secondary];
    } else if (hueSection < 4) {
        [green, blue] = [secondary, chroma];
    } else if (hueSection < 5) {
        [red, blue] = [secondary, chroma];
    } else {
        [red, blue] = [chroma, secondary];
    }

    const offset = lightness - chroma / 2;
    return {
        r: Math.round((red + offset) * 255),
        g: Math.round((green + offset) * 255),
        b: Math.round((blue + offset) * 255)
    };
}

function parseColor(value) {
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Enter a color value.");
    }
    const text = value.trim();
    if (text.startsWith("#")) {
        return parseHexColor(text);
    }
    if (/^rgb/i.test(text)) {
        return parseRgbColor(text);
    }
    if (/^hsl/i.test(text)) {
        return parseHslColor(text);
    }
    throw new Error("Enter a HEX, RGB, or HSL color.");
}

function toHexColor({ r, g, b }) {
    return `#${[r, g, b].map(channel => channel.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}

function toHslColor({ r, g, b }) {
    const red = r / 255;
    const green = g / 255;
    const blue = b / 255;
    const maximum = Math.max(red, green, blue);
    const minimum = Math.min(red, green, blue);
    const difference = maximum - minimum;
    const lightness = (maximum + minimum) / 2;
    let hue = 0;
    let saturation = 0;

    if (difference !== 0) {
        saturation = difference / (1 - Math.abs(2 * lightness - 1));
        if (maximum === red) {
            hue = 60 * (((green - blue) / difference) % 6);
        } else if (maximum === green) {
            hue = 60 * ((blue - red) / difference + 2);
        } else {
            hue = 60 * ((red - green) / difference + 4);
        }
    }
    if (hue < 0) {
        hue += 360;
    }

    return {
        h: Math.round(hue),
        s: Math.round(saturation * 1000) / 10,
        l: Math.round(lightness * 1000) / 10
    };
}

function convertColor(value) {
    const rgb = parseColor(value);
    const hsl = toHslColor(rgb);
    return {
        hex: toHexColor(rgb),
        rgb: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
        hsl: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
        channels: rgb,
        hslChannels: hsl
    };
}

function relativeLuminance(color) {
    const channels = [color.r, color.g, color.b].map(channel => {
        const value = channel / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function getContrastRatio(foreground, background) {
    const first = relativeLuminance(parseColor(foreground));
    const second = relativeLuminance(parseColor(background));
    const lighter = Math.max(first, second);
    const darker = Math.min(first, second);
    return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

module.exports = {
    convertColor,
    getContrastRatio,
    parseColor,
    toHexColor,
    toHslColor
};
