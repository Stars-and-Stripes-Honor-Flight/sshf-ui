import { z } from 'zod';

/** Create-flight form validation — coerces capacity strings from text inputs before z.number(). */
export const flightCreateFormSchema = z.object({
  name: z
    .string()
    .min(1, { message: 'Flight name is required' })
    .max(255, { message: 'Flight name must be less than 255 characters' }),
  flight_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'Flight date must be in YYYY-MM-DD format' }),
  capacity: z.preprocess(
    (value) => {
      if (typeof value !== 'string') {
        return value;
      }

      const trimmedValue = value.trim();
      return trimmedValue === '' ? undefined : Number(trimmedValue);
    },
    z
      .number({
        error: (issue) => (issue.input === undefined ? 'Capacity is required' : 'Capacity must be a number'),
      })
      .int({ message: 'Capacity must be a whole number' })
      .min(1, { message: 'Capacity must be at least 1' })
      .max(1000, { message: 'Capacity cannot exceed 1000' })
  ),
});

export const flightCreateFormDefaultValues = {
  name: '',
  flight_date: new Date().toISOString().split('T')[0],
  capacity: '',
};