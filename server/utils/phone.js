// Turns whatever the user typed into one canonical form: +<countrycode><number>
// "98765 43210"      -> +919876543210   (uses DEFAULT_COUNTRY_CODE)
// "+91 98765-43210"  -> +919876543210
// "09876543210"      -> +919876543210
function normalizePhone(input) {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith('+');
  let digits = trimmed.replace(/\D/g, '');
  if (!digits) return null;

  if (!hasPlus) {
    const cc = (process.env.DEFAULT_COUNTRY_CODE || '+91').replace(/\D/g, '');
    if (digits.startsWith('00')) digits = digits.slice(2);
    else {
      if (digits.startsWith('0')) digits = digits.slice(1);
      if (digits.length <= 10) digits = cc + digits;
    }
  }
  if (digits.length < 8 || digits.length > 15) return null;
  return `+${digits}`;
}

module.exports = { normalizePhone };
