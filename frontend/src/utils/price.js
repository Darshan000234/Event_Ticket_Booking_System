export const MAX_PRICE = 2147483647;

const currencyFormatter = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
});

export function formatTicketPrice(price) {
    return price === 0
        ? "Free"
        : currencyFormatter.format(price / 100);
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