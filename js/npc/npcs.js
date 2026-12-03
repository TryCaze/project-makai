// NPC registry. Each NPC has an id used by worlds.js.
// Dialogue format matches what dialogueBox.js expects:
//   { speaker, portrait, text, type: 'text' | 'choice', cast?, options? }
//
// Choice options can include:
//   reply: portrait key for the follow-up line
//   next: the text of the follow-up line
//   battle: { enemyId } — starts a battle instead of continuing dialogue
//   giveFragment: 'fire' | 'water' | 'nature' | 'spirit'
//   unlockSpellCard: 'master_spark' | 'fantasy_seal'

const CAST_REIMU_MARISA = [
    { name: 'Reimu',  side: 'left'  },
    { name: 'Marisa', side: 'right' },
];

function L(speaker, portrait, text, extra = {}) {
    return { speaker, portrait, text, cast: CAST_REIMU_MARISA, type: 'text', ...extra };
}

export const NPCS = {
    reimu: {
        id: 'reimu',
        name: 'Reimu',
        color: '#e86a6a',
        radius: 14,
        dialogue: [
            {
                speaker: 'Reimu',
                portrait: 'reimu_happy',
                text: "Oh, another face. You're not a youkai, are you?",
                type: 'text',
            },
            L('Marisa', 'marisa_smirk',
                "Probably not. Youkai don't usually wear clothes this normal."),
            L('Reimu', 'reimu_serious',
                "There's been weird activity in the forest. Marisa thinks we should check it out."),
            L('Marisa', 'marisa_happy',
                "Duh! A new incident means new treasure. Or at least new spellcards."),
            L('Reimu', 'reimu_thinking',
                "So — what do you think we should do?",
                {
                    type: 'choice',
                    options: [
                        {
                            label: "Let's investigate together!",
                            reply: 'reimu_happy',
                            next: "Really? You're braver than you look. Fine, let's go!",
                        },
                        {
                            label: "Sounds dangerous. I'll pass.",
                            reply: 'reimu_annoyed',
                            next: "Hmph. Typical. Guess I'll handle it myself.",
                        },
                        {
                            label: "First, tell me about the shrine.",
                            reply: 'reimu_thinking',
                            next: "Curious one, huh? I like that. I'll explain on the way.",
                        },
                    ],
                }),
            L('Reimu', 'reimu_happy',
                "Well then — let's see what kind of incident this turns out to be!"),
        ],
    },

    marisa: {
        id: 'marisa',
        name: 'Marisa',
        color: '#e0a020',
        radius: 14,
        dialogue: [
            {
                speaker: 'Marisa',
                portrait: 'marisa_happy',
                text: "Yo! You look like someone who could use a spellcard or three.",
                type: 'text',
            },
            L('Marisa', 'marisa_smirk',
                "I've got a few tricks in my deck. Wanna test yours against Cirno? She's always up for a scrap."),
            L('Marisa', 'marisa_happy',
                "Oh — and here, take this. Found it lying around. Might help you build a deck.",
                {
                    type: 'choice',
                    options: [
                        {
                            label: "Take the fragment.",
                            reply: 'marisa_smirk',
                            next: "Take good care of it! Now go give Cirno a run for her money.",
                            giveFragment: 'fire',
                        },
                        {
                            label: "No thanks, I'm good.",
                            reply: 'marisa_annoyed',
                            next: "Suit yourself. Come back if you change your mind.",
                        },
                    ],
                }),
            L('Marisa', 'marisa_happy', "Later!"),
        ],
    },

    cirno: {
        id: 'cirno',
        name: 'Cirno',
        color: '#5aa6ff',
        radius: 14,
        dialogue: [
            {
                speaker: 'Cirno',
                portrait: 'reimu_serious',   // placeholder — add cirno_* portraits later
                text: "Hah! A challenger! I'm the STRONGEST fairy in Gensokyo!",
                type: 'text',
            },
            {
                speaker: 'Cirno',
                portrait: 'reimu_serious',
                text: "Wanna prove you're worth my time? Let's fight!",
                type: 'choice',
                options: [
                    {
                        label: "Bring it on!",
                        reply: 'reimu_happy',
                        next: "Hahaha! I like your spirit!",
                        battle: { enemyId: 'cirno' },
                    },
                    {
                        label: "Maybe later...",
                        reply: 'reimu_annoyed',
                        next: "Booo! Come back when you grow a spine!",
                    },
                ],
            },
        ],
    },

    aya: {
        id: 'aya',
        name: 'Aya',
        color: '#2a9d5c',
        radius: 14,
        dialogue: [
            {
                speaker: 'Aya',
                portrait: 'reimu_thinking',
                text: "Aya Shameimaru, reporter for the Bunbunmaru! Mind if I ask you a few questions?",
                type: 'text',
            },
            {
                speaker: 'Aya',
                portrait: 'reimu_thinking',
                text: "Word is you're collecting elemental fragments. Care to comment?",
                type: 'choice',
                options: [
                    {
                        label: "Actually, here's a scoop for you.",
                        reply: 'reimu_happy',
                        next: "Excellent! Here, take this as payment for the interview.",
                        giveFragment: 'spirit',
                    },
                    {
                        label: "No comment.",
                        reply: 'reimu_annoyed',
                        next: "Suit yourself. The front page will be very boring today.",
                    },
                ],
            },
            {
                speaker: 'Aya',
                portrait: 'reimu_happy',
                text: "Off the record — the forest cabin is worth a visit. But you didn't hear it from me!",
                type: 'text',
            },
        ],
    },
};