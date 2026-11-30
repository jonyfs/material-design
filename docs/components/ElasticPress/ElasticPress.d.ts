export interface ElasticRowProps {
  children?: React.ReactNode;
  style?: object;
}

export declare function ElasticRow(props: ElasticRowProps): import('react').JSX.Element;

/**
 * Pressing a child scales it down and nudges its neighbours — a real `Animated.spring`
 * here rather than the web's sampled easing.
 */
export declare function ElasticPress(props: ElasticRowProps): import('react').JSX.Element;
