const number = new Intl.NumberFormat("ar-YE");

// Integer conversion for display only. These rates are fabricated for the prototype.
const minorPerThousandRiyal = { USD: 100, SAR: 375 };

export function currency(amount, code = "YER") {
  if (!Object.hasOwn(minorPerThousandRiyal, code)) return `${number.format(amount)} ر.ي`;
  const minor = Math.round(Math.abs(amount) * minorPerThousandRiyal[code] / 1000);
  const units = number.format(Math.floor(minor / 100));
  const fraction = number.format(minor % 100).padStart(2, "٠");
  return `${amount < 0 ? "−" : ""}${units}٫${fraction} ${code}`;
}
export const escape = (text) => String(text).replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char]));

export async function loadDemo() {
  const response = await fetch(new URL("../fixtures/demo-data.json", import.meta.url));
  if (!response.ok) throw new Error("Demo fixture unavailable");
  return response.json();
}

export function offerState(offer, elapsed) {
  if (elapsed < offer.startsOffsetSeconds) return "upcoming";
  if (elapsed >= offer.endsOffsetSeconds) return "expired";
  return "active";
}

export const discountedPrice = (price, percent) => price - Math.floor(price * percent / 100);

export function evaluateCoupon(coupon, subtotal, hasOffer, formatPrice = currency) {
  if (!coupon) return { error: "هذا الكود غير موجود." };
  if (coupon.status !== "active") return { error: "انتهت صلاحية هذا الكوبون." };
  if (hasOffer && !coupon.stackable) return { error: "هذا الكوبون غير قابل للجمع مع عرض الباقة." };
  if (subtotal < coupon.minSubtotal) return { error: `الحد الأدنى ${formatPrice(coupon.minSubtotal)}.` };
  const amount = coupon.kind === "percent" ? Math.floor(subtotal * coupon.value / 100) : coupon.value;
  return { amount: Math.min(subtotal, amount) };
}
