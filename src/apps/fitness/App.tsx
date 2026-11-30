import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Today} from './screens/Today';
import {Workouts, WorkoutDetail} from './screens/Workouts';
import {Progress} from './screens/Progress';
import {Goals} from './screens/Goals';
import {Community, ChallengeDetail} from './screens/Community';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'today', label: 'Today', icon: 'today', screen: Today},
  {id: 'workouts', label: 'Workouts', icon: 'fitness_center', screen: Workouts},
  {id: 'progress', label: 'Progress', icon: 'show_chart', screen: Progress},
  {id: 'goals', label: 'Goals', icon: 'flag', screen: Goals},
  {id: 'community', label: 'Community', icon: 'groups', screen: Community},
];

/** Fictional fitness tracker. Sections: Today, Workouts, Progress, Goals, Community. Details: workout, challenge. */
export function PulseTrackApp({width}: {width?: number}) {
  return <AppShell name="Pulse Track" sections={sections} screens={{workout: WorkoutDetail, challenge: ChallengeDetail}} initialState={initialState} width={width} />;
}
