import {wordlist} from "@scure/bip39/wordlists/english.js";

const numbers = "0123456789";
const symbols = "!@#$%^&*()_+-=[]{}|;:,.<>?";
const lowercase = "abcdefghijklmnopqrstuvwxyz";
const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const separators = "-_.!";

export interface PasswordOptions {
  length: number; // characters, random passwords
  words: number; // word count, memorable passwords
  includeNumbers: boolean;
  includeSymbols: boolean;
}

/** Uniform integer in [0, max) from the browser's cryptographic RNG. */
function randomInt(max: number): number {
  const limit = 2 ** 32 - (2 ** 32 % max); // reject the tail to avoid modulo bias
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

const pick = (set: string) => set[randomInt(set.length)];

function enabledSets({includeNumbers, includeSymbols}: PasswordOptions): string[] {
  return [lowercase, uppercase, ...(includeNumbers ? [numbers] : []), ...(includeSymbols ? [symbols] : [])];
}

export function generateRandomPassword(options: PasswordOptions): string {
  const sets = enabledSets(options);
  const charset = sets.join("");
  // Redraw until every enabled set appears, which keeps all valid passwords equally likely
  let password: string;
  do {
    password = Array.from({length: options.length}, () => pick(charset)).join("");
  } while (!sets.every((set) => [...password].some((char) => set.includes(char))));
  return password;
}

/** A passphrase of randomly chosen words from the 2048-word BIP-39 list. */
export function generateMemorablePassword(options: PasswordOptions): string {
  const {words, includeNumbers, includeSymbols} = options;
  let password = Array.from({length: words}, () => {
    const word = wordlist[randomInt(wordlist.length)];
    return word[0].toUpperCase() + word.slice(1);
  }).reduce((result, word) => result + (includeSymbols ? pick(separators) : "-") + word);

  if (includeNumbers) {
    password += pick(numbers) + pick(numbers);
  }
  return password;
}

/** Estimated strength in bits, assuming the attacker knows how the password was made. */
export function entropyBits(type: "random" | "memorable", options: PasswordOptions): number {
  if (type === "random") {
    return options.length * Math.log2(enabledSets(options).join("").length);
  }
  const {words, includeNumbers, includeSymbols} = options;
  return words * Math.log2(wordlist.length) + (includeNumbers ? 2 * Math.log2(10) : 0) + (includeSymbols ? (words - 1) * Math.log2(separators.length) : 0);
}
