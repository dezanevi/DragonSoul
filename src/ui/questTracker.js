import { cardText } from './fantasyCard.js';
import { tr } from '../i18n/lang.js';
import { roundBox } from './craftLook.js';
import { GAME_WIDTH } from '../config.js';
import { TAB_STRIP } from './cardTabBar.js';
import { QUESTS, trackedQuest, questStep, questProgress, getQuestStatus, QUEST_STATUS, isMainQuest } from '../systems/QuestSystem.js';
import { trackedOrders } from '../systems/DiplomacySystem.js';
import { trackedHunt } from '../systems/HuntingSystem.js';
import { getItem } from '../data/items.js';

// Sledovaný úkol v HUD (svět): vpravo nahoře pod lištou karet – název, co teď dělat a postup
// (ukazatel „2 / 3“). Klik otevře kartu Úkoly. Pod ním (nebo sám, když se úkol nesleduje) panel
// Objednávky obchodu: každá přijatá objednávka vlastního obchodu – zboží, kolik máš (sklad obchodu
// + inventář) a zbývající dny. Je tam, dokud je nějaká objednávka aktivní. Nad objednávkami je
// denní lovecký úkol Lovce (druh, min. úroveň, postup; platí do půlnoci). Bez všeho se schová.
// Překresluje se jen při změně (refresh se volá s HUD party).

const W = 430;
const X = GAME_WIDTH - W - 20;
const Y = TAB_STRIP.y + TAB_STRIP.h + 14;

