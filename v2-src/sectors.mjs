// Sector guide pages for /v2/franchises/<slug>/, built by build-v2.mjs from one template.
// The cost figures are in v2-src/sector-data.mjs with their sources. No brand names or brand counts on these pages:
// each one is a guide to the sector, and matching scores people against every brand.
//
// author: who signs "Our take" (Ben or Harry)
// menu: label in the menu when it differs from short ("Sandwiches" rather than "Sandwich")

// The team sizes (team, and the second item in each format) are Harry and Ben's to confirm: no published
// source was found for them, so they stay off the pages. Set this to true once they're right.
export const TEAMS_CONFIRMED = false

export const SECTORS = [
  {
    slug: 'coffee', name: 'Coffee', short: 'Coffee', noun: 'coffee', author: 'Ben',
    lede: 'Simple menus, small teams and plenty of weekday trade.',
    team: '2–10',
    formats: [
      ['Mobile van', '1–2', 'Flexible, events and pitches', 'Hands-on owners, lower budgets'],
      ['Kiosk', '2–4', 'Centre or station hours', 'High footfall, small space'],
      ['High-street café', '5–10', 'Early starts, daytime', 'Manager-run, 2–3 sites later'],
      ['Drive-thru', '8–15', 'Long days, 7 days', 'Bigger budgets, multi-site groups'],
    ],
    take: [
      ['Rent against trade', 'High rent can wipe out a coffee shop’s margin. Ask for real P&Ls from sites like yours, not the best one.'],
      ['Weekday and weekend split', 'Office-led sites go quiet on Saturdays. Make sure the model works on your footfall.'],
      ['Who supplies what', 'Tied supply on beans and kit is normal. Know the prices before you sign.'],
    ],
    alt: 'People drawn to coffee often suit drinks, bakery or sandwiches too: similar hours, small teams, daytime trade.',
    faq: [
      ['Can I run a coffee franchise part-time?', 'Some formats, mainly vans and kiosks, can work around other commitments. Cafés usually need you or a strong manager there daily.'],
      ['Do I need barista experience?', 'Usually not. Good brands train you. What matters more is running a team and watching the numbers.'],
    ],
  },
  {
    slug: 'drinks', name: 'Bubble tea, juice and smoothies', short: 'Drinks', noun: 'drinks', author: 'Harry',
    lede: 'Bubble tea, juice and smoothie bars. Small spaces, and a crowd that skews young.',
    team: '1–8',
    formats: [
      ['Pop-up or events', '1–3', 'Seasonal, events', 'Hands-on owners, lower budgets'],
      ['Kiosk or concession', '2–3', 'Centre or station hours', 'Small space, high footfall'],
      ['High-street bar', '3–6', 'Afternoons to evening, busy weekends', 'Near students or town centres'],
      ['Café with food', '4–8', 'Daytime and evenings', 'Owners after a bigger spend per visit'],
    ],
    take: [
      ['Trend or staying power', 'Some drinks boom then fade. Ask how long the brand’s sites have traded, not just how fast it has opened them.'],
      ['The crowd around you', 'Students, shoppers and young families drive sales. Check who’s actually around the site.'],
      ['Margin per cup', 'The margin on a drink can look great until you add toppings, cups and waste. Ask for real costs per drink.'],
    ],
    alt: 'Coffee, desserts or healthy food share the small units and quick service.',
    faq: [
      ['Is bubble tea just a trend?', 'Hard to say, and brands vary a lot. Look at how long their sites have traded and how they’ve done.'],
      ['Do I need a big unit?', 'No. Most drinks bars run from small units or kiosks.'],
    ],
  },
  {
    slug: 'sandwiches', name: 'Sandwiches and delis', short: 'Sandwich', menu: 'Sandwiches', noun: 'sandwich', author: 'Ben',
    lede: 'Made-to-order sandwiches, wraps and deli counters. Simple operations and a lunchtime rush.',
    team: '2–10',
    formats: [
      ['Kiosk or counter', '2–4', 'Breakfast and lunch', 'Stations and offices'],
      ['High-street shop', '4–8', 'Breakfast to late afternoon', 'Hands-on owners'],
      ['Forecourt or concession', '3–6', 'Long hours, 7 days', 'Investors with several sites'],
      ['Deli café', '5–10', 'Daytime, busy weekends', 'Owners who like a café trade'],
    ],
    take: [
      ['The lunch rush', 'A lot of the day’s sales come in around lunch. Check the site and the team can get through the queue.'],
      ['Volume over price', 'Prices are lower than restaurant food, so volume matters. Ask for sales from sites like yours.'],
      ['Fresh stock', 'Short shelf life means waste. Ask how ordering and prep work.'],
    ],
    alt: 'Coffee, bakery or healthy food often suit the same lunch-led crowd.',
    faq: [
      ['Is a sandwich shop a good first franchise?', 'It can be. There’s less cooking than in most kitchens, and brands train you from scratch.'],
      ['Is it mostly weekday trade?', 'Usually, if it’s office-led. Stations and forecourts trade across the week.'],
    ],
  },
  {
    slug: 'quick-service', name: 'Quick service', short: 'Quick service', noun: 'quick service', author: 'Harry',
    lede: 'Burgers, chicken, wraps and more. Fast service, high volume and long trading hours.',
    team: '8–20',
    formats: [
      ['Delivery-led kitchen', '3–6', 'Evenings and weekends, app-driven', 'Lower fit-out, owners happy running delivery'],
      ['Food court or kiosk', '4–8', 'Centre or venue hours', 'High footfall, small space'],
      ['High-street unit', '8–15', 'Lunch to late, 7 days', 'Hands-on owners or a strong general manager'],
      ['Drive-thru', '15–30', 'Long days, 7 days', 'Bigger budgets, multi-site groups'],
    ],
    take: [
      ['Delivery mix and margin', 'Uber Eats and Just Eat list 30% commission when they deliver, and 13% to 14% when you do. Ask what share of sales comes through them, and what’s left.'],
      ['Labour on late shifts', 'Long hours mean big rotas. Check the staffing model against wage rates where you’d open.'],
      ['Kit and speed of service', 'The faster you serve, the more you can sell. Know what equipment you’re tied to, and what it costs to replace.'],
    ],
    alt: 'If long hours and big teams don’t suit you, coffee, bakery or healthy bowls trade mostly in the daytime with smaller teams.',
    faq: [
      ['Will I need to work evenings and weekends?', 'Usually some, at least in year one. Peak trade is often lunch, evenings and weekends. A strong manager can carry more of it later.'],
      ['Do I need kitchen experience?', 'Not usually. Brands train you on the product. Running a big team and controlling food and labour costs matter more.'],
    ],
  },
  {
    slug: 'bakery', name: 'Bakery', short: 'Bakery', noun: 'bakery', author: 'Ben',
    lede: 'Early starts, daytime trade and regulars.',
    team: '3–12',
    formats: [
      ['Bake-off shop', '3–6', 'Early mornings, daytime', 'Hands-on owners, simpler kit'],
      ['Kiosk or concession', '2–4', 'Station or centre hours', 'High footfall, small space'],
      ['Bakery café', '6–12', 'Early starts, busy weekends', 'Owners who like a café trade'],
      ['Scratch bakery with shop', '8–15', 'Night or early shifts for the bake', 'Experienced operators, bigger budgets'],
    ],
    take: [
      ['Waste and production planning', 'Unsold stock is lost margin. Ask how the brand helps you forecast, and what typical waste looks like.'],
      ['Who opens up', 'Someone’s often in before 6am. Be honest about who that is in year one.'],
      ['Supply and ovens', 'Tied supply on dough and kit is common. Know the prices and who maintains the ovens.'],
    ],
    alt: 'Coffee, desserts or healthy bowls share the daytime hours and small teams, with different menus.',
    faq: [
      ['Do I need to be a baker?', 'Usually not. Many bake from prepared dough, and the brand should train you. Running the shift and the numbers matter more.'],
      ['How early would I need to start?', 'Often before 6am for the bake, especially in year one. Some formats deliver baked stock, which changes the hours.'],
    ],
  },
  {
    slug: 'pizza', name: 'Pizza', short: 'Pizza', noun: 'pizza', author: 'Harry',
    lede: 'Delivery, collection and dine-in. Evenings and weekends are the busy part.',
    team: '2–20',
    formats: [
      ['Kiosk or slice counter', '2–4', 'Centre or station hours', 'Small space, high footfall'],
      ['Delivery-only kitchen', '4–8', 'Evenings and weekends', 'Lower fit-out'],
      ['Delivery and collection', '6–12', 'Evenings and weekends, late finishes', 'Owners happy running delivery'],
      ['Dine-in pizzeria', '10–20', 'Lunch and dinner, 7 days', 'Manager-run, bigger budgets'],
    ],
    take: [
      ['Drivers and delivery costs', 'Your own drivers or the apps: both cost. Ask how delivery runs and what it does to margin.'],
      ['Late trading', 'Peak is evenings and weekends, often late. In England and Wales you need a licence to sell hot food after 11pm.'],
      ['Your delivery zone', 'Ask how the brand draws its territories, and exactly which streets are yours.'],
    ],
    alt: 'Quick service and delivery-only kitchens share the same evening, delivery-led trade.',
    faq: [
      ['Do I need my own delivery drivers?', 'Some brands run their own, some use the apps, many do both. It changes your costs and your rota.'],
      ['Will I work late?', 'Usually. Evenings and weekends are busiest, so plan for late finishes in year one.'],
    ],
  },
  {
    slug: 'asian-food', name: 'Asian food', short: 'Asian food', noun: 'Asian food', author: 'Harry',
    lede: 'Sushi, bao, curry, noodles and more, from grab-and-go counters to sit-down restaurants.',
    team: '3–20',
    formats: [
      ['Counter or grab-and-go', '3–6', 'Lunch-led, weekdays', 'Office and station footfall'],
      ['Food hall unit', '3–6', 'Centre or venue hours', 'Lower fit-out, shared seating'],
      ['Takeaway and delivery', '4–8', 'Evenings and weekends', 'Owners happy running delivery'],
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
    slug: 'desserts', name: 'Desserts', short: 'Dessert', menu: 'Desserts', noun: 'dessert', author: 'Ben',
    lede: 'Treats, evening trade and busy weekends.',
    team: '1–12',
    formats: [
      ['Mobile or events', '1–3', 'Seasonal, events', 'Hands-on owners, lower budgets'],
      ['Kiosk or concession', '2–4', 'Centre hours', 'High footfall, small space'],
      ['Delivery-led', '3–5', 'Evenings and weekends', 'Lower fit-out, owners happy running delivery'],
      ['Dessert parlour', '6–12', 'Afternoons to late, busy weekends', 'Owners happy with late trade'],
    ],
    take: [
      ['Seasonality', 'Some desserts sell far better in summer. Ask for monthly trade across a full year, not the best months.'],
      ['Late trading', 'Evenings can be the busiest part. In England and Wales you need a licence to sell hot food or drinks after 11pm.'],
      ['Trend or staying power', 'Ask how long the brand’s sites have traded, not just how fast it has opened them.'],
    ],
    alt: 'If late nights don’t appeal, coffee and bakery trade in the daytime with similar small teams.',
    faq: [
      ['Are dessert franchises seasonal?', 'Some are. Ask for a full year of monthly trade from sites like the one you’d open.'],
      ['Do they trade late?', 'Many do, with evenings and weekends the busiest. Check it fits your life and the area’s licensing.'],
    ],
  },
  {
    slug: 'healthy-food', name: 'Healthy food and bowls', short: 'Healthy food', noun: 'healthy food', author: 'Harry',
    lede: 'Bowls, smoothies and fresh food for a lunch-led, health-conscious crowd.',
    team: '2–10',
    formats: [
      ['Kiosk or concession', '2–4', 'Centre or station hours', 'Small space, high footfall'],
      ['Counter or grab-and-go', '3–6', 'Breakfast and lunch, weekdays', 'Office and gym footfall'],
      ['Delivery-led', '3–5', 'Lunch and evenings', 'Lower fit-out, owners happy running delivery'],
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

// "How you'd run it": a second way to browse. Same idea as the cuisines: a guide to the
// format, which says it's one option and that matching covers everything.
// works: cuisine slugs where this format is common, with a line on why.
// run: pre-fills matching's "how hands-on" answer (2 = manager from day one).
export const FORMATS = [
  {
    slug: 'mobile', name: 'Mobile and food trucks', short: 'Mobile', noun: 'mobile', author: 'Ben',
    lede: 'Vans, trucks and pop-up stands at events, markets and regular pitches. One of the cheaper ways in, and you have more say over your hours.',
    team: '1–3', hours: 'Flexible',
    works: [
      ['coffee', 'Coffee vans are the classic: fast service and simple kit.'],
      ['desserts', 'Ice cream and dessert vans for events and seasonal pitches.'],
      ['quick-service', 'Street food trucks at markets and festivals.'],
      ['drinks', 'Smoothie and bubble tea pop-ups at events.'],
    ],
    take: [
      ['Pitches and permissions', 'Your income depends on where you can trade. Ask how the brand helps you find and keep pitches, and which licences you’ll need.'],
      ['Weather and seasons', 'Outdoor trade drops in winter and rain. Ask for monthly takings across a full year.'],
      ['The vehicle', 'Who owns it, who services it and what happens when it breaks down. Know before you sign.'],
    ],
    alt: 'If you’d rather have a fixed site, kiosks and concessions are the next step up in size and cost.',
    faq: [
      ['Can I run a mobile franchise part-time?', 'Often, yes. Many owners start around other work and build up their pitches.'],
      ['Do I need a special licence?', 'You’ll need to register as a food business with the council at least 28 days before you trade. You may need a street trading licence too. Rules vary by council, so check before you buy.'],
    ],
  },
  {
    slug: 'kiosks', name: 'Kiosks and concessions', short: 'Kiosk', noun: 'kiosk', author: 'Harry',
    lede: 'Small units in stations, shopping centres, hospitals and airports. Plenty of footfall in a small space.',
    team: '2–4', hours: 'Set by the venue',
    works: [
      ['coffee', 'Quick to serve, and commuters want it every morning.'],
      ['drinks', 'Bubble tea and smoothies need little space.'],
      ['quick-service', 'Food court units with fast service.'],
      ['sandwiches', 'Grab-and-go lunches for stations and offices.'],
      ['healthy-food', 'Bowls and fresh food for busy lunchtimes.'],
      ['desserts', 'Treats for shoppers in centres.'],
    ],
    take: [
      ['Landlord terms', 'Centres and stations often take a share of sales on top of rent. Get the full cost, not the headline rent.'],
      ['Footfall that buys', 'Busy isn’t the same as buying. Ask for sales from similar sites, not the footfall figure.'],
      ['Hours you don’t control', 'The venue sets your opening hours. Make sure your rota can cover them.'],
    ],
    alt: 'Mobile is lower cost and more flexible. A high-street unit gives you more control over hours and space.',
    faq: [
      ['Are kiosks cheaper than shops?', 'Usually to fit out, yes. But rent and turnover deals can be higher, so compare total costs.'],
      ['Who finds the site?', 'Often the brand has relationships with centres and stations. Ask how sites are found and approved.'],
    ],
  },
  {
    slug: 'delivery-only', name: 'Delivery-only kitchens', short: 'Delivery-only', noun: 'delivery-only', author: 'Harry',
    lede: 'Kitchens that sell through delivery apps, with no dining room. Lower fit-out, and trade driven by the apps.',
    team: '3–6', hours: 'Evenings and weekends',
    works: [
      ['quick-service', 'Burgers, chicken and wraps travel well.'],
      ['pizza', 'Built for delivery from the start.'],
      ['asian-food', 'Curry, noodles and bowls are delivery favourites.'],
      ['desserts', 'Late-night orders and add-ons to other meals.'],
    ],
    take: [
      ['App commission', 'Uber Eats and Just Eat list 30% commission when they deliver, and 13% to 14% when you do. Ask what’s left after that and any promotions.'],
      ['Being found', 'With no shop front, people have to find you on the apps. Ask how the brand drives orders.'],
      ['Location still matters', 'Your delivery radius is your market. Check demand around the kitchen, not across the whole city.'],
    ],
    alt: 'If you want walk-in trade too, quick service or pizza shops combine delivery with a counter.',
    faq: [
      ['Do I need a high-street site?', 'No. Delivery kitchens often work from cheaper units off the high street, within reach of a busy delivery area.'],
      ['Can I add delivery to a shop instead?', 'Many brands do both. It adds sales, but watch the margin on app orders.'],
    ],
  },
  {
    slug: 'manager-run', name: 'Manager-run and multi-site', short: 'Manager-run', noun: 'manager-run', author: 'Ben', run: 2,
    lede: 'For owners who’ll oversee rather than work the floor, or who plan to build a group of sites.',
    team: '6+ per site', hours: 'Your manager’s rota',
    cost: 'The same as the format you pick, plus a manager’s salary from day one. Each cuisine guide has the published UK ranges.',
    works: [
      ['coffee', 'High-street cafés with a strong manager and room for more sites.'],
      ['quick-service', 'Systems built for managers and multi-site groups.'],
      ['pizza', 'Delivery zones that can grow into a group.'],
      ['asian-food', 'Fast casual restaurants run by a general manager.'],
      ['bakery', 'Bakery cafés with a clear path to a second site.'],
    ],
    take: [
      ['Margin after a manager', 'A manager’s salary comes out of profit. Ask for P&Ls that include one, not owner-run numbers.'],
      ['Hiring and keeping managers', 'Ask how the brand helps you recruit and train managers, and what happens when one leaves.'],
      ['Rights to more sites', 'Check the agreement for territory, rights to open more sites, and what each one costs.'],
    ],
    alt: 'You could work the floor first, then hand over. Matching asks how hands-on you want to be.',
    faq: [
      ['Can I keep my day job?', 'With some brands, once a strong manager is in. Many want you hands-on for the first few months.'],
      ['How soon could I open a second site?', 'It depends on the brand and how the first one trades. Ask what current multi-site owners did.'],
    ],
  },
]
