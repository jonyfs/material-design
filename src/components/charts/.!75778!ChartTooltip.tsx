import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';

/**
 * The interaction layer every chart shares: a tooltip, a selection callback, and a hit target per mark.
 *
 * FOUR THINGS DECIDED HERE, because deciding them once is the only way 22 charts behave the same.
 *
 * 1. PRESS-IN SHOWS, PRESS-OUT ACTIVATES. React Native has no hover, so a tooltip cannot be a hover
 *    affordance and a tap cannot mean both "tell me" and "take me there". Pressing a mark shows its
 *    tooltip; releasing on it fires `onSelect`. On the web `onPointerEnter` also shows the tooltip, so a
 *    mouse gets the hover behaviour it expects without the touch path changing.
 *
