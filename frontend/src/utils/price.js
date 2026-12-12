export const MAX_PRICE = 2147483647;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

export function formatTicketPrice(price) {
    if (
        typeof price === "number" &&
        !Number.isSafeInteger(price)
    ) {
        throw new RangeError("Unsafe price");
    }

    const amount = BigInt(price);

    if (amount < 0n) {
        throw new RangeError("Negative price");
    }

    if (amount === 0n) {
        return "Free";
    }

    const whole = amount / 100n;
    const remainder = amount % 100n;

    const fraction = remainder
        .toString()
        .padStart(2, "0")
        .replace(/0$/, "");

    return currencyFormatter.format(whole) +
        (remainder === 0n ? "" : `.${fraction}`);
}

export function parseTicketPrice(value) {
    const text = value.trim();

    if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
        return null;
    }

    const [whole, fraction = ""] = text.split(".");

    const price =
        Number(whole) * 100 +
        Number(fraction.padEnd(2, "0"));

    if (
        !Number.isSafeInteger(price) ||
        price > MAX_PRICE
    ) {
        return null;
    }

    return price;
}