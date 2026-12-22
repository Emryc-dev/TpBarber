import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_LABELS,
  detectDeviceLanguage,
  localizeNextDayLabel,
  localizeServiceItem,
  localizeStoreProduct,
  localizeStudioMonth,
  localizeStudioWeekday,
} from './locale';
import { SERVICES, STORE_PRODUCTS } from '../data/catalog';

test('detectDeviceLanguage defaults to French and adapts automatically to device language', () => {
  assert.equal(detectDeviceLanguage(undefined, undefined, null), 'fr');
  assert.equal(detectDeviceLanguage(['fr-CM', 'en-US'], 'fr-CM', null), 'fr');
  assert.equal(detectDeviceLanguage(['en-US', 'fr-FR'], 'en-US', null), 'en');
  assert.equal(detectDeviceLanguage(['en-GB'], 'en-GB', null), 'en');
  // Unsupported language cleanly falls back to French default
  assert.equal(detectDeviceLanguage(['es-ES', 'de-DE'], 'es-ES', null), 'fr');
  // Explicit saved user preference always wins over device language
  assert.equal(detectDeviceLanguage(['en-US'], 'en-US', 'fr'), 'fr');
  assert.equal(detectDeviceLanguage(['fr-FR'], 'fr-FR', 'en'), 'en');
});

test('localizeServiceItem and localizeStoreProduct translate catalog content into French', () => {
  const frService = localizeServiceItem(SERVICES[0], 'fr');
  const enService = localizeServiceItem(SERVICES[0], 'en');
  assert.equal(frService.name, 'Coupe Classique');
  assert.equal(enService.name, 'Classic Cut');
  assert.equal(frService.protocol.length, 3);

  const frProduct = localizeStoreProduct(STORE_PRODUCTS[0], 'fr');
  assert.equal(frProduct.name, 'Argile Coiffante Mate Architecturale');
  assert.equal(CATEGORY_LABELS.fr['Beard Care'], 'Soin Barbe');
});

test('date localization translates studio weekdays, months, and Today cleanly into French', () => {
  assert.equal(localizeStudioWeekday('Tue', 'fr'), 'Mar');
  assert.equal(localizeStudioMonth('Feb', 'fr'), 'Fév');
  assert.equal(localizeNextDayLabel('Today', 'fr'), "Aujourd'hui");
  assert.equal(localizeNextDayLabel('Thu 4', 'fr'), 'Jeu 4');
  assert.equal(localizeNextDayLabel('Today', 'en'), 'Today');
});
