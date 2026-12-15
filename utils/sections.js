// Website sections the admin can edit (Admin → Website). One screen and one set of rules serves them all.
// `titleGu`/`help` explain the screen, `page` is where the section is shown, `fields` are the form inputs.
// `alt` = the older Gujarati twin of a field: the admin sees and edits one text only.
export const SECTIONS = {
  announcements: {
    title: 'Announcements', one: 'announcement', icon: 'megaphone', page: '/', newFirst: true, canHide: true,
    help: 'મેનુની નીચે પીળી પટ્ટીમાં ફરતી લાઇનો. દરેક પેજ પર દેખાય છે. એક પણ ચાલુ ન હોય તો પટ્ટી છુપાઈ જાય છે.',
    fields: [
      { key: 'text', label: 'જાહેરાતનું લખાણ', required: true, max: 200, wide: true, placeholder: 'દા.ત. વિશ્વકર્મા જયંતિ કાર્યક્રમ 5 ફેબ્રુઆરીએ સમાજ વાડીમાં યોજાશે.' },
      { key: 'link', label: 'લિંક', type: 'link', max: 300, placeholder: '/events', hint: 'ક્લિક કરતાં ક્યાં જવું? ખાલી પણ રાખી શકાય.' }
    ]
  },
  events: {
    title: 'Events', one: 'event', icon: 'calendar', page: '/events', newFirst: true,
    help: 'સમાજના કાર્યક્રમો. પહેલા 3 હોમ પેજ પર પણ દેખાય છે. તારીખ ખાલી હોય તો "Date soon" લખાય છે.',
    fields: [
      { key: 'title', alt: 'titleGu', label: 'કાર્યક્રમનું નામ', required: true, max: 100, wide: true, placeholder: 'દા.ત. વિશ્વકર્મા જયંતી મહોત્સવ' },
      { key: 'date', label: 'તારીખ', type: 'date' },
      { key: 'place', label: 'સ્થળ', max: 120, placeholder: 'દા.ત. સમાજ વાડી, હિંમતનગર' },
      { key: 'text', label: 'ટૂંકી માહિતી', type: 'textarea', max: 400, wide: true }
    ]
  },
  notices: {
    title: 'Notices', one: 'notice', icon: 'file', page: '/events#notices', newFirst: true,
    help: 'સૂચના બોર્ડ. Events પેજ અને હોમ પેજ પર દેખાય છે.',
    fields: [
      { key: 'title', label: 'સૂચનાનું શીર્ષક', required: true, max: 100, wide: true },
      { key: 'category', label: 'વિભાગ', max: 40, placeholder: 'દા.ત. સમાજ કાર્યાલય' },
      { key: 'text', label: 'વિગત', type: 'textarea', max: 600, wide: true }
    ]
  },
  committee: {
    title: 'Committee', one: 'member', icon: 'briefcase', page: '/committee',
    help: 'કારોબારી સભ્યો આ જ ક્રમમાં દેખાય છે. પહેલા 4 હોમ પેજ પર પણ દેખાય છે. ક્રમ બદલવા ↑ ↓ વાપરો.',
    fields: [
      { key: 'name', label: 'નામ', max: 100, empty: 'નામ બાકી', hint: 'ખાલી રાખો તો વેબસાઇટ પર "Name to be announced" દેખાશે.' },
      { key: 'role', alt: 'roleGu', label: 'હોદ્દો', required: true, max: 60, placeholder: 'દા.ત. પ્રમુખ' }
    ]
  },
  matrimonial: {
    title: 'Matrimonial', one: 'profile', icon: 'heart', page: '/matrimonial',
    help: 'લગ્ન પરિચય. ઉમેદવાર અને માતા-પિતાની મંજૂરી પછી જ મૂકો. નામ કે ફોન અહીં લખવા નહીં.',
    fields: [
      { key: 'code', label: 'પ્રોફાઇલ નંબર', required: true, max: 20, placeholder: 'દા.ત. PS-G-004' },
      { key: 'gender', label: 'યુવક / યુવતી', type: 'select', required: true, options: { groom: 'યુવક', bride: 'યુવતી' } },
      { key: 'age', label: 'ઉંમર', type: 'number', required: true, min: 18, highest: 80 },
      { key: 'education', label: 'અભ્યાસ', max: 80 },
      { key: 'work', label: 'વ્યવસાય', max: 100 },
      { key: 'city', label: 'હાલનું શહેર', max: 60 },
      { key: 'native', label: 'મૂળ ગામ', max: 60 }
    ]
  },
  gallery: {
    title: 'Gallery', one: 'photo', icon: 'image', page: '/gallery', newFirst: true,
    help: 'ફોટો ગેલેરી. પહેલા 8 ફોટા હોમ પેજ પર પણ દેખાય છે. મોટો ફોટો આપોઆપ નાનો થઈને સેવ થાય છે.',
    fields: [
      { key: 'photo', label: 'ફોટો', type: 'photo', required: true },
      { key: 'title', label: 'ફોટાનું નામ', required: true, max: 100, placeholder: 'દા.ત. સ્નેહમિલન 2026' },
      { key: 'category', label: 'આલ્બમ', type: 'select', required: true, options: { festival: 'તહેવાર', education: 'શિક્ષણ', community: 'સમાજ' } }
    ]
  }
};
