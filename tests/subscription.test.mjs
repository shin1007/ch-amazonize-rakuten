/* 定期購入のある商品の判定。
 * 購入エリアの外に描かれる「通常購入／定期購入」の選択欄を移設するかどうかは、これで決まる。
 * 形は実商品ページ（2026-12-23 取得）の itemInfoSku.purchaseInfo から。
 *
 *   node --test tests/
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadAZR } from './load.mjs';

const AZR = loadAZR(['src/lib/settings.js', 'src/lib/i18n.js', 'src/lib/dom.js', 'src/lib/coupon-model.js']);
const { hasSubscriptionPurchase } = AZR.coupons;

test('定期購入のある実商品の形（基本価格・初回価格・割引率）を拾う', () => {
  assert.equal(hasSubscriptionPurchase({
    purchaseBySellType: {
      normalPurchase: { price: { minPrice: 5300 } },
      subscriptionPurchase: { firstPrice: { minPrice: 980 }, basePrice: { minPrice: 4690 }, discountRateRange: { lowest: 11, highest: 81 } }
    }
  }), true);
  assert.equal(hasSubscriptionPurchase({
    purchaseBySellType: { subscriptionPurchase: { basePrice: { minPrice: 7358 }, discountRateRange: { lowest: 20, highest: 20 } } }
  }), true);
});

test('定期購入の無い商品（キーが無い・空）は拾わない', () => {
  assert.equal(hasSubscriptionPurchase(undefined), false);
  assert.equal(hasSubscriptionPurchase({}), false);
  assert.equal(hasSubscriptionPurchase({ purchaseBySellType: { normalPurchase: {} } }), false);
  assert.equal(hasSubscriptionPurchase({ purchaseBySellType: { subscriptionPurchase: {} } }), false);
  assert.equal(hasSubscriptionPurchase({ purchaseBySellType: { subscriptionPurchase: null } }), false);
});

test('選択欄の置き場（#rakutenLimitedId_cart）を移設し、購入エリアの上に出す配線が入っている', () => {
  const js = readFileSync(new URL('../src/content/item.js', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../src/styles/item.css', import.meta.url), 'utf8');
  assert.match(js, /priceBox: \['#rakutenLimitedId_cart'\]/);
  assert.match(js, /slot\.prepend\(priceBox\)/);
  assert.match(js, /item\.subscriptionSelect/);
  assert.match(css, /\.azr-has-subscription > \.azr-buybox-price \{ display: none; \}/);
});

test('選択カードが半分幅にならないよう、表である #rakutenLimitedId_cart 自身の幅を購入エリアに合わせる', () => {
  const css = readFileSync(new URL('../src/styles/item.css', import.meta.url), 'utf8');
  assert.match(css, /\.azr-buybox-slot #rakutenLimitedId_cart \{ width: 100% !important; max-width: 100% !important; min-width: 0 !important; \}/);
  // 効かなかった子孫セレクタ（表の内側）は使わない
  assert.doesNotMatch(css, /#rakutenLimitedId_cart table/);
  // 実測構造（TABLE > TBODY > TR > container > card）を全幅にする。ハッシュ付きクラスには依存しない
  assert.match(css, /#rakutenLimitedId_cart \{ table-layout: auto !important; display: block !important; \}/);
  assert.match(css, /#rakutenLimitedId_cart > tbody > tr,\n[^{]*#rakutenLimitedId_cart > tr \{ display: block !important; width: 100% !important; \}/);
  assert.match(css, /#rakutenLimitedId_cart > tbody > tr > \* > \* \{ display: block; width: 100% !important;/);
  assert.doesNotMatch(css, /container--|card--/);
  // aroundCart など購入エリア側には波及させない（すべて #rakutenLimitedId_cart 配下に限定）
  assert.doesNotMatch(css, /^\.azr-buybox-slot > tbody/m);
  // 全体の fixed は購入エリア側のために残す
  assert.match(css, /\.azr-buybox-slot table \{ width: 100% !important; table-layout: fixed; \}/);
});
