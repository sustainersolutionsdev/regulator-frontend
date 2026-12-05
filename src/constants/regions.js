/**
 * Region and State options for regulation forms.
 *
 * v0.13.0 (decision register v1.9, note on DL-14; November feedback 16b, 19,
 * 25b, 27a): Region is a list of continents, several may be chosen, and
 * "Other" with a typed name is added by the field itself (OptionCombobox).
 * The US states are no longer regions: they are the separate State field,
 * shown only when the countries include the USA.
 *
 * Keep the same as the backend's core/locations.py.
 */
export const REGION_OPTIONS = ['North America', 'South America', 'Europe', 'Asia', 'Africa'];

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware',
  'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas',
  'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi',
  'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey', 'New Mexico', 'New York',
  'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island',
  'South Carolina', 'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington',
  'West Virginia', 'Wisconsin', 'Wyoming',
];
