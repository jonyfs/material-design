import React from 'react';
import {View, StyleSheet} from '../../rn.jsx';
import {Svg, Path} from '../../svg.jsx';
import {useTheme} from '../../theme/ThemeProvider.jsx';

/**
 * Panel with diagonal cut corners — the military/cyberpunk bevel.
 *
 * The web version used `clip-path`. React Native has no clip-path, so the bevel is drawn: an SVG
 * polygon sits behind the content through the SVG seam, absolutely filled, and the content lays over
 * it. That turns out BETTER than the web original in one respect — the web version could not carry a
 * border (a CSS border cannot follow a clip path) and had to fake the outline with an inset overlay,
 * whereas an SVG path strokes its own edge natively. `edge` is a real stroke here.
 *
 * `corners="diagonal"` cuts the top-left and bottom-right only (the default, and the calmer of the
 * two); `corners="all"` cuts all four and reads considerably more aggressive.
 */
export interface ChamferPanelProps {
  children?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  /** 'diagonal' cuts two corners; 'all' cuts four. */
  corners?: 'diagonal' | 'all';
  /** Stroke the bevel in the accent colour. A real stroke, not an overlay. */
  edge?: boolean;
  style?: object;
}

const CUT = {sm: 8, md: 16, lg: 28};

const styles = StyleSheet.create({
  root: {position: 'relative'},
  body: {paddingVertical: 20, paddingHorizontal: 24},
});

/** The bevel outline, as a closed path in the measured box. */
function chamferPath(w: number, h: number, cut: number, all: boolean) {
  return all
    ? `M${cut} 0 L${w - cut} 0 L${w} ${cut} L${w} ${h - cut} L${w - cut} ${h} L${cut} ${h} L0 ${h - cut} L0 ${cut} Z`
    : `M${cut} 0 L${w} 0 L${w} ${h - cut} L${w - cut} ${h} L0 ${h} L0 ${cut} Z`;
}

export function ChamferPanel({
  children, size = 'md', corners = 'diagonal', edge = false, style,
}: ChamferPanelProps) {
  const {colors} = useTheme();
  const cut = CUT[size] || CUT.md;

  /* The shape has to be drawn at the panel's real size, and RN gives that only after layout — hence
     onLayout rather than a percentage viewBox, which would distort the 45° cut into a slanted one on
     any non-square panel. */
  const [box, setBox] = React.useState({width: 0, height: 0});

  return (
    <View
      style={[styles.root, style]}
      onLayout={(e: any) => {
        const {width, height} = e.nativeEvent.layout;
        setBox((b) => (b.width === width && b.height === height ? b : {width, height}));
      }}>
      {box.width > 0 ? (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Svg width={box.width} height={box.height} viewBox={`0 0 ${box.width} ${box.height}`}>
            <Path
              d={chamferPath(box.width, box.height, cut, corners === 'all')}
              fill={colors.surfaceContainer}
              stroke={edge ? colors.primary : 'none'}
              strokeWidth={edge ? 1 : 0}
            />
          </Svg>
        </View>
      ) : null}
      <View style={styles.body}>{children}</View>
    </View>
  );
}
