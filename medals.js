const Medal = require('../models/Medal');
const MEDAL_THRESHOLDS = [
  { count: 3,  type: 'bronze' },
  { count: 5,  type: 'silver' },
  { count: 10, type: 'gold'   },
];
const checkAndAwardMedals = async (studentId, totalParticipations) => {
  const awarded = [];
  for (const { count, type } of MEDAL_THRESHOLDS) {
    if (totalParticipations >= count) {
      try {
        const medal = await Medal.findOneAndUpdate(
          { student: studentId, type },
          { $setOnInsert: { student: studentId, type, triggerCount: count, earnedAt: new Date() } },
          { upsert: true, new: true, rawResult: true }
        );
        if (medal.lastErrorObject?.upserted) {
          awarded.push(type); // newly inserted = newly earned
        }
      } catch (e) {
      }
    }
  }
  return awarded; 
};
module.exports = { checkAndAwardMedals, MEDAL_THRESHOLDS };