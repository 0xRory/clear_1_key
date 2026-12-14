/**
 * 外部連結集中管理。
 * 目前沒有經過核對的單品網址，因此一律使用「蝦皮台灣搜尋結果頁」，
 * 只在使用者點擊時另開分頁，不顯示價格、庫存或分潤。
 */
export const SHOPEE_SEARCH_BASE = 'https://shopee.tw/search?keyword='

export function shopeeSearchUrl(keyword: string): string {
  return SHOPEE_SEARCH_BASE + encodeURIComponent(keyword)
}

export const SUPPLY_LINKS = {
  fileStand: shopeeSearchUrl('直立文件架'),
  velcroTie: shopeeSearchUrl('魔鬼氈束帶'),
} as const
