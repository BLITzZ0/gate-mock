/* GATE Practice Platform - configuration.
 * Everything exam-specific lives here (and in data/questions.js), so the platform can be
 * adapted to another exam/branch by editing this file and replacing the question bank. */
window.GP_CONFIG = {
  exam: {
    name: 'GATE CSE',
    durationMin: 180,
    totalQuestions: 65,
    totalMarks: 100,
    minutesPerMark: 1.8,            // used for timed subject tests (180 min / 100 marks)
    negativeFraction: 1 / 3,        // MCQ only: 1/3 of the question's marks (1M -> 1/3, 2M -> 2/3). MSQ and NAT: none.
    sections: [
      { id: 'GA', name: 'General Aptitude', short: 'GA' },
      { id: 'CS', name: 'Computer Science and Information Technology', short: 'CS' }
    ]
  },
  // Full-mock blueprint: how many 1-mark (one) and 2-mark (two) questions per subject.
  // GA: 5x1 + 5x2 = 15 marks.  Technical: 25x1 + 30x2 = 85 marks.  Total 65 questions / 100 marks.
  // Subject weights follow the typical distribution of recent GATE CSE papers; editable in Settings.
  blueprint: [
    { s: 'General Aptitude',                     sec: 'GA', one: 5, two: 5 },
    { s: 'Discrete Mathematics',                 sec: 'CS', one: 2, two: 2 },
    { s: 'Linear Algebra',                       sec: 'CS', one: 1, two: 1 },
    { s: 'Calculus',                             sec: 'CS', one: 1, two: 1 },
    { s: 'Probability',                          sec: 'CS', one: 1, two: 1 },
    { s: 'Digital Logic',                        sec: 'CS', one: 3, two: 1 },
    { s: 'Computer Organization & Architecture', sec: 'CS', one: 2, two: 3 },
    { s: 'Programming & Data Structures',        sec: 'CS', one: 4, two: 4 },
    { s: 'Algorithms',                           sec: 'CS', one: 2, two: 3 },
    { s: 'Theory of Computation',                sec: 'CS', one: 2, two: 3 },
    { s: 'Compiler Design',                      sec: 'CS', one: 2, two: 2 },
    { s: 'Operating System',                     sec: 'CS', one: 2, two: 3 },
    { s: 'Databases',                            sec: 'CS', one: 2, two: 3 },
    { s: 'Computer Networks',                    sec: 'CS', one: 1, two: 3 }
  ],
  subjectGroups: {
    'Engineering Mathematics (all)': ['Discrete Mathematics', 'Linear Algebra', 'Calculus', 'Probability'],
    'All Technical subjects': 'TECH'
  },
  // Official GATE CSE qualifying cut-offs (out of 100): General / OBC-NCL-EWS / SC-ST-PwD
  cutoffs: {
    2026: { GEN: 30.0, OBC: 27.0, SC: 20.0 },
    2025: { GEN: 29.2, OBC: 26.2, SC: 19.4 },
    2024: { GEN: 27.6, OBC: 24.8, SC: 18.4 },
    2023: { GEN: 32.5, OBC: 29.2, SC: 21.6 },
    2022: { GEN: 25.0, OBC: 22.5, SC: 16.6 }
  },
  // Rough score bands (marks out of 100) shown on the result page. Admission cut-offs vary a lot by
  // institute/year - treat these as personal targets, and edit as you like.
  bands: [
    { min: 0,  label: 'Below qualifying level', color: '#c0392b' },
    { min: 30, label: 'Qualifying range',       color: '#e67e22' },
    { min: 45, label: 'Good - NIT/IIIT range',  color: '#2e86c1' },
    { min: 60, label: 'Excellent - IIT/IISc range', color: '#1e8449' }
  ]
};
