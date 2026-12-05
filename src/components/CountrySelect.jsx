/**
 * CountrySelect - the Country field (v0.13.0, task 2; November feedback 7,
 * 21, 25b): type-ahead over the standard country list (constants/
 * countryList.js), several may be chosen, the United States shown as "USA",
 * each with its flag. Accents are ignored and common other names work
 * ("tu" or "Turkey" finds Türkiye, "UK" finds United Kingdom). Only listed countries can be added; a country saved
 * before the list existed that didn't match it stays as a chip until removed.
 *
 * value / onChange: a list of country names.
 */
import OptionCombobox from './OptionCombobox';
import CountryFlag from './CountryFlag';
import { COUNTRY_ALIASES, COUNTRY_NAMES } from '../constants/countryList';

const withFlag = (name) => (
  <>
    <CountryFlag country={name} />
    <span>{name}</span>
  </>
);

export default function CountrySelect(props) {
  return (
    <OptionCombobox
      {...props}
      multiple
      allowOther={false}
      choices={COUNTRY_NAMES}
      aliases={COUNTRY_ALIASES}
      noun="country"
      nounPlural="countries"
      renderLabel={withFlag}
    />
  );
}
