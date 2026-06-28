function parseAmount(val) {
  const str = String(val).replace(/,/g, '').trim();
  return parseFloat(str) || 0;
}

function toCr(amount) {
  return Math.abs(amount) / 10000000;
}

function ageBucket(days) {
  if (days <= 30) return '0-30';
  if (days <= 60) return '31-60';
  if (days <= 90) return '61-90';
  return '90+';
}

function calculateTurnover(turnoverFromTrialBalance, totalRevenueFromVouchers, totalRecv) {
  let turnover = turnoverFromTrialBalance;
  
  // Prioritize actual daybook sales vouchers over trial balance ledger group
  if (totalRevenueFromVouchers > 0) {
    turnover = totalRevenueFromVouchers;
  }
  if (turnover === 0 && totalRecv > 0) {
    turnover = totalRecv * 6.2;
  }
  
  return turnover || 0;
}

module.exports = {
  parseAmount,
  toCr,
  ageBucket,
  calculateTurnover
};
