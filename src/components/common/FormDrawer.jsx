import { useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Pencil, PlusCircle } from 'lucide-react';
import RightDrawer from './RightDrawer';
import FieldsGrid from './FormField';
import { buildSchema } from '../../services/validationService';
import { useApp } from '../../context/AppContext';

// Reusable add/edit drawer driven by a field config. onSubmit may throw Error(message) to show a toast.
export default function FormDrawer({ open, onClose, title, subtitle, recordId, fields, defaults = {}, onSubmit, submitLabel = 'Save', allowAddAnother, top, bottom, width, level, onValuesChange, silent }) {
  const { state, idx } = useApp();
  const resolver = useMemo(() => (values, c, o) => zodResolver(buildSchema(fields.filter((f) => !f.show || f.show(values))))(values, c, o), [fields]);
  const form = useForm({ defaultValues: defaults, resolver, mode: 'onTouched' });
  const another = useRef(false);
  useEffect(() => { if (open) form.reset(defaults); /* eslint-disable-next-line */ }, [open]);
  useEffect(() => { if (!onValuesChange) return; const sub = form.watch((v, info) => onValuesChange(v, form, info?.name)); return () => sub.unsubscribe(); }, [form, onValuesChange]);
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
      if (!silent) toast.success(`${title.replace(/^(Add|Edit|New)\s/, '')} saved successfully`);
      if (another.current) { form.reset(defaults); another.current = false; } else onClose();
    } catch (e) { another.current = false; toast.error(e.message || 'Something went wrong'); }
  }, () => toast.error('Please fix the highlighted fields'));
  const busy = form.formState.isSubmitting;
  return (
    <RightDrawer open={open} onClose={onClose} title={title} subtitle={subtitle} recordId={recordId} icon={recordId ? Pencil : PlusCircle} width={width} level={level}
      footer={<>
        <button className="btn-outline" onClick={onClose} type="button">Cancel</button>
        {allowAddAnother && <button className="btn-outline" type="button" disabled={busy} onClick={() => { another.current = true; submit(); }}>Save &amp; Add Another</button>}
        <button className="btn-primary" type="button" disabled={busy} onClick={submit}>{busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}{submitLabel}</button>
      </>}>
      <form onSubmit={submit} className="p-3.5 space-y-3 bg-slate-50/60 min-h-full">
        {top}
        <FieldsGrid fields={fields} form={form} ctx={{ state, idx }} />
        {bottom}
      </form>
    </RightDrawer>
  );
}
