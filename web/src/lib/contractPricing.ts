// Price is in hundredths of a cent, quantity in hundredths of a contract.
// Keep cost and budget in millionths of a dollar until formatting.
const microsPerCent = 10_000n;
const feeDenominator = 10_000_000_000n;

export function quotePurchase(price: bigint, quantity: bigint) {
  const subtotal = price * quantity;
  // The Quick Order preview rounds the standard taker fee up to whole cents.
  // The exchange can settle at finer precision for direct members.
  const feeNumerator = 7n * quantity * price * (10_000n - price);
  const fee = ((feeNumerator + feeDenominator - 1n) / feeDenominator) * microsPerCent;
  return { subtotal, fee, total: subtotal + fee };
}

export function sizePurchase(price: bigint, budget: bigint) {
  let affordable = 0n;
  let unaffordable = budget / price + 1n;
  while (unaffordable - affordable > 1n) {
    const quantity = (affordable + unaffordable) / 2n;
    if (quotePurchase(price, quantity).total <= budget) {
      affordable = quantity;
    } else {
      unaffordable = quantity;
    }
  }
  return affordable;
}
