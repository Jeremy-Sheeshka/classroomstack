// Starter templates: ready-made stacks a busy teacher can use as-is or change. All original content.
// Board is 1600 x 900. Only stable tools are used (checked by test/templates.test.js).
const w = (type, x, y, width, height, data = {}, extra = {}) => ({ type, x, y, w: width, h: height, data, ...extra });
const text = (t, extra = {}) => ({ text: t, align: 'center', colour: '#111111', ...extra });
const tpl = (id, name, category, description, stack, screens, stackWidgets = []) => ({
  id, name, category, description,
  payload: { format: 'classroomstack-template', version: 1, stack: { title: stack.title || name, notes: stack.notes || '' }, screens, stackWidgets },
});

export const STARTER_TEMPLATES = [
  tpl('daily-morning-meeting', 'Morning meeting', 'daily', 'Welcome, bell work, the day\'s plan and a question to talk about.', { notes: 'Change the schedule to match your day once, then reuse this stack every morning.' }, [
    { title: 'Welcome', widgets: [
      w('text', 40, 40, 760, 300, text('Good morning, everyone!\nHang up your things and start your bell work.')),
      w('clock', 840, 40, 360, 240, { face: 'digital', date: true }),
      w('work-symbols', 1240, 40, 320, 300, { current: 'whisper' }),
      w('timer', 40, 380, 420, 320, { durationMs: 10 * 60000, label: 'Bell work' }),
      w('timetable', 500, 380, 600, 480),
    ] },
    { title: 'Question of the day', widgets: [
      w('text', 40, 40, 1000, 260, text('Would you rather explore the ocean or outer space?')),
      w('poll', 40, 340, 640, 400, { question: 'Ocean or space?', options: ['The ocean', 'Outer space'], votes: {}, showResults: true }),
      w('name-picker', 720, 340, 380, 480, { mode: 'wheel' }),
      w('timer', 1140, 340, 420, 320, { durationMs: 3 * 60000, label: 'Talk with a partner' }),
    ] },
  ]),

  tpl('stem-paper-bridge', 'Paper bridge inquiry', 'stem', 'Build with one sheet, sketch a prediction and revisit an idea together.', { notes: 'Gather two books, a sheet of paper and a few light counters. Use the same gap for each test. Let the group decide what to try next.' }, [
    { title: 'Build a bridge', widgets: [
      w('text', 48, 48, 640, 265, text('What shape could help a paper bridge hold a counter?', { align: 'left', colour: '#173E34', background: '#DCEFE5' })),
      w('text', 48, 345, 640, 500, text('Rest one sheet across two books. Choose a fold and predict what will happen. Try it with a counter.\n\nShow your idea with the paper, a sketch or a few words.', { align: 'left', colour: '#24383C', background: '#F4EEE1' })),
      w('draw', 730, 48, 820, 797, {}, { title: 'Sketch our prediction' }),
    ] },
    { title: 'Revisit our idea', widgets: [
      w('text', 48, 48, 1504, 296, text('What happened to your bridge? Did another group get a different result? What should we try next?', { align: 'left', colour: '#173E34', background: '#DCEFE5' }), { title: 'Compare bridge tests' }),
      w('text', 48, 376, 726, 472, text('Our first idea was…', { align: 'left', colour: '#49381D', background: '#F7ECD3' }), { title: 'Our first idea' }),
      w('text', 812, 376, 740, 472, text('One group noticed…\n\nAnother group noticed…', { align: 'left', colour: '#253C57', background: '#E2ECF7' }), { title: 'Our revised idea' }),
    ], notes: 'Invite someone to change or disagree with the shared description. Save a class idea without names. Reopen this screen after another test.' },
  ]),

  tpl('classroom-quiet-work', 'Quiet work time', 'classroom', 'Silent work with a timer, a noise meter and what to do when you\'re done.', {}, [
    { title: 'Quiet work', widgets: [
      w('work-symbols', 40, 40, 400, 360, { current: 'silent' }),
      w('timer', 480, 40, 560, 360, { durationMs: 20 * 60000, label: 'Work time' }),
      w('traffic-light', 1080, 40, 240, 420, { light: 'green', labelGreen: 'Quiet work' }),
      w('noise-meter', 40, 440, 480, 380, { limit: 60 }),
      w('text', 560, 500, 1000, 300, text('Finished early?\nRead a book, or check your work again.')),
    ] },
  ]),

  tpl('classroom-group-work', 'Group work', 'classroom', 'Random groups, roles and a timer to keep everyone on track.', {}, [
    { title: 'Groups', widgets: [
      w('group-maker', 40, 40, 760, 540, { by: 'count', count: 5 }),
      w('timer', 840, 40, 420, 320, { durationMs: 15 * 60000, label: 'Group work' }),
      w('work-symbols', 1300, 40, 260, 300, { current: 'group' }),
      w('text', 840, 400, 720, 360, text('Roles\nReader · Recorder · Reporter · Timekeeper', { align: 'left' })),
    ] },
  ]),

  tpl('classroom-transitions', 'Tidy up and line up', 'classroom', 'A short tidy-up timer with clear steps for moving on.', {}, [
    { title: 'Tidy up', widgets: [
      w('timer', 40, 40, 600, 420, { durationMs: 3 * 60000, label: 'Tidy up', sound: 'bell', countUp: false }),
      w('work-symbols', 680, 40, 400, 420, { current: 'tidy' }),
      w('traffic-light', 1120, 40, 260, 460, { light: 'yellow', labelYellow: 'Tidy up quietly' }),
      w('text', 40, 500, 1040, 340, text('1. Put supplies away\n2. Chairs in, floor clear\n3. Line up at the door', { align: 'left' })),
    ] },
  ]),

  tpl('brain-break-dice', 'Dice brain break', 'brain', 'Roll the dice to pick a quick movement break.', {}, [
    { title: 'Brain break', widgets: [
      w('dice', 40, 40, 460, 420, { count: 1 }),
      w('text', 540, 40, 1020, 520, text('1  Ten jumping jacks\n2  Touch your toes ten times\n3  Balance on one foot\n4  Five wall push-ups\n5  Stretch up tall, then down low\n6  Freeze dance!', { align: 'left' })),
      w('timer', 40, 500, 460, 340, { durationMs: 2 * 60000, label: 'Brain break' }),
      w('name-picker', 1140, 580, 420, 300, { mode: 'card' }, { title: 'Who leads?' }),
    ] },
  ]),

  tpl('sel-feelings-check-in', 'Feelings check-in', 'sel', 'A quick, private-feeling check-in and a reflection prompt.', {}, [
    { title: 'How are you feeling?', widgets: [
      w('text', 40, 40, 900, 220, text('How are you feeling right now?')),
      w('poll', 40, 300, 900, 520, { question: 'Today I feel...', options: ['Great', 'Okay', 'Not so great', 'I need a chat'], votes: {}, showResults: false }),
      w('journal', 980, 40, 580, 460, { prompts: ['What is something that made you smile today?', 'What helps you feel calm?', 'Who is someone you can talk to when you need help?'], index: 0 }),
      w('timer', 980, 540, 580, 300, { durationMs: 5 * 60000, label: 'Quiet reflection' }),
    ] },
  ]),

  tpl('math-number-talk', 'Number talk', 'math', 'Think time, share strategies and record them together.', {}, [
    { title: 'Number talk', widgets: [
      w('text', 40, 40, 760, 260, text('How many ways can you make 24?')),
      w('timer', 840, 40, 400, 300, { durationMs: 3 * 60000, label: 'Think time' }),
      w('name-picker', 1280, 40, 280, 380, { mode: 'card' }, { title: 'Who shares?' }),
      w('draw', 40, 340, 1200, 520),
    ] },
  ]),

  tpl('daily-exit-ticket', 'Exit ticket', 'daily', 'End the lesson with a reflection, a quick vote and a hand-in checklist.', {}, [
    { title: 'Exit ticket', widgets: [
      w('text', 40, 40, 900, 260, text('On a sticky note, write one thing you learned today and one question you still have.')),
      w('poll', 40, 340, 900, 440, { question: 'How did today\'s lesson feel?', options: ['Easy', 'Just right', 'Tricky'], votes: {}, showResults: true }),
      w('class-list', 980, 40, 580, 800, { title: 'Who has handed in their ticket?' }),
    ] },
  ]),

  tpl('games-indoor-recess', 'Indoor recess', 'games', 'Teams, dice and a timer for rainy-day games.', { notes: 'Rainy day? Pick teams with the Groups tool, then keep score.' }, [
    { title: 'Game time', widgets: [
      w('scoreboard', 40, 40, 760, 420, { teams: [{ name: 'Orcas', score: 0 }, { name: 'Ravens', score: 0 }], step: 1 }),
      w('dice', 840, 40, 400, 380, { count: 2 }),
      w('timer', 1280, 40, 280, 300, { durationMs: 10 * 60000, label: 'Round' }),
      w('group-maker', 40, 500, 760, 360, { by: 'count', count: 2 }),
      w('name-picker', 840, 460, 400, 400, { mode: 'wheel' }),
    ] },
  ]),

  tpl('teacher-guest-teacher-day', 'Guest teacher day', 'teacher', 'Everything a guest teacher needs on one screen: schedule, notes and attendance.', { notes: 'Fill in the notes before you leave. Students and routines stay on this computer.' }, [
    { title: 'Welcome, guest teacher', widgets: [
      w('text', 40, 40, 900, 300, text('Welcome! Thank you for being with us today.\nThe schedule is on the right. Helpers are on the jobs list.', { align: 'left' })),
      w('timetable', 980, 40, 580, 520),
      w('class-list', 40, 380, 460, 480, { title: 'Here today' }),
      w('classroom-jobs', 540, 380, 400, 480),
      w('clock', 980, 600, 580, 260, { face: 'digital', date: true }),
    ] },
  ]),

  tpl('back-to-school-first-day', 'First day of school', 'back', 'Welcome your new class and get to know each other.', {}, [
    { title: 'Welcome!', widgets: [
      w('text', 40, 40, 1000, 300, text('Welcome to our class!\nFind your name tag and take a seat.')),
      w('sticker', 1080, 40, 300, 300, { emoji: '🎉' }),
      w('clock', 1080, 380, 480, 240, { face: 'digital', date: true }),
      w('name-picker', 40, 380, 420, 480, { mode: 'wheel' }, { title: 'Tell us about you' }),
      w('journal', 500, 380, 540, 480, { prompts: ['What is something fun you did this summer?', 'What are you excited to learn this year?', 'What is one thing that makes you, you?'], index: 0 }),
    ] },
  ]),

  tpl('celebration-birthday', 'Birthday celebration', 'other', 'Celebrate a birthday with a big message.', {}, [
    { title: 'Happy birthday!', widgets: [
      w('text', 240, 60, 1120, 340, text('Happy birthday!', { colour: '#E13A8A' })),
      w('sticker', 240, 440, 340, 340, { emoji: '🎂' }),
      w('sticker', 630, 440, 340, 340, { emoji: '🎉' }),
      w('sticker', 1020, 440, 340, 340, { emoji: '🌟' }),
    ] },
  ]),

  tpl('language-read-aloud', 'Read-aloud', 'language', 'Settle in for a story with a calm timer and talk prompts.', {}, [
    { title: 'Read-aloud', widgets: [
      w('text', 40, 40, 1000, 260, text('Today\'s read-aloud:\n(write the title here)')),
      w('work-symbols', 1080, 40, 480, 400, { current: 'listen' }),
      w('timer', 40, 340, 500, 340, { durationMs: 15 * 60000, label: 'Story time' }),
      w('journal', 580, 340, 460, 500, { prompts: ['What do you think will happen next?', 'How is the main character feeling? How do you know?', 'Does this story remind you of anything?'], index: 0 }),
      w('name-picker', 1080, 480, 480, 380, { mode: 'card' }, { title: 'Who answers?' }),
    ] },
  ]),
  // ---- added 2026-10-16 (W4-05): more ready-made stacks, by subject. Each uses tools' own (translated)
  // defaults where it can, and sets only its own short text.
  tpl('daily-end-of-day', 'End of the day', 'daily', 'Pack up with a checklist, a short timer and one thing to remember for tomorrow.', {}, [
    { title: 'Pack up', widgets: [
      w('checklist', 40, 40, 560, 560, { title: 'Before you go', items: ['Put your planner in your backpack', 'Stack your chair', 'Take home your notes', 'Say goodbye to a classmate'], done: [] }),
      w('timer', 640, 40, 420, 320, { durationMs: 5 * 60000, label: 'Pack up' }),
      w('work-symbols', 1100, 40, 320, 300, { current: 'tidy' }),
      w('text', 640, 400, 920, 200, text('Remember for tomorrow: library books!')),
    ] },
  ]),
  tpl('daily-attendance-lunch', 'Attendance and lunch', 'daily', 'Students tap their name as they come in and choose lunch; you get the counts for the office.', {}, [
    { title: 'Good morning', widgets: [
      w('roll-call', 40, 40, 700, 520),
      w('lunch', 780, 40, 620, 520),
      w('clock', 40, 600, 360, 240, { face: 'digital', date: true }),
      w('text', 440, 600, 1120, 240, text('Tap your name, then choose your lunch.')),
    ] },
  ]),
  tpl('daily-calendar-time', 'Calendar time', 'daily', 'The date, the weather and a countdown to something to look forward to (great for K–3).', {}, [
    { title: 'Calendar', widgets: [
      w('calendar', 40, 40, 560, 480),
      w('clock', 640, 40, 400, 260, { face: 'digital', date: true }),
      w('countdown', 1080, 40, 480, 300),
      w('text', 40, 560, 560, 300, text("What's the weather like today?")),
      w('graph-maker', 640, 380, 920, 480),
    ] },
  ]),

  tpl('classroom-learning-centres', 'Learning centres', 'classroom', 'Groups rotate through your centres on a timer.', { notes: 'Change the centres and groups in the Station rotation settings.' }, [
    { title: 'Centres', widgets: [
      w('stations', 40, 40, 960, 600, { durationMs: 15 * 60000 }),
      w('text', 1040, 40, 520, 320, text('Centre rules\nStay at your centre\nUse a quiet voice\nTidy up before you move', { align: 'left' })),
      w('noise-meter', 1040, 400, 520, 360, { limit: 60 }),
    ] },
  ]),
  tpl('classroom-independent-reading', 'Independent reading', 'classroom', 'A quiet reading block: a timer, the voice level and what to do when you finish a book.', {}, [
    { title: 'Reading', widgets: [
      w('work-symbols', 40, 40, 360, 320, { current: 'silent' }),
      w('visual-timer', 440, 40, 420, 420, { durationMs: 20 * 60000, label: 'Reading time' }),
      w('text', 900, 40, 660, 420, text('When you finish a book:\n1. Write the title in your reading log\n2. Choose your next book\n3. Keep reading quietly', { align: 'left' })),
      w('noise-meter', 40, 400, 360, 300, { limit: 55 }),
    ] },
  ]),
  tpl('classroom-turn-and-talk', 'Turn and talk', 'classroom', 'Partners, a question, sentence starters and a two-minute timer.', {}, [
    { title: 'Turn and talk', widgets: [
      w('text', 40, 40, 1000, 240, text('What do you think will happen next? Why?')),
      w('work-symbols', 1080, 40, 320, 240, { current: 'partner' }),
      w('group-maker', 40, 320, 620, 520, { by: 'size', size: 2 }),
      w('timer', 700, 320, 400, 300, { durationMs: 2 * 60000, label: 'Talk with your partner' }),
      w('text', 1140, 320, 420, 520, text('I think...\nI agree because...\nI wonder...\nCan you say more?', { align: 'left' })),
    ] },
  ]),
  tpl('classroom-jobs-and-tidy', 'Classroom jobs', 'classroom', 'Who does which job this week, and a tidy-up checklist.', {}, [
    { title: 'Jobs', widgets: [
      w('classroom-jobs', 40, 40, 520, 560),
      w('checklist', 600, 40, 520, 560, { title: 'Tidy up', items: ['Put supplies back where they belong', 'Wipe your desk', 'Pick up three things from the floor', 'Push in your chair'], done: [] }),
      w('timer', 1160, 40, 400, 320, { durationMs: 4 * 60000, label: 'Jobs time' }),
    ] },
  ]),

  tpl('math-fractions', 'Fractions', 'math', 'Fraction strips and circles to compare fractions and find equal ones.', {}, [
    { title: 'Compare fractions', widgets: [
      w('text', 40, 40, 1520, 140, text('Which is bigger: 2/3 or 3/4? How do you know?')),
      w('fraction-strips', 40, 220, 760, 620),
      w('fraction-circles', 840, 220, 720, 460),
    ] },
  ]),
  tpl('math-place-value', 'Place value', 'math', 'Build numbers with base-ten blocks and find them on the hundreds chart.', {}, [
    { title: 'Place value', widgets: [
      w('text', 40, 40, 760, 160, text('Build 47 two different ways.')),
      w('base-ten', 40, 240, 760, 620),
      w('hundreds-chart', 840, 40, 560, 640),
    ] },
  ]),
  tpl('math-canadian-money', 'Canadian money', 'math', 'Count coins and bills, make change, and round to the nearest 5¢.', {}, [
    { title: 'Money', widgets: [
      w('money', 40, 40, 860, 720),
      w('text', 940, 40, 620, 300, text('Show $1.35 two different ways.\nWhich way uses the fewest coins?', { align: 'left' })),
      w('timer', 940, 380, 420, 320, { durationMs: 5 * 60000, label: 'Work time' }),
    ] },
  ]),
  tpl('math-telling-time', 'Telling time', 'math', 'Move the hands on a teaching clock, then check against the real time.', {}, [
    { title: 'What time is it?', widgets: [
      w('teaching-clock', 40, 40, 760, 560),
      w('clock', 840, 40, 400, 260, { face: 'digital', date: false }),
      w('text', 840, 340, 720, 260, text("Show ten minutes after two o'clock.\nWhat time will it be in half an hour?", { align: 'left' })),
      w('timer', 40, 640, 420, 240, { durationMs: 5 * 60000, label: 'Practise' }),
    ] },
  ]),
  tpl('math-skip-counting', 'Skip counting', 'math', 'Colour the patterns on a hundreds chart and jump along a number line.', {}, [
    { title: 'Count by 5s', widgets: [
      w('hundreds-chart', 40, 40, 560, 640),
      w('text', 640, 40, 920, 180, text('Count by 5s. What pattern do you see?')),
      w('number-line', 640, 260, 920, 400, { from: 0, to: 20 }),
    ] },
  ]),
  tpl('math-warm-up', 'Math warm-up', 'math', 'A quick problem to solve, a timer, team points and someone to share.', {}, [
    { title: 'Warm-up', widgets: [
      w('problem-generator', 40, 40, 640, 420),
      w('timer', 720, 40, 420, 320, { durationMs: 3 * 60000, label: 'Solve it' }),
      w('scoreboard', 1180, 40, 380, 380),
      w('text', 720, 460, 840, 200, text('Explain how you solved it to a partner.')),
      w('name-picker', 40, 500, 640, 360, { mode: 'card' }, { title: 'Who shares?' }),
    ] },
  ]),
  tpl('math-ten-frames', 'Ten frames', 'math', 'Roll and show numbers to 20 with counters (great for K–2).', {}, [
    { title: 'Ten frames', widgets: [
      w('ten-frame', 40, 40, 760, 520, { frames: 2 }),
      w('dice', 840, 40, 420, 380, { count: 2 }),
      w('text', 840, 460, 720, 200, text('Roll the dice. Show the number on the ten frames.')),
    ] },
  ]),
  tpl('math-class-survey', 'Class survey', 'math', 'Ask a question, collect the answers and make a graph together.', {}, [
    { title: 'Survey', widgets: [
      w('poll', 40, 40, 700, 500, { question: 'What is your favourite season?', options: ['Spring', 'Summer', 'Fall', 'Winter'], votes: {}, showResults: true }),
      w('graph-maker', 780, 40, 780, 560, { title: 'Our favourite seasons', rows: [{ label: 'Spring', n: 0 }, { label: 'Summer', n: 0 }, { label: 'Fall', n: 0 }, { label: 'Winter', n: 0 }] }),
      w('text', 40, 580, 700, 280, text('What does the graph tell us?')),
    ] },
  ]),
  tpl('math-shapes-and-area', 'Shapes and area', 'math', 'Make shapes on a geoboard and find their area and perimeter.', {}, [
    { title: 'Area', widgets: [
      w('geoboard', 40, 40, 560, 620),
      w('text', 640, 40, 920, 200, text('Make a rectangle with an area of 6 squares.\nCan you make a different one?', { align: 'left' })),
      w('pattern-blocks', 640, 280, 920, 560),
    ] },
  ]),

  tpl('language-word-of-the-day', 'Word of the day', 'language', 'A new word each day with its meaning, and a journal to use it in a sentence.', {}, [
    { title: 'Word of the day', widgets: [
      w('word-of-the-day', 40, 40, 820, 560),
      w('journal', 900, 40, 660, 420, { prompts: ["Use today's word in a sentence.", "Draw a picture of today's word."], index: 0 }),
      w('timer', 900, 500, 420, 300, { durationMs: 5 * 60000, label: 'Write' }),
    ] },
  ]),
  tpl('language-spelling-practice', 'Spelling practice', 'language', "Unscramble this week's words, then practise them with flashcards.", { notes: "Put this week's words in the scramble and the flashcards (each tool's settings)." }, [
    { title: 'Spelling', widgets: [
      w('spelling-scramble', 40, 40, 820, 480),
      w('flashcards', 900, 40, 660, 480),
      w('timer', 900, 560, 420, 280, { durationMs: 10 * 60000, label: 'Practice time' }),
    ] },
  ]),
  tpl('language-writing-time', 'Writing time', 'language', 'Story dice for ideas, a writing timer and a checklist to look over your work.', {}, [
    { title: 'Writing', widgets: [
      w('story-dice', 40, 40, 880, 440),
      w('timer', 960, 40, 420, 320, { durationMs: 20 * 60000, label: 'Writing time' }),
      w('checklist', 40, 520, 560, 360, { title: 'Before you hand it in', items: ['Capital letters', 'Punctuation at the end', 'Does it make sense?', 'Read it to a partner'], done: [], dailyReset: false }),
      w('work-symbols', 960, 400, 340, 300, { current: 'silent' }),
    ] },
  ]),
  tpl('language-build-a-sentence', 'Build a sentence', 'language', 'Put the words in order to make a sentence, then write your own.', {}, [
    { title: 'Sentences', widgets: [
      w('sentence-builder', 40, 40, 900, 480),
      w('journal', 980, 40, 580, 420, { prompts: ['Write a sentence about your weekend.', 'Write a question you would ask a scientist.'], index: 0 }),
      w('timer', 980, 500, 420, 300, { durationMs: 5 * 60000, label: 'Write' }),
    ] },
  ]),
  tpl('language-french-vocabulary', 'French vocabulary', 'language', 'Picture cards and a quiz for French words, read aloud, plus a matching game.', {}, [
    { title: 'Français', widgets: [
      w('french-words', 40, 40, 820, 620),
      w('memory', 900, 40, 660, 620),
    ] },
  ]),
  tpl('language-letters-and-sounds', 'Letters and sounds', 'language', 'Alphabet cards and word building for early readers (K–1).', {}, [
    { title: 'Letters', widgets: [
      w('alphabet', 40, 40, 560, 520),
      w('word-builder', 640, 40, 920, 620),
    ] },
  ]),

  tpl('stem-science-experiment', 'Science experiment', 'stem', 'Question, prediction, steps and a stopwatch for a hands-on experiment.', {}, [
    { title: 'Experiment', widgets: [
      w('text', 40, 40, 760, 400, text('Our question:\nWhat will happen if...?\n\nI predict...', { align: 'left' })),
      w('checklist', 840, 40, 720, 400, { title: 'Steps', items: ['Gather the materials', 'Follow the steps in order', 'Watch and record what happens', 'Clean up your station'], done: [], dailyReset: false }),
      w('stopwatch', 40, 480, 420, 300),
      w('group-maker', 500, 480, 620, 380, { by: 'count', count: 6 }),
      w('timer', 1160, 480, 400, 300, { durationMs: 20 * 60000, label: 'Experiment time' }),
    ] },
  ]),
  tpl('stem-design-challenge', 'Design challenge', 'stem', 'Teams build a solution to a problem in a set time, then share.', {}, [
    { title: 'Challenge', widgets: [
      w('text', 40, 40, 1100, 220, text('Challenge: build the tallest tower that can hold a book, using only paper and tape.')),
      w('timer', 1180, 40, 380, 300, { durationMs: 25 * 60000, label: 'Build time' }),
      w('group-maker', 40, 300, 640, 540, { by: 'count', count: 5 }),
      w('checklist', 720, 300, 440, 540, { title: 'Our plan', items: ['Talk about ideas', 'Draw a plan', 'Build and test', 'Make it better'], done: [], dailyReset: false }),
      w('scoreboard', 1260, 380, 300, 380),
    ] },
  ]),

  tpl('games-review-game', 'Review game', 'games', 'A quiz board with your questions, team scores and a timer.', { notes: 'Put your own questions in the Quiz board settings.' }, [
    { title: 'Review game', widgets: [
      w('quiz-board', 40, 40, 1000, 700),
      w('timer', 1080, 40, 480, 320, { durationMs: 30000, label: 'Answer time' }),
      w('name-picker', 1080, 400, 480, 440, { mode: 'card' }, { title: 'Who answers?' }),
    ] },
  ]),
  tpl('games-bingo', 'Bingo', 'games', 'Call numbers or words, print cards for the class, and fill the jar.', {}, [
    { title: 'Bingo', widgets: [
      w('bingo', 40, 40, 1000, 640),
      w('class-points', 1080, 40, 480, 400),
    ] },
  ]),
  tpl('games-memory-match', 'Memory match', 'games', 'Teams take turns finding pairs.', {}, [
    { title: 'Memory match', widgets: [
      w('memory', 40, 40, 1000, 780),
      w('timer', 1080, 40, 480, 320, { durationMs: 10 * 60000, label: 'Game time' }),
    ] },
  ]),
  tpl('games-word-guess', 'Word guess', 'games', 'Guess the hidden word one letter at a time.', {}, [
    { title: 'Word guess', widgets: [
      w('word-guess', 40, 40, 900, 620),
      w('timer', 980, 40, 420, 320, { durationMs: 5 * 60000, label: 'Game time' }),
      w('scoreboard', 980, 400, 580, 380),
    ] },
  ]),

  tpl('arts-music-time', 'Music time', 'arts', 'Keep the beat, build a rhythm and play a melody.', {}, [
    { title: 'Music', widgets: [
      w('metronome', 40, 40, 360, 360, { bpm: 90 }),
      w('rhythm', 440, 40, 1120, 460),
      w('xylophone', 40, 540, 960, 340),
    ] },
  ]),
  tpl('arts-art-time', 'Art time', 'arts', "The steps for today's art project, a timer and a place to sketch ideas.", {}, [
    { title: 'Art', widgets: [
      w('text', 40, 40, 760, 420, text("Today's art:\n1. Sketch lightly in pencil\n2. Add colour\n3. Sign your name", { align: 'left' })),
      w('visual-timer', 840, 40, 420, 420, { durationMs: 30 * 60000, label: 'Art time' }),
      w('work-symbols', 1300, 40, 260, 300, { current: 'whisper' }),
      w('draw', 40, 500, 1100, 380),
    ] },
  ]),

  tpl('sel-calm-down-break', 'Calm-down break', 'sel', 'Breathing steps with a visual timer, for the whole class or a calm corner.', {}, [
    { title: 'Breathe', widgets: [
      w('visual-timer', 40, 40, 520, 560, { durationMs: 3 * 60000, label: 'Breathe' }),
      w('text', 600, 40, 960, 420, text('Breathe in for 4\nHold for 4\nBreathe out for 4\nDo it again')),
      w('check-in', 600, 500, 700, 380),
    ] },
  ]),
  tpl('sel-class-meeting', 'Class meeting', 'sel', 'An agenda, a talking piece and a vote, to solve problems together.', {}, [
    { title: 'Class meeting', widgets: [
      w('text', 40, 40, 620, 480, text('Class meeting\n1. Compliments\n2. Problems to solve\n3. Plans and ideas', { align: 'left' })),
      w('name-picker', 700, 40, 420, 480, { mode: 'wheel' }, { title: 'Talking piece' }),
      w('poll', 1160, 40, 400, 480, { question: 'Which idea should we try?', options: ['Idea 1', 'Idea 2'], votes: {}, showResults: true }),
      w('timer', 40, 560, 420, 300, { durationMs: 20 * 60000, label: 'Class meeting' }),
    ] },
  ]),
  tpl('sel-gratitude-circle', 'Gratitude circle', 'sel', "Take turns sharing something you're thankful for.", {}, [
    { title: 'Gratitude', widgets: [
      w('text', 40, 40, 1000, 260, text("Something I'm thankful for is...")),
      w('timer', 1080, 40, 480, 260, { durationMs: 10 * 60000, label: 'Gratitude circle' }),
      w('name-picker', 40, 340, 620, 520, { mode: 'wheel' }),
      w('journal', 700, 340, 580, 420, { prompts: ['Who helped you this week?', 'What made you smile today?', 'What is something you are good at?'], index: 0 }),
    ] },
  ]),

  tpl('brain-would-you-rather', 'Would you rather', 'brain', 'A quick question to vote on and talk about.', {}, [
    { title: 'Would you rather', widgets: [
      w('would-you-rather', 40, 40, 1000, 600),
      w('timer', 1080, 40, 480, 320, { durationMs: 2 * 60000, label: 'Talk about it' }),
    ] },
  ]),
  tpl('brain-stretch-break', 'Stretch break', 'brain', 'A short guided stretch with a visual timer.', {}, [
    { title: 'Stretch', widgets: [
      w('text', 40, 40, 860, 600, text('Reach up high\nTouch your toes\nRoll your shoulders\nShake it out\nTake a deep breath', { align: 'left' })),
      w('visual-timer', 940, 40, 520, 520, { durationMs: 2 * 60000, label: 'Stretch' }),
    ] },
  ]),

  tpl('back-to-school-all-about-me', 'All about me', 'back', 'Get-to-know-you prompts, a class vote and time to share.', {}, [
    { title: 'All about me', widgets: [
      w('text', 40, 40, 1000, 260, text('Tell us about you: a favourite food, a place you love, and something you want to learn this year.')),
      w('timer', 1080, 40, 480, 260, { durationMs: 5 * 60000, label: 'Share time' }),
      w('journal', 40, 340, 600, 440, { prompts: ['What makes you laugh?', 'What is something you are proud of?', 'What do you want to learn this year?'], index: 0 }),
      w('poll', 680, 340, 520, 440, { question: 'Cats or dogs?', options: ['Cats', 'Dogs', 'Both', 'Neither'], votes: {}, showResults: true }),
      w('name-picker', 1240, 340, 320, 440, { mode: 'card' }, { title: 'Who shares?' }),
    ] },
  ]),

  tpl('teacher-open-house', 'Open house', 'teacher', 'A welcome screen for families: the schedule, a link to your class page and what to bring.', { notes: "Put your class page's address in the QR code." }, [
    { title: 'Welcome, families', widgets: [
      w('text', 40, 40, 900, 300, text("Welcome, families!\nPlease find your child's desk and leave them a note.")),
      w('timetable', 980, 40, 580, 560),
      w('qr-code', 40, 380, 320, 340),
      w('checklist', 400, 380, 540, 460, { title: 'What to bring', items: ['Indoor shoes', 'A water bottle', 'A healthy snack', 'A library bag'], done: [], dailyReset: false }),
    ] },
  ]),
  tpl('teacher-field-trip', 'Field trip day', 'teacher', 'A countdown, the plan for the day, groups and a checklist of what to bring.', {}, [
    { title: 'Field trip', widgets: [
      w('countdown', 40, 40, 480, 320),
      w('timetable', 560, 40, 600, 560),
      w('checklist', 1200, 40, 360, 560, { title: 'Bring', items: ['Lunch and water', 'Rain jacket', 'Permission form', 'Good walking shoes'], done: [], dailyReset: false }),
      w('group-maker', 40, 400, 480, 440, { by: 'count', count: 4 }),
    ] },
  ]),

  tpl('journal-daily-writing', 'Daily journal', 'journal', 'A prompt a day, quiet writing time and the voice level.', {}, [
    { title: 'Journal', widgets: [
      w('journal', 40, 40, 820, 520),
      w('timer', 900, 40, 420, 320, { durationMs: 10 * 60000, label: 'Journal time' }),
      w('work-symbols', 900, 400, 340, 300, { current: 'silent' }),
    ] },
  ]),
  tpl('journal-reading-response', 'Reading response', 'journal', "Questions to answer about what you're reading.", {}, [
    { title: 'Reading response', widgets: [
      w('journal', 40, 40, 820, 520, { prompts: ['Who is the main character? What do they want?', 'What problem happens in the story?', 'How did the story make you feel? Why?', 'What do you predict will happen next?'], index: 0 }),
      w('timer', 900, 40, 420, 320, { durationMs: 15 * 60000, label: 'Reading response' }),
    ] },
  ]),
];

export { TEMPLATE_IDS, TEMPLATE_META } from './meta.js';
