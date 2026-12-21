import React from 'react';
import {View} from '../../../rn';
import {Card} from '../../../components/core/Card';
import {Button} from '../../../components/buttons/Button';
import {TextField} from '../../../components/forms/TextField';
import {Select} from '../../../components/forms/Select';
import {Checkbox} from '../../../components/forms/Checkbox';
import {SwipeableRow} from '../../../components/collections/SwipeableRow';
import {Snackbar} from '../../../components/collections/Snackbar';
import {EmptyState} from '../../../components/collections/EmptyState';
import {ScreenScroll, SectionTitle, Grid, useAppState, countLabel} from '../../_shared';
import {Stat, Txt, Row} from '../kit';
import {crm, type CrmState, type Task} from '../data';

export function Tasks() {
  const [s, set] = useAppState<CrmState, CrmState>();
  const open = s.tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.due < 0);
  const add = () => {
    if (s.taskTitle.trim().length < 2) return set({taskError: 'Enter what needs doing'});
    set((st: CrmState) => ({
      // A counter, not the list length: a deleted task never frees an id that Undo still holds.
      tasks: [{id: `t${st.taskSeq + 1}`, title: st.taskTitle.trim(), due: 1, done: false, dealId: st.taskDeal || null}, ...st.tasks],
      taskTitle: '', taskDeal: '', taskError: '', taskSeq: st.taskSeq + 1,
    }));
  };
  const remove = (t: Task, index: number) => set((st: CrmState) => ({tasks: st.tasks.filter((x) => x.id !== t.id), taskUndo: {task: t, index}}));
  const undo = () => set((st: CrmState) => {
    const u = st.taskUndo;
    if (!u || st.tasks.some((x) => x.id === u.task.id)) return {taskUndo: null};
    const next = [...st.tasks];
    next.splice(Math.min(u.index, next.length), 0, u.task);
    return {tasks: next, taskUndo: null};
  });
  return (
    <View style={{flex: 1, minHeight: 0}}>
      <ScreenScroll maxWidth={720}>
        <Grid minItem={140}>
          <Stat label="Open tasks" value={String(open.length)} />
          <Stat label="Overdue" value={String(overdue.length)} hint={overdue.length ? 'Needs attention' : 'All caught up'} />
        </Grid>
        <Card variant="outlined" style={{padding: 16, gap: 12}}>
          <Txt t="titleMedium" role="header">Add a task</Txt>
          <TextField variant="outlined" label="Task" value={s.taskTitle} error={!!s.taskError} errorText={s.taskError} onChangeText={(t) => set({taskTitle: t, taskError: ''})} onSubmitEditing={add} />
          <Select label="Related deal" value={s.taskDeal} placeholder="No deal" options={[{label: 'No deal', value: ''}, ...s.deals.filter((d) => (crm.OPEN as string[]).includes(d.stage)).map((d) => ({label: d.name, value: d.id}))]} onChange={(v) => set({taskDeal: v})} />
          <Row><Button variant="filled" size="m" onPress={add}>Add task</Button></Row>
        </Card>
        <SectionTitle>{`${countLabel(open.length, 'open task')}`}</SectionTitle>
        {s.tasks.length === 0 ? <EmptyState compact variant="empty" headline="No tasks" body="Add one above." /> : s.tasks.map((t, i) => {
          const deal = s.deals.find((d) => d.id === t.dealId);
          const late = !t.done && t.due < 0;
          return (
            <SwipeableRow key={t.id} showMore actions={[{key: 'delete', label: `Delete ${t.title}`, icon: 'delete', destructive: true, onPress: () => remove(t, i)}]}>
              <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingVertical: 8}}>
                <View style={{minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center'}}>
                  <Checkbox accessibilityLabel={`Done: ${t.title}`} checked={t.done} onChange={(v) => set((st: CrmState) => ({tasks: st.tasks.map((x) => (x.id === t.id ? {...x, done: v} : x))}))} />
                </View>
                <View style={{flex: 1, minWidth: 0}}>
                  <Txt t="bodyLarge" style={t.done ? {textDecorationLine: 'line-through'} : undefined}>{t.title}</Txt>
                  <Txt t="bodySmall" c={late ? 'error' : 'onSurfaceVariant'}>{`${t.done ? 'Done' : crm.taskDue(t.due)}${deal ? ` · ${deal.name}` : ''}`}</Txt>
                </View>
              </View>
            </SwipeableRow>
          );
        })}
        <View style={{height: 72}} />
      </ScreenScroll>
      <View pointerEvents="box-none" style={{position: 'absolute', left: 0, right: 0, bottom: 16}}>
        <Snackbar inline open={!!s.taskUndo} style={{marginHorizontal: 16}} action={{label: 'Undo', onPress: undo}} onDismiss={() => set({taskUndo: null})}>
          {s.taskUndo ? `Deleted ${s.taskUndo.task.title}` : ''}
        </Snackbar>
      </View>
    </View>
  );
}
