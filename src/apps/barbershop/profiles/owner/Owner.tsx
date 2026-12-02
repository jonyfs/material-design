import React from 'react';
import {AppShell, type AppSection} from '../../../_shared';
import {useSuite} from '../../features/suite/suite';
import {Pulse} from './pulse/Pulse';
import {Calendar} from './calendar/Calendar';
import {Crm} from './crm/Crm';
import {Money} from './money/Money';
import {Studio} from './studio/Studio';
import {Reviews} from './reviews/Reviews';

/** The owner persona: five sections in one AppShell (the shell limit), Reviews pushed from Pulse. */
export function OwnerView() {
  const s = useSuite();
  const sections: AppSection[] = React.useMemo(() => [
    {id: 'pulse', label: 'Pulse', icon: 'monitoring', screen: Pulse, title: s.identity.short},
    {id: 'calendar', label: 'Calendar', icon: 'calendar_month', screen: Calendar, title: 'Calendar'},
    {id: 'clients', label: 'Clients', icon: 'group', screen: Crm, title: 'Clients'},
    {id: 'money', label: 'Money', icon: 'payments', screen: Money, title: 'Money'},
    {id: 'studio', label: 'Studio', icon: 'tune', screen: Studio, title: 'Studio'},
  ], [s.identity.short]);
  return <AppShell key={`${s.slug}-owner`} name={`${s.identity.name} owner`} sections={sections} screens={{reviews: Reviews}} initialState={{}} />;
}
