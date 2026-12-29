// Original scripts for tech videos. Every template opens complete, with two ready ideas; each {blank} can be changed.
// mode: talk = you on camera, voice = your voice over filmed footage.
// Facts were checked on 29 December 2026 against Apple Support, alt-tab.app, localsend.org, TechRepublic and BGR.
const t = (line, note = '', big = '') => ({ mode: 'talk', line, note, big });
const v = (line, note = '', big = '') => ({ mode: 'voice', line, note, big });
export const GROUPS = ['All', 'Tips', 'Apps', 'Products', 'Compare', 'Story'];
export const TEMPLATES = [
  { id: 'hidden-setting', name: 'Hidden setting', group: 'Tips', about: 'One setting most people never turn on.',
    blanks: { device: 'Device', hook: 'What it helps with', path: 'Where to find it', setting: 'Setting name', result: 'What it does' },
    ideas: [
      ['Car sickness', { device: 'iPhone', hook: 'can help with car sickness', path: 'Settings, Accessibility, then Motion', setting: 'Show Vehicle Motion Cues', result: 'little dots appear at the edges of the screen and move with the car, so what you see matches what you feel' }],
      ['Rain sounds', { device: 'iPhone', hook: 'plays rain and ocean sounds with no app', path: 'Control Center, tap the plus to add a control', setting: 'Background Sounds', result: 'you can pick rain, ocean, white noise and more for sleeping or studying' }]],
    scenes: [t('Your {device} has a hidden setting that {hook}.', 'Hold the device up to the camera', 'Hidden setting'), v('Open {path}, and look for {setting}.', 'Screen recording of the steps', '{setting}'), v('Turn it on, and {result}.', 'Show it working'), t('Most people have no idea this is there. Did you?'), t('Follow for more {device} tips like this.', 'Look straight at the camera')] },
  { id: 'app-find', name: 'App you need', group: 'Apps', about: 'Introduce one app and show why it is useful.',
    blanks: { device: 'Device', app: 'App name', problem: 'The annoying problem', feature: 'What it does', extra: 'One more good thing', price: 'Price' },
    ideas: [
      ['LocalSend', { device: 'MacBook and an Android or Windows device', app: 'LocalSend', problem: 'sending files between Apple, Android and Windows is a pain', feature: 'it sends files between almost any phone and computer on the same Wi-Fi', extra: 'You do not need an account, and it works without internet', price: 'free' }],
      ['AltTab', { device: 'MacBook', app: 'AltTab', problem: 'Command Tab only shows your apps, not each window', feature: 'it shows a preview of every window you have open, even the minimised ones', extra: 'If you came from Windows, it will feel familiar straight away', price: 'free, with an optional paid version' }]],
    scenes: [t('If you have a {device}, you need this app.', 'Device in shot', '{app}'), t('You know how {problem}? This fixes it.'), v('It is called {app}, and {feature}.', 'Screen recording of the app'), v('{extra}.', 'Screen recording, close up'), v('And the price? It is {price}.', 'Show the download page', 'Price'), t('Save this so you can find it later.')] },
  { id: 'three-apps', name: '3 apps list', group: 'Apps', about: 'A fast countdown that keeps people watching.',
    blanks: { device: 'Device', one: 'App 1', onedoes: 'What app 1 does', two: 'App 2', twodoes: 'What app 2 does', three: 'App 3', threedoes: 'What app 3 does' },
    ideas: [
      ['Free Mac apps', { device: 'free Mac', one: 'IINA', onedoes: 'It is a clean video player that opens almost any video file', two: 'MonitorControl', twodoes: 'It lets you change the brightness of an external monitor from your Mac', three: 'LocalSend', threedoes: 'It sends files to Android and Windows, not just Apple devices' }],
      ['Mac fixes', { device: 'free Mac', one: 'Mos', onedoes: 'It makes scrolling with a normal mouse smooth', two: 'Latest', twodoes: 'It shows which of your apps need an update, all in one list', three: 'AltTab', threedoes: 'It lets you switch between windows with previews, like on Windows' }]],
    scenes: [t('Three {device} apps that feel illegal to know about.', '', '3 apps'), v('Number one, {one}. {onedoes}.', 'Screen recording', '1. {one}'), v('Number two, {two}. {twodoes}.', 'Screen recording', '2. {two}'), v('And number three, {three}. {threedoes}.', 'Screen recording', '3. {three}'), t('Which one are you downloading first?')] },
  { id: 'cheap-upgrade', name: 'Cheap upgrade', group: 'Products', about: 'A small purchase that makes a big difference.',
    blanks: { product: 'Product', thing: 'What it improves', why: 'Why it helps', setup: 'How to set it up', diff: 'The difference' },
    ideas: [
      ['Laptop stand', { product: 'a laptop stand', thing: 'desk setup', why: 'it lifts your screen closer to eye level, so you are not looking down all day', setup: 'Put your laptop on it, then add a keyboard and mouse', diff: 'the desk looks cleaner, and you get space back underneath' }],
      ['Cable clips', { product: 'a pack of cable clips', thing: 'desk setup', why: 'your charger stops falling behind the desk every time you unplug it', setup: 'Wipe the desk, stick the clip on, and push the cable in', diff: 'every cable has its own spot, and the mess is gone' }]],
    scenes: [t('This is one of the cheapest upgrades for your {thing}.', 'Hold up the product', 'Cheap upgrade'), v('It is {product}, and {why}.', 'Close-up of the product'), v('{setup}. That is it.', 'Film your hands setting it up'), v('Look at the difference. {diff}.', 'Same angle, before then after', 'Before and after'), t('Would you add this to your setup? Tell me in the comments.')] },
  { id: 'worth-it', name: 'Is it worth it?', group: 'Products', about: 'The good, the bad, and who should buy it.',
    blanks: { product: 'Product', good: 'Best thing', bad: 'Worst thing', who: 'Who should buy it', skip: 'Who should skip it' },
    ideas: [
      ['Mechanical keyboard', { product: 'a mechanical keyboard', good: 'how the keys feel, and on many of them you can swap the switches and keycaps', bad: 'the noise, because a lot of them are louder than a laptop keyboard', who: 'type or game every day', skip: 'share a quiet room' }],
      ['Noise cancelling', { product: 'a pair of noise cancelling headphones', good: 'that they cut down steady sounds like planes, trains and fans', bad: 'that they do much less for sudden sounds and voices', who: 'travel or study somewhere noisy', skip: 'mostly listen at home in a quiet room' }]],
    scenes: [t('Is {product} actually worth it?', 'Product in your hand', 'Worth it?'), v('The best part is {good}.', 'Close-up showing it', 'The good'), v('The part people forget is {bad}.', 'Show the problem', 'The bad'), t('So if you {who}, it makes sense. If you {skip}, I would skip it.'), t('What should I look at next?')] },
  { id: 'unboxing', name: 'Quick unboxing', group: 'Products', about: 'Voiceover only. No face needed.',
    blanks: { product: 'Product', first: 'What to show first', check: 'What to check', next: 'The next video' },
    ideas: [
      ['Earbuds', { product: 'new wireless earbuds', first: 'the case, because that is what sits in your pocket all day', check: 'the ear tips, because the right size changes both comfort and sound', next: 'a sound and microphone test' }],
      ['Phone case', { product: 'a new phone case', first: 'the edges, because they protect the screen when it lands face down', check: 'the buttons and the camera cutout, because a bad fit gets annoying fast', next: 'how it holds up after everyday use' }]],
    scenes: [v('Let us unbox {product}.', 'Top-down shot of the box', 'Unboxing'), v('Here is everything you get inside.', 'Lay it all out slowly', 'In the box'), v('First, look at {first}.', 'Close-up'), v('Next, check {check}.', 'Close-up, turn it around'), v('Next video is {next}, so follow to see it.', 'Final shot of it in place')] },
  { id: 'versus', name: 'This vs that', group: 'Compare', about: 'Two options, three rounds, one pick.',
    blanks: { a: 'First option', b: 'Second option', r1: 'Round 1 topic', w1: 'Round 1 result', r2: 'Round 2 topic', w2: 'Round 2 result', r3: 'Round 3 topic', w3: 'Round 3 result', win: 'Final pick' },
    ideas: [
      ['Earbuds', { a: 'Wired earbuds', b: 'wireless earbuds', r1: 'price', w1: 'Wired wins, because basic pairs cost much less', r2: 'gaming', w2: 'Wired again, because there is no Bluetooth delay', r3: 'everyday use', w3: 'Wireless wins, because there is no cable to catch on anything', win: 'wireless for going out, and wired for gaming' }],
      ['Laptop or desktop', { a: 'Laptop', b: 'desktop', r1: 'moving around', w1: 'Laptop, easily', r2: 'upgrades', w2: 'Desktop, because you can usually swap the parts later', r3: 'space', w3: 'Laptop, because it folds up and goes in a bag', win: 'a laptop for school, and a desktop for serious gaming' }]],
    scenes: [t('{a} or {b}? Let us settle it.', 'One in each hand', '{a} vs {b}'), v('Round one, {r1}. {w1}.', 'Both side by side', '{r1}'), v('Round two, {r2}. {w2}.', 'Show it in use', '{r2}'), v('Last round, {r3}. {w3}.', 'Show it in use', '{r3}'), t('So I would pick {win}. Which team are you on?')] },
  { id: 'camera-test', name: 'Camera test', group: 'Compare', about: 'Same shots on two cameras. Viewers guess.',
    blanks: { a: 'Camera A', b: 'Camera B', s1: 'Shot 1', s2: 'Shot 2', s3: 'Shot 3' },
    ideas: [
      ['Front vs back', { a: 'the front camera', b: 'the back camera', s1: 'daylight', s2: 'low light', s3: 'a close-up' }],
      ['Phone vs webcam', { a: 'my phone', b: 'a laptop webcam', s1: 'a bright room', s2: 'a dark room', s3: 'fast movement' }]],
    scenes: [t('One of these is {a}, and one is {b}. Can you tell which?', '', 'A or B?'), v('First, {s1}. This is A, and this is B.', 'Same scene on A, then B', '{s1}'), v('Next, {s2}. A, then B.', 'Same scene on A, then B', '{s2}'), v('Last one, {s3}. A, then B.', 'Same scene on A, then B', '{s3}'), t('Lock in your guess. A was {a}, and B was {b}.', 'Pause before the answer', 'The answer'), t('Comment if you got it right.')] },
  { id: 'fix-it', name: 'Fix this problem', group: 'Tips', about: 'Solve one annoying problem in steps.',
    blanks: { device: 'Device', problem: 'The problem', s1: 'Step 1', s2: 'Step 2', s3: 'Step 3', warn: 'Good to know' },
    ideas: [
      ['Wi-Fi not working', { device: 'iPhone', problem: 'not connecting to Wi-Fi', s1: 'open Settings, then Wi-Fi, and check that it is on and Airplane Mode is off', s2: 'unplug your router, plug it back in, and try again', s3: 'go to Settings, General, Transfer or Reset, Reset, and choose Reset Network Settings', warn: 'That last one also deletes your saved Wi-Fi passwords, so only do it if nothing else works' }],
      ['Frozen Mac app', { device: 'Mac app', problem: 'frozen', s1: 'press Option, Command and Escape together', s2: 'pick the app that is stuck', s3: 'click Force Quit, then open the app again', warn: 'You can lose anything you had not saved, so give it a minute first' }]],
    scenes: [t('Is your {device} {problem}? Do this.', '', 'Easy fix'), v('First, {s1}.', 'Show step 1', 'Step 1'), v('Then, {s2}.', 'Show step 2', 'Step 2'), v('Last, {s3}.', 'Show step 3', 'Step 3'), t('{warn}.'), t('Send this to someone who needs it.')] },
  { id: 'stop-doing', name: 'Stop doing this', group: 'Tips', about: 'Call out a common mistake, then the better way.',
    blanks: { mistake: 'The mistake', why: 'Why it is a problem', better: 'What to do instead', extra: 'One more tip' },
    ideas: [
      ['Closing apps', { mistake: 'swiping away all your iPhone apps', why: 'Apple says you should only close an app if it has stopped responding', better: 'Just go back to your home screen and leave the others alone', extra: 'If one app freezes, swipe up on that one and open it again' }],
      ['Phone in the heat', { mistake: 'leaving your phone in a hot car', why: 'heat can permanently reduce how much charge the battery holds', better: 'Take it with you, or keep it somewhere cool and out of the sun', extra: 'If it gets hot while charging, take the case off' }]],
    scenes: [t('Stop {mistake}.', 'Say it fast, no intro', 'Stop!'), t('Here is the problem. {why}.'), v('Do this instead. {better}.', 'Show the better way', 'Do this'), v('{extra}.', 'Show it'), t('Did you know that? Be honest.')] },
  { id: 'setup-tour', name: 'Setup tour', group: 'Story', about: 'Swap in the things that are on your own desk.',
    blanks: { one: 'Item 1', onewhy: 'What it is for', two: 'Item 2', twowhy: 'What it is for', three: 'Item 3', threewhy: 'What it is for' },
    ideas: [
      ['Desk', { one: 'my MacBook', onewhy: 'This is where I write and edit', two: 'my keyboard and mouse', twowhy: 'They free up the laptop so the screen can sit higher', three: 'my charger', threewhy: 'It stays in one spot, so I always know where it is' }],
      ['Filming kit', { one: 'my iPhone', onewhy: 'It films everything you see here', two: 'a tripod', twowhy: 'It keeps the shot steady and my hands free', three: 'a light', threewhy: 'It goes in front of me, never behind' }]],
    scenes: [t('Here is my whole setup in thirty seconds.', 'Start close, then pull back', 'My setup'), v('First, {one}. {onewhy}.', 'Close-up', '{one}'), v('Next, {two}. {twowhy}.', 'Close-up', '{two}'), v('Then, {three}. {threewhy}.', 'Close-up', '{three}'), t('What should I add next?', 'Wide shot of everything')] },
  { id: 'i-switched', name: 'Should you switch?', group: 'Story', about: 'Help people choose, with both sides.',
    blanks: { old: 'What people use now', next: 'What to switch to', pro: 'Reason to switch', but: 'The honest catch', stay: 'Reason to stay', pick: 'Your advice' },
    ideas: [
      ['Chrome to Safari', { old: 'Chrome', next: 'Safari on your Mac', pro: 'Apple says Safari can stream video for up to five hours longer than Chrome', but: 'That is Apple testing its own browser, and other tests have had mixed results', stay: 'you rely on Chrome extensions, check that Safari has them first', pick: 'Try it for one week and watch your own battery' }],
      ['Cable to MagSafe', { old: 'a charging cable', next: 'a MagSafe charger', pro: 'it snaps on by itself, so you are not hunting for the port', but: 'A cable is often cheaper, and it is easier to use the phone while it charges', stay: 'you need the fastest charge, a good cable and power adapter is the safe choice', pick: 'Put MagSafe by the bed, and keep a cable in your bag' }]],
    scenes: [t('Should you switch from {old} to {next}?', '', 'Switch or stay?'), v('Here is the reason to do it. {pro}.', 'Show it in use', 'Switch'), t('But here is the catch. {but}.'), v('And if {stay}.', 'Show the other option', 'Stay'), t('My advice? {pick}.'), t('Which one are you using?')] },
];
export const fill = (s, values, blanks) => s.replace(/\{(\w+)\}/g, (_, k) => values[k]?.trim().replace(/\.$/, '') || `[${blanks[k]}]`);
const upper = (s) => s.replace(/(^|[.!?] )([a-z])/g, (_, a, b) => a + b.toUpperCase());
export const build = (tpl, values) => tpl.scenes.map((s) => ({ ...s, line: upper(fill(s.line, values, tpl.blanks)), note: s.note, big: upper(fill(s.big, values, tpl.blanks)) }));
