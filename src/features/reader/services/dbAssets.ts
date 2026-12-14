// Written by scripts/pack-native.mjs. One SQLite file per sefer (and common.db), bundled in the native apps.
export const dbAssets: Record<string, { asset: number; version: string }> = {
  'common': { asset: require('../../../../assets/content/common.db'), version: '431731519f07' },
  'oc': { asset: require('../../../../assets/content/oc.db'), version: 'efe498706bd7' },
  'yd': { asset: require('../../../../assets/content/yd.db'), version: '747d8ba897f4' },
  'eh': { asset: require('../../../../assets/content/eh.db'), version: '9a5102225eb0' },
  'cm': { asset: require('../../../../assets/content/cm.db'), version: '568909159aa8' },
  'mb': { asset: require('../../../../assets/content/mb.db'), version: 'dc4024125936' },
  'kitzur': { asset: require('../../../../assets/content/kitzur.db'), version: '065159eb7062' },
  'ahs-oc': { asset: require('../../../../assets/content/ahs-oc.db'), version: 'e9292faa6ffc' },
  'ahs-yd': { asset: require('../../../../assets/content/ahs-yd.db'), version: '6002fdae9a5f' },
  'ahs-eh': { asset: require('../../../../assets/content/ahs-eh.db'), version: '3f5fe5d6146a' },
  'ahs-cm': { asset: require('../../../../assets/content/ahs-cm.db'), version: '8ec8a7ae9be6' },
}
