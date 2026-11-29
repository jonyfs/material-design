import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Avatar} from '../../../components/core/Avatar';
import {Card} from '../../../components/core/Card';
import {Switch} from '../../../components/forms/Switch';
import {Icon} from '../../../components/core/Icon';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll, SectionTitle, useAppState, fixtures as f} from '../../_shared';

export function Profile() {
  const {colors, typescale} = useTheme();
  const me = f.person('lumen-me');
  const [alerts, set] = useAppState<{alerts: boolean}, boolean>((s) => s.alerts);
  const [bio, setBio] = useAppState<{biometrics: boolean}, boolean>((s) => s.biometrics);
  return (
    <ScreenScroll maxWidth={640}>
      <View style={{alignItems: 'center', gap: 4, paddingVertical: 8}}>
        <Avatar name={me.name} size="xl" />
        <Text style={[typescale.titleLarge, {color: colors.onSurface}]}>{me.name}</Text>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{me.email}</Text>
      </View>
      <SectionTitle>Settings</SectionTitle>
      <Card variant="outlined">
        <List>
          <ListItem headline="Spending alerts" supporting="Notify me about large payments" leading={<Icon name="notifications" />}
            trailing={<Switch value={alerts} accessibilityLabel="Spending alerts" onValueChange={(v) => set({alerts: v})} />} />
          <ListItem headline="Biometric unlock" leading={<Icon name="fingerprint" />}
            trailing={<Switch value={bio} accessibilityLabel="Biometric unlock" onValueChange={(v) => setBio({biometrics: v})} />} />
          <ListItem headline="Help and support" leading={<Icon name="help" />} onPress={() => {}} />
        </List>
      </Card>
    </ScreenScroll>
  );
}
