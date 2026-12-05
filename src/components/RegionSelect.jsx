/**
 * RegionSelect - the Region field (v0.13.0; decision register v1.9, note on
 * DL-14; November feedback 16b, 19, 25b, 27a): the continents, several may be
 * chosen, plus "Other" with a typed name. US states are the separate State
 * field (StateSelect). Behaviour lives in OptionCombobox. Region is optional.
 *
 * value / onChange: a list of region names.
 */
import OptionCombobox from './OptionCombobox';
import { REGION_OPTIONS } from '../constants/regions';

export default function RegionSelect(props) {
  return (
    <OptionCombobox
      {...props}
      multiple
      choices={REGION_OPTIONS}
      noun="region"
      nounPlural="regions"
      otherPlaceholder="e.g. Middle East"
    />
  );
}
