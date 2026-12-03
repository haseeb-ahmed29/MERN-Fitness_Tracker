import { Link, NavLink, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MemberRecordsProvider } from '../../context/RecordWorkspace';
import { useData } from '../../hooks/useData';
import { Loading, ErrorMessage, Badge } from '../../components/UI';
import Workouts from '../Workouts';
import Meals from '../Meals';
import Progress from '../Progress';
import Reminders from '../settings/Reminders';
import Preferences from '../settings/Preferences';
import Reports from '../settings/Reports';

const sections = {
  workouts: Workouts,
  meals: Meals,
  progress: Progress,
  reminders: Reminders,
  preferences: Preferences,
  reports: Reports
};
export default function MemberWorkspace() {
  const { id, section = 'workouts' } = useParams();
  const { data, setData, loading, error, reload } = useData('/admin/members/' + id);
  const View = Object.hasOwn(sections, section) ? sections[section] : null;
  if (loading || (!error && data?.user._id !== id)) return <Loading />;
  if (error) return <ErrorMessage message={error} retry={reload} />;
  const member = data.user;
  return (
    <MemberRecordsProvider value={{ user: member, setUser: (user) => setData({ user }) }}>
      <div className="admin-member-head">
        <Link className="admin-back" to="/admin">
          <ArrowLeft size={16} /> All members
        </Link>
        <div className="card-head">
          <div>
            <span className="eyebrow">MEMBER WORKSPACE</span>
            <h1>{member.name}</h1>
            <span className="muted">@{member.username}</span>
          </div>
          <Badge>{member.accessStatus}</Badge>
        </div>
        <nav className="tabs admin-tabs" aria-label="Member records">
          {Object.keys(sections).map((key) => (
            <NavLink
              key={key}
              to={'/admin/members/' + id + '/' + key}
              className={key === section ? 'active' : ''}
            >
              {key}
            </NavLink>
          ))}
        </nav>
      </div>
      {View ? (
        <View key={id + section} />
      ) : (
        <p>Choose a section above to manage this member’s records.</p>
      )}
    </MemberRecordsProvider>
  );
}
