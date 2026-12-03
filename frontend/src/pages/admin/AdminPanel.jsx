import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, UserRoundCheck, UserRoundMinus, Inbox, Plus, Search } from 'lucide-react';
import { useData } from '../../hooks/useData';
import {
  PageTitle,
  Button,
  Badge,
  Empty,
  Loading,
  ErrorMessage,
  Pagination
} from '../../components/UI';
import MemberDialog from './MemberDialog';
import Moderation from './Moderation';

const sections = {
  members: 'Members',
  pending: 'Approvals',
  tickets: 'Support',
  posts: 'Posts',
  replies: 'Replies'
};
const summaries = [
  ['active', 'Active members', Users, 'members', 'active'],
  ['pending', 'Awaiting approval', UserRoundCheck, 'pending', 'pending'],
  ['suspended', 'Suspended', UserRoundMinus, 'members', 'suspended'],
  ['openTickets', 'Open tickets', Inbox, 'tickets', 'all']
];

function Members({ pending, access, onFilter, revision, open }) {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const params = new URLSearchParams({ access: pending ? 'pending' : access, q, page, limit: 12 });
  const { data, loading, error, reload } = useData('/admin/members?' + params);
  useEffect(() => {
    reload();
  }, [revision, reload]);
  useEffect(() => {
    if (!loading && data && page > 1 && !data.items.length) setPage(page - 1);
  }, [data, loading, page]);
  return (
    <section className="card admin-directory">
      <div className="card-head">
        <h2>{pending ? 'Access requests' : 'Member directory'}</h2>
      </div>
      <div className="admin-filter">
        <label className="admin-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search members"
            placeholder="Search name, username or email"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
        </label>
        {!pending && (
          <select
            aria-label="Member status"
            value={access}
            onChange={(e) => {
              onFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="suspended">Suspended</option>
          </select>
        )}
      </div>
      <ErrorMessage message={error} retry={reload} />
      {loading ? (
        <Loading />
      ) : data?.items.length ? (
        <div className="admin-list">
          {data.items.map((member) => (
            <article className="admin-person" key={member._id}>
              <span className="avatar initials" aria-hidden="true">
                {member.name.charAt(0)}
              </span>
              <div className="admin-identity">
                <strong>{member.name}</strong>
                <small>
                  @{member.username} · {member.email}
                </small>
              </div>
              <Badge
                tone={
                  member.accessStatus === 'active'
                    ? 'success'
                    : member.accessStatus === 'pending'
                      ? 'warning'
                      : 'neutral'
                }
              >
                {member.accessStatus}
              </Badge>
              <div className="admin-person-actions">
                {member.accessStatus === 'pending' ? (
                  <>
                    <button className="text-button success" onClick={() => open('approve', member)}>
                      Approve
                    </button>
                    <button className="text-button danger" onClick={() => open('reject', member)}>
                      Reject
                    </button>
                  </>
                ) : (
                  <>
                    <Link className="text-button" to={'/admin/members/' + member._id + '/workouts'}>
                      Manage records
                    </Link>
                    <button
                      className="text-button"
                      onClick={() =>
                        open(member.accessStatus === 'active' ? 'suspend' : 'restore', member)
                      }
                    >
                      {member.accessStatus === 'active' ? 'Suspend' : 'Restore'}
                    </button>
                    {member.accessStatus === 'active' && (
                      <button className="text-button" onClick={() => open('reissue', member)}>
                        Reset password
                      </button>
                    )}
                  </>
                )}
                <button className="text-button warning" onClick={() => open('edit', member)}>
                  Edit
                </button>
                {member.accessStatus !== 'pending' && (
                  <button className="text-button danger" onClick={() => open('delete', member)}>
                    Delete
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        !error && (
          <Empty
            title={
              q ? 'No matching members' : pending ? 'No pending requests' : 'No members here yet'
            }
          >
            {q
              ? 'Try another name, username or email.'
              : pending
                ? 'Requests from the sign-in screen appear here for review.'
                : 'Use Add member to issue a one-time login.'}
          </Empty>
        )
      )}
      <Pagination data={data} page={page} setPage={setPage} />
    </section>
  );
}

export default function AdminPanel() {
  const [params, setParams] = useSearchParams();
  const section = Object.hasOwn(sections, params.get('tab')) ? params.get('tab') : 'members';
  const access = ['active', 'pending', 'suspended'].includes(params.get('access'))
    ? params.get('access')
    : 'all';
  const [dialog, setDialog] = useState(null);
  const [revision, setRevision] = useState(0);
  const summary = useData('/admin/overview');
  function select(tab, filter = 'all') {
    setParams({ tab, ...(filter !== 'all' ? { access: filter } : {}) });
  }
  function refresh() {
    summary.reload();
    setRevision((n) => n + 1);
  }
  function open(action, member) {
    setDialog({ action, member });
  }
  return (
    <>
      <PageTitle
        eyebrow="WORKSPACE MANAGEMENT"
        title="Admin panel"
        description="Manage members, approvals and workspace activity."
      >
        <Button onClick={() => open('add')}>
          <Plus size={17} /> Add member
        </Button>
      </PageTitle>
      <ErrorMessage message={summary.error} retry={summary.reload} />
      <div className="admin-summary">
        {summaries.map(([key, label, Icon, tab, filter]) => (
          <button key={key} type="button" className="stat-card" onClick={() => select(tab, filter)}>
            <span className="admin-stat-label">
              {label}
              <Icon size={17} aria-hidden="true" />
            </span>
            <strong className="stat-value">{summary.data?.[key] ?? '—'}</strong>
          </button>
        ))}
      </div>
      <nav className="tabs admin-tabs" aria-label="Admin sections">
        {Object.entries(sections).map(([key, label]) => (
          <button key={key} className={key === section ? 'active' : ''} onClick={() => select(key)}>
            {label}
          </button>
        ))}
      </nav>
      {section === 'members' || section === 'pending' ? (
        <Members
          key={section + access}
          pending={section === 'pending'}
          access={access}
          onFilter={(filter) => select('members', filter)}
          revision={revision}
          open={open}
        />
      ) : (
        <Moderation key={section} type={section} onChange={refresh} />
      )}
      {dialog && <MemberDialog {...dialog} onClose={() => setDialog(null)} onSaved={refresh} />}
    </>
  );
}
