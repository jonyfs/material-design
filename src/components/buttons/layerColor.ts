import React from 'react';

/**
 * The state layer colour of the Buttons inside, where it must not be the label's: a `Banner` whose action label would
 * drop under 4.5:1 while pressed. Not part of the public API.
 */
export const ButtonLayerColor = React.createContext<string | undefined>(undefined);
