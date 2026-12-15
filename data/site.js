// Website text. Fixed page text (name, menu, hero slides, questions) is edited here.
//
// contact, whatsapp, suvichar, committee, events, notices, matrimonial and gallery are only
// STARTING values: they are managed in the admin panel and saved in data/families.json.
// Entries marked `sample: true` are placeholders until the admin replaces them.

export const site = {
  name: 'Shree Bavan Gol Panchal Samaj Mandal',
  nameGu: 'શ્રી બાવન ગોળ પંચાલ સમાજ મંડળ',
  placeGu: 'હિંમતનગર, જિ. સાબરકાંઠા',
  tagline: 'શિક્ષણ · સંસ્કાર · સેવા · સંગઠન',
  greeting: 'જય શ્રી વિશ્વકર્મા',

  // Keep empty until verified. Empty fields show an honest "to be announced" state.
  contact: { phone: '', email: '', address: '', hours: '' },

  // WhatsApp button (bottom-right corner). Write the number with or without +91, e.g. '9876543210'.
  // Leave empty to hide the button.
  whatsapp: { number: '', message: 'જય શ્રી વિશ્વકર્મા 🙏 મારે પંચાલ સમાજ વિશે માહિતી જોઈએ છે.' },

  nav: [
    { href: '/', label: 'Home' },
    { href: '/about', label: 'About Samaj' },
    { href: '/committee', label: 'Committee' },
    { href: '/directory', label: 'Family Directory' },
    { href: '/matrimonial', label: 'Matrimonial' },
    { href: '/events', label: 'Events & News' },
    { href: '/gallery', label: 'Gallery' },
    { href: '/contact', label: 'Contact' }
  ],

  // Vishwakarma mantra from the booklet's back cover, shown at the end of every page.
  // Starting text only: after the first run it is edited in Admin → Announcements.
  suvichar: `ॐ प्रजापतये विद्महे, पुरुषाय धीमहि ।
तन्नो विश्वकर्मा प्रचोदयात् ॥
ॐ अनन्ताय विद्महे, विश्वरूपाय धीमहि ।
तन्नो विश्वकर्मा प्रचोदयात् ॥`,

  slides: [
    {
      image: 'celebration', alt: 'A venue decorated for a community gathering',
      kicker: 'જય શ્રી વિશ્વકર્મા', title: 'One samaj. One family.', titleGu: 'એક સમાજ, એક પરિવાર',
      text: 'A shared home for Panchal families to stay connected, celebrate together and support one another.',
      primary: { href: '/directory', label: 'Family Directory' }, secondary: { href: '/about', label: 'About our samaj' }
    },
    {
      image: 'education', alt: 'Students studying together in a library',
      kicker: 'શિક્ષણ એ જ સાચી સંપત્તિ', title: 'Education lights the way.', titleGu: 'શિક્ષણથી સમાજનો વિકાસ',
      text: 'Guidance, recognition and support for the students who will carry our samaj forward.',
      primary: { href: '/events#students', label: 'Student support' }, secondary: { href: '/events', label: 'Latest notices' }
    },
    {
      image: 'community', alt: 'People standing together at sunset',
      kicker: 'સ્નેહ · સંસ્કાર · સંગઠન', title: 'Together on every occasion.', titleGu: 'સુખ-દુઃખમાં સૌ સાથે',
      text: 'From Vishwakarma Jayanti to Snehmilan — the occasions that bring every generation together.',
      primary: { href: '/events', label: 'View events' }, secondary: { href: '/gallery', label: 'Photo gallery' }
    }
  ],

  services: [
    { icon: 'users', title: 'Family Directory', titleGu: 'પરિવાર ડિરેક્ટરી', text: 'Find samaj families by village or name.', href: '/directory' },
    { icon: 'heart', title: 'Matrimonial', titleGu: 'લગ્ન પરિચય', text: 'Biodata of eligible brides and grooms.', href: '/matrimonial' },
    { icon: 'calendar', title: 'Events', titleGu: 'કાર્યક્રમો', text: 'Festivals, Snehmilan and gatherings.', href: '/events' },
    { icon: 'book', title: 'Student Support', titleGu: 'વિદ્યાર્થી સહાય', text: 'Scholarships, guidance and felicitation.', href: '/events#students' },
    { icon: 'image', title: 'Photo Gallery', titleGu: 'ફોટો ગેલેરી', text: 'Moments from samaj occasions.', href: '/gallery' },
    { icon: 'gift', title: 'Seva & Donation', titleGu: 'સેવા અને દાન', text: 'Contribute time, skill or support.', href: '/contact#enquiry' }
  ],

  pillars: [
    { icon: 'book', title: 'Shiksha', titleGu: 'શિક્ષણ', text: 'Encouraging every child to study further, with guidance and recognition from the samaj.' },
    { icon: 'sun', title: 'Sanskar', titleGu: 'સંસ્કાર', text: 'Passing our traditions, values and devotion to Lord Vishwakarma on to the next generation.' },
    { icon: 'gift', title: 'Seva', titleGu: 'સેવા', text: 'Standing beside families in need through time, skill and collective support.' },
    { icon: 'users', title: 'Sangathan', titleGu: 'સંગઠન', text: 'Keeping families across villages and cities united as one organised samaj.' }
  ],

  // Leave `name` empty until the official committee list is approved.
  committee: [
    { role: 'President', roleGu: 'પ્રમુખ', name: '' },
    { role: 'Vice President', roleGu: 'ઉપપ્રમુખ', name: '' },
    { role: 'Secretary', roleGu: 'મંત્રી', name: '' },
    { role: 'Joint Secretary', roleGu: 'સહમંત્રી', name: '' },
    { role: 'Treasurer', roleGu: 'ખજાનચી', name: '' },
    { role: 'Committee Member', roleGu: 'કારોબારી સભ્ય', name: '' },
    { role: 'Committee Member', roleGu: 'કારોબારી સભ્ય', name: '' },
    { role: 'Committee Member', roleGu: 'કારોબારી સભ્ય', name: '' }
  ],

  // Annual programmes. Set `day` and `month` (e.g. '14', 'FEB') once a date is confirmed.
  events: [
    { day: '', month: '', title: 'Vishwakarma Jayanti Mahotsav', titleGu: 'વિશ્વકર્મા જયંતી મહોત્સવ', text: 'Pooja, shobha yatra and mahaprasad in honour of Lord Vishwakarma, traditionally observed on Maha Sud Teras.', place: 'Venue to be announced' },
    { day: '', month: '', title: 'Snehmilan Samaroh', titleGu: 'સ્નેહમિલન સમારોહ', text: 'An annual get-together for all samaj families after the new year.', place: 'Venue to be announced' },
    { day: '', month: '', title: 'Tejasvi Tarla Sanman', titleGu: 'તેજસ્વી તારલા સન્માન', text: 'Felicitation of students for their board, graduation and competitive exam results.', place: 'Venue to be announced' },
    { day: '', month: '', title: 'Samuh Lagnotsav', titleGu: 'સમૂહ લગ્નોત્સવ', text: 'Community wedding ceremony organised with the support of donors and volunteers.', place: 'Venue to be announced' },
    { day: '', month: '', title: 'Navratri Raas Garba', titleGu: 'નવરાત્રી રાસ ગરબા', text: 'A festive evening of garba for samaj families.', place: 'Venue to be announced' },
    { day: '', month: '', title: 'Yuva & Mahila Sammelan', titleGu: 'યુવા અને મહિલા સંમેલન', text: 'Programmes led by the youth and women wings of the samaj.', place: 'Venue to be announced' }
  ],

  notices: [
    { category: 'Samaj office', title: 'Member registration', text: 'Family registration forms and the membership process will be published here once approved by the committee.' },
    { category: 'Student desk', title: 'Scholarship & felicitation', text: 'Eligibility, last dates and required mark sheets will be listed together in one notice.' },
    { category: 'Matrimonial', title: 'Biodata submission', text: 'The process for submitting and verifying biodata will be announced before profiles are published.' }
  ],

  studentSupport: [
    { title: 'Scholarship assistance', text: 'Support for deserving students, as approved by the committee each year.' },
    { title: 'Career guidance', text: 'Connecting students with samaj professionals for advice on courses and careers.' },
    { title: 'Tejasvi Tarla felicitation', text: 'Recognition for board, graduate and competitive exam achievers.' }
  ],

  // SAMPLE entries — no real people. Replace with verified biodata.
  matrimonial: [
    { sample: true, code: 'PS-G-001', gender: 'groom', age: 27, education: 'B.E. Mechanical', work: 'Engineer, private company', city: 'Ahmedabad', native: 'Visnagar' },
    { sample: true, code: 'PS-B-001', gender: 'bride', age: 25, education: 'M.Com.', work: 'Accountant', city: 'Mehsana', native: 'Kheralu' },
    { sample: true, code: 'PS-G-002', gender: 'groom', age: 29, education: 'Diploma, Civil', work: 'Family business', city: 'Surat', native: 'Vadnagar' },
    { sample: true, code: 'PS-B-002', gender: 'bride', age: 24, education: 'B.Sc. Nursing', work: 'Staff nurse', city: 'Gandhinagar', native: 'Vijapur' },
    { sample: true, code: 'PS-G-003', gender: 'groom', age: 26, education: 'B.C.A.', work: 'Software developer', city: 'Vadodara', native: 'Unjha' },
    { sample: true, code: 'PS-B-003', gender: 'bride', age: 26, education: 'B.Ed.', work: 'Teacher', city: 'Visnagar', native: 'Visnagar' }
  ],

  // Representative stock photographs until official albums are ready.
  gallery: [
    { image: 'celebration', category: 'festival', title: 'Festive gathering' },
    { image: 'education', category: 'education', title: 'Students together' },
    { image: 'community', category: 'community', title: 'Time together' },
    { image: 'library', category: 'education', title: 'Space for learning' }
  ],
  galleryFilters: [
    { key: 'all', label: 'All photos' },
    { key: 'festival', label: 'Festivals' },
    { key: 'education', label: 'Education' },
    { key: 'community', label: 'Community' }
  ],

  questions: [
    { question: 'Who can become a member?', answer: 'Membership is intended for Panchal samaj families. The exact eligibility, form and fee (if any) will be published by the committee before registration opens.' },
    { question: 'Where can I find event dates?', answer: 'Confirmed dates and venues are published on the Events & News page and in the announcement strip at the top of every page.' },
    { question: 'How do I add a matrimonial biodata?', answer: 'Biodata will be accepted through the samaj office after verification. The submission process will be announced on the Matrimonial page.' },
    { question: 'How can I donate or volunteer?', answer: 'Use the enquiry form on the Contact page and choose "Seva & donation". Online payment is not enabled on this website.' },
    { question: 'Who can see my enquiry?', answer: 'Only the samaj office. Your name, number and message are not shown on the website.' }
  ]
};
