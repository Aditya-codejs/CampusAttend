const isAssignedToSection = (user, sectionId) => (
  Boolean(sectionId)
  && user.assignedSections.some((id) => id.toString() === sectionId.toString())
);

const isAssignedToClass = (user, sectionId, subjectId) => (
  isAssignedToSection(user, sectionId)
  && Boolean(subjectId)
  && user.assignedSubjects.some((id) => id.toString() === subjectId.toString())
);

module.exports = { isAssignedToSection, isAssignedToClass };
