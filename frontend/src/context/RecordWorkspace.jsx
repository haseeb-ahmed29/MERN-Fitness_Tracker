import { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';
import { api } from '../lib/api';
import { useData } from '../hooks/useData';

const SelectedMember = createContext(null);
export const MemberRecordsProvider = SelectedMember.Provider;

export function useRecordWorkspace() {
  const auth = useAuth();
  const selected = useContext(SelectedMember);
  const base = selected ? '/admin/members/' + selected.user._id + '/records' : '';
  return {
    user: selected?.user ?? auth.user,
    setUser: selected?.setUser ?? auth.setUser,
    services: auth.services,
    base,
    recordApi: (path, options) => api(base + path, options)
  };
}

export function useRecordData(path) {
  const { base } = useRecordWorkspace();
  return useData(base + path);
}
