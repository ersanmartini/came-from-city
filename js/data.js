/* Petalbrook — game data: characters, dialogs, items, crops, recipes, festivals */

const LEVELS = [
  { at: 0,  name: 'Stranger' },
  { at: 2,  name: 'Acquaintance' },
  { at: 4,  name: 'Friend' },
  { at: 6,  name: 'Close Friend' },
  { at: 8,  name: 'Sweetheart' },
  { at: 10, name: 'Partner' }
];
function levelName(hearts) {
  let n = LEVELS[0].name;
  for (const l of LEVELS) if (hearts >= l.at) n = l.name;
  return n;
}
function levelIndex(hearts) {
  let i = 0;
  for (let k = 0; k < LEVELS.length; k++) if (hearts >= LEVELS[k].at) i = k;
  return i;
}

const CROPS = {
  turnip:     { name: 'Turnip',     days: 4,  sell: 25,  seedPrice: 15, color: '#e8e4da', fruit: true  },
  potato:     { name: 'Potato',     days: 6,  sell: 80,  seedPrice: 30, color: '#c9a86a', fruit: true  },
  strawberry: { name: 'Strawberry', days: 8,  sell: 120, seedPrice: 50, color: '#e0526a', fruit: true, regrow: true },
  pumpkin:    { name: 'Pumpkin',    days: 10, sell: 320, seedPrice: 80, color: '#e8913a', fruit: false }
};

const ITEMS = {
  turnipSeed:     { name: 'Turnip Seeds',     price: 15,  sell: 5,  type: 'seed', crop: 'turnip' },
  potatoSeed:     { name: 'Potato Seeds',     price: 30,  sell: 10, type: 'seed', crop: 'potato' },
  strawberrySeed: { name: 'Strawberry Seeds', price: 50,  sell: 15, type: 'seed', crop: 'strawberry' },
  pumpkinSeed:    { name: 'Pumpkin Seeds',    price: 80,  sell: 25, type: 'seed', crop: 'pumpkin' },
  turnip:         { name: 'Turnip',     sell: 25,  type: 'crop' },
  potato:         { name: 'Potato',     sell: 80,  type: 'crop' },
  strawberry:     { name: 'Strawberry', sell: 120, type: 'crop' },
  pumpkin:        { name: 'Pumpkin',    sell: 320, type: 'crop' },
  wood:        { name: 'Wood',     sell: 5,  type: 'mat' },
  stone:       { name: 'Stone',    sell: 8,  type: 'mat' },
  fiber:       { name: 'Fiber',    sell: 3,  type: 'mat' },
  flower:      { name: 'Wildflower', sell: 10, type: 'mat' },
  coffee:      { name: 'Coffee',   price: 40, sell: 15, type: 'use',  desc: 'Drink for +40 energy' },
  egg:         { name: 'Egg',      sell: 20,  type: 'food' },
  milk:        { name: 'Milk',     sell: 35,  type: 'food' },
  fertilizer:  { name: 'Fertilizer', sell: 30, type: 'use', desc: 'Apply to a crop: grows faster' },
  jam:         { name: 'Jam',      sell: 150, type: 'food' },
  pickles:     { name: 'Pickles',  sell: 90,  type: 'food' },
  bouquet:     { name: 'Bouquet',  sell: 200, type: 'gift' },
  scarecrow:   { name: 'Scarecrow', sell: 120, type: 'place', desc: 'Place on farm: crows stay away' },
  wifi:        { name: 'Wi-Fi Router', sell: 150, type: 'place', desc: 'Place at home: legendary internet' }
};

