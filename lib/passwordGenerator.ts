const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

export function generateRecoveryPassword() {
  const random = new Uint8Array(32);
  let password = "";
  while (password.length < 20) {
    crypto.getRandomValues(random);
    for (const value of random) {
      // Reject values outside the largest multiple of 52 below 256.
      if (value < 208) password += letters[value % letters.length];
      if (password.length === 20) break;
    }
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) return generateRecoveryPassword();
  return password;
}
