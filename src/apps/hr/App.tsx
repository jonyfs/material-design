import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Candidates, NewCandidate} from './screens/Candidates';
import {CandidateDetail, Schedule, Offer} from './screens/CandidateDetail';
import {Jobs, Interviews, People, Analytics} from './screens/Sections';
import {initialState} from './data';

const sections: AppSection[] = [
  {id: 'candidates', label: 'Talent', icon: 'groups', screen: Candidates, fab: {icon: 'person_add', label: 'Add candidate', onPress: (nav) => nav.push({screen: 'newcandidate', title: 'Add candidate'})}},
  {id: 'jobs', label: 'Jobs', icon: 'work', screen: Jobs},
  {id: 'interviews', label: 'Interviews', icon: 'event', screen: Interviews},
  {id: 'people', label: 'People', icon: 'badge', screen: People},
  {id: 'analytics', label: 'Analytics', icon: 'insights', screen: Analytics},
];
const screens = {candidate: CandidateDetail, newcandidate: NewCandidate, schedule: Schedule, offer: Offer};

/** Fictional recruiting app. Sections: Candidates, Jobs, Interviews, People, Analytics. Details: candidate, schedule, offer, new candidate. */
export function HrApp({width}: {width?: number}) {
  return <AppShell name="Hire Harbor" sections={sections} screens={screens} initialState={initialState} width={width} />;
}
