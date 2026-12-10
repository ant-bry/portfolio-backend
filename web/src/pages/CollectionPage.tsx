import { useState } from 'react';
import { useCollection, useCollectionMutations, type ListItem } from '../api/queries';
import { EntityForm } from '../components/EntityForm';
import { icons } from '../components/icons';
import { Modal } from '../components/Modal';
import { Loading, Notice, PageHeader } from '../components/PageHeader';
import { toFormValues } from '../lib/form';
import type { CollectionConfig } from '../resources';

/** List + create/edit/delete/reorder for any collection in resources.ts. */
export function CollectionPage({ config }: { config: CollectionConfig }) {
  const query = useCollection<ListItem>(config.apiPath);
  const { create, update, remove, reorder } = useCollectionMutations<ListItem>(config.apiPath);
  // `undefined` = closed, `null` = creating, an item = editing it.
  const [editing, setEditing] = useState<ListItem | null | undefined>(undefined);

  const items = query.data ?? [];
  const actionError = remove.error ?? reorder.error;

  const move = (index: number, offset: -1 | 1) => {
    const ids = items.map((item) => item.id);
    const target = index + offset;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    reorder.mutate(ids);
  };

  const confirmDelete = (item: ListItem) => {
    const { title } = config.summarize(item);
    if (window.confirm(`Delete “${title}”? This can't be undone.`)) remove.mutate(item.id);
  };

  const close = () => setEditing(undefined);

  return (
    <>
      <PageHeader
        title={config.title}
        description={config.description}
        action={
          <button type="button" className="button button--primary" onClick={() => setEditing(null)}>
            {icons.plus}
            Add {config.singular}
          </button>
        }
      />

      {actionError && <Notice tone="danger">{actionError.message}</Notice>}
      {query.isPending && <Loading />}
      {query.isError && <Notice tone="danger">{query.error.message}</Notice>}

      {query.isSuccess && items.length === 0 && (
        <div className="card empty">
          <p>No {config.title.toLowerCase()} yet.</p>
          <button type="button" className="button" onClick={() => setEditing(null)}>
            Add the first {config.singular}
          </button>
        </div>
      )}

      {items.length > 0 && (
        <ol className="card item-list">
          {items.map((item, index) => {
            const summary = config.summarize(item);
            return (
              <li className="item" key={item.id}>
                <div className="item__order">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move “${summary.title}” up`}
                    disabled={index === 0 || reorder.isPending}
                    onClick={() => move(index, -1)}
                  >
                    {icons.up}
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move “${summary.title}” down`}
                    disabled={index === items.length - 1 || reorder.isPending}
                    onClick={() => move(index, 1)}
                  >
                    {icons.down}
                  </button>
                </div>

                <div className="item__body">
                  <div className="item__title">
                    {summary.swatch && (
                      <span
                        className="swatch"
                        style={{ background: summary.swatch }}
                        aria-hidden="true"
                      />
                    )}
                    <strong>{summary.title}</strong>
                    {summary.badge && <span className="badge">{summary.badge}</span>}
                  </div>
                  {summary.subtitle && <p className="item__subtitle">{summary.subtitle}</p>}
                  {summary.tags && summary.tags.length > 0 && (
                    <ul className="tags" aria-label="Tags">
                      {summary.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="item__actions">
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Edit “${summary.title}”`}
                    onClick={() => setEditing(item)}
                  >
                    {icons.edit}
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button--danger"
                    aria-label={`Delete “${summary.title}”`}
                    disabled={remove.isPending}
                    onClick={() => confirmDelete(item)}
                  >
                    {icons.trash}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {editing !== undefined && (
        <Modal
          title={editing ? `Edit ${config.singular}` : `New ${config.singular}`}
          onClose={close}
        >
          <EntityForm
            groups={[{ fields: config.fields }]}
            schema={config.schema}
            initialValues={toFormValues(config.fields, editing)}
            submitLabel={editing ? 'Save changes' : `Add ${config.singular}`}
            actions={
              <button type="button" className="button" onClick={close}>
                Cancel
              </button>
            }
            onSubmit={async (values) => {
              if (editing) await update.mutateAsync({ id: editing.id, values });
              else await create.mutateAsync(values);
              close();
            }}
          />
        </Modal>
      )}
    </>
  );
}
