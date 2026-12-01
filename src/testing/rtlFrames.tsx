import React from 'react';
import {View, I18nManager} from '../rn';

/**
 * Story decorator for a right-to-left frame. `dir` puts `dir="rtl"` on the frame (what the browser and
 * react-native-web read); `flag` also sets `I18nManager.isRTL` for the story and puts the previous value
 * back when the frame unmounts, so one story never changes the direction another one starts with.
 */
export const rtlFrame = ({dir, flag}: {dir: boolean; flag: boolean}) => (Story: React.ComponentType) => {
  const Frame = () => {
    const previous = React.useRef<boolean | undefined>(undefined);
    if (previous.current === undefined) previous.current = I18nManager.isRTL;
    if (flag) I18nManager.isRTL = true;
    React.useEffect(() => () => { I18nManager.isRTL = previous.current ?? false; }, []);
    return <View {...(dir ? ({dir: 'rtl'} as object) : {})}><Story /></View>;
  };
  return <Frame />;
};

/** `dir="rtl"` only: the React Native flag stays as it was. This is the web page that never set the flag. */
export const rtlDirOnly = rtlFrame({dir: true, flag: false});
/** `dir="rtl"` plus the flag, the way an app that called `I18nManager.forceRTL` renders. */
export const rtlDirAndFlag = rtlFrame({dir: true, flag: true});