export function createQuestTracker(scene, state, { depth = 1000, onClick = null } = {}) {
  const container = scene.add.container(0, 0).setDepth(depth).setScrollFactor(0);
  let last = null;
  let hidden = false;

  const dayWord = (n) => (n === 1 ? tr('zbývá 1 den') : n >= 2 && n <= 4 ? tr('zbývají {n} dny', { n }) : tr('zbývá {n} dní', { n }));

  // Panel objednávek od výšky top. Vrací spodní okraj.
  const drawOrders = (orders, top, hunt = null) => {
    const rows = [];
    let h = 34;
    if (hunt) {
      const { quest, name: species, ready } = hunt;
      const name = cardText(scene, X + 16, top + h, `${tr(species)} (${tr('úr. {level}+', { level: quest.minLevel })}) ${Math.min(quest.progress, quest.qty)} / ${quest.qty}`,
        { size: 18, bold: true, color: ready ? '#7fd67a' : '#ffe7ae', wrap: W - 32 });
      h += name.height + 2;
      const info = cardText(scene, X + 16, top + h, `${tr('Lovec')} · ${ready ? tr('připraveno k odevzdání') : tr('platí do půlnoci')}`,
        { size: 16, color: '#cfe2f5', wrap: W - 32 });
      h += info.height + 8;
      rows.push(name, info);
    }
    for (const { order, have, daysLeft } of orders) {
      const ready = have >= order.qty;
      const name = cardText(scene, X + 16, top + h, `${tr(getItem(order.itemId)?.name ?? order.itemId)} ${Math.min(have, order.qty)} / ${order.qty}`,
        { size: 18, bold: true, color: ready ? '#7fd67a' : '#ffe7ae', wrap: W - 32 });
      h += name.height + 2;
      const info = cardText(scene, X + 16, top + h, `${tr(order.customer)} · ${dayWord(daysLeft)}${ready ? ` · ${tr('připraveno k odevzdání')}` : ''}`,
        { size: 16, color: daysLeft <= 1 && !ready ? '#ff9a8a' : '#cfe2f5', wrap: W - 32 });
      h += info.height + 8;
      rows.push(name, info);
    }
    h += 4;
    const g = scene.add.graphics();
    roundBox(g, X, top, W, h, 0x08111d, 0.72, 0x8a6a30, 0.9, 2, 12);
    container.add(g);
    const header = hunt && orders.length ? 'Lovecký úkol a objednávky' : hunt ? 'Denní lovecký úkol' : 'Objednávky obchodu';
    container.add(cardText(scene, X + 16, top + 16, header, { size: 15, bold: true, color: '#cdbb8a', originY: 0.5 }));
    container.add(rows);
    return top + h;
  };

  const draw = (questId, orders, hunt) => {
    container.removeAll(true);
    if (!questId) { drawOrders(orders, Y, hunt); return; }
    const quest = QUESTS[questId];
    const ready = getQuestStatus(state, questId) === QUEST_STATUS.ready;
    const progress = questProgress(state, questId);
    const main = isMainQuest(questId);
    const title = cardText(scene, X + 16, Y + 34, tr(quest.title), { size: 21, bold: true, color: main ? '#ffb44a' : '#ffe7ae', wrap: W - 32 });
    // Počet („: 2/3.“, „: mistrovství 12/40 XP do 2. úrovně.“) ukazuje ukazatel – z textu kroku pryč.
    const stepText = progress ? questStep(state, questId).replace(/:\s*[^:]*?\d+\s*\/\s*\d+.*$/, '.') : questStep(state, questId);
    const step = cardText(scene, X + 16, Y + 40 + title.height, stepText, { size: 17, color: ready ? '#7fd67a' : '#cfe2f5', wrap: W - 32, lineSpacing: 2 });
    let h = 50 + title.height + step.height;
    const barY = Y + h;
    if (progress) h += 34;
    h += 12;

    const g = scene.add.graphics();
    // Hlavní příběh: zlatý rámeček a nadpis, vedlejší úkol: tlumený rámeček.
    roundBox(g, X, Y, W, h, 0x08111d, 0.72, main ? 0xffb44a : 0x8a6a30, 0.9, main ? 3 : 2, 12);
    container.add(g);
    container.add(cardText(scene, X + 16, Y + 16, main ? 'Hlavní příběh' : 'Vedlejší úkol', { size: 15, bold: true, color: main ? '#ffb44a' : '#cdbb8a', originY: 0.5 }));
    container.add([title, step]);
    if (progress) {
      const bw = W - 32;
      const bar = scene.add.graphics();
      bar.fillStyle(0x05080c, 0.95).fillRoundedRect(X + 16, barY, bw, 24, 7);
      if (progress.ratio > 0) bar.fillStyle(ready ? 0x2f9b45 : 0xd99a22, 1).fillRoundedRect(X + 16, barY, Math.max(14, bw * Math.min(1, progress.ratio)), 24, 7);
      bar.lineStyle(1.5, 0x8a6a30, 0.9).strokeRoundedRect(X + 16, barY, bw, 24, 7);
      container.add(bar);
      container.add(cardText(scene, X + 16 + bw / 2, barY + 12, progress.text, { size: 16, bold: true, color: '#ffffff', originX: 0.5, originY: 0.5, strokeThickness: 4 }));
    }
    if (onClick) {
      const glow = scene.add.graphics().setVisible(false);
      roundBox(glow, X, Y, W, h, 0xffffff, 0.06, 0xffd76a, 1, 2.5, 12);
      const zone = scene.add.zone(X, Y, W, h).setOrigin(0).setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => glow.setVisible(true));
      zone.on('pointerout', () => glow.setVisible(false));
      zone.on('pointerdown', (pointer, lx, ly, event) => { event?.stopPropagation?.(); onClick(questId); });
      container.add([glow, zone]);
    }
    if (orders.length || hunt) drawOrders(orders, Y + h + 10, hunt);
  };

  const refresh = (force = false) => {
    let questId = trackedQuest(state);
    const quest = questId ? QUESTS[questId] : null;
    const status = quest ? getQuestStatus(state, questId) : null;
    if (!quest || status === QUEST_STATUS.done) questId = null;
    const orders = trackedOrders(state);
    const hunt = trackedHunt(state);
    if (!questId && !orders.length && !hunt) {
      if (last !== '') { container.removeAll(true); last = ''; }
      container.setVisible(false);
      return;
    }
    container.setVisible(!hidden);
    const questSig = questId ? `${questId}|${status}|${questStep(state, questId)}|${questProgress(state, questId)?.text ?? ''}` : '-';
    const huntSig = hunt ? `${hunt.quest.day}:${hunt.quest.species}:${hunt.quest.progress}/${hunt.quest.qty}` : '-';
    const sig = `${questSig}#${huntSig}#${orders.map((o) => `${o.order.id}:${o.have}:${o.daysLeft}`).join(',')}`;
    if (!force && sig === last) return;
    last = sig;
    draw(questId, orders, hunt);
  };

  refresh(true);
  return {
    container,
    refresh,
    setVisible: (v) => { hidden = !v; container.setVisible(v && last !== ''); }
  };
}
