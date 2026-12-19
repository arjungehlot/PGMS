import { z } from 'zod';

const MOBILE = /^[6-9]\d{9}$/;
// Builds a zod schema from a field config array (single source for form validation)
export function buildSchema(fields) {
  const shape = {};
  fields.forEach((f) => {
    if (f.type === 'section' || f.type === 'info') return;
    let s;
    switch (f.type) {
      case 'number': s = z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), f.required ? z.number({ required_error: `${f.label} is required`, invalid_type_error: `${f.label} must be a number` }).min(f.min ?? 0, `Minimum ${f.min ?? 0}`) : z.number().min(f.min ?? 0).optional()); if (f.max != null) s = z.preprocess((v) => (v === '' || v == null ? undefined : Number(v)), f.required ? z.number().min(f.min ?? 0).max(f.max) : z.number().min(f.min ?? 0).max(f.max).optional()); break;
      case 'multiselect': s = f.required ? z.array(z.string()).min(1, `Select at least one ${f.label.toLowerCase()}`) : z.array(z.string()).optional(); break;
      case 'checkbox': s = z.boolean().optional(); break;
      case 'tel': s = f.required ? z.string().regex(MOBILE, 'Enter a valid 10-digit mobile number') : z.string().regex(MOBILE, 'Enter a valid 10-digit mobile number').optional().or(z.literal('')); break;
      case 'email': s = f.required ? z.string().email('Enter a valid email') : z.string().email('Enter a valid email').optional().or(z.literal('')); break;
      default: s = f.required ? z.string({ required_error: `${f.label} is required` }).trim().min(1, `${f.label} is required`) : z.string().optional().or(z.literal('')).or(z.null());
    }
    shape[f.name] = s;
  });
  return z.object(shape).passthrough();
}
export const isFutureOrToday = (d, t) => !d || d >= t;
export function assert(cond, msg) { if (!cond) throw new Error(msg); }