const RECIPES = [
  { id: 'fertilizer', name: 'Fertilizer',   needs: { fiber: 2 },            desc: 'Crops grow 1 extra stage per day' },
  { id: 'scarecrow',  name: 'Scarecrow',    needs: { wood: 10, fiber: 5 },  desc: 'Protects your crops from crows' },
  { id: 'jam',        name: 'Jam',          needs: { anycrop: 2 },           desc: '2 of any crop → a jar of jam' },
  { id: 'pickles',    name: 'Pickles',      needs: { anycrop: 1 },           desc: '1 crop → pickles' },
  { id: 'bouquet',    name: 'Bouquet',      needs: { flower: 5 },           desc: 'A gift that melts hearts' },
  { id: 'wifi',       name: 'Wi-Fi Router', needs: { wood: 20, stone: 10 }, desc: 'Better internet than your old apartment' }
];

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const FESTIVALS = [
  { name: 'Market Monday',        desc: '20% off at Marla\'s shop!' },
  { name: 'Quiet Tuesday',        desc: 'A peaceful day in the village.' },
  { name: 'Potluck Wednesday',    desc: 'Bring jam or pickles to the plaza, 5–8 PM!' },
  { name: 'Thoughtful Thursday',  desc: 'A day for kind thoughts.' },
  { name: 'Movie Night Friday',   desc: 'Movie at the plaza tonight!' },
  { name: 'Village Festival',     desc: 'Everyone celebrates at the plaza!' },
  { name: 'Restful Sunday',       desc: 'Shops are closed. Take it easy.' }
];

const TOOLS = [
  { id: 'hand',  name: 'Hand',        icon: '🖐' },
  { id: 'hoe',   name: 'Hoe',         icon: '⛏' },
  { id: 'can',   name: 'Watering Can',icon: '💧' },
  { id: 'axe',   name: 'Axe',         icon: '🪓' },
  { id: 'pick',  name: 'Pickaxe',     icon: '🔨' },
  { id: 'scythe',name: 'Scythe',      icon: '🌾' }
];

const GOSSIP = [
  'Did you hear? Tom told the same story twice this week. Progress!',
  'The pond frogs are louder than ever. Nobody knows why.',
  'Milo burned his eyebrows again. Third time this month.',
  'Someone\'s chickens escaped again. The culprit is still at large.',
  'The festival committee argued about pie flavors. It got heated.',
  'Theo organized the library by "vibes". It actually works.'
];

