// Reakce postav na nízkou (skrytou) karmu. Od karmy −25 a níž postava v interiéru na začátku
// rozhovoru jednou za návštěvu utrousí poznámku (InteriorScene.showDialog). Čím nižší karma,
// tím ostřejší repliky. Texty: t(česky, anglicky) – angličtina jde do EN_KARMA_REMARKS (i18n/en.js).

const EN = {};
export const EN_KARMA_REMARKS = EN;
const t = (cz, en) => { EN[cz] = en; return cz; };
const r = (emoteCz, emoteEn, cz, en) => ({ emote: t(emoteCz, emoteEn), text: t(cz, en) });

export const KARMA_REMARK_FROM = -25;

// Okno po Mágově varování (ui/karmaNotice.js) – hráč ho musí potvrdit.
export const KARMA_NOTICE = {
  title: t('Světlo a stín v tvé duši', 'Light and Shadow in Your Soul'),
  lines: [
    t('Probudilo se v tobě světlo i temná magie. Každé kouzlo světla tvou duši posílí, každé temné kouzlo ti z ní vezme kousek.',
      'Both light and dark magic have awakened in you. Every light spell strengthens your soul; every dark spell takes a piece of it.'),
    t('Lidé ve světě tvou duši vidí. Čím je temnější, tím víc ti obchodníci účtují, tím hůř se s nimi smlouvá a tím nedůvěřivěji se k tobě postavy chovají.',
      'People in the world can see your soul. The darker it is, the more merchants charge you, the harder it is to bargain, and the more warily people treat you.'),
    t('Pozor: s příliš temnou duší některá rozhodnutí v příběhu nepůjde učinit. Tma rozhodne za tebe.',
      'Beware: with too dark a soul, some story decisions will not be yours to make. The darkness will decide for you.')
  ],
  button: t('Rozumím (Enter)', 'I understand (Enter)')
};

// [od karmy, repliky] – použije se první skupina, jejíž hranici hráč dosáhl.
const TIERS = [
  [-100, [
    r('Postava o krok ustoupí a sáhne po něčem těžkém.', 'They step back and reach for something heavy.',
      'Tma z tebe přímo čiší. Vezmi si, co chceš, a už se nevracej.', 'Darkness pours off you. Take what you want and never come back.'),
    r('Postava se ti nepodívá do očí.', 'They won’t meet your eyes.',
      'Děti utekly, když jsi vešel. Teď už chápu proč.', 'The children ran when you walked in. Now I see why.'),
    r('Postavě se třesou ruce.', 'Their hands are shaking.',
      'Nevím, co jsi zač, ale člověk už to není. Rychle, prosím.', 'I don’t know what you are, but it isn’t human any more. Quickly, please.'),
    r('Postava zašeptá modlitbu.', 'They whisper a prayer.',
      'Ať tě světlo ještě najde… pokud vůbec může.', 'May the light still find you… if it even can.')
  ]],
  [-60, [
    r('Postava se zamračí a zkříží ruce.', 'They frown and cross their arms.',
      'Roste v tobě tma. Rychle si vyber, co chceš, a odejdi.', 'Darkness is growing in you. Choose what you want quickly and leave.'),
    r('Postava si tě měří chladným pohledem.', 'They size you up with a cold stare.',
      'Lidi o tobě mluví. A nic dobrého.', 'People are talking about you. Nothing good.'),
    r('Postava stáhne ruku z pultu.', 'They pull their hand back from the counter.',
      'Ve tvých očích je něco, co jsem viděl jen u stoupenců.', 'There’s something in your eyes I’ve only seen in the followers.'),
    r('Postava ztiší hlas.', 'They lower their voice.',
      'Za tebou se táhne chlad. Cítím ho až sem.', 'A chill follows you around. I can feel it from here.')
  ]],
  [KARMA_REMARK_FROM, [
    r('Postava si tě nedůvěřivě prohlíží.', 'They eye you warily.',
      'Něco se v tobě změnilo. Nelíbíš se mi.', 'Something about you has changed. I don’t like it.'),
    r('Postava zaváhá, než promluví.', 'They hesitate before speaking.',
      'Dřív ses usmíval. Co se ti stalo?', 'You used to smile. What happened to you?'),
    r('Postava o kousek ustoupí.', 'They take a small step back.',
      'Máš nějaký tvrdý pohled. Doufám, že jen špatně spíš.', 'You have a hard look about you. I hope you’re just sleeping badly.'),
    r('Postava se zachvěje, jako by táhlo od dveří.', 'They shiver as if there were a draught from the door.',
      'Zvláštní… s tebou sem vešel chlad.', 'Strange… a chill came in with you.')
  ]]
];

// Poznámka pro danou karmu (null = karma je v pořádku). pick = 0…1 (náhoda).
export function karmaRemark(state, pick = Math.random()) {
  const karma = Number(state?.karma) || 0;
  if (karma > KARMA_REMARK_FROM) return null;
  const lines = TIERS.find(([from]) => karma <= from)?.[1];
  return lines ? lines[Math.floor(pick * lines.length) % lines.length] : null;
}
