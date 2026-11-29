import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Learn, Lesson} from './screens/Learn';
import {Practice} from './screens/Practice';
import {Board} from './screens/Board';
import {Review} from './screens/Review';
import {Profile, LearnerDetail} from './screens/Profile';
import {initialState} from './state';

const sections: AppSection[] = [
  {id: 'learn', label: 'Learn', icon: 'school', screen: Learn},
  {id: 'practice', label: 'Practice', icon: 'edit_note', screen: Practice},
  {id: 'board', label: 'Leaders', icon: 'leaderboard', screen: Board, title: 'Leaderboard'},
  {id: 'review', label: 'Review', icon: 'style', screen: Review},
  {id: 'profile', label: 'Profile', icon: 'person', screen: Profile},
];

/** Fictional language-learning app (invented language). Sections: Learn, Practice, Leaderboard, Review, Profile. Details: lesson, learner. */
export function LingoLaneApp({width}: {width?: number}) {
  return <AppShell name="Lingo Lane" sections={sections} screens={{lesson: Lesson, learner: LearnerDetail}} initialState={initialState} width={width} />;
}
