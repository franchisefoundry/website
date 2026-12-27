// Facts only Harry and Ben can supply. Anything left blank stays off the v2 pages,
// so nothing half-finished can go live. Fill a line in, run the build, and it appears.
// This repo is public: only put in what you're happy to publish.

// Brands that have said yes to being named on Home, About and For brands,
// e.g. ['First brand', 'Second brand']. While it's empty, the brand strips don't show.
export const NAMED_BRANDS = ['OakBerry', 'Zambrero', 'You Me Sushi', 'Sides', 'Chapati Man', 'Café2U', 'PG Fast Foods']

// Shown in the footer of every page.
export const COMPANY = { number: '17008404', address: '5th Floor, 167-169 Great Portland Street, London, W1W 5PF' }

// Company pages, linked in the footer of every page.
export const SOCIAL = [['LinkedIn', 'https://www.linkedin.com/company/franchisefoundryuk'], ['Instagram', 'https://www.instagram.com/franchisefoundry']]

// photo: a path such as /images/ben.jpg (portrait, 4:5, natural light)
// role: current role or focus, a few words
// bio: two lines on brands built, roles held and what you look for in a franchisee
// linkedin: the full https:// address
export const PEOPLE = {
  ben: { name: 'Ben', photo: '/images/ben.jpg', role: '', linkedin: 'https://www.linkedin.com/in/ben-finney-400790127/',
    bio: 'I’ve worked on the side of hospitality most people don’t see: the tech that sites run on, the delivery side, and building franchise brands. Between us, there’s not much we haven’t had a hand in.' },
  harry: { name: 'Harry', photo: '/images/harry.jpg', role: '', linkedin: 'https://www.linkedin.com/in/mitchellharry/',
    bio: 'I’ve worked across pretty much every corner of hospitality. I’ve run bars and restaurants, sold coffee, launched franchises and delivery brands, and I currently work in hospitality tech too.' },
}
