import { useMemo } from 'react';
import FormDrawer from './FormDrawer';
import { useApp } from '../../context/AppContext';
import { ENTITIES } from '../../config/entities';

// Generic add / edit / duplicate drawer for any entity in config/entities.jsx
export default function EntityForm({ entity, id, preset, onClose, level }) {
  const { state, idx, scopeKey, propertyId } = useApp();
  const ent = ENTITIES[entity];
  const rec = id ? state[entity].find((r) => r.id === id) : null;
  const defaults = useMemo(() => {
    const d = ent.defaults({ state, idx });
    if (rec) return { ...d, ...rec };
    const base = { ...d, ...preset };
    if (!base.propertyId && propertyId !== 'all' && ent.fields.some((f) => f.name === 'propertyId')) base.propertyId = propertyId;
    return base;
    // eslint-disable-next-line
  }, [entity, id]);
  if (id && !rec) return null;
  const isEdit = !!rec; const isCopy = !isEdit && preset && Object.keys(preset).length > 3 && preset.id === undefined && 'createdAt' in preset;
  return <FormDrawer open onClose={onClose} level={level} title={`${isEdit ? 'Edit' : 'Add'} ${ent.singular}`} subtitle={isEdit ? 'Update the details below and save' : 'Fill in the details to create a new record'} recordId={isEdit ? rec.id : 'NEW'} fields={ent.fields} defaults={defaults} allowAddAnother={!isEdit} width="md" onSubmit={(v) => ent.save(v, rec?.id)} />;
}
