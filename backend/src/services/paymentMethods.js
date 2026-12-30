const isValidUpiId = (value) => typeof value === 'string'
  && /^[A-Za-z0-9._-]{2,64}@[A-Za-z0-9.-]{2,64}$/.test(value);

const methods = {
  upi: {
    label: 'UPI Payment',
    provider: 'manual',
    isAvailable(seller) {
      return seller.paymentPreferences?.upiEnabled === true && isValidUpiId(seller.upiId?.trim());
    },
    instructions: 'Pay the seller directly using your UPI app. Share the payment reference with the seller; the seller must confirm receipt. Campus Cart does not verify UPI payments automatically.'
  },
  cash_on_pickup: {
    label: 'Cash on Pickup',
    provider: 'manual',
    isAvailable(seller) {
      return seller.paymentPreferences?.cashOnPickupEnabled !== false;
    },
    instructions: 'Arrange a pickup with the seller. The seller confirms the transaction after receiving cash.'
  }
};

const listAvailableMethods = (seller) => Object.entries(methods)
  .filter(([, method]) => method.isAvailable(seller))
  .map(([key, method]) => ({
    key,
    label: method.label,
    provider: method.provider,
    instructions: method.instructions
  }));

const getSelectedMethod = (key, seller) => {
  const method = methods[key];
  if (!method) throw Object.assign(new Error('Choose a supported payment method'), { statusCode: 400 });
  if (!method.isAvailable(seller)) {
    throw Object.assign(new Error('This seller has not enabled that payment method'), { statusCode: 409 });
  }
  return { key, ...method };
};

module.exports = { isValidUpiId, listAvailableMethods, getSelectedMethod };
