"use strict";

// Pure aggregation over one reader's loans. Dates are ISO calendar dates
// (YYYY-MM-DD), so string comparison is chronological comparison.
function summarizeLoans(loans, today) {
  const dueSoonLimit = new Date(today + "T00:00:00Z");
  dueSoonLimit.setUTCDate(dueSoonLimit.getUTCDate() + 3);
  const dueSoon = dueSoonLimit.toISOString().slice(0, 10);

  let active = 0;
  let returned = 0;
  let overdue = 0;
  let dueSoonCount = 0;
  const genres = new Map();

  for (const loan of loans) {
    if (loan.genre) genres.set(loan.genre, (genres.get(loan.genre) || 0) + 1);
    if (loan.returned) {
      returned += 1;
      continue;
    }
    active += 1;
    if (loan.dueDate && loan.dueDate < today) overdue += 1;
    else if (loan.dueDate && loan.dueDate <= dueSoon) dueSoonCount += 1;
  }

  return {
    totalBorrowed: loans.length,
    active,
    returned,
    overdue,
    dueSoon: dueSoonCount,
    favoriteGenres: [...genres.entries()]
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count || a.genre.localeCompare(b.genre)),
  };
}

module.exports = { summarizeLoans };
