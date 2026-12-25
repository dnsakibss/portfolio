// Built-in answers, used when the AI endpoint is not set up or not reachable.
// answerLocally(question) returns plain text made only from projects-data.js and profile-data.js.
globalThis.answerLocally = function (question) {
  const q = ' ' + question.toLowerCase().replace(/[?!,;:"()]/g, ' ').replace(/['’]s\b/g, '').replace(/\.(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  const P = globalThis.PROFILE, all = globalThis.PROJECTS;
  const has = (...words) => words.some(w => q.includes(' ' + w + ' '));
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  // Small talk
  const words = q.trim().split(' ').length;
  if (/ how (are|r) (you|u) | how( is)? it going | how do you do | whats? up | sup /.test(q) && words <= 8)
    return 'I\'m doing great, thanks for asking! I hope your day is going well too. Would you like to hear about Sakib\'s projects or papers?';
  if (/ how is (he|she|sakib|nazmus)( doing| today| now)* $/.test(q) || / how are they( doing)? $/.test(q))
    return 'That\'s kind of you to ask! I can\'t see how Sakib is doing today, but Sakib would be glad to hear from you by email.';
  if (words <= 6 && has('bye', 'goodbye', 'see you', 'good night')) return 'Goodbye, and thanks for stopping by! Come back any time.';
  if (words <= 6 && has('thanks', 'thank', 'thx')) return 'You\'re very welcome! Ask me anything else you\'d like to know about Sakib.';
  if (words <= 4 && has('hi', 'hello', 'hey', 'salam', 'assalamualaikum', 'good morning', 'good afternoon', 'good evening'))
    return 'Hello, nice to meet you! I can tell you about Sakib\'s projects, papers and skills. What would you like to know?';

  // A project by name
  const names = [
    ['civiclens-2', ['civiclens 2.0', 'civiclens 2', 'civiclens2.0', '2.0']],
    ['civiclens', ['civiclens', 'civic lens', 'complaint', 'complaints']],
    ['wearable-fatigue-detection', ['fatigue', 'wearable', 'capstone', 'random forest']],
    ['library-management-system', ['library']],
    ['transportation-environment', ['transportation', 'transport', 'computer graphics', 'airport']],
    ['hotel-management-system', ['hotel']],
    ['project-simulator', ['uml', 'project simulator', 'diagrams', 'test cases']]
  ];
  const named = names.find(([, words]) => has(...words));
  if (named) {
    const p = all.find(x => x.id === named[0]);
    return p.title + ': ' + p.summary + (p.id === 'wearable-fatigue-detection'
      ? ' The best model reached a ROC-AUC of 0.939, tested on one person over one 35-minute session.'
      : ' One highlight: ' + p.highlights[0] + '.');
  }

  // A technology
  const alias = { 'c sharp': 'c#', csharp: 'c#', cpp: 'c++', sklearn: 'scikit-learn', dotnet: '.net', arduino: 'esp32' };
  const known = [...new Map([...Object.values(P.skills).flat(), ...all.flatMap(p => p.tags), 'PHP', 'SQL'].map(t => [t.toLowerCase(), t])).values()];
  const asked = Object.keys(alias).filter(a => has(a)).map(a => alias[a])
    .concat(known.map(t => t.toLowerCase()).filter(t => has(t)))
    .sort((a, b) => b.length - a.length)[0];
  if (asked) {
    const label = known.find(k => k.toLowerCase() === asked);
    const uses = tag => { const t = tag.toLowerCase(); return (' ' + t + ' ').includes(' ' + asked + ' ') || (asked === 'sql' && t.includes('sql')); };
    const used = all.filter(p => p.tags.some(uses));
    if (used.length === 1) return 'Sakib used ' + label + ' in ' + used[0].title + ': ' + used[0].summary;
    return used.length
      ? 'Sakib used ' + label + ' in ' + list(used.map(p => p.title)) + '.'
      : label + ' is on Sakib\'s skills list, but none of the projects here is tagged with it.';
  }

  if (has('paper', 'papers', 'publication', 'publications', 'published', 'publish', 'research', 'ieee', 'conference'))
    return 'Sakib has co-authored ' + P.papers.length + ' published papers: "' + P.papers[0].title + '" (' + P.papers[0].venue + ') and "' + P.papers[1].title + '" (' + P.papers[1].venue + ').';
  if (has('certificate', 'certificates', 'award', 'awards', 'achievement', 'achievements'))
    return 'There are ' + P.certificates.length + ' certificates here: ' + list(P.certificates.map(c => c.event.split(',')[0])) + '.';
  if (has('hire', 'hiring', 'job', 'jobs', 'role', 'roles', 'internship', 'intern', 'available', 'opportunity', 'looking'))
    return 'Sakib is looking for ' + P.lookingFor.charAt(0).toLowerCase() + P.lookingFor.slice(1) + '. Email is the best way to get in touch.';
  if (has('contact', 'email', 'mail', 'reach', 'linkedin', 'phone', 'message', 'cv', 'resume'))
    return 'You can email Sakib, connect on LinkedIn or download the CV.';
  if (has('study', 'studies', 'studying', 'university', 'education', 'degree', 'college', 'graduate', 'graduating', 'aiub', 'student'))
    return 'Sakib is studying for a ' + P.education[0].degree + ' at ' + P.education[0].school + ', graduating in 2027.';
  if (has('skill', 'skills', 'technologies', 'tech', 'stack', 'languages', 'tools'))
    return Object.entries(P.skills).map(([k, v]) => k + ': ' + v.join(', ')).join('. ') + '.';
  if (has('ai', 'ml', 'machine learning', 'model', 'models', 'best', 'favourite', 'favorite', 'strongest'))
    return 'The main AI project here is Wearable Fatigue Detection, which reads ECG, pulse and motion on an ESP32 and classifies fatigue with a Random Forest model.';
  if (has('project', 'projects', 'work', 'built', 'build', 'made', 'portfolio'))
    return 'There are ' + all.length + ' projects here: ' + list(all.map(p => p.title)) + '.';
  if (has('where', 'location', 'based', 'live', 'country')) return 'Sakib is based in ' + P.location + '.';
  if (has('who', 'about', 'sakib', 'yourself')) return P.about;
  return 'Sorry, I don\'t know that one! I\'d be happy to tell you about Sakib\'s projects, papers, skills, studies and contact details.';
};
