import { GridFilterSelect } from '@/components/core/grid/grid-filter-select';

export const ACTIVITY_TYPE_OPTIONS = [
  { label: 'Modified', value: 'modified' },
  { label: 'Added', value: 'added' },
  { label: 'Call', value: 'call' },
  { label: 'Flight', value: 'flight' },
  { label: 'Pairing', value: 'pairing' },
];

export function ActivityTypeFilter({ value, onChange }) {
  return (
    <GridFilterSelect
      label="Activity type"
      value={value}
      options={ACTIVITY_TYPE_OPTIONS}
      onChange={onChange}
      minWidth={200}
      displayValue={(selected) => {
        const option = ACTIVITY_TYPE_OPTIONS.find((item) => item.value === selected);
        return option?.label ?? selected;
      }}
    />
  );
}