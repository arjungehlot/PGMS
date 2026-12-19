import EntityForm from '../common/EntityForm';
import { DETAILS, GenericDetail } from '../common/EntityDetails';
import { WORKFLOWS } from '../common/Workflows';
import PrintDocs from '../common/PrintDocs';

export default function renderDrawer(item, level, close) {
  if (item.kind === 'form') return <EntityForm key={item.key} entity={item.entity} id={item.id} preset={item.preset} onClose={close} level={level} />;
  if (item.kind === 'workflow') { const W = WORKFLOWS[item.name]; return W ? <W key={item.key} params={item.params} onClose={close} level={level} /> : null; }
  if (item.kind === 'doc') return <PrintDocs key={item.key} type={item.type} params={item.params} onClose={close} />;
  if (item.kind === 'view') { const D = DETAILS[item.type]; return D ? <D key={item.key} id={item.id} onClose={close} level={level} /> : <GenericDetail key={item.key} id={item.id} entity={item.entity} onClose={close} level={level} />; }
  return null;
}
