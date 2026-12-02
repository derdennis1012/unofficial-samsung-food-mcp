/** Offline tests for step-ingredient linking helpers. */

import './setup.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/api/index.js';
import { resolveRecipeSteps, normalizedToRawIds } from '../src/core/client.js';
import { writeStep } from '../src/api/recipes.js';
import { instructionStepSchema } from '../src/tools/util.js';

const step = (...ids) => ({ text: 's', analysis: { ingredientIds: ids } });

test('normalizedToRawIds maps normalized ids to raw ids and skips entries without rawId', () => {
  const m = normalizedToRawIds([{ id: 'a:0:0', rawId: '0' }, { id: 'b:1:0' }, { id: 'c:2:0', rawId: '' }, null]);
  assert.deepEqual([...m], [['a:0:0', '0']]);
  assert.equal(normalizedToRawIds(undefined).size, 0);
});

test('writeStep drops normalized ids without a rawId mapping', () => {
  const map = new Map([['a:0:0', '0']]);
  assert.deepEqual(writeStep(step('a:0:0', 'x:1:0'), map).rawIngredientIds, ['0']);
  assert.equal(writeStep(step('x:1:0'), map).rawIngredientIds, undefined);
});

test('writeStep without any mapping keeps only ids that do not look normalized', () => {
  assert.deepEqual(writeStep(step('7', 'x:1:0'), new Map()).rawIngredientIds, ['7']);
  assert.deepEqual(writeStep(step('7'), undefined).rawIngredientIds, ['7']);
});

test('resolveRecipeSteps assigns ids that do not collide with existing ones', () => {
  const r = resolveRecipeSteps([{ text: 'a', ingredientIndexes: [1] }], [{ id: '1', text: 'x' }, { text: 'y' }]);
  assert.equal(r.ingredients[1].id, '0');
  assert.deepEqual(r.instructions, [{ text: 'a', rawIngredientIds: ['0'] }]);
  const r2 = resolveRecipeSteps([{ text: 'a', ingredientIndexes: [2] }], [{ id: '0', text: 'x' }, { id: '1', text: 'z' }, { text: 'y' }]);
  assert.equal(r2.ingredients[2].id, '2');
});

test('instructionStepSchema accepts empty link arrays', () => {
  const schema = instructionStepSchema();
  assert.ok(schema.safeParse({ text: 'Stir', ingredients: [], ingredientIndexes: [] }).success);
  assert.ok(schema.safeParse({ text: 'Stir', ingredientIndexes: [0] }).success);
  const r = resolveRecipeSteps([{ text: 'Stir', ingredients: [], ingredientIndexes: [] }], ['a']);
  assert.deepEqual(r.instructions, [{ text: 'Stir' }]);
});
