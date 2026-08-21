import { DUNGEON_BIOME_IDS } from './renderEngine.js';
import { ACT_ONE_PRESET, ACT_TWO_PRESET } from './overworldMap.js';

export const ACT_IDS = Object.freeze({
  ACT_ONE: 'ACT_ONE',
  ACT_TWO: 'ACT_TWO'
});

export function getActIdForDepth(depth) {
  const resolvedDepth = Math.max(1, Math.floor(Number(depth) || 1));
  return resolvedDepth >= ACT_TWO_PRESET.startDepth
    ? ACT_IDS.ACT_TWO
    : ACT_IDS.ACT_ONE;
}

export function isDarkForestNode(node) {
  return Boolean(node && getActIdForDepth(node.depth) === ACT_IDS.ACT_TWO);
}

export function getBiomeIdForMapNode(node) {
  return isDarkForestNode(node) ? DUNGEON_BIOME_IDS.DARK_FOREST : null;
}

export function getActDescriptor(nodeOrDepth) {
  const depth = typeof nodeOrDepth === 'object' ? nodeOrDepth?.depth : nodeOrDepth;
  if (getActIdForDepth(depth) === ACT_IDS.ACT_TWO) {
    return Object.freeze({
      id: ACT_IDS.ACT_TWO,
      act: ACT_TWO_PRESET.act,
      startDepth: ACT_TWO_PRESET.startDepth,
      finalDepth: ACT_TWO_PRESET.finalDepth,
      name: 'KARANLIK ORMAN'
    });
  }
  return Object.freeze({
    id: ACT_IDS.ACT_ONE,
    act: ACT_ONE_PRESET.act,
    startDepth: 1,
    finalDepth: ACT_ONE_PRESET.finalDepth,
    name: 'KÜL ZİNDANI'
  });
}
