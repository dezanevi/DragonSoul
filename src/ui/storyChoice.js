import { cardText, cardButton } from './fantasyCard.js';
import { tr } from '../i18n/lang.js';
import { STORY_CHOICES, MAGE_FORCED_KARMA, CONTINUE, NEW_FINAL_SPELL } from '../data/storyChoices.js';
import { createMonster, addMonsterToCollection } from '../systems/MonsterSystem.js';
import { grantFinalSpell } from '../systems/MagicMasterySystem.js';

// Příběhové rozhodnutí (data/storyChoices.js): okno s replikami a volbami, které hráč musí
// odsouhlasit (Esc ho nezavře). Po volbě se ukážou repliky výsledku a tlačítko Pokračovat.
// Výsledek volby: karma, flag (flags[option.flag] = true), případně monstrum do sbírky
// a poslední kouzlo Světla / Temné magie (option.finalSpell – dokument Kouzla, úroveň 70).
// onDone(option) – po zavření okna (option = zvolená možnost).

const W = 1040;
const DEPTH = 200000; // nad HUD světa (WorldScene DEPTH.hud = 100000)

// Repliky → texty pod sebou (popis jednání kurzívou, mluvčí zlatě).
function lineTexts(scene, x, lines) {
  const out = [];
  for (const line of lines) {
    if (line.emote) out.push(cardText(scene, x, 0, tr(line.emote), { size: 20, italic: true, color: '#b9c4d0', wrap: W - 110 }));
    if (!line.text) continue;
    const text = line.who ? `${tr(line.who)}: ${tr(line.text)}` : tr(line.text);
    out.push(cardText(scene, x, 0, text, { size: 22, italic: Boolean(line.think), bold: Boolean(line.reward), color: line.reward ? '#ffd76a' : line.who ? '#f3e4bd' : '#d8cfa8', wrap: W - 110 }));
  }
  return out;
}

export function applyStoryOption(state, option) {
  state.karma = (Number(state.karma) || 0) + (option.karma ?? 0);
  state.flags ??= {};
  if (option.flag) state.flags[option.flag] = true;
  if (option.addMonster) {
    const [speciesId, level] = option.addMonster;
    const monster = createMonster(speciesId, level, { own: true });
    if (monster) addMonsterToCollection(state, monster);
  }
  return option.finalSpell ? grantFinalSpell(state, option.finalSpell) : null;
}

// Má hráč u Mága volbu? (karma pod −50 = nemá)
export const mageChoiceForced = (state) => (Number(state?.karma) || 0) < MAGE_FORCED_KARMA;

export function showStoryChoice(scene, choiceId, onDone) {
  const choice = STORY_CHOICES[choiceId];
  if (!choice || scene.storyChoiceOpen) return;
  scene.storyChoiceOpen = true;
  const cx = scene.scale.width / 2;
  const x = cx - W / 2;
  const keyboard = scene.input.keyboard;
  if (keyboard) keyboard.enabled = false;
  let layer = null;
  let keyHandler = null;
  const onKey = (event) => {
    if (!['Enter', 'Escape', '1', '2'].includes(event.key)) return;
    event.preventDefault?.(); event.stopPropagation?.();
    keyHandler?.(event.key);
  };
  window.addEventListener('keydown', onKey, true);
  const removeCapture = () => window.removeEventListener('keydown', onKey, true);
  scene.events.once('shutdown', removeCapture);

  // Jedna stránka okna: repliky + tlačítka [{ label, run, danger }].
  const page = (lines, buttons) => {
    layer?.destroy();
    const title = cardText(scene, cx, 0, tr(choice.title), { size: 30, bold: true, color: '#ffe7ae', originX: 0.5 });
    const body = lineTexts(scene, x + 56, lines);
    const bodyH = body.reduce((sum, t) => sum + t.height + 14, 0);
    const H = 56 + title.height + 22 + bodyH + 110;
    const y = Math.max(20, scene.scale.height / 2 - H / 2);
    layer = scene.add.container(0, 0).setDepth(DEPTH);
    const shade = scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, 0x02060a, 0.78).setOrigin(0).setInteractive();
    const g = scene.add.graphics();
    g.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, W, H, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, W, H, 18);
    title.setY(y + 26);
    layer.add([shade, g, title]);
    let ly = y + 26 + title.height + 22;
    for (const t of body) { layer.add(t.setY(ly)); ly += t.height + 14; }
    const bw = buttons.length > 1 ? 380 : 360;
    const gap = 40;
    const total = buttons.length * bw + (buttons.length - 1) * gap;
    buttons.forEach((b, i) => {
      const label = buttons.length > 1 ? `${tr(b.label)} (${i + 1})` : tr(b.label);
      for (const o of cardButton(scene, null, cx - total / 2 + i * (bw + gap), y + H - 88, bw, 62, label, b.run, { size: 22, danger: b.danger }).objects) layer.add(o);
    });
    keyHandler = (key) => {
      if (buttons.length === 1 && key === 'Enter') buttons[0].run();
      else if (buttons.length > 1 && (key === '1' || key === '2')) buttons[Number(key) - 1]?.run();
    };
  };

  const close = (option) => {
    keyHandler = null;
    removeCapture();
    layer?.destroy();
    scene.storyChoiceOpen = false;
    if (keyboard) scene.time.delayedCall(150, () => { keyboard.enabled = true; keyboard.resetKeys?.(); });
    onDone?.(option);
  };
  const choose = (option, lines) => {
    const spell = applyStoryOption(scene.state, option);
    scene.state.flags[`choice_${choiceId}`] = option.id; // rozhodnutí padlo (jednou za hru)
    const reward = spell ? [{ who: '', reward: true, text: tr(NEW_FINAL_SPELL, { v: tr(spell.name) }) }] : [];
    page([...lines, ...reward, ...(choice.outro ?? [])],[{ label: tr(CONTINUE), run: () => close(option) }]);
  };

  if (choiceId === 'mage_fate' && choice.forced && mageChoiceForced(scene.state)) {
    const option = choice.options.find((o) => o.id === choice.forced.option);
    page(choice.forced.lines, [{ label: tr(CONTINUE), run: () => choose(option, option.lines.slice(-1)) }]);
    return;
  }
  page(choice.intro, choice.options.map((option) => ({ label: option.label, danger: option.danger, run: () => choose(option, option.lines) })));
}
