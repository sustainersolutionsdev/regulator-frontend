/**
 * countryList.js - the standard country list for the Country field (v0.13.0,
 * task 2; November feedback 7, 21, 25b): ISO 3166 countries plus the European
 * Union, named as English browsers name them, except the United States, which
 * shows as "USA". [flag code, name], sorted by name.
 *
 * Fixed here rather than built from the browser, so every browser offers the
 * same names and the server stores the same text. Keep it the same as the
 * backend's core/locations.py COUNTRIES.
 */
export const COUNTRIES = [
  ['af', 'Afghanistan'], ['ax', 'Åland Islands'], ['al', 'Albania'], ['dz', 'Algeria'],
  ['as', 'American Samoa'], ['ad', 'Andorra'], ['ao', 'Angola'], ['ai', 'Anguilla'], ['aq', 'Antarctica'],
  ['ag', 'Antigua & Barbuda'], ['ar', 'Argentina'], ['am', 'Armenia'], ['aw', 'Aruba'], ['au', 'Australia'],
  ['at', 'Austria'], ['az', 'Azerbaijan'], ['bs', 'Bahamas'], ['bh', 'Bahrain'], ['bd', 'Bangladesh'],
  ['bb', 'Barbados'], ['by', 'Belarus'], ['be', 'Belgium'], ['bz', 'Belize'], ['bj', 'Benin'],
  ['bm', 'Bermuda'], ['bt', 'Bhutan'], ['bo', 'Bolivia'], ['ba', 'Bosnia & Herzegovina'], ['bw', 'Botswana'],
  ['bv', 'Bouvet Island'], ['br', 'Brazil'], ['io', 'British Indian Ocean Territory'],
  ['vg', 'British Virgin Islands'], ['bn', 'Brunei'], ['bg', 'Bulgaria'], ['bf', 'Burkina Faso'],
  ['bi', 'Burundi'], ['kh', 'Cambodia'], ['cm', 'Cameroon'], ['ca', 'Canada'], ['cv', 'Cape Verde'],
  ['bq', 'Caribbean Netherlands'], ['ky', 'Cayman Islands'], ['cf', 'Central African Republic'],
  ['td', 'Chad'], ['cl', 'Chile'], ['cn', 'China'], ['cx', 'Christmas Island'],
  ['cc', 'Cocos (Keeling) Islands'], ['co', 'Colombia'], ['km', 'Comoros'], ['cg', 'Congo - Brazzaville'],
  ['cd', 'Congo - Kinshasa'], ['ck', 'Cook Islands'], ['cr', 'Costa Rica'], ['ci', 'Côte d’Ivoire'],
  ['hr', 'Croatia'], ['cu', 'Cuba'], ['cw', 'Curaçao'], ['cy', 'Cyprus'], ['cz', 'Czechia'],
  ['dk', 'Denmark'], ['dj', 'Djibouti'], ['dm', 'Dominica'], ['do', 'Dominican Republic'], ['ec', 'Ecuador'],
  ['eg', 'Egypt'], ['sv', 'El Salvador'], ['gq', 'Equatorial Guinea'], ['er', 'Eritrea'], ['ee', 'Estonia'],
  ['sz', 'Eswatini'], ['et', 'Ethiopia'], ['eu', 'European Union'], ['fk', 'Falkland Islands'],
  ['fo', 'Faroe Islands'], ['fj', 'Fiji'], ['fi', 'Finland'], ['fr', 'France'], ['gf', 'French Guiana'],
  ['pf', 'French Polynesia'], ['tf', 'French Southern Territories'], ['ga', 'Gabon'], ['gm', 'Gambia'],
  ['ge', 'Georgia'], ['de', 'Germany'], ['gh', 'Ghana'], ['gi', 'Gibraltar'], ['gr', 'Greece'],
  ['gl', 'Greenland'], ['gd', 'Grenada'], ['gp', 'Guadeloupe'], ['gu', 'Guam'], ['gt', 'Guatemala'],
  ['gg', 'Guernsey'], ['gn', 'Guinea'], ['gw', 'Guinea-Bissau'], ['gy', 'Guyana'], ['ht', 'Haiti'],
  ['hm', 'Heard & McDonald Islands'], ['hn', 'Honduras'], ['hk', 'Hong Kong'], ['hu', 'Hungary'],
  ['is', 'Iceland'], ['in', 'India'], ['id', 'Indonesia'], ['ir', 'Iran'], ['iq', 'Iraq'], ['ie', 'Ireland'],
  ['im', 'Isle of Man'], ['il', 'Israel'], ['it', 'Italy'], ['jm', 'Jamaica'], ['jp', 'Japan'],
  ['je', 'Jersey'], ['jo', 'Jordan'], ['kz', 'Kazakhstan'], ['ke', 'Kenya'], ['ki', 'Kiribati'],
  ['xk', 'Kosovo'], ['kw', 'Kuwait'], ['kg', 'Kyrgyzstan'], ['la', 'Laos'], ['lv', 'Latvia'],
  ['lb', 'Lebanon'], ['ls', 'Lesotho'], ['lr', 'Liberia'], ['ly', 'Libya'], ['li', 'Liechtenstein'],
  ['lt', 'Lithuania'], ['lu', 'Luxembourg'], ['mo', 'Macao'], ['mg', 'Madagascar'], ['mw', 'Malawi'],
  ['my', 'Malaysia'], ['mv', 'Maldives'], ['ml', 'Mali'], ['mt', 'Malta'], ['mh', 'Marshall Islands'],
  ['mq', 'Martinique'], ['mr', 'Mauritania'], ['mu', 'Mauritius'], ['yt', 'Mayotte'], ['mx', 'Mexico'],
  ['fm', 'Micronesia'], ['md', 'Moldova'], ['mc', 'Monaco'], ['mn', 'Mongolia'], ['me', 'Montenegro'],
  ['ms', 'Montserrat'], ['ma', 'Morocco'], ['mz', 'Mozambique'], ['mm', 'Myanmar'], ['na', 'Namibia'],
  ['nr', 'Nauru'], ['np', 'Nepal'], ['nl', 'Netherlands'], ['nc', 'New Caledonia'], ['nz', 'New Zealand'],
  ['ni', 'Nicaragua'], ['ne', 'Niger'], ['ng', 'Nigeria'], ['nu', 'Niue'], ['nf', 'Norfolk Island'],
  ['kp', 'North Korea'], ['mk', 'North Macedonia'], ['mp', 'Northern Mariana Islands'], ['no', 'Norway'],
  ['om', 'Oman'], ['pk', 'Pakistan'], ['pw', 'Palau'], ['ps', 'Palestinian Territories'], ['pa', 'Panama'],
  ['pg', 'Papua New Guinea'], ['py', 'Paraguay'], ['pe', 'Peru'], ['ph', 'Philippines'],
  ['pn', 'Pitcairn Islands'], ['pl', 'Poland'], ['pt', 'Portugal'], ['pr', 'Puerto Rico'], ['qa', 'Qatar'],
  ['re', 'Réunion'], ['ro', 'Romania'], ['ru', 'Russia'], ['rw', 'Rwanda'], ['ws', 'Samoa'],
  ['sm', 'San Marino'], ['st', 'São Tomé & Príncipe'], ['sa', 'Saudi Arabia'], ['sn', 'Senegal'],
  ['rs', 'Serbia'], ['sc', 'Seychelles'], ['sl', 'Sierra Leone'], ['sg', 'Singapore'],
  ['sx', 'Sint Maarten'], ['sk', 'Slovakia'], ['si', 'Slovenia'], ['sb', 'Solomon Islands'],
  ['so', 'Somalia'], ['za', 'South Africa'], ['gs', 'South Georgia & South Sandwich Islands'],
  ['kr', 'South Korea'], ['ss', 'South Sudan'], ['es', 'Spain'], ['lk', 'Sri Lanka'],
  ['bl', 'St. Barthélemy'], ['sh', 'St. Helena'], ['kn', 'St. Kitts & Nevis'], ['lc', 'St. Lucia'],
  ['mf', 'St. Martin'], ['pm', 'St. Pierre & Miquelon'], ['vc', 'St. Vincent & Grenadines'], ['sd', 'Sudan'],
  ['sr', 'Suriname'], ['sj', 'Svalbard & Jan Mayen'], ['se', 'Sweden'], ['ch', 'Switzerland'],
  ['sy', 'Syria'], ['tw', 'Taiwan'], ['tj', 'Tajikistan'], ['tz', 'Tanzania'], ['th', 'Thailand'],
  ['tl', 'Timor-Leste'], ['tg', 'Togo'], ['tk', 'Tokelau'], ['to', 'Tonga'], ['tt', 'Trinidad & Tobago'],
  ['tn', 'Tunisia'], ['tr', 'Türkiye'], ['tm', 'Turkmenistan'], ['tc', 'Turks & Caicos Islands'],
  ['tv', 'Tuvalu'], ['um', 'U.S. Outlying Islands'], ['vi', 'U.S. Virgin Islands'], ['ug', 'Uganda'],
  ['ua', 'Ukraine'], ['ae', 'United Arab Emirates'], ['gb', 'United Kingdom'], ['uy', 'Uruguay'],
  ['us', 'USA'], ['uz', 'Uzbekistan'], ['vu', 'Vanuatu'], ['va', 'Vatican City'], ['ve', 'Venezuela'],
  ['vn', 'Vietnam'], ['wf', 'Wallis & Futuna'], ['eh', 'Western Sahara'], ['ye', 'Yemen'], ['zm', 'Zambia'],
  ['zw', 'Zimbabwe'],
];

export const USA = 'USA';

export const COUNTRY_NAMES = COUNTRIES.map(([, name]) => name);

/** Other names people type, so the Country field finds the list entry. */
export const COUNTRY_ALIASES = {
  USA: ['United States', 'United States of America', 'America', 'US'],
  'United Kingdom': ['UK', 'Great Britain', 'Britain', 'England', 'Scotland', 'Wales', 'Northern Ireland'],
  'European Union': ['EU'],
  Türkiye: ['Turkey'],
  Czechia: ['Czech Republic'],
  Myanmar: ['Burma'],
  'Côte d’Ivoire': ['Ivory Coast'],
  'United Arab Emirates': ['UAE'],
  'South Korea': ['Korea', 'Republic of Korea'],
  Netherlands: ['Holland'],
  Russia: ['Russian Federation'],
  Vietnam: ['Viet Nam'],
  China: ['PRC', 'Mainland China'],
  'Hong Kong': ['Hong Kong SAR'],
  Macao: ['Macau'],
  'Congo - Kinshasa': ['Democratic Republic of the Congo', 'DRC', 'Congo'],
  'Congo - Brazzaville': ['Republic of the Congo', 'Congo'],
};
