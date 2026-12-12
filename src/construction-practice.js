/* Public exercise API shared by the standalone app and CommonJS clients. */
'use strict';
const Construction = (() => {
  const commonJS = typeof module !== 'undefined' && module.exports;
  const { predicateSupportRoles, choiceSeed, ...grading } = commonJS ? require('./core/grading.js') : ConstructionGrading;
  const choices = commonJS ? require('./core/choices.js') : ConstructionChoices;
  const navigation = commonJS ? require('./core/navigation.js') : ConstructionNavigation;
  const listening = commonJS ? require('./core/listening.js') : ConstructionListening;
  const progress = commonJS ? require('./core/progress.js') : ConstructionProgress;
  return {
    ...grading, ...choices, ...navigation, ...listening,
    migrateProgress: progress.migrateProgress, restore: progress.restore,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Construction;
