// Levenshtein distance - calculates edit distance between two strings

export function levenshteinDistance(str1, str2) {
  if (typeof str1 !== 'string' || typeof str2 !== 'string') {
    throw new Error('Both arguments must be strings');
  }

  const len1 = str1.length;
  const len2 = str2.length;

  if (len1 === 0) return len2;
  if (len2 === 0) return len1;

  // Optimize: use only two rows instead of a full matrix
  let previousRow = Array(len2 + 1);
  let currentRow = Array(len2 + 1);

  for (let j = 0; j <= len2; j++) {
    previousRow[j] = j;
  }

  for (let i = 1; i <= len1; i++) {
    currentRow[0] = i;
    for (let j = 1; j <= len2; j++) {
      const cost = str1[i - 1] === str2[j - 1] ? 0 : 1;
      currentRow[j] = Math.min(
        currentRow[j - 1] + 1,      // insertion
        previousRow[j] + 1,          // deletion
        previousRow[j - 1] + cost   // substitution
      );
    }
    // Swap rows
    [previousRow, currentRow] = [currentRow, previousRow];
  }

  return previousRow[len2];
}

export function isSimilar(str1, str2, threshold = 2) {
  const distance = levenshteinDistance(str1, str2);
  return distance <= threshold;
}
