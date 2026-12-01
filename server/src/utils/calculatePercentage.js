const calculateAttendancePercentage = (attended, total) => {
  if (!total || total === 0) return 0;
  return Math.round((attended / total) * 100 * 100) / 100; // 2 decimal places
};

const getAttendanceStatus = (percentage, minPercent = 75, warningPercent = 65) => {
  if (percentage >= minPercent) return 'safe';
  if (percentage >= warningPercent) return 'warning';
  return 'shortage';
};

const getClassesNeeded = (attended, total, targetPercent = 75) => {
  // How many consecutive classes needed to reach target
  if (calculateAttendancePercentage(attended, total) >= targetPercent) return 0;
  let n = 0;
  while (calculateAttendancePercentage(attended + n, total + n) < targetPercent) {
    n++;
    if (n > 1000) break; // safety
  }
  return n;
};

const getClassesCanMiss = (attended, total, targetPercent = 75) => {
  // How many classes can be missed while still meeting target
  let missed = 0;
  while (calculateAttendancePercentage(attended, total + missed + 1) >= targetPercent) {
    missed++;
    if (missed > 1000) break;
  }
  return missed;
};

module.exports = {
  calculateAttendancePercentage,
  getAttendanceStatus,
  getClassesNeeded,
  getClassesCanMiss,
};
