import React from 'react';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {List, ListItem} from '../../../components/collections/List';
import {ScreenScroll} from '../../_shared';
import {notifications} from '../data';

export function Notifications() {
  return (
    <ScreenScroll maxWidth={560}>
      <Card variant="outlined">
        <List>
          {notifications.map((n) => <ListItem key={n.id} headline={n.title} supporting={n.body} leading={<Icon name="notifications" />} />)}
        </List>
      </Card>
    </ScreenScroll>
  );
}
