import { Controller } from 'react-hook-form';
import { Paperclip } from 'lucide-react';
import SearchSelect from './SearchSelect';
import { cx } from '../../utils/format';

export function Field({ label, required, error, hint, span, children }) {
  return (
    <div className={cx(span === 2 && 'sm:col-span-2')}>
      {label && <label className="label">{label}{required && <span className="text-rose-500 ml-0.5">*</span>}</label>}
      {children}
      {hint && !error && <p className="text-[11px] text-ink-400 mt-1">{hint}</p>}
      {error && <p className="text-[11px] text-rose-600 mt-1">{error}</p>}
    </div>
  );
}

const norm = (o) => (typeof o === 'object' ? o : { value: o, label: String(o) });

// Renders a field config array in a two-column responsive grid
export default function FieldsGrid({ fields, form, ctx }) {
  const { register, control, watch, formState: { errors } } = form;
  const values = watch();
  // group consecutive fields into section cards
  const groups = []; 
  fields.forEach((f) => { if (f.show && !f.show(values)) return; if (f.section || !groups.length) groups.push({ title: f.section || (fields.some((x) => x.section) ? 'Details' : null), items: [] }); groups[groups.length - 1].items.push(f); });
  return (
    <div className="space-y-3">
      {groups.map((g, gi) => (
        <div key={gi} className="rounded-xl border border-slate-200/80 bg-white p-3.5 shadow-sm">
          {g.title && <div className="flex items-center gap-1.5 mb-3"><i className="w-1 h-3.5 rounded-full bg-gradient-to-b from-primary-500 to-sky-500" /><span className="text-[11px] font-bold uppercase tracking-wider text-ink-600">{g.title}</span></div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2.5">
      {g.items.map((f) => {
        const out = [];
        const err = errors[f.name]?.message;
        const options = typeof f.options === 'function' ? f.options({ ...ctx, values }) : f.options;
        const disabled = typeof f.disabled === 'function' ? f.disabled(values) : f.disabled;
        let input;
        switch (f.type) {
          case 'textarea': input = <textarea rows={3} className="textarea" placeholder={f.placeholder} disabled={disabled} {...register(f.name)} />; break;
          case 'select': {
            const opts = (options || []).map(norm);
            input = opts.length > 6 || f.searchable
              ? <Controller name={f.name} control={control} render={({ field }) => <SearchSelect value={field.value} onChange={field.onChange} options={opts} disabled={disabled} allowClear={!f.required} placeholder={f.placeholder || `Select ${f.label.toLowerCase()}`} />} />
              : <select className="input" disabled={disabled} {...register(f.name)}><option value="">{f.placeholder || 'Select…'}</option>{opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
            break;
          }
          case 'multiselect': {
            const opts = (options || []).map(norm);
            input = <Controller name={f.name} control={control} render={({ field }) => (
              <div className="flex flex-wrap gap-1.5 p-2 border border-slate-200 rounded-lg max-h-32 overflow-y-auto">
                {opts.map((o) => { const on = (field.value || []).includes(o.value); return <button type="button" key={o.value} onClick={() => field.onChange(on ? field.value.filter((x) => x !== o.value) : [...(field.value || []), o.value])} className={cx('px-2 py-0.5 rounded-full text-[11.5px] border transition-colors', on ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-ink-600 border-slate-200 hover:border-primary-500')}>{o.label}</button>; })}
              </div>)} />;
            break;
          }
          case 'checkbox': input = <label className="flex items-center gap-2 h-8 text-[12.5px]"><input type="checkbox" className="w-4 h-4 accent-teal-600" {...register(f.name)} />{f.checkLabel || f.label}</label>; break;
          case 'file': input = <Controller name={f.name} control={control} render={({ field }) => (
            <label className="flex items-center gap-2 h-8 px-2.5 rounded-lg border border-dashed border-slate-300 text-ink-500 text-xs cursor-pointer hover:border-primary-500 hover:bg-primary-50/40"><Paperclip className="w-3.5 h-3.5" /><span className="truncate">{field.value || 'Attach file (name is stored)'}</span>
              <input type="file" className="hidden" onChange={(e) => field.onChange(e.target.files?.[0]?.name || '')} /></label>)} />; break;
          case 'number': input = <input type="number" step={f.step || 'any'} className="input" placeholder={f.placeholder} disabled={disabled} {...register(f.name)} />; break;
          default: input = <input type={f.type || 'text'} className="input" placeholder={f.placeholder} disabled={disabled} {...register(f.name)} />;
        }
        out.push(<Field key={f.name} label={f.type === 'checkbox' ? null : f.label} required={f.required} error={err} hint={f.hint} span={f.span}>{input}</Field>);
        return out;
      })}
          </div>
        </div>
      ))}
    </div>
  );
}
