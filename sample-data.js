/*
 * Sample lesson — used for demo mode (no API key).
 * Transcribed from Misha's existing "8 Folge. Good bye, Lenin!" PDF
 * so the prototype renders authentic, branded content out of the box.
 *
 * Schema mirrors what the tool produces when AI-generating from a vocab list:
 *   - title:       lesson identifier
 *   - quizletUrl:  optional link
 *   - vocab[]:     { de, ru }   — German term + Russian translation
 *   - exercise[]:  { prompt, answer }
 *                  prompt has one or two ___ placeholders; answer is the
 *                  expected German word(s) the student should write.
 */

const SAMPLE_LESSON = {
  title: '8 Folge. Good bye, Lenin!',
  subtitle: 'Wortschatzübung',
  quizletUrl: 'https://quizlet.com/id/1172472949/folge-8-good-bye-lenin-flash-cards/',
  vocab: [
    { de: 'erfüllen', ru: 'выполнять' },
    { de: 'einen Plan erfüllen', ru: 'выполнить план' },
    { de: 'sich einen Traum erfüllen', ru: 'исполнить свою мечту' },
    { de: 'die Erfüllung', ru: 'выполнение' },
    { de: 'übererfüllen', ru: 'перевыполнить' },
    { de: 'ehemalig', ru: 'бывший' },
    { de: 'sich blicken lassen', ru: 'попадаться на глаза, показываться' },
    { de: 'Ich habe mich lange nicht blicken lassen', ru: 'Меня давно не было видно' },
    { de: 'bescheuert', ru: 'долбанутый' },
    { de: 'jemandem etwas rechtmachen', ru: 'угодить кому-то' },
    { de: 'meckern', ru: 'жаловаться, брюзжать' },
    { de: 'erkennen / erkannte / erkannt', ru: 'узнавать, распознавать' },
    { de: 'hineinstopfen', ru: 'запихивать, заталкивать' },
    { de: 'der Kerl', ru: 'парень, мужчина' },
    { de: 'etwas mit links machen', ru: 'одной левой сделать' },
    { de: 'verlangen', ru: 'требовать' },
    { de: 'beschleunigen', ru: 'ускорять' },
    { de: 'die Hektik', ru: 'суета' },
    { de: 'die Beschaulichkeit', ru: 'созерцание' }
  ],
  exercise: [
    {
      prompt: 'Wenn ich alles gemacht habe, was geplant war, kann ich sagen: Ich habe den Plan ___.',
      answer: 'erfüllt'
    },
    {
      prompt: 'Wenn ich sogar etwas mehr gemacht habe, als geplant, sage ich: Ich habe den Plan ___.',
      answer: 'übererfüllt'
    },
    {
      prompt: 'Wenn ich rausgehe, wo andere mich sehen können (zum Beispiel auf eine Party), kann man sagen: Heute lasse ich mich auf der Party ___.',
      answer: 'blicken'
    },
    {
      prompt: 'Du kannst nicht alle Menschen glücklich machen. Du kannst es nicht jedem ___.',
      answer: 'rechtmachen'
    },
    {
      prompt: 'Ein informelles Wort für „dumm", „wahnsinnig" oder „verrückt" ist: ___.',
      answer: 'bescheuert'
    },
    {
      prompt: 'Ein Kollege, mit dem ich früher gearbeitet habe, ist mein ___ Kollege.',
      answer: 'ehemaliger'
    },
    {
      prompt: 'Wenn jemand immer unzufrieden ist und immer etwas Schlechtes findet, dann ___ er.',
      answer: 'meckert'
    },
    {
      prompt: 'Wenn eine Aufgabe sehr einfach ist, kann man sie mit ___ ___.',
      answer: 'links machen'
    },
    {
      prompt: 'Wenn der Koffer schon voll ist, ich aber trotzdem noch Sachen rein tue, dann heißt es ___.',
      answer: 'hineinstopfen'
    },
    {
      prompt: 'Wenn ich keinen Hunger habe, aber trotzdem noch einen Burger esse: Ich ___ mir einen Burger ___.',
      answer: 'stopfe … hinein'
    },
    {
      prompt: 'Wenn alle Leute Stress haben, schnell laufen und keine Zeit haben, nennt man das ___.',
      answer: 'die Hektik'
    },
    {
      prompt: 'Ein umgangssprachliches Wort für einen Mann oder einen Jungen ist: ___.',
      answer: 'der Kerl'
    },
    {
      prompt: 'Paula hat eine männliche Stimme gehört und wusste sofort, dass es ihr Vater ist. Sie hat ihn an der Stimme ___.',
      answer: 'erkannt'
    },
    {
      prompt: 'Ein anderes Wort für „fordern": Die Lehrerin ___ viel Disziplin von den Schülern.',
      answer: 'verlangt'
    },
    {
      prompt: 'Wenn man ein Auto schneller macht oder einen Prozess schneller macht, dann heißt es ___.',
      answer: 'beschleunigen'
    },
    {
      prompt: 'Wenn man ruhig etwas beobachtet oder der Natur zuschaut und sich dabei glücklich und zufrieden fühlt, heißt dieses Gefühl ___.',
      answer: 'die Beschaulichkeit'
    }
  ]
};

/* Plain-text input that produces the same lesson — used to pre-fill the editor. */
const SAMPLE_INPUT_TEXT = `8 Folge. Good bye, Lenin!
https://quizlet.com/id/1172472949/folge-8-good-bye-lenin-flash-cards/

erfüllen — выполнять
einen Plan erfüllen — выполнить план
sich einen Traum erfüllen — исполнить свою мечту
die Erfüllung — выполнение
übererfüllen — перевыполнить
ehemalig — бывший
sich blicken lassen — попадаться на глаза, показываться
Ich habe mich lange nicht blicken lassen — Меня давно не было видно
bescheuert — долбанутый
jemandem etwas rechtmachen — угодить кому-то
meckern — жаловаться, брюзжать
erkennen / erkannte / erkannt — узнавать, распознавать
hineinstopfen — запихивать, заталкивать
der Kerl — парень, мужчина
etwas mit links machen — одной левой сделать
verlangen — требовать
beschleunigen — ускорять
die Hektik — суета
die Beschaulichkeit — созерцание`;
