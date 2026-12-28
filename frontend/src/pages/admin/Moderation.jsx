import { useState } from 'react';
import { api } from '../../lib/api';
import { useData } from '../../hooks/useData';
import { useToast } from '../../context/ToastContext';
import { formatDateTime12Hour } from '../../lib/format';
import { Badge, Empty, ErrorMessage, Loading, Pagination } from '../../components/UI';
import { Confirm } from '../../components/Modal';

export default function Moderation({ type, onChange }) {
  const [page, setPage] = useState(1);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const path = '/admin/' + type;
  const { data, loading, error, reload } = useData(path + '?page=' + page);
  const tickets = type === 'tickets';
  const singular = tickets ? 'ticket' : type === 'posts' ? 'post' : 'reply';
  async function change(item, remove = false) {
    setBusy(true);
    try {
      await api(
        path + '/' + item._id,
        remove
          ? { method: 'DELETE' }
          : {
              method: 'PATCH',
              body: { status: item.status === 'resolved' ? 'open' : 'resolved' }
            }
      );
      setRemoving(null);
      if (remove && data.items.length === 1 && page > 1) setPage(page - 1);
      reload();
      onChange();
      toast(remove ? 'Item deleted.' : 'Ticket updated.');
    } catch (e) {
      toast(e.message, 'danger');
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="card">
      <h2>
        {tickets ? 'Support inbox' : type === 'posts' ? 'Community posts' : 'Community replies'}
      </h2>
      <ErrorMessage message={error} retry={reload} />
      {loading ? (
        <Loading />
      ) : data?.items.length ? (
        data.items.map((item) => (
          <article className="admin-message" key={item._id}>
            <div className="card-head">
              <div>
                <strong>{item.subject || item.title || item.userId?.name || 'Reply'}</strong>
                <small className="muted">
                  {item.userId?.username ? '@' + item.userId.username + ' · ' : ''}
                  {formatDateTime12Hour(item.createdAt)}
                </small>
              </div>
              {tickets && (
                <Badge tone={item.status === 'resolved' ? 'success' : 'warning'}>
                  {item.status || 'open'}
                </Badge>
              )}
            </div>
            <p className="preserve-lines">{item.message || item.body}</p>
            <div className="row-actions">
              {tickets && (
                <button className="text-button" disabled={busy} onClick={() => change(item)}>
                  {item.status === 'resolved' ? 'Reopen' : 'Mark resolved'}
                </button>
              )}
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() => setRemoving(item)}
              >
                Delete
              </button>
            </div>
          </article>
        ))
      ) : (
        !error && (
          <Empty title={'No ' + type + ' yet'}>
            New items appear here when members submit them.
          </Empty>
        )
      )}
      <Pagination data={data} page={page} setPage={setPage} />
      {removing && (
        <Confirm
          title={'Delete this ' + singular + '?'}
          busy={busy}
          onConfirm={() => change(removing, true)}
          onCancel={() => !busy && setRemoving(null)}
        >
          {type === 'posts'
            ? 'This post and its replies will be permanently removed.'
            : 'This item will be permanently removed.'}
        </Confirm>
      )}
    </section>
  );
}
