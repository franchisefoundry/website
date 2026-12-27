// UK cost figures for the Explore franchising guides (/franchises/<slug>/).
//
// Every figure here comes from a page anyone can open, with the date it was last checked. The guides
// never show a brand's name or one brand's numbers: build-v2.mjs works out the lowest and highest
// from the brands below, and only shows a range when at least two brands publish that figure.
// So to change a range, change a source. The sector-data agent rechecks these every month.
//
// Money is in £ thousands. These are what brands publish, usually their own unaudited estimates.
// They don't all count the same things (VAT, working capital, a van), and the pages say so.
//
//   sectors   the cuisine guides this brand counts towards
//   total     [lowest, highest] total investment. from: true when the brand says "from" or "starts at"
//   formats   the same, by format. The names must match the format names in sectors.mjs
//   ways      the same, for the "how you'd run it" guides: mobile, kiosks, delivery-only
//   fee       [lowest, highest] one-off franchise fee, before VAT
//   royalty   ongoing fee as a % of sales. marketing: the marketing levy on top
//   checked   the day someone last opened the url and saw these figures

export const SOURCES = [
  // Coffee
  { brand: 'Really Awesome Coffee', sectors: ['coffee'], url: 'https://www.franchiseinfo.co.uk/franchise/really-awesome-coffee/', checked: '2026-12-27',
    fee: [22.95, 22.95], formats: { 'Mobile van': [22.95, 22.95] }, ways: { mobile: [22.95, 22.95] }, note: 'Full package, plus VAT. £87 a week management fee, not a percentage.' },
  { brand: 'Coffee Blue', sectors: ['coffee'], url: 'https://franchise-insight.co.uk/franchise/coffee-blue-franchise/', checked: '2026-12-27',
    fee: [18.95, 18.95], formats: { 'Mobile van': [18.95, 18.95] }, ways: { mobile: [18.95, 18.95] }, note: 'Plus VAT. Page dated September 2025.' },
  { brand: 'Cafe2U', sectors: ['coffee'], url: 'https://www.start-franchising.com/en/franchise/cafe2u/', checked: '2026-12-27',
    fee: [20.95, 20.95], formats: { 'Mobile van': [20.95, 20.95] }, ways: { mobile: [20.95, 20.95] }, note: 'Plus VAT. The van is extra, bought or on finance.' },
  { brand: 'Triple Two Coffee', sectors: ['coffee'], url: 'https://www.what-franchise.com/franchise-opportunities/coffee-franchises/triple-two-coffee', checked: '2026-12-27',
    total: [105, 331.5], fee: [12.5, 17.5], royalty: [8, 8], formats: { Kiosk: [105, 105], 'High-street café': [120, 331.5] }, ways: { kiosks: [105, 105] }, note: 'Royalty includes marketing.' },
  { brand: "Puccino's", sectors: ['coffee'], url: 'https://franchise-express.co.uk/franchise/puccinos-coffee-franchise/', checked: '2026-12-27',
    total: [150, 150], fee: [15, 15], royalty: [8, 8], marketing: 2, formats: { Kiosk: [150, 150] }, ways: { kiosks: [150, 150] } },
  { brand: 'Esquires Coffee', sectors: ['coffee'], url: 'https://www.start-franchising.com/en/franchise/esquires-coffee/', checked: '2026-12-27',
    total: [270, 300], fee: [19.5, 19.5], royalty: [6, 6], marketing: 2, formats: { 'High-street café': [270, 300] }, note: 'Total also on esquirescoffee.co.uk.' },
  { brand: 'Muffin Break', sectors: ['coffee', 'bakery'], url: 'https://franchise-express.co.uk/franchise/muffin-break-franchise/', checked: '2026-12-27',
    total: [150, 300], fee: [20, 25], royalty: [6, 6], marketing: 2.5, formats: { Kiosk: [150, 180], 'High-street café': [250, 300], 'Kiosk or concession': [150, 180], 'Bakery café': [250, 300] }, ways: { kiosks: [150, 180] },
    note: 'Royalty and marketing from what-franchise.com/franchise-opportunities/coffee-franchises/muffin-break.' },

  // Bubble tea, juice and smoothies
  { brand: 'CUPP', sectors: ['drinks'], url: 'https://what-franchise.com/franchise-opportunities/food-beverage-franchises/cupp', checked: '2026-12-27',
    total: [60, 300], fee: [15, 15], royalty: [5, 5], marketing: 1 },
  { brand: 'Bubbleology', sectors: ['drinks'], url: 'https://www.what-franchise.com/franchise-opportunities/fast-food-franchises/bubbleology', checked: '2026-12-27',
    fee: [23, 23], royalty: [5, 5], marketing: 1 },
  { brand: 'Chatime', sectors: ['drinks'], url: 'https://www.what-franchise.com/the-uks-best-bubble-tea-franchise-options-for-investment', checked: '2026-12-27',
    total: [160, 365], fee: [38, 38] },
  { brand: 'Shakeaway', sectors: ['drinks'], url: 'https://www.pointfranchise.co.uk/franchise/shakeaway', checked: '2026-12-27',
    total: [100, 100], from: true, fee: [25, 25], royalty: [9, 9], note: 'Royalty includes marketing.' },

  // Sandwiches
  { brand: 'Subway', sectors: ['sandwiches'], url: 'https://subwayfranchising.com/gb/faqs/', checked: '2026-12-27',
    total: [180, 180], from: true, fee: [15, 15], royalty: [8, 8], marketing: 4.5 },
  { brand: 'Baguette Express', sectors: ['sandwiches'], url: 'https://www.pointfranchise.co.uk/franchise/baguette-express', checked: '2026-12-27',
    total: [55, 100], royalty: [7, 7] },

  // Quick service
  { brand: 'Chicken Cottage', sectors: ['quick-service'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/chicken-cottage', checked: '2026-12-27',
    total: [150, 150], fee: [15, 15], royalty: [4, 4], marketing: 2 },
  { brand: 'Zambrero', sectors: ['quick-service'], url: 'https://www.start-franchising.com/en/franchise/zambrero/', checked: '2026-12-27',
    total: [200, 200], fee: [20, 20] },
  { brand: 'Eatphoria', sectors: ['quick-service'], url: 'https://eatphoriafranchise.co.uk/multi-unit-franchise-opportunity/', checked: '2026-12-27',
    total: [150, 300], from: true, fee: [15, 25], royalty: [5, 5], marketing: 2 },
  { brand: 'Plan Burrito', sectors: ['quick-service'], url: 'https://www.pointfranchise.co.uk/franchise/plan-burrito', checked: '2026-12-27',
    total: [40, 40], from: true, fee: [19.995, 19.995], note: 'The low end is likely the kiosk or trailer.' },

  // Bakery
  { brand: "Auntie Anne's", sectors: ['bakery'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/auntie-annes', checked: '2026-12-27',
    total: [130, 200], fee: [18, 18], formats: { 'Kiosk or concession': [130, 200] }, ways: { kiosks: [130, 200] }, note: 'start-franchising.com says £115k to £180k.' },
  { brand: 'Cake Box', sectors: ['bakery'], url: 'https://www.pointfranchise.co.uk/franchise/cake-box', checked: '2026-12-27',
    total: [159.995, 159.995], from: true, fee: [25, 25], royalty: [1.5, 1.5] },
  { brand: 'Paris Baguette', sectors: ['bakery'], url: 'https://lexpress-franchise.com/en/franchise/paris-baguette/', checked: '2026-12-27',
    total: [450, 450], from: true, fee: [50, 50], royalty: [5, 5], formats: { 'Bakery café': [450, 450] }, note: 'Royalty from what-franchise.com/franchise-opportunities/bakery-franchises.' },

  // Pizza
  { brand: 'Papa Johns', sectors: ['pizza'], url: 'https://www.start-franchising.com/en/franchise/papa-johns-uk/', checked: '2026-12-27',
    total: [185, 225], fee: [18.5, 18.5], royalty: [5, 5], marketing: 4, formats: { 'Delivery and collection': [185, 225] } },
  { brand: 'Fireaway', sectors: ['pizza'], url: 'https://lexpress-franchise.com/en/franchise/fireaway/', checked: '2026-12-27',
    total: [200, 200], from: true, formats: { 'Delivery and collection': [200, 200] }, note: 'Set monthly fee, no percentage.' },
  { brand: 'The Fat Pizza', sectors: ['pizza'], url: 'https://www.what-franchise.com/franchise-opportunities/fast-food-franchises/the-fat-pizza', checked: '2026-12-27',
    total: [70, 70], fee: [12, 12] },
  { brand: 'Basilico', sectors: ['pizza'], url: 'https://www.what-franchise.com/franchise-opportunities/fast-food-franchises/basilico', checked: '2026-12-27',
    total: [30, 50], fee: [15, 15], ways: { 'delivery-only': [30, 50] }, note: 'Low because it mostly converts existing takeaways and kitchens. Flat royalty, amount not published.' },

  // Asian food
  { brand: 'You Me Sushi', sectors: ['asian-food'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/you-me-sushi', checked: '2026-12-27',
    total: [140, 190], fee: [15, 15], royalty: [5, 5], note: 'Plus VAT.' },
  { brand: 'Wok to Walk', sectors: ['asian-food'], url: 'https://www.pointfranchise.co.uk/franchise/wok-to-walk', checked: '2026-12-27',
    total: [256, 256], from: true, fee: [25, 25], royalty: [6, 6], marketing: 2 },
  { brand: 'Chop & Wok', sectors: ['asian-food'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/chop-wok', checked: '2026-12-27',
    total: [130, 130], fee: [15, 15], royalty: [7, 7], note: '3% for an introductory period, then 7%. Includes marketing.' },

  // Desserts
  { brand: 'Heavenly Desserts', sectors: ['desserts'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/heavenly-desserts', checked: '2026-12-27',
    total: [99, 265], from: true, fee: [17.5, 17.5], royalty: [5, 5], marketing: 2, formats: { 'Kiosk or concession': [99, 99], 'Dessert parlour': [149, 265] }, ways: { kiosks: [99, 99] } },
  { brand: "Kaspa's", sectors: ['desserts'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/kaspas-desserts', checked: '2026-12-27',
    total: [100, 360], from: true, fee: [15, 15], royalty: [6, 6], formats: { 'Kiosk or concession': [100, 100], 'Dessert parlour': [250, 360] }, ways: { kiosks: [100, 100] }, note: 'The page also gives a £10k fee in its text. £15k is the summary figure.' },
  { brand: 'Creams', sectors: ['desserts'], url: 'https://creamsfranchising.com/faqs', checked: '2026-12-27',
    fee: [25, 25], royalty: [5, 5], marketing: 2, note: 'Says an average new store creates 16 jobs.' },
  { brand: 'Yolé', sectors: ['desserts'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/yole', checked: '2026-12-27',
    total: [200, 200], fee: [20, 20] },
  { brand: 'The Incredible Ice Cream Company', sectors: ['desserts'], url: 'https://www.pointfranchise.co.uk/franchise/the-incredible-ice-cream-company', checked: '2026-12-27',
    formats: { 'Mobile or events': [35, 35] }, ways: { mobile: [35, 35] }, from: true, note: '£600 a month, not a percentage. Fee left out: the page contradicts itself.' },
  { brand: 'Simply Ice Cream', sectors: ['desserts'], url: 'https://www.what-franchise.com/franchise-opportunities/food-franchises/simply-ice-cream', checked: '2026-12-27',
    formats: { 'Mobile or events': [26, 26] }, ways: { mobile: [26, 26] }, note: 'Sells at markets, festivals and food fairs.' },

  // Healthy food
  { brand: 'OakBerry', sectors: ['healthy-food'], url: 'https://uk.oakberryfranchise.com/', checked: '2026-12-27',
    total: [180, 200], fee: [20, 25], royalty: [6, 6], marketing: 2 },
  { brand: 'The Açaí Spot', sectors: ['healthy-food'], url: 'https://www.pointfranchise.co.uk/franchise/the-acai-spot', checked: '2026-12-27',
    total: [215, 215], from: true, fee: [16, 16], royalty: [6, 6], marketing: 2 },

  // Delivery-only
  { brand: "Dish'd", sectors: [], url: 'https://www.start-franchising.com/en/franchise/dish-d/', checked: '2026-12-27',
    ways: { 'delivery-only': [19, 19] }, note: 'Added to a kitchen you already run.' },
]

// Extra lines about a range, shown next to it. Each needs its own source.
export const RANGE_NOTES = {
  coffee: { text: 'That’s for a kiosk or café. Van packages are about {Mobile van}, and the van itself can be extra.', url: 'the van entries above', checked: '2026-12-27' },
  'quick-service': { text: 'Some global names cost far more: one guide puts an existing restaurant at £900k to £1.5m.', url: 'https://lexpress-franchise.com/en/articles/mcdonalds-franchise-uk/', checked: '2026-12-27' },
  pizza: { text: 'The low end is converting a takeaway or kitchen that’s already there. Some brands charge a flat monthly fee instead of a percentage.', url: 'the Basilico and Fireaway entries above', checked: '2026-12-27' },
  desserts: { text: 'That’s for a kiosk or parlour. Mobile and events formats are about {Mobile or events}.', url: 'the mobile entries above', checked: '2026-12-27' },
  mobile: { text: 'With coffee, that can be the franchise package only, with the van extra.', url: 'https://www.start-franchising.com/en/franchise/cafe2u/', checked: '2026-12-27' },
  'delivery-only': { text: 'That’s for adding a brand to, or converting, a kitchen that’s already there. Fitting one out from empty costs more.', url: 'https://menuthere.com/en-gb/guides/dark-kitchen-uk', checked: '2026-12-27' },
}

// Rules and rates quoted in the copy in sectors.mjs. If one changes, change the copy too.
export const FACTS = [
  { fact: 'Food businesses must register with the council at least 28 days before trading', url: 'https://register.food.gov.uk/', checked: '2026-12-27', used: ['mobile'] },
  { fact: 'Selling hot food or drink between 11pm and 5am needs a licence in England and Wales', url: 'https://www.arun.gov.uk/late-night-refreshment', checked: '2026-12-27', used: ['pizza', 'desserts'] },
  { fact: 'Uber Eats and Just Eat list 30% commission when they deliver, 13% to 14% when the restaurant does', url: 'https://menuthere.com/en-gb/uk-delivery-app-commission-index', checked: '2026-12-27', used: ['quick-service', 'delivery-only'] },
  { fact: 'Ice cream sales are seasonal and depend on the weather', url: 'https://www.ncass.org.uk/resources/how-to-start-a-catering-business/guides/starting-a-mobile-ice-cream-business/', checked: '2026-12-27', used: ['desserts', 'mobile'] },
]

// Looked at and left out, so nobody adds them back without a better source.
export const LEFT_OUT = [
  'Drive-thru costs: the only UK figure found (£1.2m to £1.8m) is an article with no source.',
  'German Doner Kebab: the page gives figures, then says the brand doesn’t publish any.',
  'Pepe’s, Costa, Burger King, Pizza GoGo: figures come from articles that name no source.',
  'Creams total investment: the page calls it a third-party estimate.',
  'Tossed and Humpit: listings look years old.',
  'Domino’s: publishes no UK investment figure.',
]
