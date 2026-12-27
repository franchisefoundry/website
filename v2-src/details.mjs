// Facts only Harry and Ben can supply. Anything left blank stays off the v2 pages,
// so nothing half-finished can go live. Fill a line in, run the build, and it appears.
// This repo is public: only put in what you're happy to publish.

// Brands that have said yes to being named on Home, About and For brands,
// e.g. ['First brand', 'Second brand']. While it's empty, the brand strips don't show.
export const NAMED_BRANDS = ['OakBerry', 'Zambrero', 'You Me Sushi', 'Sides', 'Chapati Man', 'Café2U', 'PG Fast Foods']

// Shown in the footer of every page.
export const COMPANY = { number: '17008404', address: '5th Floor, 167-169 Great Portland Street, London, W1W 5PF' }

// photo: a path such as /images/ben.jpg (portrait, 4:5, natural light)
// role: current role or focus, a few words
// bio: two lines on brands built, roles held and what you look for in a franchisee
// linkedin: the full https:// address
export const PEOPLE = {
  ben: { name: 'Ben', photo: '/images/ben.jpg', role: '', linkedin: 'https://www.linkedin.com/in/ben-finney-400790127/',
    bio: 'I came to franchising through hospitality tech and delivery, so I read the numbers before the menu. If a brand only works on its best week, better you hear it from me than from your bank.' },
  harry: { name: 'Harry', photo: '/images/harry.jpg', role: '', linkedin: 'https://www.linkedin.com/in/mitchellharry/',
    bio: 'I started out in coffee shops, bars and restaurants, so my first question is who’s covering when your chef calls in sick on a Saturday. Have a good answer and we’ll get on.' },
}
