const number = new Intl.NumberFormat("ar-YE");

export const currency = (amount) => `${number.format(amount)} ر.ي`;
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

export function evaluateCoupon(coupon, subtotal, hasOffer) {
  if (!coupon) return { error: "هذا الكود غير موجود." };
  if (coupon.status !== "active") return { error: "انتهت صلاحية هذا الكوبون." };
  if (hasOffer && !coupon.stackable) return { error: "هذا الكوبون غير قابل للجمع مع عرض الباقة." };
  if (subtotal < coupon.minSubtotal) return { error: `الحد الأدنى ${currency(coupon.minSubtotal)}.` };
  const amount = coupon.kind === "percent" ? Math.floor(subtotal * coupon.value / 100) : coupon.value;
  return { amount: Math.min(subtotal, amount) };
}
