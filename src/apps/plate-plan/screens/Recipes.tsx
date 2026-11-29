import React from 'react';
import {View, Text, Pressable} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {SearchBar} from '../../../components/expressive/SearchBar';
import {Chip} from '../../../components/collections/Chip';
import {Banner} from '../../../components/collections/Banner';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Pagination} from '../../../components/navigation/Pagination';
import {Rating} from '../../../components/forms/Rating';
import {FlowGrid} from '../grid';
import {ScreenScroll, Placeholder, useAppNav, useAppState} from '../../_shared';
import {recipes, TAGS, filterRecipes, paginate, type Recipe} from '../data';
import {Toast, type PpState} from '../ui';

const PAGE = 4;

export function visibleRecipes(s: PpState): Recipe[] {
  const base = filterRecipes(recipes, {query: s.query, tags: s.tags});
  return s.hideAvoided && s.avoid.length ? base.filter((r) => !r.ingredients.some((i) => s.avoid.includes(i.name))) : base;
}

export function Recipes() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<PpState>();
  const all = visibleRecipes(s);
  const hidden = filterRecipes(recipes, {query: s.query, tags: s.tags}).length - all.length;
  const pg = paginate(all, s.page, PAGE);
  return (
    <ScreenScroll>
      <SearchBar value={s.query} placeholder="Search recipes or ingredients" accessibilityLabel="Search recipes or ingredients" leading={<Icon name="search" />} onChangeText={(t) => set({query: t, page: 1})} />
      <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {TAGS.map((t) => <Chip key={t} variant="filter" label={t} selected={s.tags.includes(t)} onPress={() => set({tags: s.tags.includes(t) ? s.tags.filter((x) => x !== t) : [...s.tags, t], page: 1})} />)}
      </View>
      {hidden > 0 ? (
        <Banner tone="info" icon="visibility_off" title={`${hidden} ${hidden === 1 ? 'recipe is' : 'recipes are'} hidden`} actions={[{label: 'Show all', onPress: () => set({hideAvoided: false})}]}>
          They contain ingredients you avoid: {s.avoid.join(', ')}.
        </Banner>
      ) : null}
      {pg.items.length ? (
        <FlowGrid minItem={240}>
          {pg.items.map((r) => (
            <Card key={r.id} variant="outlined" style={{overflow: 'hidden'}}>
              <Pressable accessibilityRole="button" onPress={() => nav.push({screen: 'recipe', params: {id: r.id}, title: r.name})} style={{minHeight: 48}}>
                <Placeholder seed={r.id} height={110} radius={0} />
                <View style={{padding: 12, paddingBottom: 4, gap: 2}}>
                  <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{r.name}</Text>
                  <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{r.minutes} min · serves {r.servings}</Text>
                </View>
              </Pressable>
              <View style={{paddingHorizontal: 12, paddingBottom: 12}}><Rating value={s.ratings[r.id] ?? r.rating} readOnly size={16} label={`${s.ratings[r.id] ?? r.rating} out of 5`} /></View>
            </Card>
          ))}
        </FlowGrid>
      ) : <EmptyState variant="noResults" headline="No recipes match" body="Remove a filter or try another word." action={{label: 'Clear filters', onPress: () => set({query: '', tags: [], page: 1})}} />}
      {pg.pageCount > 1 ? <Pagination page={pg.page} pageCount={pg.pageCount} onChange={(p) => set({page: p})} /> : null}
      <Toast />
    </ScreenScroll>
  );
}
