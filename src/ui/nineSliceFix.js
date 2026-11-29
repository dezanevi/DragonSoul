import Phaser from 'phaser';

// Oprava chyby Phaseru 3.90 (NineSliceWebGLRenderer): když v dávce zbývá míň vrcholů, než
// má 9-slice díl (54), renderer dávku odešle uprostřed trojúhelníku. Zbytek vrcholů se pak
// skládá posunutě a většina panelu zmizí (vidět zůstane jen horní okraj). Záleží na tom,
// kolik se toho v snímku nakreslilo předtím – např. okno Těžby nad světem s plnou lištou
// party. Díl se proto vejde celý: když nestačí místo, dávka se odešle předem.
const proto = Phaser.GameObjects.NineSlice?.prototype;
if (proto?.renderWebGL && !proto.renderWebGL.__wholeBatch) {
  const original = proto.renderWebGL;
  const patched = function (renderer, src, camera, parentMatrix) {
    const total = src.vertices?.length ?? 0;
    if (total) {
      const pipeline = renderer.pipelines.set(src.pipeline, src);
      if (pipeline?.vertexAvailable && pipeline.vertexAvailable() < total) pipeline.flush();
    }
    return original.call(this, renderer, src, camera, parentMatrix);
  };
  patched.__wholeBatch = true;
  proto.renderWebGL = patched;
}
