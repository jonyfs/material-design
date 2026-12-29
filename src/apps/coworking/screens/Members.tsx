import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Card} from '../../../components/core/Card';
import {Chip} from '../../../components/collections/Chip';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Pagination} from '../../../components/navigation/Pagination';
import {Select} from '../../../components/forms/Select';
import {Switch} from '../../../components/forms/Switch';
import {TextField} from '../../../components/forms/TextField';
import {Toolbar} from '../../../components/expressive/Toolbar';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {ScreenScroll, SectionTitle, useAppState, countLabel} from '../../_shared';
import {people} from '../data';
import type {DeskState} from '../state';
import {Deco, Muted} from '../ui';
import {useToast} from '../toast';

const PAGE = 4;

export function Members() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<DeskState>();
  const {toast, clear} = useToast('members');
  const all = [...people.map((p) => ({name: p.name, email: p.email, role: p.role, plan: p.plan, key: p.id, base: p.active})), ...s.extra.map((e, i) => ({name: e.name, email: e.email, role: e.role, plan: 'Flex', key: `x${i}`, base: true}))];
  const pages = Math.max(1, Math.ceil(all.length / PAGE));
  const page = Math.min(s.page, pages);
  const rows = all.slice((page - 1) * PAGE, page * PAGE);
  const invite = () => {
    if (!/^\S+@\S+\.\S+$/.test(s.inviteEmail)) return set({inviteError: 'Enter a valid email address'});
    set({extra: [...s.extra, {name: s.inviteEmail.split('@')[0], email: s.inviteEmail, role: s.inviteRole}], invite: false, inviteEmail: '', inviteError: null, toast: {screen: 'members', msg: `Invitation sent to ${s.inviteEmail}`}});
  };
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={760}>
        <Toolbar>
          <Text style={[typescale.titleSmall, {color: colors.onSurface, paddingHorizontal: 8}]}>{countLabel(all.length, 'person', 'people')}</Text>
          <IconButton accessibilityLabel="Invite a member" icon={<Icon name="person_add" />} onPress={() => set({invite: true})} />
          <IconButton accessibilityLabel="Enable everyone on this page" icon={<Icon name="done_all" />} onPress={() => set({membersState: {...s.membersState, ...Object.fromEntries(rows.map((r) => [r.key, true]))}})} />
        </Toolbar>
        {rows.map((r) => {
          const on = s.membersState[r.key] ?? r.base;
          return (
            <Card key={r.key} variant="outlined" style={{padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <Deco><Avatar name={r.name} size="m" /></Deco>
              <View style={{flex: 1, minWidth: 0}}>
                <Text numberOfLines={1} style={[typescale.titleSmall, {color: colors.onSurface}]}>{r.name}</Text>
                <Muted>{`${r.role} · ${r.plan} plan`}</Muted>
              </View>
              <Switch accessibilityLabel={`Access for ${r.name}`} value={on} onValueChange={(v) => set({membersState: {...s.membersState, [r.key]: v}})} />
            </Card>
          );
        })}
        <Pagination page={page} pageCount={pages} onChange={(p) => set({page: p})} />
        <Muted>Members are invented for this demo. The switch turns door access on or off.</Muted>
        <Snackbar inline open={!!toast} action={{label: 'Dismiss', onPress: clear}} onDismiss={clear}>{toast?.msg ?? ''}</Snackbar>
      </ScreenScroll>
      <SideSheet open={s.invite} variant="modal" width={340} headline="Invite a member" onDismiss={() => set({invite: false, inviteError: null})}
        actions={<><Button variant="text" size="m" onPress={() => set({invite: false, inviteError: null})}>Cancel</Button><Button variant="filled" size="m" onPress={invite}>Send invite</Button></>}>
        <View style={{gap: 16, paddingVertical: 8}}>
          <TextField variant="outlined" label="Email" value={s.inviteEmail} keyboardType="email-address" error={!!s.inviteError} errorText={s.inviteError ?? undefined} onChangeText={(t) => set({inviteEmail: t, inviteError: null})} />
          <Select label="Role" value={s.inviteRole} options={['Member', 'Guest', 'Admin'].map((r) => ({label: r, value: r}))} onChange={(v) => set({inviteRole: v})} />
        </View>
      </SideSheet>
    </View>
  );
}
