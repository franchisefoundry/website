// Sector guide pages for /v2/franchises/<slug>/, built by build-v2.mjs from one template.
// DRAFT CONTENT for Harry and Ben to review. Anything in [brackets] is a figure we still need
// (UK market ranges, not one brand's numbers). No brand names or brand counts on these pages:
// each one is a guide to the sector, and matching scores people against every brand.
//
// key: the food type matching pre-ticks (coffee, bakery, qsr, asian, healthy, dessert)
// author: who signs "Our take" (Ben or Harry)

export const SECTORS = [
  {
    slug: 'coffee', key: 'coffee', name: 'Coffee and drinks', short: 'Coffee', noun: 'coffee', author: 'Ben',
    lede: 'Simpler menus, smaller teams and steady weekday trade.',
    team: '2–10',
    formats: [
      ['Mobile van', '1–2', 'Flexible, events and pitches', 'Hands-on owners, lower budgets'],
      ['Kiosk', '2–4', 'Centre or station hours', 'High footfall, small space'],
      ['High-street café', '5–10', 'Early starts, daytime', 'Manager-run, 2–3 sites later'],
      ['Drive-thru', '8–15', 'Long days, 7 days', 'Bigger budgets, multi-site groups'],
    ],
    take: [
      ['Rent against trade', 'Coffee margins live or die on rent. Ask for real P&Ls from sites like yours, not the best one.'],
      ['Weekday and weekend split', 'Office-led sites go quiet on Saturdays. Make sure the model works on your footfall.'],
      ['Who supplies what', 'Tied supply on beans and kit is normal. Know the prices before you sign.'],
    ],
    alt: 'People drawn to coffee often suit bakery, desserts or healthy bowls too: similar hours, small teams, daytime trade.',
    faq: [
      ['Can I run a coffee franchise part-time?', 'Some formats, mainly vans and kiosks, can work around other commitments. Cafés usually need you or a strong manager there daily.'],
      ['Do I need barista experience?', 'Usually not. Good brands train you. What matters more is running a team and watching the numbers.'],
    ],
  },
  {
    slug: 'quick-service', key: 'qsr', name: 'Quick service', short: 'Quick service', noun: 'quick service', author: 'Harry',
    lede: 'Burgers, chicken, wraps and more. Fast service, high volume and long trading hours.',
    team: '8–20',
    formats: [
      ['Delivery-led kitchen', '3–6', 'Evenings and weekends, app-driven', 'Lower fit-out, delivery-savvy owners'],
      ['Food court or kiosk', '4–8', 'Centre or venue hours', 'High footfall, small space'],
      ['High-street unit', '8–15', 'Lunch to late, 7 days', 'Hands-on owners or a strong general manager'],
      ['Drive-thru', '15–30', 'Long days, 7 days', 'Bigger budgets, multi-site groups'],
    ],
    take: [
      ['Delivery mix and margin', 'Platform commission eats margin. Ask what share of sales comes through the apps, and what’s left after fees.'],
      ['Labour on late shifts', 'Long hours mean big rotas. Check the staffing model against wage rates where you’d open.'],
      ['Kit and speed of service', 'Throughput drives the numbers. Know what equipment you’re tied to, and what it costs to replace.'],
    ],
    alt: 'If long hours and big teams don’t suit you, coffee, bakery or healthy bowls trade mostly in the daytime with smaller teams.',
    faq: [
      ['Will I need to work evenings and weekends?', 'Usually some, at least in year one. Peak trade is often lunch, evenings and weekends. A strong manager can carry more of it later.'],
      ['Do I need kitchen experience?', 'Not usually. Brands train you on the product. Running a big team and controlling food and labour costs matter more.'],
    ],
  },
  {
    slug: 'bakery', key: 'bakery', name: 'Bakery', short: 'Bakery', noun: 'bakery', author: 'Ben',
    lede: 'Early starts, daytime trade and loyal regulars.',
    team: '3–12',
    formats: [
      ['Bake-off shop', '3–6', 'Early mornings, daytime', 'Hands-on owners, simpler kit'],
      ['Kiosk or concession', '2–4', 'Station or centre hours', 'High footfall, small space'],
      ['Bakery café', '6–12', 'Early starts, busy weekends', 'Owners who like a café trade'],
      ['Scratch bakery with shop', '8–15', 'Night or early shifts for the bake', 'Experienced operators, bigger budgets'],
    ],
    take: [
      ['Waste and production planning', 'Unsold stock is lost margin. Ask how the brand helps you forecast, and what typical waste looks like.'],
      ['Who opens up', 'Someone is in before 6am most days. Be honest about who that is in year one.'],
      ['Supply and ovens', 'Tied supply on dough and kit is common. Know the prices and who maintains the ovens.'],
    ],
    alt: 'Coffee, desserts or healthy bowls share the daytime hours and small teams, with different menus.',
    faq: [
      ['Do I need to be a baker?', 'Usually not. Most franchise bakeries bake from prepared dough, and the brand trains you. Running the shift and the numbers matter more.'],
      ['How early would I need to start?', 'Often before 6am for the bake, especially in year one. Some formats deliver baked stock, which changes the hours.'],
    ],
  },
  {
    slug: 'asian-food', key: 'asian', name: 'Asian food', short: 'Asian food', noun: 'Asian food', author: 'Harry',
    lede: 'Sushi, bao, curry, noodles and more. Strong demand, and formats from grab-and-go counters to sit-down restaurants.',
    team: '3–20',
    formats: [
      ['Counter or grab-and-go', '3–6', 'Lunch-led, weekdays', 'Office and station footfall'],
      ['Food hall unit', '3–6', 'Centre or venue hours', 'Lower fit-out, shared seating'],
      ['Takeaway and delivery', '4–8', 'Evenings and weekends', 'Delivery-savvy owners'],
      ['Fast casual restaurant', '10–20', 'Lunch and dinner, 7 days', 'Manager-run, 2–3 sites later'],
    ],
    take: [
      ['Ingredients and supply', 'Specialist ingredients can mean tied suppliers and price swings. Ask how prices have moved.'],
      ['Kitchen skills', 'Some menus need trained chefs. Check how the brand trains staff, and how hard it is to recruit.'],
      ['Format fit', 'The same brand can run very differently as a counter or a restaurant. Match the format to your budget and area.'],
    ],
    alt: 'Quick service and healthy bowls have a lot in common with it: fast service, delivery demand, lunch and dinner trade.',
    faq: [
      ['Do I need chef experience?', 'Not usually as the owner. Some brands need trained kitchen staff, so ask how they recruit and train them.'],
      ['Is delivery a big part of the trade?', 'Often, especially for takeaway formats. Ask what share of sales comes through the apps, and the margin after commission.'],
    ],
  },
  {
    slug: 'desserts', key: 'dessert', name: 'Desserts', short: 'Dessert', noun: 'dessert', author: 'Ben',
    lede: 'Treats, evening trade and products people share online.',
    team: '1–12',
    formats: [
      ['Mobile or events', '1–3', 'Seasonal, events', 'Hands-on owners, lower budgets'],
      ['Kiosk or concession', '2–4', 'Centre hours', 'High footfall, small space'],
      ['Delivery-led', '3–5', 'Evenings and weekends', 'Lower fit-out, delivery-savvy owners'],
      ['Dessert parlour', '6–12', 'Afternoons to late, busy weekends', 'Owners happy with late trade'],
    ],
    take: [
      ['Seasonality', 'Some desserts sell far better in summer. Ask for monthly trade across a full year, not the best months.'],
      ['Late trading', 'Peak can be 8pm until late. Make sure that suits you, the area and the licence.'],
      ['Trend or staying power', 'Ask how long the brand’s sites have traded, not just how fast it has opened them.'],
    ],
    alt: 'If late nights don’t appeal, coffee and bakery trade in the daytime with similar small teams.',
    faq: [
      ['Are dessert franchises seasonal?', 'Some are. Ask for a full year of monthly trade from sites like the one you’d open.'],
      ['Do they trade late?', 'Many do, with evenings and weekends the busiest. Check it fits your life and the area’s licensing.'],
    ],
  },
  {
    slug: 'healthy-food', key: 'healthy', name: 'Healthy food and bowls', short: 'Healthy food', noun: 'healthy food', author: 'Harry',
    lede: 'Bowls, smoothies and fresh food for a lunch-led, health-conscious crowd.',
    team: '2–10',
    formats: [
      ['Kiosk or concession', '2–4', 'Centre or station hours', 'Small space, high footfall'],
      ['Counter or grab-and-go', '3–6', 'Breakfast and lunch, weekdays', 'Office and gym footfall'],
      ['Delivery-led', '3–5', 'Lunch and evenings', 'Lower fit-out, delivery-savvy owners'],
      ['Café', '5–10', 'Daytime, 7 days', 'Manager-run, 2–3 sites later'],
    ],
    take: [
      ['The right crowd', 'Healthy brands depend on offices, gyms and students nearby. Check the area’s weekday and weekend split.'],
      ['Fresh stock and waste', 'Fresh produce has a short shelf life. Ask about waste and how ordering works.'],
      ['Price and postcode', 'Premium prices need the right area. Ask for sales from sites like yours, not the flagship.'],
    ],
    alt: 'Coffee, bakery or Asian counters often suit the same lunch-led crowd.',
    faq: [
      ['Is it mostly weekday trade?', 'Often, if it’s office-led. Gym and residential areas can be steadier across the week.'],
      ['Do I need nutrition knowledge?', 'No. The brand sets the menu and trains you. Running the team and the numbers matter more.'],
    ],
  },
]
