import { z } from 'zod';

/** API contract schema from OpenAPI (see `npm run sync-schemas`). */
export { Flight as flightApiSchema } from '@/schemas/generated';

const STOP_LABEL_PATTERN = /^[A-Za-z0-9 ./&'-]+$/;

const stopLabelSchema = z
  .string()
  .trim()
  .min(1)
  .max(16)
  .regex(STOP_LABEL_PATTERN);

const flightStopsSchema = z.object({
  alpha: z.array(stopLabelSchema).max(10),
  bravo: z.array(stopLabelSchema).max(10),
});

/** Form validation schema — may be stricter than the API contract; do not replace with flightApiSchema. */
export const flightSchema = z.object({
  _id: z.string().optional(), // CouchDB ID
  _rev: z.string().optional(), // CouchDB revision
  type: z.literal('Flight'),
  
  // Required fields
  name: z.string().min(1, 'Flight name is required'),
  flight_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format'),
  capacity: z.number().int().min(1, 'Capacity must be a positive integer'),
  
  // Optional fields
  completed: z.boolean().default(false),
  stops: flightStopsSchema.optional(),
  
  // Metadata
  metadata: z.object({
    created_at: z.string().optional(),
    created_by: z.string().optional(),
    updated_at: z.string().optional(),
    updated_by: z.string().optional(),
  }).optional(),
});