import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Today} from './screens/Today';
import {Train} from './screens/Train';
import {Progress} from './screens/Progress';
import {Classes} from './screens/Classes';
import {Community} from './screens/Community';
import {Exercise} from './screens/Exercise';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'today', label: 'Today', icon: 'today', screen: Today},
  {id: 'train', label: 'Train', icon: 'fitness_center', screen: Train},
  {id: 'progress', label: 'Progress', icon: 'show_chart', screen: Progress},
  {id: 'classes', label: 'Classes', icon: 'event', screen: Classes},
  {id: 'community', label: 'Community', icon: 'groups', screen: Community},
];

/** Fictional gym app with auto-tracking, classes, recovery and a community feed. Details: exercise. */
export function SmartGymApp({width}: {width?: number}) {
  return <AppShell name="SmartGym" sections={sections} screens={{exercise: Exercise}} initialState={initialState} width={width} />;
}
