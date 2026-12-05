export interface Chapter {
  n: number
  title: string
  /** What the learner can do after this chapter, in German and English. */
  can: string
  canEn: string
  units: string[]
  grammar: string[]
  docs: string[]
  dialogues: string[]
  /** Interview categories that open with this chapter. */
  interview: string[]
}

/**
 * The path through the app. Each chapter bundles words, grammar, reading and speaking around one real ability.
 * A chapter opens when the one before it is 80% done.
 */
export const chapters: Chapter[] = [
  {
    n: 1,
    title: 'Ankommen im Amt',
    can: 'Ich kann im Amt sagen, was ich möchte, und einfache Sätze richtig bauen.',
    canEn: 'I can say what I need at the office and build simple sentences correctly.',
    units: ['amt'],
    grammar: ['g-v2', 'g-genus'],
    docs: ['t-termin'],
    dialogues: ['d-abgabe'],
    interview: [],
  },
  {
    n: 2,
    title: 'Mein Antrag',
    can: 'Ich kann über meinen Antrag und meine Unterlagen sprechen und höflich fragen.',
    canEn: 'I can talk about my application and documents and ask politely.',
    units: ['antrag', 'kern'],
    grammar: ['g-akk', 'g-konj'],
    docs: ['t-vermieter'],
    dialogues: ['d-verschieben'],
    interview: ['Persönliches', 'Wenn Sie etwas nicht verstehen'],
  },
  {
    n: 3,
    title: 'Verben mit Vorsilben',
    can: 'Ich verstehe Verben wie „aufschreiben“ und „anrufen“ und kann Termine vereinbaren.',
    canEn: 'I understand verbs like "aufschreiben" and "anrufen" and can make appointments.',
    units: ['vor1', 'gespraech'],
    grammar: ['g-trenn', 'g-dat'],
    docs: ['t-chefin'],
    dialogues: ['d-arzttermin'],
    interview: ['Motivation'],
  },
  {
    n: 4,
    title: 'Die Loyalitätserklärung',
    can: 'Ich kann die Loyalitätserklärung lesen, verstehen und mit eigenen Worten erklären.',
    canEn: 'I can read and understand the declaration of loyalty and explain it in my own words.',
    units: ['merkblatt', 'vor2'],
    grammar: ['g-perf', 'g-untrenn'],
    docs: ['erklaerung'],
    dialogues: ['d-merkblatt'],
    interview: [],
  },
  {
    n: 5,
    title: 'Demokratie und Rechtsstaat',
    can: 'Ich kann erklären, was Demokratie, Rechtsstaat und Grundgesetz bedeuten.',
    canEn: 'I can explain what democracy, the rule of law and the Basic Law mean.',
    units: ['fdgo', 'vor3'],
    grammar: ['g-modal', 'g-neben'],
    docs: ['t-unterlagen'],
    dialogues: ['d-arzt'],
    interview: ['Grundordnung'],
  },
  {
    n: 6,
    title: 'Würde und Verantwortung',
    can: 'Ich verstehe das ganze Merkblatt und kann das feierliche Bekenntnis sprechen.',
    canEn: 'I understand the whole leaflet and can speak the solemn commitment.',
    units: ['wuerde', 'loyal'],
    grammar: ['g-passiv', 'g-gen'],
    docs: ['merkblatt'],
    dialogues: ['d-bekenntnis'],
    interview: ['Geschichte & Verantwortung', 'Loyalität & Extremismus'],
  },
  {
    n: 7,
    title: 'Briefe und Small Talk',
    can: 'Ich verstehe Briefe vom Amt und kann ein lockeres Gespräch führen.',
    canEn: 'I understand letters from the office and can hold a casual conversation.',
    units: ['amtsdeutsch', 'smalltalk', 'termin'],
    grammar: ['g-rel', 'g-prap'],
    docs: ['t-test', 't-gg'],
    dialogues: ['d-nachbar', 'd-urlaub'],
    interview: [],
  },
  {
    n: 8,
    title: 'Sicher im Alltag',
    can: 'Ich kann beim Arzt, bei Problemen und bei der Arbeit klar sagen, was ich brauche.',
    canEn: 'I can say clearly what I need at the doctor, when there is a problem, and at work.',
    units: ['arzt', 'beschwerde', 'arbeit'],
    grammar: [],
    docs: ['t-feier'],
    dialogues: ['d-internet', 'd-heizung', 'd-krank', 'd-kollege'],
    interview: [],
  },
]
