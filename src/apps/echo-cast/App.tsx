import React from 'react';
import {AppShell, type AppSection} from '../_shared';
import {Home} from './screens/Home';
import {Library} from './screens/Library';
import {Search} from './screens/Search';
import {Player} from './screens/Player';
import {Downloads} from './screens/Downloads';
import {EpisodeDetail, ShowDetail} from './screens/Details';
import {withTicker, type EcState} from './ui';

const sections: AppSection[] = [
  {id: 'home', label: 'Home', icon: 'home', screen: withTicker(Home), title: 'Echo Cast'},
  {id: 'library', label: 'Library', icon: 'library_music', screen: withTicker(Library), fab: {icon: 'search', label: 'Find shows', onPress: (nav) => nav.select('search')}},
  {id: 'search', label: 'Search', icon: 'search', screen: withTicker(Search)},
  {id: 'player', label: 'Now Playing', icon: 'play_circle', screen: withTicker(Player), title: 'Now playing'},
  {id: 'downloads', label: 'Downloads', icon: 'download', screen: withTicker(Downloads), badge: true},
];

const initialState: EcState = {
  current: 'signal-1', playing: false, position: 312, speed: '1', loop: false,
  played: ['table-2'], queue: ['signal-2', 'deep-1'], subs: ['signal', 'table'],
  dl: {'signal-1': {status: 'done', progress: 100}}, wifiOnly: true,
  libTab: 'subs', query: '', topics: [], searching: false, toast: '', speedMenu: false, tipOpen: false,
};

/** Fictional podcast player. Sections: Home, Library, Search, Now Playing, Downloads. Details: episode, show. */
export function EchoCastApp({width}: {width?: number}) {
  return <AppShell name="Echo Cast" sections={sections} screens={{episode: EpisodeDetail, show: ShowDetail}} initialState={initialState} width={width} />;
}
