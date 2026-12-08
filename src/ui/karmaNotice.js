import { cardText, cardButton } from './fantasyCard.js';
import { tr } from '../i18n/lang.js';
import { getQuestStatus, QUEST_STATUS } from '../systems/QuestSystem.js';
import { KARMA_NOTICE } from '../data/karmaRemarks.js';

// Upozornění na karmu: po Mágově varování (úkol Slova umírajícího – světlo i temná magie jsou už
// odemčené) vyskočí okno, které hráč musí potvrdit. Jednou za hru (flag karmaNoticeConfirmed).
// Starší uložené hry s hotovým úkolem ho dostanou po návratu do světa (WorldScene.showPendingMessage).
export const karmaNoticeDue = (state) => !state?.flags?.karmaNoticeConfirmed
  && getQuestStatus(state, 'greenvale_mage_history') === QUEST_STATUS.done;

export function showKarmaNotice(scene, onDone) {
  if (scene.karmaNoticeOpen) return;
  const W = 820;
  const cx = scene.scale.width / 2;
  const x = cx - W / 2;
  const title = cardText(scene, cx, 0, tr(KARMA_NOTICE.title), { size: 30, bold: true, color: '#ffe7ae', originX: 0.5, wrap: W - 80 });
  const body = KARMA_NOTICE.lines.map((line, i) => cardText(scene, x + 48, 0, tr(line), {
    size: 21, color: i === KARMA_NOTICE.lines.length - 1 ? '#ff9a8a' : '#e8dcc0', bold: i === KARMA_NOTICE.lines.length - 1, wrap: W - 96
  }));
  const bodyH = body.reduce((sum, t) => sum + t.height + 14, 0);
  const H = 56 + title.height + bodyH + 120;
  const y = scene.scale.height / 2 - H / 2;
  const layer = scene.add.container(0, 0).setDepth(200000); // nad HUD světa (DEPTH.hud = 100000)
  const shade = scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, 0x02060a, 0.7).setOrigin(0).setInteractive();
  const g = scene.add.graphics();
  g.fillStyle(0x0d1d33, 0.98).fillRoundedRect(x, y, W, H, 18).lineStyle(4, 0xd6a23a, 1).strokeRoundedRect(x, y, W, H, 18);
  title.setY(y + 26);
  layer.add([shade, g, title]);
  let ly = y + 26 + title.height + 22;
  for (const t of body) { layer.add(t.setY(ly)); ly += t.height + 14; }

  scene.karmaNoticeOpen = true;
  const keyboard = scene.input.keyboard;
  if (keyboard) keyboard.enabled = false;
  let closed = false;
  const confirm = () => {
    if (closed) return;
    closed = true;
    scene.state.flags ??= {};
    scene.state.flags.karmaNoticeConfirmed = true;
    layer.destroy();
    onDone?.();
  };
  // Jen potvrzení – Esc okno nezavře, hráč ho musí odsouhlasit.
  const onKey = (event) => {
    if (event.key !== 'Enter' && event.key !== 'Escape') return;
    event.preventDefault?.(); event.stopPropagation?.();
    if (event.key === 'Enter') confirm();
  };
  window.addEventListener('keydown', onKey, true);
  const removeCapture = () => window.removeEventListener('keydown', onKey, true);
  scene.events.once('shutdown', removeCapture);
  layer.once('destroy', () => {
    removeCapture();
    scene.karmaNoticeOpen = false;
    if (keyboard) scene.time.delayedCall(150, () => { keyboard.enabled = true; keyboard.resetKeys?.(); });
  });
  const bw = 360;
  for (const o of cardButton(scene, null, cx - bw / 2, y + H - 88, bw, 62, tr(KARMA_NOTICE.button), confirm, { size: 22 }).objects) layer.add(o);
}
