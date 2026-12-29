// Original fill-in scripts for tech videos. {name} is a blank to fill in.
// mode: talk = you on camera, voice = your voice over filmed footage.
const t = (line, note = '', big = '') => ({ mode: 'talk', line, note, big });
const v = (line, note = '', big = '') => ({ mode: 'voice', line, note, big });
export const GROUPS = ['All', 'Tips', 'Apps', 'Products', 'Compare', 'Story'];
export const TEMPLATES = [
  { id: 'hidden-setting', name: 'Hidden setting', group: 'Tips', about: 'One setting most people never turn on.',
    blanks: { device: ['Device', 'iPhone'], setting: ['Setting name', ''], path: ['Where to find it', 'Settings, then Display'], result: ['What it does for them', ''] },
    scenes: [t('Your {device} has a setting that most people never turn on.', 'Hold the device up to the camera', 'Turn this on'), v('Open {path}, and look for {setting}.', 'Screen recording of the steps'), v('Turn it on, and {result}.', 'Show before, then after'), t('Follow for more {device} tips like this.', 'Look straight at the camera')] },
  { id: 'app-find', name: 'App you need', group: 'Apps', about: 'Introduce one app and show why it is worth it.',
    blanks: { device: ['Device', 'MacBook'], app: ['App name', ''], problem: ['The annoying problem', ''], feature: ['Its best feature', ''], price: ['Price', 'free'] },
    scenes: [t('If you have a {device}, you need this app.', 'Device in shot', '{app}'), t('You know how {problem}? This fixes it.'), v('It is called {app}, and {feature}.', 'Screen recording of the app'), v('It is {price}, and it takes about a minute to set up.', 'Show the download page'), t('Save this so you can find it later.')] },
  { id: 'three-apps', name: '3 apps list', group: 'Apps', about: 'A fast countdown that keeps people watching.',
    blanks: { device: ['Device', 'MacBook'], one: ['App 1', ''], onedoes: ['What app 1 does', ''], two: ['App 2', ''], twodoes: ['What app 2 does', ''], three: ['App 3, the best one', ''], threedoes: ['What app 3 does', ''] },
    scenes: [t('Three {device} apps that feel illegal to know about.', '', '3 apps'), v('Number one, {one}. {onedoes}.', 'Screen recording', '1. {one}'), v('Number two, {two}. {twodoes}.', 'Screen recording', '2. {two}'), v('And number three is my favourite, {three}. {threedoes}.', 'Screen recording', '3. {three}'), t('Which one are you downloading first?')] },
  { id: 'cheap-upgrade', name: 'Cheap upgrade', group: 'Products', about: 'A small purchase that makes a big difference.',
    blanks: { product: ['Product', ''], price: ['Price', ''], thing: ['What it improves', 'desk setup'], why: ['Main reason it is good', ''] },
    scenes: [t('This is the best {price} upgrade for your {thing}.', 'Hold up the product', '{price} upgrade'), v('It is {product}, and {why}.', 'Close-up of the product'), v('Setting it up takes a couple of minutes.', 'Film your hands setting it up'), v('Here is the difference before and after.', 'Same angle, before then after'), t('Would you buy it? Tell me in the comments.')] },
  { id: 'worth-it', name: 'Is it worth it?', group: 'Products', about: 'An honest quick review, good and bad.',
    blanks: { product: ['Product', ''], time: ['How long you have used it', 'two weeks'], good: ['Best thing', ''], bad: ['Worst thing', ''], who: ['Who should buy it', ''] },
    scenes: [t('I used {product} for {time}. Is it actually worth it?', 'Product in your hand', 'Worth it?'), v('The best part is {good}.', 'Close-up showing it', 'Good'), v('But the part nobody mentions is {bad}.', 'Show the problem', 'Bad'), t('So if you are {who}, buy it. If not, skip it.'), t('What should I test next?')] },
  { id: 'unboxing', name: 'Quick unboxing', group: 'Products', about: 'Voiceover only. No face needed.',
    blanks: { product: ['Product', ''], first: ['First thing you notice', ''], surprise: ['The surprise', ''] },
    scenes: [v('I finally got {product}. Let us open it.', 'Top-down shot of the box', 'Unboxing'), v('First thing you notice, {first}.', 'Lift it out slowly'), v('What I did not expect is {surprise}.', 'Close-up'), v('Full test is coming next, so follow to see it.', 'Final shot of it in place')] },
  { id: 'versus', name: 'This vs that', group: 'Compare', about: 'Two products, three rounds, one winner.',
    blanks: { a: ['First product', ''], b: ['Second product', ''], r1: ['Round 1 topic', 'price'], w1: ['Round 1 winner', ''], r2: ['Round 2 topic', 'speed'], w2: ['Round 2 winner', ''], r3: ['Round 3 topic', 'everyday use'], w3: ['Round 3 winner', ''], win: ['Overall winner', ''] },
    scenes: [t('{a} or {b}? Let us settle it.', 'One in each hand', '{a} vs {b}'), v('Round one, {r1}. This one goes to {w1}.', 'Both side by side', '{r1}'), v('Round two, {r2}. {w2} takes it.', 'Show the test', '{r2}'), v('Last round, {r3}. {w3} wins.', 'Show the test', '{r3}'), t('So I would pick {win}. Which team are you on?')] },
  { id: 'camera-test', name: 'Camera test', group: 'Compare', about: 'Same shots on two cameras. Viewers guess.',
    blanks: { a: ['Camera A', ''], b: ['Camera B', ''], win: ['Your pick', ''] },
    scenes: [t('One of these was filmed on {a}, and one on {b}. Can you tell?', '', 'A or B?'), v('Here is daylight.', 'Same scene on A, then B', 'Daylight'), v('Here is low light.', 'Same scene on A, then B', 'Low light'), v('And here is zoom.', 'Same scene on A, then B', 'Zoom'), t('I would go with {win}. Comment what you guessed.')] },
  { id: 'fix-it', name: 'Fix this problem', group: 'Tips', about: 'Solve one annoying problem in steps.',
    blanks: { device: ['Device', 'iPhone'], problem: ['The problem', ''], s1: ['Step 1', ''], s2: ['Step 2', ''], s3: ['Step 3', ''] },
    scenes: [t('Is your {device} {problem}? Do this.', '', 'Easy fix'), v('First, {s1}.', 'Show step 1', 'Step 1'), v('Then, {s2}.', 'Show step 2', 'Step 2'), v('Last, {s3}.', 'Show step 3', 'Step 3'), t('That is it. Send this to someone who needs it.')] },
  { id: 'stop-doing', name: 'Stop doing this', group: 'Tips', about: 'Call out a common mistake, then the better way.',
    blanks: { device: ['Device', 'MacBook'], mistake: ['The mistake', ''], why: ['Why it is bad', ''], better: ['What to do instead', ''] },
    scenes: [t('Stop {mistake} on your {device}.', 'Say it fast, no intro', 'Stop!'), t('It is a problem because {why}.'), v('Do this instead. {better}.', 'Show the better way'), t('Did you know that? Be honest.')] },
  { id: 'setup-tour', name: 'Setup tour', group: 'Story', about: 'Walk through your desk, one item at a time.',
    blanks: { one: ['Item 1', ''], two: ['Item 2', ''], three: ['Item 3', ''], fav: ['Favourite item and why', ''] },
    scenes: [t('Here is everything on my desk right now.', 'Start close, then pull back', 'My setup'), v('First up, {one}.', 'Close-up', '{one}'), v('Next to that, {two}.', 'Close-up', '{two}'), v('And then {three}.', 'Close-up', '{three}'), t('My favourite is {fav}. What should I add?')] },
  { id: 'i-switched', name: 'I switched', group: 'Story', about: 'A short personal story with a lesson.',
    blanks: { old: ['What you used before', ''], next: ['What you use now', ''], reason: ['Why you switched', ''], miss: ['What you miss', ''] },
    scenes: [t('I switched from {old} to {next}, and here is what happened.', '', 'I switched'), t('I did it because {reason}.'), v('This is the part I love the most.', 'Show it in use'), t('But I do miss {miss}.'), t('Would you switch?')] },
];
export const fill = (s, values) => s.replace(/\{(\w+)\}/g, (_, k) => values[k]?.trim() || `[${k}]`);
export const build = (tpl, values) => tpl.scenes.map((s) => {
  const line = fill(s.line, values).replace(/([.!?])\./g, '$1');
  return { ...s, line: line[0].toUpperCase() + line.slice(1), note: fill(s.note, values), big: fill(s.big, values) };
});
