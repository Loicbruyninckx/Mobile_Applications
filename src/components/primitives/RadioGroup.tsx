import { View } from 'react-native';
import { radioKeys } from '../../utils/radioKeys';
import { Radio } from './Radio';

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  testID?: string;
}

interface RadioGroupProps<T extends string> {
  /** De naam van de groep voor de schermlezer. */
  label: string;
  options: RadioOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Na een tik op een optie, ook op de gekozen optie. Niet na een pijltjestoets. */
  onPressOption?: () => void;
}

/**
 * Een reeks keuzes waarvan er altijd één gekozen is, zoals de weergave in Instellingen (Story_014, AC8).
 * Op web gaat Tab naar de gekozen optie en kiezen de pijltjestoetsen een andere, zoals bij gewone keuzerondjes.
 */
export function RadioGroup<T extends string>({ label, options, value, onChange, onPressOption }: RadioGroupProps<T>) {
  const keys = radioKeys(options.map((option) => option.value), value, onChange);

  return (
    <View role="radiogroup" aria-label={label} {...keys}>
      {options.map((option) => (
        <Radio
          key={option.value}
          label={option.label}
          value={option.value}
          selected={option.value === value}
          onSelect={() => {
            onChange(option.value);
            onPressOption?.();
          }}
          isTabStop={option.value === value}
          testID={option.testID}
        />
      ))}
    </View>
  );
}
