/**
 * StateSelect - the State field (v0.13.0; decision register v1.9, note on
 * DL-14; November feedback 16b, 25b, 27a): the 50 US states plus DC, several
 * may be chosen. Forms show it only when the countries include the USA.
 *
 * value / onChange: a list of state names.
 */
import OptionCombobox from './OptionCombobox';
import { US_STATES } from '../constants/regions';

export default function StateSelect(props) {
  return (
    <OptionCombobox {...props} multiple allowOther={false} choices={US_STATES} noun="state" nounPlural="states" />
  );
}
