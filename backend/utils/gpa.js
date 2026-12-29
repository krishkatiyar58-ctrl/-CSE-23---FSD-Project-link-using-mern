const GRADE_SCALE = [
  { letter: "O", minPercent: 90, points: 10, label: "Outstanding" },
  { letter: "A+", minPercent: 80, points: 9, label: "Excellent" },
  { letter: "A", minPercent: 70, points: 8, label: "Very Good" },
  { letter: "B+", minPercent: 60, points: 7, label: "Good" },
  { letter: "B", minPercent: 50, points: 6, label: "Above Average" },
  { letter: "C", minPercent: 40, points: 5, label: "Pass" },
  { letter: "F", minPercent: 0, points: 0, label: "Fail" },
];

const EXAM_WEIGHTS = {
  Assignment: 0.15,
  Quiz: 0.1,
  Lab: 0.15,
  Midterm: 0.25,
  Final: 0.35,
};

function computePercentage(score, maxScore = 100) {
  const numScore = Number(score);
  const numMax = Number(maxScore);
  if (!Number.isFinite(numScore) || !Number.isFinite(numMax) || numMax <= 0) {
    return 0;
  }
  const pct = (numScore / numMax) * 100;
  return Math.round(Math.max(0, Math.min(100, pct)) * 100) / 100;
}

function getGradeFromPercentage(percent) {
  const value = Number(percent);
  for (const band of GRADE_SCALE) {
    if (value >= band.minPercent) {
      return { ...band };
    }
  }
  return { ...GRADE_SCALE[GRADE_SCALE.length - 1] };
}

function calculateWeightedAverage(grades = []) {
  if (!Array.isArray(grades) || grades.length === 0) {
    return { percentage: 0, gpa: 0, letter: "N/A", label: "No Grades" };
  }

  let weightedSum = 0;
  let totalWeight = 0;

  for (const item of grades) {
    const pct = computePercentage(item.score, item.maxScore || 100);
    const weight = EXAM_WEIGHTS[item.examType] ?? 0.2;
    weightedSum += pct * weight;
    totalWeight += weight;
  }

  const percentage = totalWeight > 0 ? Math.round((weightedSum / totalWeight) * 100) / 100 : 0;
  const band = getGradeFromPercentage(percentage);

  return {
    percentage,
    gpa: band.points,
    letter: band.letter,
    label: band.label,
  };
}

function calculateAttendanceStats(records = []) {
  const summary = {
    total: 0,
    present: 0,
    absent: 0,
    late: 0,
    excused: 0,
    percentage: 0,
    standing: "No Records",
  };

  if (!Array.isArray(records) || records.length === 0) {
    return summary;
  }

  for (const record of records) {
    summary.total += 1;
    switch (record.status) {
      case "Present":
        summary.present += 1;
        break;
      case "Absent":
        summary.absent += 1;
        break;
      case "Late":
        summary.late += 1;
        break;
      case "Excused":
        summary.excused += 1;
        break;
      default:
        break;
    }
  }

  const effectiveTotal = summary.total - summary.excused;
  const attended = summary.present + summary.late;
  summary.percentage =
    effectiveTotal > 0 ? Math.round((attended / effectiveTotal) * 10000) / 100 : 100;

  if (summary.percentage >= 85) {
    summary.standing = "Good";
  } else if (summary.percentage >= 75) {
    summary.standing = "Satisfactory";
  } else if (summary.percentage >= 65) {
    summary.standing = "Warning";
  } else {
    summary.standing = "Critical";
  }

  return summary;
}

function buildGradeDistribution(grades = []) {
  const counts = {};
  for (const band of GRADE_SCALE) {
    counts[band.letter] = 0;
  }

  for (const grade of grades) {
    const pct = computePercentage(grade.score, grade.maxScore || 100);
    const band = getGradeFromPercentage(pct);
    counts[band.letter] = (counts[band.letter] || 0) + 1;
  }

  return GRADE_SCALE.map((band) => ({
    letter: band.letter,
    label: band.label,
    points: band.points,
    count: counts[band.letter] || 0,
  }));
}

function getAcademicStanding(gpa) {
  const num = Number(gpa);
  if (num >= 9) return "Dean's List";
  if (num >= 8) return "First Class with Distinction";
  if (num >= 6.5) return "First Class";
  if (num >= 5) return "Good Standing";
  return "Academic Probation";
}

module.exports = {
  GRADE_SCALE,
  EXAM_WEIGHTS,
  computePercentage,
  getGradeFromPercentage,
  calculateWeightedAverage,
  calculateAttendanceStats,
  buildGradeDistribution,
  getAcademicStanding,
};