/* NPCs. romance:'male' = bachelor (for a girl player), 'female' = bachelorette (for a boy player), null = not romanceable */
const NPCS = {
  milo: {
    id: 'milo', name: 'Milo', gender: 'male', age: 26, job: 'Blacksmith', romance: 'male',
    color: '#b0552f', hair: '#3d2b1f', skin: '#e8b48c', voice: { pitch: 0.72, rate: 1.05, archetype: 'youngMale' },
    home: { x: 14, y: 8 }, wander: [[30, 18], [34, 22], [26, 22], [38, 18]],
    greet: [
      "New face! You must be the one who left the big city. I'm Milo — I hit hot metal for a living.",
      "Hey, city dweller! The forge is extra toasty today. Just like my jokes.",
      "Good to see you! You're fitting in better than my last apprentice, and he only lasted a week.",
      "You know, most folks from the city last a month here. You're still smiling. I like that.",
      "I saved you a seat by the forge. It's just a crate, but it's a crate with feelings."
    ],
    topics: [
      { id: 'forge', label: 'Ask about the forge', min: 0, opts: [
        { t: 'Is blacksmithing hard?', r: 'Mostly yelling at metal until it cooperates. 20% skill, 80% confidence.', h: 1 },
        { t: 'What do you actually make?', r: 'Knives, horseshoes, gate hinges... and excuses for why dinner is burnt.', h: 1 },
        { t: 'Could you teach me?', r: 'Swing first, apologize later. That\'s the family motto.', h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'Was the subway really that awful?', r: 'Forty minutes packed between strangers. Here my commute is walking past chickens. Big upgrade.', h: 1 },
        { t: 'What about city food?', r: 'I paid eight dollars for toast once. Here, Marla\'s pie is cheaper and tastes like a hug.', h: 1 },
        { t: 'How was the rent over there?', r: 'Half my paycheck went to an apartment the size of my toolbox. This place? Mine. All of it.', h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'Do you ever miss the city?', r: 'The noise? No. The 24-hour diners? ...Yeah, a little. But then I remember my rent and I\'m cured.', h: 1 },
        { t: 'What do you do for fun here?', r: 'Forge, fish, annoy Theo with bad puns. A full life.', h: 1 },
        { t: 'Any advice for a newcomer?', r: 'Water your crops, talk to people, and never trust a turnip\'s intentions.', h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "Why did the blacksmith break up with the anvil? Too much clingy behavior. ...I'll forge myself out." },
      { min: 6, text: "I told my hammer a secret. It never nailed it down." },
      { min: 8, text: "They say love is like a forge — you work at it and try not to get burned. I'm practicing." }
    ],
    flirt: {
      6: ['You look strong today.', 'I like how confident you are. It fits this village.'],
      8: ['I really like spending time with you, Milo.', 'You make this little village feel like home.'],
      10: ['Milo... will you be mine?', 'Then it\'s official. We\'re a thing. A forged thing.']
    },
    festival: { fri: "Movie night! I brought popcorn... from Marla's shop. Don't tell her I called it 'artisanal'.",
               sat: "Festival day! Last year I arm-wrestled a goat. I lost. The goat won fair and square." },
    loves: ['bouquet', 'jam'], likes: ['pumpkin', 'coffee'], hates: ['turnip']
  },

  theo: {
    id: 'theo', name: 'Theo', gender: 'male', age: 24, job: 'Librarian', romance: 'male',
    color: '#4a6fa5', hair: '#2c2620', skin: '#f0c8a0', voice: { pitch: 0.95, rate: 0.92, archetype: 'youngMale' },
    home: { x: 24, y: 8 }, wander: [[31, 17], [33, 21], [29, 21], [35, 19]],
    greet: [
      "Oh! Hello. You're the newcomer from the city, aren't you? I'm Theo. I run the little library.",
      "Hi! I reserved you a book, actually. 'Beginner's Guide to Mud.' It's very popular.",
      "You came back! Most people only visit once. I mean — not that I'm counting. I'm literally counting.",
      "I... I like talking to you. The city must have been loud. Here it's just pages turning.",
      "When you're around, the library feels less like a room and more like a... okay, that's too much. But I mean it."
    ],
    topics: [
      { id: 'books', label: 'Talk about books', min: 0, opts: [
        { t: 'What do you like to read?', r: 'Histories, mostly. Real people, real struggles. Fiction feels like cheating.', h: 1 },
        { t: 'Any recommendations?', r: "'The Quiet Field' — it's about a farmer who talks to crows. I may have written it.", h: 1 },
        { t: 'Do you write?', r: 'Poetry. Mostly about compost. It\'s more moving than it sounds.', h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'Did you like the big library there?', r: 'Thousands of books, and still nobody to talk to. Here, six shelves and everyone argues about the ending. I prefer here.', h: 1 },
        { t: 'City life must be exciting.', r: 'Exciting is one word for it. I read about a man who queued two hours for bread. Here, bread is a five-minute walk.', h: 1 },
        { t: 'Why did you leave the city?', r: 'I didn\'t leave so much as... get quietly escorted out of a poetry slam. Long story.', h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'Is village life boring?', r: 'Boring is a city with no libraries. Here, every day has a plot.', h: 1 },
        { t: 'What\'s the best part here?', r: "The people. Everyone has a story. You should hear Tom's. He tells it every week, slightly differently.", h: 1 },
        { t: 'Any struggles?', r: 'The Wi-Fi, honestly. Ironic for a librarian. The pond frogs judge me.', h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "Why did the librarian get kicked off the plane? Her books were overbooked." },
      { min: 6, text: "I asked the library if it loved me. It said my return date is overdue." },
      { min: 8, text: "They say love is a many-splendored thing. I say it's a well-indexed thing." }
    ],
    flirt: {
      6: ['You have a really calming way of talking.', 'I think you\'re the smartest person in the village. Don\'t tell the others.'],
      8: ['Theo, I really enjoy our conversations.', 'Every book would be better if you were in it.'],
      10: ['Will you be my chapter one?', 'Then let\'s write the rest together. Slowly. With good punctuation.']
    },
    festival: { fri: "Movie night! I brought a documentary about grass growing. It's surprisingly gripping.",
               sat: "Festival! I brought a trivia booth. Prize: a bookmark I definitely didn't make myself." },
    loves: ['bouquet', 'jam'], likes: ['coffee'], hates: ['pumpkin']
  },

  sam: {
    id: 'sam', name: 'Sam', gender: 'male', age: 27, job: 'Musician', romance: 'male',
    color: '#7a5fb0', hair: '#5a3a26', skin: '#d9a06e', voice: { pitch: 0.85, rate: 1.12, archetype: 'youngMale' },
    home: { x: 42, y: 10 }, wander: [[32, 23], [36, 20], [28, 19], [40, 22]],
    greet: [
      "Hey hey! You're the city transplant! I'm Sam — I play guitar by the pond most evenings.",
      "Yo! Heard you're settling in. The village is small but the playlist is long.",
      "Welcome back! I wrote you a song. It's called 'Newcomer in the Village'. It's mostly 'la la'.",
      "You ever get tired of the quiet? Me neither, but I write songs about it anyway.",
      "Playing for you feels different. Like the pond listens closer when you're there."
    ],
    topics: [
      { id: 'music', label: 'Talk about music', min: 0, opts: [
        { t: 'What do you play?', r: 'Acoustic, mostly. Songs about rent, heartbreak, and breakfast.', h: 1 },
        { t: 'Did you play in the city?', r: 'Busked in the subway station. Decent coins, terrible echoes.', h: 1 },
        { t: 'Can I hear something?', r: "Sure — 'Ballad of the 6AM Train'. Please don't cry.", h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'Subway busking, really?', r: 'Yeah. One guy paid me to stop. Best review I ever got.', h: 1 },
        { t: 'How was city nightlife?', r: 'Clubs, neon, no sleep. Here I sleep at 10 PM and it\'s the best decision I\'ve ever made.', h: 1 },
        { t: 'Miss anything from the city?', r: 'Only the 24-hour pizza. Everything else I\'m happy to forget.', h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'How is village life treating you?', r: 'Slow in a good way. Like a song you can actually finish.', h: 1 },
        { t: 'What do you do all day?', r: 'Farm a little, play a lot, nap strategically. The holy trinity.', h: 1 },
        { t: 'Biggest struggle here?', r: 'Mosquitoes. They\'re the only critics I can\'t ignore.', h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "Why did the musician break up with the metronome? There was no rhythm between them." },
      { min: 6, text: "I wrote a song about my guitar. It's a fret-ful ballad." },
      { min: 8, text: "They say love is a duet. I'm ready to sing harmony." }
    ],
    flirt: {
      6: ['You play beautifully, Sam.', 'I like your music. It sounds like this village feels.'],
      8: ['I could listen to you play all day.', 'You make the quiet feel like a song.'],
      10: ['Will you play at our wedding?', 'Then let\'s make beautiful noise together.']
    },
    festival: { fri: "Movie night! I'll bring the soundtrack. Spoiler: it's me humming.",
               sat: "Festival! I'm playing the main stage — okay, the picnic blanket. Same energy." },
    loves: ['bouquet', 'strawberry'], likes: ['jam'], hates: ['stone']
  },

  lily: {
    id: 'lily', name: 'Lily', gender: 'female', age: 25, job: 'Florist', romance: 'female',
    color: '#e08bb0', hair: '#7a4a2a', skin: '#f5cfa8', voice: { pitch: 1.4, rate: 1.0, archetype: 'youngFemale' },
    home: { x: 14, y: 8 }, wander: [[30, 19], [35, 22], [27, 21], [37, 19]],
    greet: [
      "Hello, dear! You're the one who moved from the big city! I'm Lily — I grow the flowers by the plaza.",
      "There you are! I picked you a daisy. It matches your... newcomer energy.",
      "You're becoming a regular! I always save you the best light by the flower stand.",
      "Talking to you feels like sunshine. And I say that as a florist, so I'm biased — but still.",
      "I made you a bouquet from the very best blooms. ...It's for you. Obviously."
    ],
    topics: [
      { id: 'flowers', label: 'Talk about flowers', min: 0, opts: [
        { t: 'How do you grow such lovely flowers?', r: "Patience, good soil, and talking to them. They're better listeners than most people.", h: 1 },
        { t: 'What\'s your favorite flower?', r: 'Sunflowers. They follow the light. I try to do the same.', h: 1 },
        { t: 'Can I help with them?', r: 'You can! Water them gently. Flowers remember kindness.', h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'Was city life stressful?', r: 'So stressful. Concrete, noise, everyone rushing somewhere. Here, things grow at their own pace.', h: 1 },
        { t: 'Did you have a garden there?', r: 'A windowsill with one sad basil plant. It died of loneliness, I think.', h: 1 },
        { t: 'What did you do for work?', r: 'I managed a café. A thousand coffees a day. Now I hand out flowers for free. Better trade.', h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'What do you love about the village?', r: 'The people. Everyone checks on everyone. In the city, nobody knew my name.', h: 1 },
        { t: 'Any struggles here?', r: "Winters are quiet. But quiet isn't lonely. It's just... winter.", h: 1 },
        { t: 'Advice for me?', r: 'Be gentle with yourself. You left a lot behind. It takes time to put down roots.', h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "I told a flower a joke and it didn't bloom. Guess it was still a bud." },
      { min: 6, text: "What do you call a sleeping flower? A flor-zzz." },
      { min: 8, text: "They say love grows like a garden. I'm watering mine every day." }
    ],
    flirt: {
      6: ['You have such a kind smile, Lily.', 'I love how peaceful you make everything.'],
      8: ['Lily, I really care about you.', 'You make this village feel like home.'],
      10: ['Will you be mine, Lily?', 'Then let\'s grow something beautiful together.']
    },
    festival: { fri: "Movie night! I brought flower crowns for everyone. Even the grumpy ones.",
               sat: "Festival day! I set up a flower arch. Say yes to it. Metaphorically." },
    loves: ['bouquet'], likes: ['flower', 'strawberry'], hates: ['stone']
  },

  maya: {
    id: 'maya', name: 'Maya', gender: 'female', age: 23, job: 'Veterinarian', romance: 'female',
    color: '#4aa88a', hair: '#3a2a20', skin: '#e8b48c', voice: { pitch: 1.3, rate: 1.05, archetype: 'youngFemale' },
    home: { x: 24, y: 8 }, wander: [[31, 18], [34, 22], [28, 22], [36, 18]],
    greet: [
      "Hi! You're the city newcomer, right? I'm Maya — I look after every animal in the village.",
      "Hey! The chickens say hi. ...Okay, they didn't, but I like to think they did.",
      "Good to see you! The animals are friendlier to you than to me, honestly.",
      "You have a calm way about you. The goats like you. That's basically a medal.",
      "I brought you something from the clinic. It's a bandage. For... life. You'll figure it out."
    ],
    topics: [
      { id: 'animals', label: 'Talk about the animals', min: 0, opts: [
        { t: 'What animals live here?', r: "Chickens, goats, one very judgmental cat, and a cow who thinks she's a dog.", h: 1 },
        { t: 'Do animals have personalities?', r: 'Absolutely. Biscuit the cow plays fetch. It\'s ridiculous and wonderful.', h: 1 },
        { t: 'Can I help with them?', r: 'Always! Fresh water, kind hands. Animals remember.', h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'Pets in the city?', r: "Tiny dogs in tiny apartments. Here the 'pets' have whole fields. I made the right choice.", h: 1 },
        { t: 'Was your city job hectic?', r: 'Twelve emergencies a day. Here the biggest emergency is a chicken stuck in a fence. Progress.', h: 1 },
        { t: 'Why leave the city?', r: "I wanted to heal something that wasn't bleeding. Farm animals don't care about your job title.", h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'Best part of the village?', r: 'The mornings. Quiet, misty, animals everywhere. Like a postcard.', h: 1 },
        { t: 'Hardest part?', r: "When an animal gets sick. You can't fix everything. But you try.", h: 1 },
        { t: 'Advice for me?', r: 'Slow down. You can\'t rush a sunrise, and you can\'t rush healing.', h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "What do you call a cow with no legs? Ground beef. ...I'm sorry. The animals made me say it." },
      { min: 6, text: "Why did the chicken join the band? For the drumsticks." },
      { min: 8, text: "They say love is like a puppy — messy, loyal, and worth every muddy paw." }
    ],
    flirt: {
      6: ['You\'re really good with animals, Maya.', 'I like your smile. Even the goats seem to.'],
      8: ['Maya, I really like you.', 'You make even the hard days feel gentle.'],
      10: ['Will you be mine, Maya?', 'Then I\'ll take care of you the way you take care of everyone else.']
    },
    festival: { fri: "Movie night! I brought the goat. He's the critic now.",
               sat: "Festival! I organized the petting zoo. The goat is the star, as usual." },
    loves: ['bouquet', 'jam'], likes: ['potato', 'coffee'], hates: ['fiber']
  },

  jade: {
    id: 'jade', name: 'Jade', gender: 'female', age: 24, job: 'Artist', romance: 'female',
    color: '#d4a03a', hair: '#20242e', skin: '#f0c8a0', voice: { pitch: 1.45, rate: 1.05, archetype: 'youngFemale' },
    home: { x: 42, y: 10 }, wander: [[33, 20], [30, 23], [37, 21], [35, 17]],
    greet: [
      "Oh! The city person! I'm Jade — I paint the village. You're my newest subject, by the way.",
      "Hey! I sketched you from across the plaza. Hope you don't mind... you looked dramatic.",
      "You're back! My best paintings happen when regulars visit. Consider yourself a muse.",
      "You know, the city had color, but here the light is better. Everything glows.",
      "I painted us at the sunset. ...It's mostly sunset. But you're in it. Small. Like your ego."
    ],
    topics: [
      { id: 'art', label: 'Talk about art', min: 0, opts: [
        { t: 'What do you paint?', r: "The village, the pond, people who don't know they're beautiful yet.", h: 1 },
        { t: 'Did you paint in the city?', r: "Galleries, critics, 'your work lacks... whatever'. Here, people just smile.", h: 1 },
        { t: 'Can I see your studio?', r: 'Anytime! Warning: half the canvases are of Theo looking moody.', h: 2 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'How was the city art scene?', r: "Everyone performing being interesting. Here, everyone's just... real. I prefer real.", h: 1 },
        { t: 'Did you miss the city buzz?', r: 'The buzz? No. The rent? Also no. I left both behind happily.', h: 1 },
        { t: 'What did you do there?', r: 'Mural work. Big walls, small pay. Now I paint sunsets for free. Best gig ever.', h: 2 }
      ]},
      { id: 'life', label: 'Talk about village life', min: 2, opts: [
        { t: 'Where do you get inspiration?', r: 'Everywhere. The light at 6 PM alone is worth the whole move.', h: 1 },
        { t: 'Any struggles?', r: "Sometimes the well runs dry. But then someone like you walks by and — sketch!", h: 1 },
        { t: 'Advice for me?', r: "Paint your own life first. Make it something you'd hang on a wall.", h: 2 }
      ]}
    ],
    jokes: [
      { min: 4, text: "Why did the artist break up with the canvas? It was too clingy... and two-dimensional." },
      { min: 6, text: "I told a portrait a joke. It didn't react — it's a still life." },
      { min: 8, text: "They say love is a masterpiece. I'm painting mine one day at a time." }
    ],
    flirt: {
      6: ['Your paintings are amazing, Jade.', 'I love watching you work. You make it look easy.'],
      8: ['Jade, you inspire me.', 'Every day with you is a new sketch I want to keep.'],
      10: ['Will you paint our future together?', 'Then let\'s make it a masterpiece. In every color.']
    },
    festival: { fri: "Movie night! I'll sketch the audience. Don't worry, I flatter everyone.",
               sat: "Festival! Live painting today — the subject is whoever buys a lemonade." },
    loves: ['bouquet'], likes: ['flower', 'coffee'], hates: ['pumpkin']
  },

  marla: {
    id: 'marla', name: 'Marla', gender: 'female', age: 48, job: 'Shopkeeper', romance: null,
    color: '#8a5aa0', hair: '#888888', skin: '#e8b48c', voice: { pitch: 1.15, rate: 1.0, archetype: 'shopFemale' },
    home: { x: 50, y: 6 }, wander: [[32, 20], [33, 20], [31, 20]], shopkeeper: true,
    greet: [
      "Welcome to Marla's Market! I'm Marla. Everything's fresh, except my jokes.",
      "Hello, dear! Remember: Market Monday means everything's cheaper on Mondays.",
      "A regular! I'll save you the ripe pumpkins. Don't tell anyone.",
      "You know, you fit right in. The village needed a new face."
    ],
    topics: [
      { id: 'shop', label: 'Ask about the shop', min: 0, opts: [
        { t: 'What do you sell?', r: 'Seeds, tools, coffee, and gossip. The gossip is free.', h: 1 },
        { t: 'Any deals today?', r: 'Market Monday! 20% off everything today!', h: 1, mondayOnly: true },
        { t: 'Any deals today?', r: 'No deals today, dear. Come back Monday!', h: 0 }
      ]},
      { id: 'news', label: 'Ask for village news', min: 0, opts: [
        { t: 'Got any gossip?', r: '__GOSSIP__', h: 1 }
      ]}
    ],
    jokes: [
      { min: 2, text: 'Why did the tomato turn red? Because it saw the salad dressing.' },
      { min: 4, text: 'I used to work in a bank. Now I sell turnips. Root vegetables suit me better.' }
    ],
    flirt: null,
    festival: { fri: "Movie night at the plaza! Don't be late — I'm bringing the snacks.",
               sat: "Festival! My stall is the busiest. Everyone loves a bargain." },
    loves: [], likes: ['pumpkin', 'jam'], hates: []
  },

  tom: {
    id: 'tom', name: 'Elder Tom', gender: 'male', age: 72, job: 'Village elder', romance: null,
    color: '#6a7a8a', hair: '#dddddd', skin: '#e8b48c', voice: { pitch: 0.6, rate: 0.82, archetype: 'elderMale' },
    home: { x: 12, y: 16 }, wander: [[30, 20], [34, 20], [32, 22]],
    greet: [
      "Ah, the new soul in Petalbrook! I'm Tom. I've lived here seventy years. Seen folks come and go.",
      "There's the city newcomer! Sit a while. Tell me about the big city.",
      "Good to see you again, young one. The village is glad to have you.",
      "You remind me of my grandson. He left for the city... and came back. Wisdom, that."
    ],
    topics: [
      { id: 'history', label: 'Ask about the village history', min: 0, opts: [
        { t: 'How did Petalbrook start?', r: 'A mill town, 1892. Best pie in the county since 1950.', h: 1 },
        { t: 'What was it like when you were young?', r: 'One tractor and a lot of stubborn mules. Progress, they called it.', h: 1 }
      ]},
      { id: 'city', label: 'Ask about your old city life', min: 0, once: true, opts: [
        { t: 'What was the city like?', r: 'Loud, fast, expensive. My legs couldn\'t keep up, but my wallet could — in reverse.', h: 1 },
        { t: 'Why do people move here from the city?', r: 'Cheaper rent, slower days, and someone always knows your name. That\'s worth more than money.', h: 2 }
      ]},
      { id: 'life', label: 'Ask for life advice', min: 2, opts: [
        { t: 'Secret to a happy life here?', r: 'Good work, good neighbors, and not worrying about tomorrow too much.', h: 1 },
        { t: 'Any regrets?', r: "I regret not learning to fish sooner. The pond's been patient with me for decades.", h: 1 }
      ]}
    ],
    jokes: [
      { min: 2, text: 'I told my wife I\'d tell her a joke about construction. I\'m still working on it.' },
      { min: 4, text: "Why don't eggs tell jokes? They'd crack each other up." }
    ],
    flirt: null,
    festival: { fri: "Movie night! I'll bring the stories. The movie's just background noise, anyway.",
               sat: 'In my day, festivals were just Tuesdays with extra pie.' },
    loves: [], likes: ['jam', 'pickles'], hates: []
  }
};

const INTRO_LINES = [
  "Three years in the big city. The noise, the rent, the 6 AM subway...",
  "Then one day you packed a single bag and drove until the skyscrapers disappeared.",
  "Now there's a little farmhouse, a stubborn hoe, and a village full of strangers who might just become friends.",
  "Welcome to Petalbrook. Your new life starts at sunrise."
];

const ENCOUNTERS = {
  snack: [
    "{n} waves you over with a thermos. \"Fresh coffee! City folks run on it, right?\"",
    "{n} hands you a warm bun. \"From Marla's. Eat it before it gets sad.\""
  ],
  lost: [
    "{n} is pacing around, muttering. \"I lost my {item} somewhere near here... could you find one for me?\"",
    "\"Hey! You look handy. I dropped a {item} on my way over — bring me one and I'll make it worth your while!\" — {n}"
  ],
  crows: [
    "Caw caw! A crow just made off with one of your crops! (Place a Scarecrow on your farm to stop this.)",
    "{n} shooes a crow away from your field. \"You need a scarecrow, friend. I can help you craft one!\""
  ],
  gossip: [
    "{n} leans in: \"Between us? The best pie in the village is at the Wednesday potluck. Just saying.\"",
    "{n} whispers some village gossip and laughs. You feel included."
  ]
};
